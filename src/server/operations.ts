import { randomUUID } from "node:crypto";
import type {
  BusinessConfiguration,
  CustomerProfile,
  FitmentReview,
  PartRequest,
  Quote,
  Supplier,
  SupplierOffer,
  User,
  Vehicle,
} from "wasp/entities";
import { HttpError } from "wasp/server";
import {
  createProviderId,
  ensureValidPassword,
  findAuthIdentity,
  getProviderDataWithPassword,
  updateAuthIdentityProviderData,
} from "wasp/server/auth";
import { verifyPassword } from "wasp/server/auth/password";
import type {
  AcceptOrDeclineQuote,
  AssignUserRole,
  ChangeOwnPassword,
  AssignTechnician,
  CreatePartRequest,
  CreateSupplier,
  CreateSupplierOffer,
  CreateVehicle,
  PrepareQuote,
  PublishQuote,
  SubmitFitmentReview,
  UpdateBusinessConfiguration,
  UpdateAccountStatus,
  UpdateCustomerProfile,
  UpdateRequestStatus,
} from "wasp/server/operations";
import { requirePermission } from "./permissions";
import { calculateQuote, toMinorUnits } from "./pricing";

type VehicleInput = {
  brand: string;
  model: string;
  productionYear: number;
  engineVariant?: string;
  transmissionVariant?: string;
  vin?: string;
  notes?: string;
};

type PartRequestInput = {
  searchMethod: PartRequest["searchMethod"];
  partNumber?: string;
  componentDescription: string;
  vehicleId?: string;
  requestedCondition: PartRequest["requestedCondition"];
  installationPosition?: string;
  customerNotes?: string;
};

const requestStatuses = [
  "DRAFT",
  "SUBMITTED",
  "NEEDS_MORE_INFORMATION",
  "UNDER_REVIEW",
  "TECHNICAL_VERIFICATION",
  "SOURCING",
  "OFFERS_AVAILABLE",
  "QUOTE_PREPARATION",
  "QUOTE_READY",
  "CUSTOMER_ACCEPTED",
  "CUSTOMER_DECLINED",
  "CLOSED",
  "CANCELLED",
] as const satisfies readonly PartRequest["status"][];

const statusTransitions: Partial<
  Record<PartRequest["status"], readonly PartRequest["status"][]>
> = {
  SUBMITTED: ["NEEDS_MORE_INFORMATION", "UNDER_REVIEW", "CANCELLED"],
  NEEDS_MORE_INFORMATION: ["SUBMITTED", "UNDER_REVIEW", "CANCELLED"],
  UNDER_REVIEW: [
    "NEEDS_MORE_INFORMATION",
    "TECHNICAL_VERIFICATION",
    "SOURCING",
    "CANCELLED",
  ],
  TECHNICAL_VERIFICATION: [
    "NEEDS_MORE_INFORMATION",
    "SOURCING",
    "CANCELLED",
  ],
  SOURCING: ["NEEDS_MORE_INFORMATION", "OFFERS_AVAILABLE"],
  OFFERS_AVAILABLE: ["SOURCING", "QUOTE_PREPARATION"],
  QUOTE_PREPARATION: ["OFFERS_AVAILABLE", "QUOTE_READY"],
  QUOTE_READY: ["CUSTOMER_ACCEPTED", "CUSTOMER_DECLINED"],
  CUSTOMER_ACCEPTED: ["CLOSED"],
};

function isRequestStatus(
  status: string,
): status is PartRequest["status"] {
  return requestStatuses.some((candidate) => candidate === status);
}

function requiredText(
  value: unknown,
  label: string,
  maxLength: number,
  minLength = 1,
): string {
  if (typeof value !== "string") {
    throw new HttpError(400, `${label} is required.`);
  }
  const result = value.trim();
  if (result.length < minLength || result.length > maxLength) {
    throw new HttpError(400, `${label} length is invalid.`);
  }
  return result;
}

function optionalText(
  value: unknown,
  label: string,
  maxLength: number,
): string | null {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  return requiredText(value, label, maxLength);
}

function validEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function monetaryText(value: unknown, label: string): string {
  const result = requiredText(value, label, 30);
  try {
    toMinorUnits(result);
  } catch {
    throw new HttpError(400, `${label} must be a non-negative amount with at most two decimals.`);
  }
  return result;
}

