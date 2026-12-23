import { HttpError } from "wasp/server";
import {
  type OnAfterEmailVerifiedHook,
  type OnAfterLoginHook,
  type OnAfterSignupHook,
  type OnBeforeLoginHook,
} from "wasp/server/auth";

export const onBeforeLogin: OnBeforeLoginHook = async ({ prisma, user }) => {
  if (user.status !== "ACTIVE") {
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        actorRole: user.role,
        action: "AUTH_LOGIN_DENIED_INACTIVE_ACCOUNT",
        targetType: "User",
        targetId: user.id,
        outcome: "DENIED",
      },
    });
    throw new HttpError(403, "This account is not active.");
  }
};

export const onAfterSignup: OnAfterSignupHook = async ({
  prisma,
  providerId,
  user,
}) => {
  const email = providerId.providerUserId.trim().toLowerCase();
  await prisma.customerProfile.create({
    data: {
      userId: user.id,
      contactEmail: email,
    },
  });
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      actorRole: "CUSTOMER",
      action: "AUTH_SIGNUP",
      targetType: "User",
      targetId: user.id,
      outcome: "ALLOWED",
    },
  });
};

export const onAfterEmailVerified: OnAfterEmailVerifiedHook = async ({
  prisma,
  user,
  email,
}) => {
  const bootstrapOwnerEmail = process.env.MOTOLANTIC_INITIAL_OWNER_EMAIL
    ?.trim()
    .toLowerCase();
  let promotedToOwner = false;

  if (bootstrapOwnerEmail && email.trim().toLowerCase() === bootstrapOwnerEmail) {
    await prisma.$transaction(async (transaction) => {
      const existingOwner = await transaction.user.findFirst({
        where: { role: "OWNER" },
        select: { id: true },
      });
      if (!existingOwner) {
        await transaction.user.update({
          where: { id: user.id },
          data: { role: "OWNER" },
        });
        await transaction.auditLog.create({
          data: {
            actorId: user.id,
            actorRole: "OWNER",
            action: "INITIAL_OWNER_BOOTSTRAPPED",
            targetType: "User",
            targetId: user.id,
            outcome: "ALLOWED",
          },
        });
        promotedToOwner = true;
      }
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      actorRole: promotedToOwner ? "OWNER" : user.role,
      action: "AUTH_EMAIL_VERIFIED",
      targetType: "User",
      targetId: user.id,
      outcome: "ALLOWED",
    },
  });
};

export const onAfterLogin: OnAfterLoginHook = async ({ prisma, user }) => {
  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      actorRole: user.role,
      action: "AUTH_LOGIN",
      targetType: "User",
      targetId: user.id,
      outcome: "ALLOWED",
    },
  });
};
