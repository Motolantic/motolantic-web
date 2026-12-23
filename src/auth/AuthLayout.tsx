import type { ReactNode } from "react";
import { Link } from "react-router";
import LogoPrecision from "@/components/LogoPrecision";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-motolantic-navy px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl sm:p-9">
        <Link to="/" className="inline-block" aria-label="Kembali ke beranda">
          <LogoPrecision variant="dark" showTagline />
        </Link>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