export const updateCustomerProfile: UpdateCustomerProfile<
  {
    displayName: string;
    contactEmail?: string | null;
    phone?: string | null;
    contactPreference?: string;
  },
  CustomerProfile
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "AUTH_PASSWORD_CHANGE",
    { type: "CustomerProfile", id: context.user?.id },
  );
  const displayName = requiredText(args.displayName, "Name", 100, 2);
  const contactEmail = optionalText(args.contactEmail, "Email", 254);
  if (contactEmail && !validEmail(contactEmail)) {
    throw new HttpError(400, "A valid contact email is required.");
  }
  const phone = optionalText(args.phone, "Phone number", 40);
  const contactPreference = args.contactPreference ?? "EMAIL";
  if (contactPreference !== "EMAIL" && contactPreference !== "PHONE") {
    throw new HttpError(400, "Contact preference is invalid.");
  }

  const [profile] = await Promise.all([
    context.entities.CustomerProfile.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        contactEmail,
        phone,
        contactPreference,
      },
      update: {
        contactEmail,
        phone,
        contactPreference,
      },
    }),
    context.entities.User.update({
      where: { id: user.id },
      data: { displayName },
    }),
  ]);
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "PROFILE_UPDATED",
      targetType: "CustomerProfile",
      targetId: profile.id,
      outcome: "ALLOWED",
    },
  });
  return profile;
};

export const changeOwnPassword: ChangeOwnPassword<
  { currentPassword: string; newPassword: string },
  { success: true }
> = async (args, context) => {
  const user = await requirePermission(context, "PROFILE_MANAGE_OWN", {
    type: "User",
    id: context.user?.id,
  });
  if (
    typeof args.currentPassword !== "string" ||
    args.currentPassword.length === 0 ||
    typeof args.newPassword !== "string"
  ) {
    throw new HttpError(400, "Current and new passwords are required.");
  }
  ensureValidPassword({ password: args.newPassword });
  const email = context.user?.identities.email?.id ?? null;
  if (!email) {
    throw new HttpError(400, "Password changes require an email-authenticated account.");
  }
  const providerId = createProviderId("email", email);
  const authIdentity = await findAuthIdentity(providerId);
  if (!authIdentity) {
    throw new HttpError(404, "Email authentication identity was not found.");
  }
  const providerData = getProviderDataWithPassword<"email">(
    authIdentity.providerData,
  );
  try {
    await verifyPassword(providerData.hashedPassword, args.currentPassword);
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid password") {
      throw new HttpError(400, "Current password is incorrect.");
    }
    throw error;
  }
  await updateAuthIdentityProviderData(providerId, providerData, {
    hashedPassword: args.newPassword,
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "AUTH_PASSWORD_CHANGED",
      targetType: "User",
      targetId: user.id,
      outcome: "ALLOWED",
    },
  });
  return { success: true };
};

export const createVehicle: CreateVehicle<VehicleInput, Vehicle> = async (
  args,
  context,
) => {
  const user = await requirePermission(
    context,
    "VEHICLE_MANAGE_OWN",
  );
  const brand = requiredText(args.brand, "Vehicle brand", 40);
  if (!["Toyota", "Mitsubishi", "BYD"].includes(brand)) {
    throw new HttpError(400, "This vehicle brand is not in the initial service scope.");
  }
  const model = requiredText(args.model, "Vehicle model", 100);
  const currentYear = new Date().getUTCFullYear();
  if (
    !Number.isInteger(args.productionYear) ||
    args.productionYear < 1950 ||
    args.productionYear > currentYear + 1
  ) {
    throw new HttpError(400, "Vehicle production year is invalid.");
  }
  const vin = optionalText(args.vin, "VIN", 17);
  if (vin && !/^[A-HJ-NPR-Z0-9]{11,17}$/i.test(vin)) {
    throw new HttpError(400, "VIN format is invalid.");
  }

  const vehicle = await context.entities.Vehicle.create({
    data: {
      userId: user.id,
      brand,
      model,
      productionYear: args.productionYear,
      engineVariant: optionalText(args.engineVariant, "Engine variant", 80),
      transmissionVariant: optionalText(
        args.transmissionVariant,
        "Transmission variant",
        80,
      ),
      vin: vin?.toUpperCase() ?? null,
      notes: optionalText(args.notes, "Notes", 1000),
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "VEHICLE_CREATED",
      targetType: "Vehicle",
      targetId: vehicle.id,
      outcome: "ALLOWED",
    },
  });
  return vehicle;
};

