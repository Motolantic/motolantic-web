import { action, app, page, query, route } from "@wasp.sh/spec";

import {
  assignTechnician,
  acceptOrDeclineQuote,
  assignUserRole,
  changeOwnPassword,
  createPartRequest,
  createSupplier,
  createSupplierOffer,
  createVehicle,
  prepareQuote,
  publishQuote,
  submitFitmentReview,
  updateBusinessConfiguration,
  updateCustomerProfile,
  updateRequestStatus,
  updateAccountStatus,
} from "./src/server/operations" with { type: "ref" };
import {
  onAfterEmailVerified,
  onAfterLogin,
  onAfterSignup,
  onBeforeLogin,
} from "./src/server/auth" with {
  type: "ref",
};
import { userSignupFields } from "./src/server/userSignupFields" with {
  type: "ref",
};
import { App } from "./src/App" with { type: "ref" };
import { AdminPage } from "./src/pages/AdminPage" with { type: "ref" };
import { EmailVerificationPage } from "./src/auth/EmailVerificationPage" with {
  type: "ref",
};
import { LoginPage } from "./src/auth/LoginPage" with { type: "ref" };
import { PasswordResetPage } from "./src/auth/PasswordResetPage" with {
  type: "ref",
};
import { RequestPasswordResetPage } from "./src/auth/RequestPasswordResetPage" with {
  type: "ref",
};
import { SignupPage } from "./src/auth/SignupPage" with { type: "ref" };
import { LandingPage } from "./src/pages/LandingPage" with { type: "ref" };
import { OperationsPage } from "./src/pages/OperationsPage" with { type: "ref" };
import { OwnerPage } from "./src/pages/OwnerPage" with { type: "ref" };
import { TechnicianPage } from "./src/pages/TechnicianPage" with { type: "ref" };
import { WorkspacePage } from "./src/pages/WorkspacePage" with { type: "ref" };
import {
  getAdminUsers,
  getAssignableTechnicians,
  getMyWorkspace,
  getOperationsQueue,
  getOwnerOverview,
  getSupplierDirectory,
  getTechnicianQueue,
} from "./src/server/queries" with { type: "ref" };

export default app({
  name: "motolantic",
  wasp: { version: "0.26.2" },
  title: "Motolantic | Global Parts. Local Confidence.",
  head: [
    "<meta name='description' content='Evidence-first automotive parts discovery and sourcing.' />",
  ],
  auth: {
    userEntity: "User",
    methods: {
      email: {
        fromField: {
          name: "Motolantic",
          email: "no-reply@motolantic.site",
        },
        userSignupFields,
        emailVerification: {
          clientRoute: "EmailVerificationRoute",
        },
        passwordReset: {
          clientRoute: "PasswordResetRoute",
        },
      },
    },
    onAuthSucceededRedirectTo: "/workspace",
    onAuthFailedRedirectTo: "/login",
    onBeforeLogin,
    onAfterSignup,
    onAfterEmailVerified,
    onAfterLogin,
  },
  emailSender: {
    provider: "SMTP",
    defaultFrom: {
      name: "Motolantic",
      email: "no-reply@motolantic.site",
    },
  },
  client: {
    rootComponent: App,
  },
  spec: [
    route("HomeRoute", "/", page(LandingPage)),
    route("WorkspaceRoute", "/workspace", page(WorkspacePage, { authRequired: true })),
    route("OperationsRoute", "/operations", page(OperationsPage, { authRequired: true })),
    route("TechnicianRoute", "/technician", page(TechnicianPage, { authRequired: true })),
    route("OwnerRoute", "/owner", page(OwnerPage, { authRequired: true })),
    route("AdminRoute", "/admin", page(AdminPage, { authRequired: true })),
    route("LoginRoute", "/login", page(LoginPage)),
    route("SignupRoute", "/signup", page(SignupPage)),
    route(
      "RequestPasswordResetRoute",
      "/request-password-reset",
      page(RequestPasswordResetPage),
    ),
    route("PasswordResetRoute", "/password-reset", page(PasswordResetPage)),
    route(
      "EmailVerificationRoute",
      "/email-verification",
      page(EmailVerificationPage),
    ),
    query(getMyWorkspace, {
      entities: ["User", "AuditLog", "CustomerProfile", "Vehicle", "PartRequest", "StatusEvent", "Quote"],
    }),
    query(getOperationsQueue, {
      entities: ["User", "AuditLog", "PartRequest", "Vehicle", "StatusEvent"],
    }),
    query(getTechnicianQueue, {
      entities: ["User", "AuditLog", "PartRequest", "Vehicle", "PartRequestAttachment", "FitmentReview"],
    }),
    query(getOwnerOverview, {
      entities: ["User", "PartRequest", "Quote", "AuditLog"],
    }),
    query(getAdminUsers, { entities: ["User", "AuditLog"] }),
    query(getAssignableTechnicians, { entities: ["User", "AuditLog"] }),
    query(getSupplierDirectory, { entities: ["User", "Supplier", "AuditLog"] }),
    action(updateCustomerProfile, { entities: ["User", "CustomerProfile", "AuditLog"] }),
    action(changeOwnPassword, { entities: ["User", "AuditLog"] }),
    action(createVehicle, { entities: ["User", "Vehicle", "AuditLog"] }),
    action(createPartRequest, {
      entities: ["User", "PartRequest", "Vehicle", "StatusEvent", "AuditLog"],
    }),
    action(updateRequestStatus, {
      entities: ["User", "PartRequest", "StatusEvent", "AuditLog"],
    }),
    action(assignTechnician, {
      entities: ["User", "PartRequest", "StatusEvent", "AuditLog"],
    }),
    action(submitFitmentReview, {
      entities: ["User", "PartRequest", "FitmentReview", "StatusEvent", "AuditLog"],
    }),
    action(createSupplier, { entities: ["User", "Supplier", "AuditLog"] }),
    action(createSupplierOffer, {
      entities: ["User", "Supplier", "SupplierOffer", "PartRequest", "AuditLog"],
    }),
    action(prepareQuote, {
      entities: ["User", "PartRequest", "BusinessConfiguration", "Quote", "StatusEvent", "AuditLog"],
    }),
    action(publishQuote, {
      entities: ["User", "Quote", "PartRequest", "StatusEvent", "AuditLog"],
    }),
    action(acceptOrDeclineQuote, {
      entities: ["User", "Quote", "PartRequest", "StatusEvent", "AuditLog"],
    }),
    action(updateBusinessConfiguration, {
      entities: ["User", "BusinessConfiguration", "AuditLog"],
    }),
    action(assignUserRole, { entities: ["User", "AuditLog"] }),
    action(updateAccountStatus, { entities: ["User", "AuditLog"] }),
  ],
});
