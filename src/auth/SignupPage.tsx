import { SignupForm } from "wasp/client/auth";
import { Link } from "react-router";
import { AuthLayout } from "./AuthLayout";

export function SignupPage() {
  return (
    <AuthLayout>
      <h1 className="mb-5 text-2xl font-black text-motolantic-navy">
        Buat akun Motolantic
      </h1>
      <SignupForm
        additionalFields={[
          {
            name: "displayName",
            type: "input",
            label: "Nama lengkap",
            validations: {
              required: "Nama lengkap wajib diisi.",
              minLength: {
                value: 2,
                message: "Nama harus terdiri dari minimal 2 karakter.",
              },
            },
          },
        ]}
      />
      <p className="mt-5 text-sm text-motolantic-steel">
        Sudah memiliki akun?{" "}
        <Link to="/login" className="font-bold text-motolantic-orange underline">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
}
