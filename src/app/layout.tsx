import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Under Maintenance | Motolantic",
  description:
    "Motolantic sedang dalam pemeliharaan. Profil perusahaan dan identitas usaha tetap tersedia.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen flex flex-col bg-motolantic-warmWhite text-motolantic-navy antialiased">
        {children}
      </body>
    </html>
  );
}