export const createPartRequest: CreatePartRequest<
  PartRequestInput,
  PartRequest
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "REQUEST_CREATE_OWN",
  );
  const description = requiredText(
    args.componentDescription,
    "Component description",
    500,
  );
  const method = args.searchMethod;
  if (!["PART_NUMBER", "VEHICLE_DATA", "COMPONENT_PHOTO"].includes(method)) {
    throw new HttpError(400, "Search method is invalid.");
  }
  if (method === "COMPONENT_PHOTO") {
    throw new HttpError(
      501,
      "Private photo uploads are not configured yet. Submit a part number or vehicle request instead.",
    );
  }

  const partNumber = optionalText(args.partNumber, "Part number", 120);
  if (method === "PART_NUMBER" && !partNumber) {
    throw new HttpError(400, "Part number is required for this request method.");
  }
  if (method === "VEHICLE_DATA" && !args.vehicleId) {
    throw new HttpError(400, "Select a vehicle saved to your account.");
  }
  const vehicleId = optionalText(args.vehicleId, "Vehicle", 100);
  if (vehicleId) {
    const vehicle = await context.entities.Vehicle.findFirst({
      where: { id: vehicleId, userId: user.id },
      select: { id: true },
    });
    if (!vehicle) {
      throw new HttpError(404, "Vehicle was not found.");
    }
  }

  const condition = args.requestedCondition ?? "EITHER";
  if (!["NEW", "USED", "EITHER"].includes(condition)) {
    throw new HttpError(400, "Requested component condition is invalid.");
  }
  const request = await context.entities.PartRequest.create({
    data: {
      reference: `MTL-${new Date().getUTCFullYear()}-${randomUUID()
        .slice(0, 8)
        .toUpperCase()}`,
      userId: user.id,
      vehicleId,
      searchMethod: method,
      partNumber,
      componentDescription: description,
      requestedCondition: condition,
      installationPosition: optionalText(
        args.installationPosition,
        "Installation position",
        100,
      ),
      customerNotes: optionalText(args.customerNotes, "Notes", 2000),
      status: "SUBMITTED",
    },
  });
  await context.entities.StatusEvent.create({
    data: {
      requestId: request.id,
      actorId: user.id,
      newStatus: "SUBMITTED",
      visibility: "CUSTOMER",
      explanation: "Permintaan berhasil diterima dan menunggu peninjauan.",
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "PART_REQUEST_CREATED",
      targetType: "PartRequest",
      targetId: request.id,
      outcome: "ALLOWED",
    },
  });
  return request;
};

export const updateRequestStatus: UpdateRequestStatus<
  { requestId: string; newStatus: string; explanation?: string },
  PartRequest
> = async (args, context) => {
  if (!context.user) {
    throw new HttpError(401, "Authentication required.");
  }
  const isCustomer = context.user.role === "CUSTOMER";
  const user = await requirePermission(
    context,
    isCustomer ? "REQUEST_CANCEL_OWN" : "REQUEST_STATUS_MANAGE",
    { type: "PartRequest", id: args.requestId },
  );
  if (!args.requestId.trim() || !isRequestStatus(args.newStatus)) {
    throw new HttpError(400, "Request status update is invalid.");
  }

  const request = await context.entities.PartRequest.findUnique({
    where: { id: args.requestId },
  });
  if (!request) {
    throw new HttpError(404, "Request was not found.");
  }
  if (isCustomer && request.userId !== user.id) {
    throw new HttpError(404, "Request was not found.");
  }
  const newStatus = args.newStatus;
  if (isCustomer && newStatus !== "CANCELLED") {
    throw new HttpError(403, "Customers may only cancel their own request.");
  }
  if (
    isCustomer &&
    !["SUBMITTED", "NEEDS_MORE_INFORMATION"].includes(request.status)
  ) {
    throw new HttpError(409, "This request can no longer be cancelled.");
  }
  if (!statusTransitions[request.status]?.includes(newStatus)) {
    throw new HttpError(409, "This request status transition is not allowed.");
  }
  const updated = await context.entities.PartRequest.update({
    where: { id: request.id },
    data: { status: newStatus },
  });
  await context.entities.StatusEvent.create({
    data: {
      requestId: request.id,
      actorId: user.id,
      previousStatus: request.status,
      newStatus,
      visibility: "CUSTOMER",
      explanation:
        newStatus === "CANCELLED"
          ? "Permintaan dibatalkan."
          : `Status permintaan diperbarui menjadi ${newStatus}.`,
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "PART_REQUEST_STATUS_CHANGED",
      targetType: "PartRequest",
      targetId: request.id,
      outcome: "ALLOWED",
      details: args.explanation
        ? requiredText(args.explanation, "Change explanation", 500)
        : null,
    },
  });
  return updated;
};

