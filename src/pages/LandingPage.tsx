"use client";

import { useState } from "react";
import type { UserRole } from "@/types/motolantic";
import { PRIORITY_CATEGORIES, PRIORITY_VEHICLES } from "@/data/motolantic-data";
import HeroSearch from "@/components/HeroSearch";
import OrderLabPrototype from "@/components/OrderLabPrototype";
import RoleWorkspace from "@/components/RoleWorkspace";
import Footer from "@/components/Footer";
import LogoPrecision from "@/components/LogoPrecision";
import MotionScene from "@/components/MotionScene";
import { CarFront, Layers, ShieldCheck, Wrench } from "lucide-react";

export default function MotolanticHomePage() {
  const [activeRole, setActiveRole] = useState<UserRole>("pelanggan");
  const [customRequestNote, setCustomRequestNote] = useState<string | null>(
    null,
  );

  const handleTriggerOrderLab = (summary: string) => {
    setCustomRequestNote(summary);
    document.getElementById("simulasi-order")?.scrollIntoView({
      behavior: "smooth",
    });
  };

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
            </div>
          </div>
          <nav className="mx-auto hidden max-w-7xl gap-6 px-4 pb-3 text-xs font-semibold text-slate-300 sm:flex sm:px-6 lg:px-8">
            <a href="#cari-sparepart" className="hover:text-white">
              Cari Sparepart
            </a>
            <a href="#simulasi-order" className="hover:text-white">
              Simulasi Order
            </a>
            <a href="#fokus-kendaraan" className="hover:text-white">
              Fokus Kendaraan
            </a>
            <a href="#portal-peran" className="hover:text-white">
              Portal Peran
            </a>
            <a href="#tentang-kami" className="hover:text-white">
              Tentang Kami
            </a>
          </nav>
        </header>

        <main className="flex-grow">
          <HeroSearch onTriggerOrderLab={handleTriggerOrderLab} />
          <OrderLabPrototype customRequestNote={customRequestNote} />

          <section
            id="fokus-kendaraan"
            data-motion="reveal"
            className="border-b border-slate-200 bg-motolantic-warmWhite py-16"
          >
            <div className="mx-auto max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
              <div className="max-w-3xl">
                <span className="text-xs font-bold uppercase tracking-widest text-motolantic-orange">
                  Disiplin Ruang Lingkup Awal
                </span>
                <h2 className="mt-1 text-2xl font-extrabold text-motolantic-navy sm:text-3xl">
                  Kelompok Produk Prioritas & Fokus Kendaraan
                </h2>
                <p className="mt-1 text-sm text-motolantic-steel">
                  Motolantic memulai dari kebutuhan nyata bengkel independen dan
                  pemilik mobil tanpa membuka seluruh kategori sekaligus atau
                  menyimpan stok spekulatif.
                </p>
              </div>
              <div data-motion="stagger" className="grid gap-5 md:grid-cols-3">
                {PRIORITY_CATEGORIES.map((category) => (
                  <article
                    key={category.title}
                    data-motion-item
                    className="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-motolantic-navy text-motolantic-orange">
                      <Layers className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-extrabold text-motolantic-navy">
                      {category.title}
                    </h3>
                    <p className="text-xs font-semibold text-motolantic-orange">
                      Contoh: {category.examples}
                    </p>
                    <p className="text-xs leading-relaxed text-motolantic-steel">
                      {category.verificationFocus}
                    </p>
                  </article>
                ))}
              </div>
              <div data-motion="stagger" className="grid gap-5 md:grid-cols-3">
                {PRIORITY_VEHICLES.map((vehicle) => (
                  <article
                    key={vehicle.brand}
                    data-motion-item
                    className="space-y-3 rounded-2xl bg-motolantic-navy p-6 text-white"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-extrabold">
                        {vehicle.brand}
                      </span>
                      <CarFront className="h-5 w-5 text-cyan-400" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {vehicle.models.map((model) => (
                        <span
                          key={model}
                          className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-100"
                        >
                          {model}
                        </span>
                      ))}
                    </div>
                    {vehicle.evNotice && (
                      <p className="rounded-lg border border-amber-500/30 bg-amber-950/60 p-2.5 text-[11px] leading-relaxed text-amber-200">
                        {vehicle.evNotice}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>

          <RoleWorkspace activeRole={activeRole} onSelectRole={setActiveRole} />

          <section
            id="tentang-kami"
            data-motion="reveal"
            className="bg-white py-16 sm:py-20"
          >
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
                    Motolantic adalah startup Indonesia yang mengembangkan
                    layanan pencarian dan pengadaan suku cadang otomotif dengan
                    menggabungkan keahlian bengkel dan teknologi digital.
                    Didirikan sebagai gagasan usaha oleh{" "}
                    <strong className="text-motolantic-navy">
                      Tydi Humaini (Ted/Tedy)
                    </strong>
                    , seorang mekanik mobil berpengalaman, Motolantic berfokus
                    membantu bengkel independen dan pemilik kendaraan memahami
                    komponen yang dibutuhkan, menelusuri pilihan sumber global,
                    dan merencanakan pemesanan dengan informasi yang jelas.
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      [
                        "Kejelasan Komponen",
                        "Menentukan kebutuhan berdasarkan diagnosis yang terverifikasi.",
                      ],
                      [
                        "Kejelasan Kecocokan",
                        "Memeriksa nomor part, varian, dan posisi pemasangan.",
                      ],
                      [
                        "Kejelasan Sumber",
                        "Mencatat pemasok, kondisi barang, dan konfirmasi stok.",
                      ],
                      [
                        "Kejelasan Transaksi",
                        "Menetapkan rincian biaya dan tindak lanjut pesanan.",
                      ],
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
                    Pengalaman praktis sebagai mekanik mobil menjadi dasar
                    layanan Motolantic: membaca foto part lama, membedakan
                    varian mesin, memeriksa sisi pemasangan, dan menanyakan data
                    tambahan sebelum komponen dinyatakan sesuai.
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
