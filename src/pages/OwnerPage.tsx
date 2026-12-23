import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { logout } from "wasp/client/auth";
import {
  getOwnerOverview,
  publishQuote,
  updateBusinessConfiguration,
  useQuery,
} from "wasp/client/operations";

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Operasi gagal.";
}

export function OwnerPage() {
  const { data, isLoading, error } = useQuery(getOwnerOverview);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");

  const approveQuote = async (quoteId: string) => {
    setNotice("");
    setProblem("");
    try {
      await publishQuote({ quoteId });
      setNotice("Quotation dibagikan ke akun pelanggan.");
    } catch (approveError) {
      setProblem(message(approveError));
    }
  };

  const saveConfiguration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setNotice("");
    setProblem("");
    try {
      await updateBusinessConfiguration({
        exchangeRateIdrPerUsd: Number(values.get("exchangeRate")),
        serviceFeeUsdCents: Math.round(Number(values.get("serviceFeeUsd")) * 100),
      });
      setNotice("Versi konfigurasi bisnis baru tersimpan.");
    } catch (saveError) {
      setProblem(message(saveError));
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-motolantic-orange">
            Ruang pemilik
          </p>
          <h1 className="mt-1 text-3xl font-black">Ringkasan operasional</h1>
        </div>
        <div className="flex gap-4 text-sm font-semibold">
          <Link to="/workspace" className="underline">Akun</Link>
          <button onClick={() => void logout()} type="button">Keluar</button>
        </div>
      </div>
      {isLoading && <p className="mt-6">Memuat ringkasan...</p>}
      {error && <p className="mt-6 text-red-700" role="alert">{message(error)}</p>}
      {data && (
        <>
          <section className="mt-6 grid gap-3 sm:grid-cols-2">
            {data.requestsByStatus.map(({ status, count }) => (
              <article key={status} className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-sm text-motolantic-steel">{status}</p>
                <p className="mt-1 text-2xl font-black">{count}</p>
              </article>
            ))}
            <article className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm text-motolantic-steel">Quotation awaiting review</p>
              <p className="mt-1 text-2xl font-black">{data.quotesAwaitingReview}</p>
            </article>
          </section>
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Konfigurasi biaya dan kurs</h2>
            <p className="mt-1 text-sm text-motolantic-steel">
              Nilai yang disimpan menjadi versi baru dan dikunci pada quotation
              berikutnya. Tidak ada kurs demonstrasi yang digunakan otomatis.
            </p>
            <form onSubmit={saveConfiguration} className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-semibold">
                IDR per USD
                <input
                  className="account-input mt-1"
                  name="exchangeRate"
                  type="number"
                  min={1}
                  max={1000000}
                  required
                />
              </label>
              <label className="text-sm font-semibold">
                Biaya layanan (USD)
                <input
                  className="account-input mt-1"
                  name="serviceFeeUsd"
                  type="number"
                  min={0}
                  max={1000000}
                  step="0.01"
                  required
                />
              </label>
              <button className="account-primary-button self-end" type="submit">
                Simpan versi
              </button>
            </form>
            {notice && <p className="mt-3 text-green-700" role="status">{notice}</p>}
            {problem && <p className="mt-3 text-red-700" role="alert">{problem}</p>}
          </section>
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Quotation menunggu persetujuan</h2>
            <ul className="mt-3 space-y-3">
              {data.quotesForReview.map((quote) => (
                <li
                  key={quote.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <p className="text-xs font-bold text-motolantic-steel">
                      {quote.reference} · {quote.request.reference}
                    </p>
                    <p className="mt-1 font-semibold">
                      {quote.request.componentDescription}
                    </p>
                    <p className="mt-1 text-sm text-motolantic-steel">
                      Estimasi {quote.currency} {String(quote.total)} · revisi {quote.revision}
                    </p>
                  </div>
                  <button
                    className="rounded-lg bg-motolantic-navy px-4 py-2 text-sm font-bold text-white"
                    onClick={() => void approveQuote(quote.id)}
                    type="button"
                  >
                    Bagikan ke akun pelanggan
                  </button>
                </li>
              ))}
              {data.quotesForReview.length === 0 && (
                <li className="text-sm text-motolantic-steel">
                  Tidak ada quotation yang menunggu persetujuan.
                </li>
              )}
            </ul>
          </section>
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Aktivitas audit terbaru</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {data.recentAuditEvents.map((event) => (
                <li key={event.id} className="py-3 text-sm">
                  <strong>{event.action}</strong> · {event.outcome} · {event.targetType}
                  <span className="ml-2 text-motolantic-steel">
                    {event.actorRole ?? "ANONYMOUS"} · {event.createdAt.toLocaleString("id-ID")}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </main>
  );
}
