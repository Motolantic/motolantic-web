import { useState } from "react";
import { Link } from "react-router";
import { logout } from "wasp/client/auth";
import { getTechnicianQueue, submitFitmentReview, useQuery } from "wasp/client/operations";

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Operasi gagal.";
}

export function TechnicianPage() {
  const { data, isLoading, error } = useQuery(getTechnicianQueue);
  const [notice, setNotice] = useState("");

  const submitReview = async (
    requestId: string,
    form: HTMLFormElement,
  ) => {
    const values = new FormData(form);
    setNotice("");
    try {
      await submitFitmentReview({
        requestId,
        status: String(values.get("status")) as
          | "CONFIRMED_BY_EVIDENCE"
          | "POTENTIAL_MATCH"
          | "UNABLE_TO_DETERMINE",
        evidenceSummary: String(values.get("evidenceSummary") ?? ""),
        technicalNotes: String(values.get("technicalNotes") ?? ""),
      });
      setNotice("Penilaian teknis tersimpan dalam riwayat.");
      form.reset();
    } catch (actionError) {
      setNotice(message(actionError));
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-motolantic-orange">
            Ruang teknisi
          </p>
          <h1 className="mt-1 text-3xl font-black">Verifikasi yang ditugaskan</h1>
        </div>
        <div className="flex gap-4 text-sm font-semibold">
          <Link to="/workspace" className="underline">Akun</Link>
          <button onClick={() => void logout()} type="button">Keluar</button>
        </div>
      </div>
      <p className="mt-3 max-w-3xl text-sm leading-6 text-motolantic-steel">
        Hasil hanya menggunakan tiga status epistemik Motolantic. Konfirmasi
        berdasarkan bukti memerlukan ringkasan bukti yang tercatat; kemiripan
        visual saja tidak cukup.
      </p>
      {notice && <p className="mt-4" role="status">{notice}</p>}
      {isLoading && <p className="mt-6">Memuat tugas...</p>}
      {error && <p className="mt-6 text-red-700" role="alert">{message(error)}</p>}
      {data && (
        <ul className="mt-6 space-y-5">
          {data.map((request) => (
            <li key={request.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold text-motolantic-steel">
                {request.reference} · {request.status}
              </p>
              <h2 className="mt-1 text-lg font-bold">{request.componentDescription}</h2>
              <p className="mt-1 text-sm text-motolantic-steel">
                {request.user.displayName}
                {request.vehicle
                  ? ` · ${request.vehicle.brand} ${request.vehicle.model} ${request.vehicle.productionYear}`
                  : ""}
                {request.partNumber ? ` · ${request.partNumber}` : ""}
              </p>
              {request.attachments.length > 0 && (
                <p className="mt-3 text-sm">
                  Bukti terlampir: {request.attachments.map((file) => file.originalName).join(", ")}
                  {" "}(metadata saja; penyimpanan privat belum dikonfigurasi)
                </p>
              )}
              <form
                className="mt-4 grid gap-3 sm:grid-cols-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitReview(request.id, event.currentTarget);
                }}
              >
                <label className="text-sm font-semibold">
                  Status kecocokan
                  <select className="account-input mt-1" name="status">
                    <option value="POTENTIAL_MATCH">
                      Indikasi cocok tetapi perlu verifikasi tambahan
                    </option>
                    <option value="CONFIRMED_BY_EVIDENCE">
                      Terkonfirmasi berdasarkan bukti
                    </option>
                    <option value="UNABLE_TO_DETERMINE">Belum dapat dipastikan</option>
                  </select>
                </label>
                <label className="text-sm font-semibold sm:row-span-2">
                  Ringkasan bukti
                  <textarea
                    className="account-input mt-1"
                    name="evidenceSummary"
                    rows={4}
                    required
                    minLength={10}
                    maxLength={3000}
                  />
                </label>
                <label className="text-sm font-semibold">
                  Catatan teknis (internal)
                  <textarea
                    className="account-input mt-1"
                    name="technicalNotes"
                    rows={3}
                    maxLength={3000}
                  />
                </label>
                <button
                  className="account-primary-button sm:col-span-2"
                  type="submit"
                  disabled={request.status !== "TECHNICAL_VERIFICATION"}
                >
                  Simpan penilaian
                </button>
                <ol className="sm:col-span-2">
                  {request.fitmentReviews.map((review) => (
                    <li key={review.id} className="mt-2 text-sm">
                      Revisi {review.revision}: {review.status} — {review.evidenceSummary}
                    </li>
                  ))}
                </ol>
              </form>
            </li>
          ))}
          {data.length === 0 && (
            <li className="rounded-xl bg-white p-5 text-motolantic-steel">
              Belum ada tugas verifikasi.
            </li>
          )}
        </ul>
      )}
    </main>
  );
}