export const assignTechnician: AssignTechnician<
  { requestId: string; technicianId: string },
  PartRequest
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "REQUEST_ASSIGN_TECHNICIAN",
    { type: "PartRequest", id: args.requestId },
  );
  const request = await context.entities.PartRequest.findUnique({
    where: { id: args.requestId },
  });
  const technician = await context.entities.User.findUnique({
    where: { id: args.technicianId },
    select: { id: true, role: true, status: true },
  });
  if (!request || !technician) {
    throw new HttpError(404, "Request or technician was not found.");
  }
  if (technician.role !== "TECHNICIAN" || technician.status !== "ACTIVE") {
    throw new HttpError(400, "The selected account is not an active technician.");
  }
  if (!["UNDER_REVIEW", "TECHNICAL_VERIFICATION"].includes(request.status)) {
    throw new HttpError(409, "This request is not ready for technical review.");
  }

  const updated = await context.entities.PartRequest.update({
    where: { id: request.id },
    data: {
      assignedTechnicianId: technician.id,
      status: "TECHNICAL_VERIFICATION",
    },
  });
  await context.entities.StatusEvent.create({
    data: {
      requestId: request.id,
      actorId: user.id,
      previousStatus: request.status,
      newStatus: "TECHNICAL_VERIFICATION",
      visibility: "CUSTOMER",
      explanation: "Permintaan sedang ditinjau oleh teknisi.",
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "TECHNICIAN_ASSIGNED",
      targetType: "PartRequest",
      targetId: request.id,
      outcome: "ALLOWED",
    },
  });
  return updated;
};

export const submitFitmentReview: SubmitFitmentReview<
  {
    requestId: string;
    status: FitmentReview["status"];
    evidenceSummary: string;
    technicalNotes?: string;
  },
  FitmentReview
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "FITMENT_REVIEW_ASSIGNED",
    { type: "PartRequest", id: args.requestId },
  );
  const request = await context.entities.PartRequest.findUnique({
    where: { id: args.requestId },
  });
  if (!request || request.assignedTechnicianId !== user.id) {
    throw new HttpError(404, "Assigned request was not found.");
  }
  if (request.status !== "TECHNICAL_VERIFICATION") {
    throw new HttpError(409, "This request is not awaiting technical review.");
  }
  if (
    !["CONFIRMED_BY_EVIDENCE", "POTENTIAL_MATCH", "UNABLE_TO_DETERMINE"].includes(
      args.status,
    )
  ) {
    throw new HttpError(400, "Fitment assessment is invalid.");
  }
  const evidenceSummary = requiredText(
    args.evidenceSummary,
    "Evidence summary",
    3000,
    args.status === "CONFIRMED_BY_EVIDENCE" ? 30 : 10,
  );
  const technicalNotes = optionalText(args.technicalNotes, "Technical notes", 3000);
  const previousReviews = await context.entities.FitmentReview.findMany({
    where: { requestId: request.id },
    select: { revision: true },
  });
  const revision =
    previousReviews.reduce((latest, review) => Math.max(latest, review.revision), 0) +
    1;
  const review = await context.entities.FitmentReview.create({
    data: {
      requestId: request.id,
      reviewerId: user.id,
      revision,
      status: args.status,
      evidenceSummary,
      technicalNotes,
    },
  });
  const newStatus =
    args.status === "CONFIRMED_BY_EVIDENCE" ? "SOURCING" : "NEEDS_MORE_INFORMATION";
  await context.entities.PartRequest.update({
    where: { id: request.id },
    data: { status: newStatus },
  });
  await context.entities.StatusEvent.create({
    data: {
      requestId: request.id,
      actorId: user.id,
      previousStatus: request.status,
      newStatus,
      visibility: "CUSTOMER",
      explanation:
        args.status === "CONFIRMED_BY_EVIDENCE"
          ? "Peninjauan teknis selesai berdasarkan bukti yang dicatat."
          : "Informasi tambahan diperlukan sebelum kecocokan dapat dipastikan.",
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "FITMENT_REVIEW_SUBMITTED",
      targetType: "FitmentReview",
      targetId: review.id,
      outcome: "ALLOWED",
    },
  });
  return review;
};

