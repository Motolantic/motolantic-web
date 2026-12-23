import { describe, expect, it } from "vitest";
import type { User } from "wasp/entities";

import { requirePermission, roleCan, type AuditEntry } from "./permissions";

function contextFor(role: User["role"]) {
  const auditEvents: AuditEntry[] = [];
  const user: User = {
    id: `user-${role.toLowerCase()}`,
    displayName: "Test User",
    role,
    status: "ACTIVE",
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  return {
    auditEvents,
    context: {
      user: { id: user.id },
      entities: {
        User: {
          findUnique: async ({ where }: { where: { id: string } }) =>
            where.id === user.id ? user : null,
        },
        AuditLog: {
          create: async ({ data }: { data: AuditEntry }) => {
            auditEvents.push(data);
          },
        },
      },
    },
  };
}

describe("server permission enforcement", () => {
  it("denies customer access to company-wide requests and records the denial", async () => {
    const { context, auditEvents } = contextFor("CUSTOMER");

    await expect(
      requirePermission(context, "REQUEST_READ_ALL", {
        type: "PartRequest",
        id: "private-request",
      }),
    ).rejects.toThrow("not authorized");

    expect(auditEvents).toMatchObject([
      {
        actorId: "user-customer",
        action: "REQUEST_READ_ALL",
        targetId: "private-request",
        outcome: "DENIED",
      },
    ]);
  });

  it("keeps quotation preparation unavailable to technicians", () => {
    expect(roleCan("TECHNICIAN", "FITMENT_REVIEW_ASSIGNED")).toBe(true);
    expect(roleCan("TECHNICIAN", "QUOTE_PREPARE")).toBe(false);
    expect(roleCan("CUSTOMER", "SUPPLIER_MANAGE")).toBe(false);
    expect(roleCan("ADMINISTRATOR", "BUSINESS_CONFIGURATION_MANAGE")).toBe(false);
  });
});
