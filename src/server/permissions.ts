import { HttpError } from "wasp/server";
import type { User } from "wasp/entities";

type Role = User["role"];

export type Permission =
  | "PROFILE_MANAGE_OWN"
  | "AUTH_PASSWORD_CHANGE"
  | "VEHICLE_MANAGE_OWN"
  | "REQUEST_CREATE_OWN"
  | "REQUEST_READ_OWN"
  | "REQUEST_CANCEL_OWN"
  | "REQUEST_READ_ALL"
  | "REQUEST_STATUS_MANAGE"
  | "REQUEST_ASSIGN_TECHNICIAN"
  | "FITMENT_REVIEW_ASSIGNED"
  | "SUPPLIER_MANAGE"
  | "QUOTE_PREPARE"
  | "QUOTE_APPROVE"
  | "QUOTE_RESPOND_OWN"
  | "OWNER_OVERVIEW"
  | "BUSINESS_CONFIGURATION_MANAGE"
  | "AUDIT_READ"
  | "USER_MANAGE";

export type AuditEntry = {
  actorId: string | null;
  actorRole: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  outcome: "ALLOWED" | "DENIED";
  details?: string | null;
};

type PermissionContext = {
  user?: { id: string } | null;
  entities: {
    User: {
      findUnique: (args: { where: { id: string } }) => Promise<User | null>;
    };
    AuditLog: {
      create: (args: { data: AuditEntry }) => Promise<unknown>;
    };
  };
};

const rolePermissions: Record<Role, readonly Permission[]> = {
  CUSTOMER: [
    "PROFILE_MANAGE_OWN",
    "AUTH_PASSWORD_CHANGE",
    "VEHICLE_MANAGE_OWN",
    "REQUEST_CREATE_OWN",
    "REQUEST_READ_OWN",
    "REQUEST_CANCEL_OWN",
    "QUOTE_RESPOND_OWN",
  ],
  WORKSHOP_MEMBER: [
    "PROFILE_MANAGE_OWN",
    "AUTH_PASSWORD_CHANGE",
    "VEHICLE_MANAGE_OWN",
    "REQUEST_CREATE_OWN",
    "REQUEST_READ_OWN",
    "REQUEST_CANCEL_OWN",
    "QUOTE_RESPOND_OWN",
  ],
  OPERATIONS: [
    "REQUEST_READ_ALL",
    "REQUEST_STATUS_MANAGE",
    "REQUEST_ASSIGN_TECHNICIAN",
    "SUPPLIER_MANAGE",
    "QUOTE_PREPARE",
  ],
  TECHNICIAN: ["AUTH_PASSWORD_CHANGE", "FITMENT_REVIEW_ASSIGNED"],
  OWNER: [
    "REQUEST_READ_ALL",
    "QUOTE_APPROVE",
    "OWNER_OVERVIEW",
    "BUSINESS_CONFIGURATION_MANAGE",
    "AUDIT_READ",
    "USER_MANAGE",
    "AUTH_PASSWORD_CHANGE",
  ],
  ADMINISTRATOR: ["USER_MANAGE", "AUDIT_READ", "AUTH_PASSWORD_CHANGE"],
};

const auditedPermissions = new Set<Permission>([
  "REQUEST_READ_ALL",
  "REQUEST_STATUS_MANAGE",
  "REQUEST_ASSIGN_TECHNICIAN",
  "FITMENT_REVIEW_ASSIGNED",
  "SUPPLIER_MANAGE",
  "QUOTE_PREPARE",
  "QUOTE_APPROVE",
  "OWNER_OVERVIEW",
  "AUDIT_READ",
  "BUSINESS_CONFIGURATION_MANAGE",
  "USER_MANAGE",
  "AUTH_PASSWORD_CHANGE",
]);

export async function requirePermission(
  context: PermissionContext,
  permission: Permission,
  target?: { type: string; id?: string },
): Promise<User> {
  const authUser = context.user;
  if (!authUser) {
    if (auditedPermissions.has(permission)) {
      await context.entities.AuditLog.create({
        data: {
          actorId: null,
          actorRole: null,
          action: permission,
          targetType: target?.type ?? "Permission",
          targetId: target?.id,
          outcome: "DENIED",
        },
      });
    }
    throw new HttpError(401, "Authentication required.");
  }
  const user = await context.entities.User.findUnique({
    where: { id: authUser.id },
  });
  if (!user) {
    throw new HttpError(401, "Authentication required.");
  }
  if (user.status !== "ACTIVE") {
    throw new HttpError(403, "This account is not active.");
  }

  const allowed = rolePermissions[user.role]?.includes(permission) ?? false;
  if (!allowed) {
    await context.entities.AuditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: permission,
        targetType: target?.type ?? "Permission",
        targetId: target?.id,
        outcome: "DENIED",
      },
    });
    throw new HttpError(403, "You are not authorized to perform this action.");
  }

  if (auditedPermissions.has(permission)) {
    await context.entities.AuditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: permission,
        targetType: target?.type ?? "Permission",
        targetId: target?.id,
        outcome: "ALLOWED",
      },
    });
  }
  return user;
}

export const roleCan = (role: Role, permission: Permission): boolean =>
  rolePermissions[role].includes(permission);