export const createSupplier: CreateSupplier<
  {
    name: string;
    country: string;
    website?: string;
    contactEmail?: string;
    contactPhone?: string;
    internalNotes?: string;
  },
  Supplier
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "SUPPLIER_MANAGE",
    { type: "Supplier" },
  );
  const name = requiredText(args.name, "Supplier name", 150);
  const country = requiredText(args.country, "Supplier country", 80);
  const website = optionalText(args.website, "Website", 500);
  if (website && !/^https?:\/\//i.test(website)) {
    throw new HttpError(400, "Website must use an http or https URL.");
  }
  const contactEmail = optionalText(args.contactEmail, "Contact email", 254);
  if (contactEmail && !validEmail(contactEmail)) {
    throw new HttpError(400, "A valid supplier email is required.");
  }
  const supplier = await context.entities.Supplier.create({
    data: {
      name,
      country,
      website,
      contactEmail,
      contactPhone: optionalText(args.contactPhone, "Contact phone", 40),
      internalNotes: optionalText(args.internalNotes, "Internal notes", 2000),
      verification: "UNVERIFIED",
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "SUPPLIER_CREATED",
      targetType: "Supplier",
      targetId: supplier.id,
      outcome: "ALLOWED",
    },
  });
  return supplier;
};

export const createSupplierOffer: CreateSupplierOffer<
  {
    requestId: string;
    supplierId: string;
    partReference: string;
    condition: SupplierOffer["condition"];
    quotedPrice: string;
    currency: string;
    availability: SupplierOffer["availability"];
    availabilitySource?: string;
    availabilityCheckedAt?: string;
    shippingEstimate?: string;
    shippingCurrency?: string;
    evidenceReference?: string;
    internalNotes?: string;
  },
  SupplierOffer
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "SUPPLIER_MANAGE",
    { type: "SupplierOffer", id: args.requestId },
  );
  const request = await context.entities.PartRequest.findUnique({
    where: { id: args.requestId },
    select: { id: true },
  });
  const supplier = await context.entities.Supplier.findUnique({
    where: { id: args.supplierId },
    select: { id: true },
  });
  if (!request || !supplier) {
    throw new HttpError(404, "Request or supplier was not found.");
  }
  const condition = args.condition;
  if (!["NEW", "USED", "EITHER"].includes(condition)) {
    throw new HttpError(400, "Supplier offer condition is invalid.");
  }
  const availability = args.availability;
  const availabilities = [
    "NOT_CHECKED",
    "INQUIRY_SENT",
    "RESPONSE_RECEIVED",
    "CONFIRMED",
    "OUT_OF_STOCK",
    "UNKNOWN",
    "EXPIRED",
  ];
  if (!availabilities.includes(availability)) {
    throw new HttpError(400, "Supplier availability state is invalid.");
  }
  const availabilitySource = optionalText(
    args.availabilitySource,
    "Availability source",
    1000,
  );
  let availabilityCheckedAt: Date | null = null;
  if (args.availabilityCheckedAt) {
    availabilityCheckedAt = new Date(args.availabilityCheckedAt);
    if (Number.isNaN(availabilityCheckedAt.getTime())) {
      throw new HttpError(400, "Availability confirmation time is invalid.");
    }
  }
  if (
    availability === "CONFIRMED" &&
    (!availabilitySource || !availabilityCheckedAt)
  ) {
    throw new HttpError(
      400,
      "Confirmed availability requires a source and confirmation time.",
    );
  }
  if (availabilityCheckedAt && availabilityCheckedAt > new Date()) {
    throw new HttpError(400, "Availability confirmation time cannot be in the future.");
  }
  const currency = requiredText(args.currency, "Currency", 3).toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new HttpError(400, "Currency must be a three-letter code.");
  }
  const price = monetaryText(args.quotedPrice, "Quoted price");
  const shippingEstimate =
    args.shippingEstimate === undefined || args.shippingEstimate === ""
      ? null
      : monetaryText(args.shippingEstimate, "Shipping estimate");
  const shippingCurrency = optionalText(args.shippingCurrency, "Shipping currency", 3);
  if (shippingCurrency && !/^[A-Za-z]{3}$/.test(shippingCurrency)) {
    throw new HttpError(400, "Shipping currency must be a three-letter code.");
  }
  const offer = await context.entities.SupplierOffer.create({
    data: {
      requestId: request.id,
      supplierId: supplier.id,
      partReference: requiredText(args.partReference, "Part reference", 120),
      condition,
      quotedPrice: price,
      currency,
      availability,
      availabilitySource,
      availabilityCheckedAt,
      shippingEstimate,
      shippingCurrency: shippingCurrency?.toUpperCase() ?? null,
      evidenceReference: optionalText(args.evidenceReference, "Evidence reference", 1000),
      internalNotes: optionalText(args.internalNotes, "Internal notes", 2000),
      status: "OPEN",
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "SUPPLIER_OFFER_RECORDED",
      targetType: "SupplierOffer",
      targetId: offer.id,
      outcome: "ALLOWED",
    },
  });
  return offer;
};

