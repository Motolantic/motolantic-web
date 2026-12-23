import { ForgotPasswordForm } from "wasp/client/auth";
import { AuthLayout } from "./AuthLayout";

export function RequestPasswordResetPage() {
  return (
    <AuthLayout>
      <h1 className="mb-5 text-2xl font-black text-motolantic-navy">
        Atur ulang kata sandi
      </h1>
      <ForgotPasswordForm />
    </AuthLayout>
  );
}
