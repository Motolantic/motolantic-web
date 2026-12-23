import type {
  AuditLog,
  CustomerProfile,
  FitmentReview,
  PartRequest,
  Quote,
  Supplier,
  StatusEvent,
  User,
  Vehicle,
} from "wasp/entities";
import type {
  GetMyWorkspace as GetMyWorkspaceOperation,
  GetAdminUsers as GetAdminUsersOperation,
  GetAssignableTechnicians as GetAssignableTechniciansOperation,
  GetOperationsQueue as GetOperationsQueueOperation,
  GetOwnerOverview as GetOwnerOverviewOperation,
  GetSupplierDirectory as GetSupplierDirectoryOperation,
  GetTechnicianQueue as GetTechnicianQueueOperation,
} from "wasp/server/operations";
import { requirePermission } from "./permissions";

type CustomerRequest = Pick<
  PartRequest,
  | "id"
  | "reference"
  | "searchMethod"
  | "partNumber"
  | "componentDescription"
  | "requestedCondition"
  | "installationPosition"
  | "status"
  | "createdAt"
> & {
  vehicle: Pick<Vehicle, "brand" | "model" | "productionYear"> | null;
  statusEvents: Pick<
    StatusEvent,
    "previousStatus" | "newStatus" | "explanation" | "createdAt"
  >[];
  quotes: Pick<
    Quote,
    | "id"
    | "reference"
    | "revision"
    | "status"
    | "currency"
    | "businessConfigurationVersion"
    | "isEstimate"
    | "exchangeRateIdrPerUsd"
    | "serviceFeeUsdCents"
    | "itemPrice"
    | "internationalShipping"
    | "estimatedImportDuty"
    | "domesticDelivery"
    | "serviceFee"
    | "total"
    | "validUntil"
  >[];
};

type WorkspaceData = {
  user: Pick<User, "id" | "displayName" | "role" | "status">;
  profile: CustomerProfile | null;
  vehicles: Vehicle[];
  requests: CustomerRequest[];
};

export const getMyWorkspace: GetMyWorkspaceOperation<
  void,
  WorkspaceData
> = async (_args, context) => {
  const user = await requirePermission(
    context,
    "REQUEST_READ_OWN",
  );
  const [profile, vehicles, requests] = await Promise.all([
    context.entities.CustomerProfile.findUnique({
      where: { userId: user.id },
    }),
    context.entities.Vehicle.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    context.entities.PartRequest.findMany({
      where: { userId: user.id },
      include: {
        vehicle: {
          select: { brand: true, model: true, productionYear: true },
        },
        statusEvents: {
          where: { visibility: "CUSTOMER" },
          select: {
            previousStatus: true,
            newStatus: true,
            explanation: true,
            createdAt: true,
          },
          orderBy: { createdAt: "asc" },
        },
        quotes: {
          where: {
            status: { in: ["SENT", "ACCEPTED", "DECLINED", "EXPIRED"] },
          },
          orderBy: { revision: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return {
    user: {
      id: user.id,
      displayName: user.displayName,
      role: user.role,
      status: user.status,
    },
    profile,
    vehicles,
    requests,
  };
};

type OperationsQueueItem = PartRequest & {
  user: Pick<User, "id" | "displayName">;
  vehicle: Pick<Vehicle, "brand" | "model" | "productionYear"> | null;
};

export const getOperationsQueue: GetOperationsQueueOperation<
  void,
  OperationsQueueItem[]
> = async (_args, context) => {
  await requirePermission(
    context,
    "REQUEST_READ_ALL",
    { type: "PartRequest" },
  );

  return context.entities.PartRequest.findMany({
    include: {
      user: { select: { id: true, displayName: true } },
      vehicle: { select: { brand: true, model: true, productionYear: true } },
    },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });
};

type TechnicianQueueItem = PartRequest & {
  user: Pick<User, "displayName">;
  vehicle: Pick<Vehicle, "brand" | "model" | "productionYear"> | null;
  attachments: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    category: string;
    validationStatus: string;
  }[];
  fitmentReviews: FitmentReview[];
};

export const getTechnicianQueue: GetTechnicianQueueOperation<
  void,
  TechnicianQueueItem[]
> = async (_args, context) => {
  const user = await requirePermission(
    context,
    "FITMENT_REVIEW_ASSIGNED",
    { type: "PartRequest" },
  );

  return context.entities.PartRequest.findMany({
    where: { assignedTechnicianId: user.id },
    include: {
      user: { select: { displayName: true } },
      vehicle: { select: { brand: true, model: true, productionYear: true } },
      attachments: {
        select: {
          id: true,
          originalName: true,
          mimeType: true,
          sizeBytes: true,
          category: true,
          validationStatus: true,
        },
      },
      fitmentReviews: { orderBy: { revision: "desc" } },
    },
    orderBy: { createdAt: "asc" },
  });
};

type OwnerOverviewData = {
  requestsByStatus: { status: string; count: number }[];
  quotesAwaitingReview: number;
  quotesForReview: (Quote & {
    request: Pick<PartRequest, "reference" | "componentDescription" | "status">;
  })[];
  recentAuditEvents: Pick<
    AuditLog,
    "id" | "actorRole" | "action" | "targetType" | "outcome" | "createdAt"
  >[];
};

export const getOwnerOverview: GetOwnerOverviewOperation<
  void,
  OwnerOverviewData
> = async (_args, context) => {
  await requirePermission(
    context,
    "OWNER_OVERVIEW",
  );

  const [requests, quotesForReview, recentAuditEvents] =
    await Promise.all([
      context.entities.PartRequest.findMany({
        select: { status: true },
      }),
      context.entities.Quote.findMany({
        where: { status: "UNDER_REVIEW" },
        include: {
          request: {
            select: {
              reference: true,
              componentDescription: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      context.entities.AuditLog.findMany({
        select: {
          id: true,
          actorRole: true,
          action: true,
          targetType: true,
          outcome: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
    ]);

  const statusCounts = new Map<string, number>();
  for (const request of requests) {
    statusCounts.set(
      request.status,
      (statusCounts.get(request.status) ?? 0) + 1,
    );
  }

  return {
    requestsByStatus: [...statusCounts].map(([status, count]) => ({
      status,
      count,
    })),
    quotesAwaitingReview: quotesForReview.length,
    quotesForReview,
    recentAuditEvents,
  };
};

type AdminUserRow = Pick<
  User,
  "id" | "displayName" | "role" | "status" | "createdAt"
>;

export const getAdminUsers: GetAdminUsersOperation<
  void,
  AdminUserRow[]
> = async (_args, context) => {
  await requirePermission(context, "USER_MANAGE", {
    type: "User",
  });
  return context.entities.User.findMany({
    select: {
      id: true,
      displayName: true,
      role: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
};

export const getAssignableTechnicians: GetAssignableTechniciansOperation<
  void,
  Pick<User, "id" | "displayName">[]
> = async (_args, context) => {
  await requirePermission(context, "REQUEST_ASSIGN_TECHNICIAN", {
    type: "User",
  });
  return context.entities.User.findMany({
    where: { role: "TECHNICIAN", status: "ACTIVE" },
    select: { id: true, displayName: true },
    orderBy: { displayName: "asc" },
  });
};

export const getSupplierDirectory: GetSupplierDirectoryOperation<
  void,
  Pick<Supplier, "id" | "name" | "country" | "verification">[]
> = async (_args, context) => {
  await requirePermission(context, "SUPPLIER_MANAGE", {
    type: "Supplier",
  });
  return context.entities.Supplier.findMany({
    select: { id: true, name: true, country: true, verification: true },
    orderBy: { name: "asc" },
  });
};