export const prepareQuote: PrepareQuote<
  {
    requestId: string;
    itemPrice: string;
    internationalShipping: string;
    estimatedImportDuty: string;
    domesticDelivery: string;
    validUntil: string;
  },
  Quote
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "QUOTE_PREPARE",
    { type: "PartRequest", id: args.requestId },
  );
  const request = await context.entities.PartRequest.findUnique({
    where: { id: args.requestId },
  });
  if (!request) {
    throw new HttpError(404, "Request was not found.");
  }
  if (!["SOURCING", "OFFERS_AVAILABLE"].includes(request.status)) {
    throw new HttpError(409, "The request is not ready for quotation preparation.");
  }
  const configuration = await context.entities.BusinessConfiguration.findFirst({
    orderBy: { version: "desc" },
  });
  if (!configuration) {
    throw new HttpError(
      409,
      "An owner-approved business configuration is required before preparing a quotation.",
    );
  }
  const validUntil = new Date(args.validUntil);
  if (
    Number.isNaN(validUntil.getTime()) ||
    validUntil <= new Date() ||
    validUntil.getTime() > Date.now() + 90 * 24 * 60 * 60 * 1000
  ) {
    throw new HttpError(400, "Quotation validity must be within the next 90 days.");
  }
  const calculation = calculateQuote({
    itemPrice: monetaryText(args.itemPrice, "Item price"),
    internationalShipping: monetaryText(
      args.internationalShipping,
      "International shipping",
    ),
    estimatedImportDuty: monetaryText(
      args.estimatedImportDuty,
      "Estimated import duty",
    ),
    domesticDelivery: monetaryText(args.domesticDelivery, "Domestic delivery"),
    serviceFeeUsdCents: configuration.serviceFeeUsdCents,
    exchangeRateIdrPerUsd: configuration.exchangeRateIdrPerUsd,
  });
  const previousQuotes = await context.entities.Quote.findMany({
    where: { requestId: request.id },
    select: { revision: true },
  });
  const revision =
    previousQuotes.reduce((latest, quote) => Math.max(latest, quote.revision), 0) +
    1;
  const quote = await context.entities.Quote.create({
    data: {
      reference: `MTL-Q-${new Date().getUTCFullYear()}-${randomUUID()
        .slice(0, 8)
        .toUpperCase()}`,
      requestId: request.id,
      createdById: user.id,
      revision,
      status: "UNDER_REVIEW",
      currency: configuration.currency,
      businessConfigurationVersion: configuration.version,
      isEstimate: true,
      exchangeRateIdrPerUsd: configuration.exchangeRateIdrPerUsd,
      serviceFeeUsdCents: configuration.serviceFeeUsdCents,
      ...calculation,
      validUntil,
    },
  });
  await context.entities.PartRequest.update({
    where: { id: request.id },
    data: { status: "QUOTE_PREPARATION" },
  });
  await context.entities.StatusEvent.create({
    data: {
      requestId: request.id,
      actorId: user.id,
      previousStatus: request.status,
      newStatus: "QUOTE_PREPARATION",
      visibility: "INTERNAL",
      explanation: "Quotation prepared and awaiting owner review.",
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "QUOTE_PREPARED",
      targetType: "Quote",
      targetId: quote.id,
      outcome: "ALLOWED",
      details: `Configuration version ${configuration.version}; revision ${revision}.`,
    },
  });
  return quote;
};

