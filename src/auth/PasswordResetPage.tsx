import { ResetPasswordForm } from "wasp/client/auth";
import { Link } from "react-router";
import { AuthLayout } from "./AuthLayout";

export function PasswordResetPage() {
  return (
    <AuthLayout>
      <h1 className="mb-5 text-2xl font-black text-motolantic-navy">
        Kata sandi baru
      </h1>
      <ResetPasswordForm />
      <Link
        to="/login"
        className="mt-5 inline-block text-sm font-bold text-motolantic-orange underline"
      >
        Kembali ke masuk
      </Link>
    </AuthLayout>
  );
}
