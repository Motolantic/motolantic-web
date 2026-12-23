import { VerifyEmailForm } from "wasp/client/auth";
import { AuthLayout } from "./AuthLayout";

export function EmailVerificationPage() {
  return (
    <AuthLayout>
      <h1 className="mb-5 text-2xl font-black text-motolantic-navy">
        Verifikasi email
      </h1>
      <VerifyEmailForm />
    </AuthLayout>
  );
}