export const publishQuote: PublishQuote<
  { quoteId: string },
  Quote
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "QUOTE_APPROVE",
    { type: "Quote", id: args.quoteId },
  );
  const quote = await context.entities.Quote.findUnique({
    where: { id: args.quoteId },
    include: { request: true },
  });
  if (!quote || quote.status !== "UNDER_REVIEW") {
    throw new HttpError(404, "Quotation awaiting review was not found.");
  }
  if (quote.validUntil <= new Date()) {
    throw new HttpError(409, "This quotation has expired and cannot be shared.");
  }
  if (quote.request.status !== "QUOTE_PREPARATION") {
    throw new HttpError(409, "The associated request is not ready for quotation.");
  }
  const now = new Date();
  const published = await context.entities.Quote.update({
    where: { id: quote.id },
    data: {
      status: "SENT",
      approvedById: user.id,
      approvedAt: now,
      sentAt: now,
    },
  });
  await context.entities.PartRequest.update({
    where: { id: quote.requestId },
    data: { status: "QUOTE_READY" },
  });
  await context.entities.StatusEvent.createMany({
    data: [
      {
        requestId: quote.requestId,
        actorId: user.id,
        previousStatus: "QUOTE_PREPARATION",
        newStatus: "QUOTE_READY",
        visibility: "CUSTOMER",
        explanation: "Quotation telah tersedia di akun Anda.",
      },
      {
        quoteId: quote.id,
        actorId: user.id,
        previousStatus: "UNDER_REVIEW",
        newStatus: "SENT",
        visibility: "CUSTOMER",
        explanation: "Quotation dibagikan di akun Motolantic; tidak ada pembayaran yang diproses.",
      },
    ],
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "QUOTE_PUBLISHED_TO_CUSTOMER_ACCOUNT",
      targetType: "Quote",
      targetId: quote.id,
      outcome: "ALLOWED",
    },
  });
  return published;
};

export const acceptOrDeclineQuote: AcceptOrDeclineQuote<
  { quoteId: string; response: "ACCEPTED" | "DECLINED" },
  Quote
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "QUOTE_RESPOND_OWN",
    { type: "Quote", id: args.quoteId },
  );
  if (args.response !== "ACCEPTED" && args.response !== "DECLINED") {
    throw new HttpError(400, "Quotation response is invalid.");
  }
  const quote = await context.entities.Quote.findUnique({
    where: { id: args.quoteId },
    include: { request: true },
  });
  if (!quote || quote.request.userId !== user.id) {
    throw new HttpError(404, "Quotation was not found.");
  }
  if (quote.status !== "SENT" || quote.request.status !== "QUOTE_READY") {
    throw new HttpError(409, "This quotation is not available for a response.");
  }
  if (quote.validUntil <= new Date()) {
    await context.entities.Quote.update({
      where: { id: quote.id },
      data: { status: "EXPIRED" },
    });
    await context.entities.StatusEvent.create({
      data: {
        quoteId: quote.id,
        actorId: user.id,
        previousStatus: "SENT",
        newStatus: "EXPIRED",
        visibility: "CUSTOMER",
        explanation: "Masa berlaku quotation telah berakhir.",
      },
    });
    throw new HttpError(409, "This quotation has expired.");
  }
  const response = await context.entities.Quote.update({
    where: { id: quote.id },
    data: { status: args.response },
  });
  const requestStatus =
    args.response === "ACCEPTED" ? "CUSTOMER_ACCEPTED" : "CUSTOMER_DECLINED";
  await context.entities.PartRequest.update({
    where: { id: quote.requestId },
    data: { status: requestStatus },
  });
  await context.entities.StatusEvent.createMany({
    data: [
      {
        requestId: quote.requestId,
        actorId: user.id,
        previousStatus: "QUOTE_READY",
        newStatus: requestStatus,
        visibility: "CUSTOMER",
        explanation:
          args.response === "ACCEPTED"
            ? "Quotation diterima. Pembayaran dan pengadaan belum diproses pada fase ini."
            : "Quotation ditolak oleh pelanggan.",
      },
      {
        quoteId: quote.id,
        actorId: user.id,
        previousStatus: "SENT",
        newStatus: args.response,
        visibility: "CUSTOMER",
        explanation: "Tanggapan pelanggan berhasil dicatat.",
      },
    ],
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: `QUOTE_${args.response}`,
      targetType: "Quote",
      targetId: quote.id,
      outcome: "ALLOWED",
    },
  });
  return response;
};

export const updateBusinessConfiguration: UpdateBusinessConfiguration<
  { exchangeRateIdrPerUsd: number; serviceFeeUsdCents: number },
  BusinessConfiguration
