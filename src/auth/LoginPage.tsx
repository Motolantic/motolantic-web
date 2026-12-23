import { LoginForm } from "wasp/client/auth";
import { Link } from "react-router";
import { AuthLayout } from "./AuthLayout";

export function LoginPage() {
  return (
    <AuthLayout>
      <h1 className="mb-5 text-2xl font-black text-motolantic-navy">Masuk</h1>
      <LoginForm />
      <p className="mt-5 text-sm text-motolantic-steel">
        Belum memiliki akun?{" "}
        <Link to="/signup" className="font-bold text-motolantic-orange underline">
          Daftar
        </Link>
      </p>
      <p className="mt-3 text-sm text-motolantic-steel">
        <Link
          to="/request-password-reset"
          className="font-bold text-motolantic-orange underline"
        >
          Lupa kata sandi?
        </Link>
      </p>
    </AuthLayout>
  );
}
