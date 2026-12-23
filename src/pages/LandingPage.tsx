"use client";

import { Settings, ShieldCheck, Wrench } from "lucide-react";
import Footer from "@/components/Footer";
import LogoPrecision from "@/components/LogoPrecision";
import MotionScene from "@/components/MotionScene";

const maintenanceLabels = [
  "SEDANG DALAM PEMELIHARAAN",
  "UNDER MAINTENANCE",
];

export default function MotolanticHomePage() {
  return (
    <MotionScene>
      <div id="top" className="min-h-screen flex flex-col">
        <header
          data-motion="nav"
          className="border-b border-slate-800 bg-motolantic-navy text-white"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
            <a href="#top" aria-label="Motolantic beranda">
              <LogoPrecision variant="light" showTagline />
            </a>
            <div className="flex items-center gap-3">
              <a
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-bold text-white hover:bg-white/10"
              >
                Masuk
              </a>
              <a
                href="/signup"
                className="rounded-lg bg-motolantic-orange px-3 py-2 text-sm font-bold text-white hover:bg-orange-600"
              >
                Buat akun
              </a>
              <div className="hidden items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200 lg:flex">
                <span className="maintenance-status-dot" aria-hidden="true" />
                Pemeliharaan Aktif
              </div>
            </div>
          </div>
        </header>

        <main className="flex-grow">
          <section
            data-motion="hero"
            className="relative isolate overflow-hidden border-b border-slate-800 bg-motolantic-navy px-4 py-16 sm:px-6 sm:py-24"
          >
            <div className="maintenance-grid absolute inset-0 -z-10 opacity-30" />
            <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1fr_0.82fr]">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-motolantic-orange/50 bg-motolantic-orange/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-orange-200">
                  <Wrench className="h-3.5 w-3.5" />
                  Status Sistem
                </div>
                <h1 className="mt-6 text-4xl font-black leading-[1.05] tracking-tight text-white sm:text-6xl">
                  Kami sedang menyempurnakan layanan.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
                  Situs Motolantic sementara dalam pemeliharaan.
                  Kami akan kembali setelah peningkatan sistem selesai.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-4 py-3 text-sm font-semibold text-slate-100">
                    <ShieldCheck className="h-4 w-4 text-motolantic-orange" />
                    Profil perusahaan tetap tersedia
                  </div>
                </div>
              </div>

              <div
                className="maintenance-gear-card relative mx-auto flex aspect-square w-full max-w-[390px] items-center justify-center rounded-full border border-slate-700/80"
                aria-label="Animasi pemeliharaan sistem"
              >
                <div className="maintenance-orbit absolute inset-[9%] rounded-full border border-dashed border-cyan-300/40" />
                <div className="absolute inset-[20%] rounded-full bg-motolantic-navyDark shadow-[0_0_80px_rgba(0,210,255,0.12)]" />
                <Settings
                  aria-hidden="true"
                  className="maintenance-gear relative h-28 w-28 text-motolantic-orange sm:h-36 sm:w-36"
                  strokeWidth={1.35}
                />
                <span className="absolute bottom-[18%] rounded-full border border-slate-600 bg-motolantic-navy px-4 py-2 text-xs font-black tracking-[0.22em] text-white">
                  UNDER
                </span>
              </div>
            </div>
          </section>

          <div className="maintenance-marquee border-b border-motolantic-orange/40 bg-motolantic-orange py-3" aria-label="Status pemeliharaan berulang">
            <div className="maintenance-marquee-track flex w-max">
              {[0, 1].map((copy) => (
                <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <span
                      key={`${copy}-${index}`}
                      className="maintenance-marquee-item flex items-center gap-5 px-5 text-sm font-black tracking-[0.14em] text-white"
                    >
                      {maintenanceLabels[index % maintenanceLabels.length]}
                      <span className="text-motolantic-navy">◆</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <section id="tentang-kami" data-motion="reveal" className="bg-white py-16 sm:py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 max-w-3xl">
                <span className="text-xs font-bold uppercase tracking-widest text-motolantic-orange">
                  Profil Perusahaan
                </span>
                <h2 className="mt-2 text-3xl font-black tracking-tight text-motolantic-navy sm:text-4xl">
                  Motolantic tetap beroperasi sesuai identitas usahanya.
                </h2>
              </div>

              <div className="grid items-start gap-6 lg:grid-cols-12">
                <div className="space-y-5 lg:col-span-7">
                  <p className="text-base leading-7 text-motolantic-steel">
                    Motolantic adalah startup Indonesia yang mengembangkan layanan
                    pencarian dan pengadaan suku cadang otomotif dengan menggabungkan
                    keahlian bengkel dan teknologi digital. Didirikan sebagai gagasan
                    usaha oleh{" "}
                    <strong className="text-motolantic-navy">
                      Tydi Humaini (Ted/Tedy)
                    </strong>
                    , seorang mekanik mobil berpengalaman, Motolantic berfokus
                    membantu bengkel independen dan pemilik kendaraan memahami
                    komponen yang dibutuhkan, menelusuri pilihan sumber global, dan
                    merencanakan pemesanan dengan informasi yang jelas.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      ["Kejelasan Komponen", "Menentukan kebutuhan berdasarkan diagnosis yang terverifikasi."],
                      ["Kejelasan Kecocokan", "Memeriksa nomor part, varian, dan posisi pemasangan."],
                      ["Kejelasan Sumber", "Mencatat pemasok, kondisi barang, dan konfirmasi stok."],
                      ["Kejelasan Transaksi", "Menetapkan rincian biaya dan tindak lanjut pesanan."],
                    ].map(([title, detail]) => (
                      <div
                        key={title}
                        className="rounded-2xl border border-slate-200 bg-motolantic-warmWhite p-5"
                      >
                        <h3 className="text-sm font-extrabold text-motolantic-navy">
                          {title}
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-motolantic-steel">
                          {detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <aside className="rounded-3xl bg-motolantic-navy p-6 text-white lg:col-span-5 sm:p-8">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-motolantic-orange p-3">
                      <Wrench className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                        Penggagas & Pendiri
                      </p>
                      <h3 className="mt-1 text-xl font-black">
                        Tydi Humaini (Ted/Tedy)
                      </h3>
                    </div>
                  </div>
                  <p className="mt-5 text-sm leading-6 text-slate-300">
                    Pengalaman praktis sebagai mekanik mobil menjadi dasar layanan
                    Motolantic: membaca foto part lama, membedakan varian mesin,
                    memeriksa sisi pemasangan, dan menanyakan data tambahan sebelum
                    komponen dinyatakan sesuai.
                  </p>
                  <div className="mt-6 border-t border-slate-700 pt-5">
                    <p className="text-sm leading-6 text-slate-200">
                      <strong className="text-motolantic-orange">Visi:</strong>{" "}
                      Menjadi penghubung tepercaya antara kebutuhan suku cadang
                      otomotif di Indonesia dan sumber pengadaan global.
                    </p>
                  </div>
                </aside>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </MotionScene>
  );
}