> = async (args, context) => {
  const user = await requirePermission(
    context,
    "BUSINESS_CONFIGURATION_MANAGE",
    { type: "BusinessConfiguration" },
  );
  if (
    !Number.isSafeInteger(args.exchangeRateIdrPerUsd) ||
    args.exchangeRateIdrPerUsd < 1 ||
    args.exchangeRateIdrPerUsd > 1_000_000 ||
    !Number.isSafeInteger(args.serviceFeeUsdCents) ||
    args.serviceFeeUsdCents < 0 ||
    args.serviceFeeUsdCents > 100_000_000
  ) {
    throw new HttpError(400, "Business configuration values are invalid.");
  }
  const latest = await context.entities.BusinessConfiguration.findFirst({
    orderBy: { version: "desc" },
    select: { version: true },
  });
  const configuration = await context.entities.BusinessConfiguration.create({
    data: {
      version: (latest?.version ?? 0) + 1,
      currency: "IDR",
      exchangeRateIdrPerUsd: args.exchangeRateIdrPerUsd,
      serviceFeeUsdCents: args.serviceFeeUsdCents,
      updatedById: user.id,
    },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "BUSINESS_CONFIGURATION_VERSION_CREATED",
      targetType: "BusinessConfiguration",
      targetId: configuration.id,
      outcome: "ALLOWED",
      details: `Configuration version ${configuration.version}.`,
    },
  });
  return configuration;
};

const userRoles = [
  "CUSTOMER",
  "WORKSHOP_MEMBER",
  "OPERATIONS",
  "TECHNICIAN",
  "OWNER",
  "ADMINISTRATOR",
] as const satisfies readonly User["role"][];

function isUserRole(role: string): role is User["role"] {
  return userRoles.some((candidate) => candidate === role);
}

function isAccountStatus(status: string): status is User["status"] {
  return ["ACTIVE", "SUSPENDED", "CLOSED"].some(
    (candidate) => candidate === status,
  );
}

export const assignUserRole: AssignUserRole<
  { userId: string; role: string },
  User
> = async (args, context) => {
  const actor = await requirePermission(context, "USER_MANAGE", {
    type: "User",
    id: args.userId,
  });
  if (!isUserRole(args.role)) {
    throw new HttpError(400, "Role is invalid.");
  }
  if (actor.id === args.userId) {
    throw new HttpError(403, "You cannot change your own role.");
  }
  const target = await context.entities.User.findUnique({
    where: { id: args.userId },
  });
  if (!target) {
    throw new HttpError(404, "User was not found.");
  }
  const needsOwner = ["OWNER", "ADMINISTRATOR"].includes(target.role) ||
    ["OWNER", "ADMINISTRATOR"].includes(args.role);
  if (needsOwner && actor.role !== "OWNER") {
    throw new HttpError(403, "Only an owner can grant or change privileged roles.");
  }
  const updated = await context.entities.User.update({
    where: { id: target.id },
    data: { role: args.role },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: actor.id,
      actorRole: actor.role,
      action: "USER_ROLE_CHANGED",
      targetType: "User",
      targetId: target.id,
      outcome: "ALLOWED",
      details: `Role changed from ${target.role} to ${updated.role}.`,
    },
  });
  return updated;
};

export const updateAccountStatus: UpdateAccountStatus<
  { userId: string; status: string },
  User
> = async (args, context) => {
  const actor = await requirePermission(context, "USER_MANAGE", {
    type: "User",
    id: args.userId,
  });
  if (!isAccountStatus(args.status)) {
    throw new HttpError(400, "Account status is invalid.");
  }
  if (actor.id === args.userId) {
    throw new HttpError(403, "You cannot change your own account status.");
  }
  const target = await context.entities.User.findUnique({
    where: { id: args.userId },
  });
  if (!target) {
    throw new HttpError(404, "User was not found.");
  }
  if (
    ["OWNER", "ADMINISTRATOR"].includes(target.role) &&
    actor.role !== "OWNER"
  ) {
    throw new HttpError(403, "Only an owner can change a privileged account.");
  }
  const updated = await context.entities.User.update({
    where: { id: target.id },
    data: { status: args.status },
  });
  await context.entities.AuditLog.create({
    data: {
      actorId: actor.id,
      actorRole: actor.role,
      action: "USER_ACCOUNT_STATUS_CHANGED",
      targetType: "User",
      targetId: target.id,
      outcome: "ALLOWED",
      details: `Account status changed from ${target.status} to ${updated.status}.`,
    },
  });
  return updated;
};
