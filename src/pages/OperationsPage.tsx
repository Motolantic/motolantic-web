import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { logout } from "wasp/client/auth";
import {
  assignTechnician,
  createSupplier,
  createSupplierOffer,
  getAssignableTechnicians,
  getOperationsQueue,
  getSupplierDirectory,
  prepareQuote,
  updateRequestStatus,
  useQuery,
} from "wasp/client/operations";

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Operasi gagal.";
}

export function OperationsPage() {
  const queue = useQuery(getOperationsQueue);
  const technicians = useQuery(getAssignableTechnicians);
  const suppliers = useQuery(getSupplierDirectory);
  const [notice, setNotice] = useState("");

  const run = async (operation: () => Promise<unknown>, success: string) => {
    setNotice("");
    try {
      await operation();
      setNotice(success);
    } catch (actionError) {
      setNotice(message(actionError));
    }
  };

  const submitSupplier = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    await run(
      () =>
        createSupplier({
          name: String(values.get("name") ?? ""),
          country: String(values.get("country") ?? ""),
          website: String(values.get("website") ?? ""),
          contactEmail: String(values.get("contactEmail") ?? ""),
          contactPhone: String(values.get("contactPhone") ?? ""),
          internalNotes: String(values.get("internalNotes") ?? ""),
        }),
      "Supplier dicatat sebagai belum terverifikasi.",
    );
    form.reset();
  };

  const submitAssignment = async (
    event: FormEvent<HTMLFormElement>,
    requestId: string,
  ) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    await run(
      () =>
        assignTechnician({
          requestId,
          technicianId: String(values.get("technicianId") ?? ""),
        }),
      "Teknisi ditugaskan dan perubahan status dicatat.",
    );
  };

  const submitOffer = async (
    event: FormEvent<HTMLFormElement>,
    requestId: string,
  ) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const checkedAt = String(values.get("availabilityCheckedAt") ?? "");
    await run(
      () =>
        createSupplierOffer({
          requestId,
          supplierId: String(values.get("supplierId") ?? ""),
          partReference: String(values.get("partReference") ?? ""),
          condition: String(values.get("condition") ?? "NEW") as "NEW" | "USED" | "EITHER",
          quotedPrice: String(values.get("quotedPrice") ?? ""),
          currency: String(values.get("currency") ?? "IDR"),
          availability: String(values.get("availability") ?? "NOT_CHECKED") as
            | "NOT_CHECKED"
            | "INQUIRY_SENT"
            | "RESPONSE_RECEIVED"
            | "CONFIRMED"
            | "OUT_OF_STOCK"
            | "UNKNOWN"
            | "EXPIRED",
          availabilitySource: String(values.get("availabilitySource") ?? ""),
          availabilityCheckedAt: checkedAt ? new Date(checkedAt).toISOString() : "",
          shippingEstimate: String(values.get("shippingEstimate") ?? ""),
          shippingCurrency: String(values.get("shippingCurrency") ?? ""),
          evidenceReference: String(values.get("evidenceReference") ?? ""),
          internalNotes: String(values.get("internalNotes") ?? ""),
        }),
      "Supplier offer tercatat dengan status dan sumber ketersediaan yang diberikan.",
    );
  };

  const submitQuote = async (
    event: FormEvent<HTMLFormElement>,
    requestId: string,
  ) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const validity = String(values.get("validUntil") ?? "");
    await run(
      () =>
        prepareQuote({
          requestId,
          itemPrice: String(values.get("itemPrice") ?? ""),
          internationalShipping: String(values.get("internationalShipping") ?? ""),
          estimatedImportDuty: String(values.get("estimatedImportDuty") ?? ""),
          domesticDelivery: String(values.get("domesticDelivery") ?? ""),
          validUntil: validity ? new Date(validity).toISOString() : "",
        }),
      "Estimasi quotation dibuat untuk ditinjau owner.",
    );
  };

  const queueError = queue.error ?? technicians.error ?? suppliers.error;
  const isLoading = queue.isLoading || technicians.isLoading || suppliers.isLoading;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-motolantic-orange">
            Ruang operasi
          </p>
          <h1 className="mt-1 text-3xl font-black">Antrean dan sourcing</h1>
        </div>
        <div className="flex gap-4 text-sm font-semibold">
          <Link to="/workspace" className="underline">Akun</Link>
          <button onClick={() => void logout()} type="button">Keluar</button>
        </div>
      </div>
      <p className="mt-3 text-sm text-motolantic-steel">
        Catat hanya respons dan ketersediaan yang benar-benar diberikan sumber.
        Semua quotation disiapkan sebagai estimasi dan dihitung di server.
      </p>
      {notice && <p className="mt-4" role="status">{notice}</p>}
      {isLoading && <p className="mt-6">Memuat ruang operasi...</p>}
      {queueError && <p className="mt-6 text-red-700" role="alert">{message(queueError)}</p>}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-black">Tambah supplier</h2>
        <form onSubmit={submitSupplier} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input className="account-input" name="name" aria-label="Nama supplier" placeholder="Nama supplier" required maxLength={150} />
          <input className="account-input" name="country" aria-label="Negara supplier" placeholder="Negara" required maxLength={80} />
          <input className="account-input" name="website" aria-label="Situs supplier" placeholder="Situs web (opsional)" type="url" />
          <input className="account-input" name="contactEmail" aria-label="Email supplier" placeholder="Email kontak (opsional)" type="email" />
          <input className="account-input" name="contactPhone" aria-label="Telepon supplier" placeholder="Telepon kontak (opsional)" />
          <input className="account-input" name="internalNotes" aria-label="Catatan internal" placeholder="Catatan internal (opsional)" />
          <button className="account-primary-button sm:col-span-2" type="submit">
            Simpan supplier
          </button>
        </form>
        {suppliers.data && (
          <p className="mt-3 text-xs text-motolantic-steel">
            Supplier tercatat: {suppliers.data.map((supplier) =>
              `${supplier.name} (${supplier.verification})`,
            ).join(", ") || "belum ada"}
          </p>
        )}
      </section>

      {queue.data && (
        <ul className="mt-6 space-y-4">
          {queue.data.map((request) => (
            <li
              key={request.id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <p className="text-xs font-bold text-motolantic-steel">
                {request.reference} · {request.status}
              </p>
              <h2 className="mt-1 font-bold">{request.componentDescription}</h2>
              <p className="mt-1 text-sm text-motolantic-steel">
                {request.user.displayName}
                {request.vehicle
                  ? ` · ${request.vehicle.brand} ${request.vehicle.model} ${request.vehicle.productionYear}`
                  : ""}
                {request.partNumber ? ` · ${request.partNumber}` : ""}
              </p>
              {request.status === "SUBMITTED" && (
                <button
                  className="mt-3 rounded-lg bg-motolantic-navy px-4 py-2 text-sm font-bold text-white"
                  onClick={() =>
                    void run(
                      () =>
                        updateRequestStatus({
                          requestId: request.id,
                          newStatus: "UNDER_REVIEW",
                          explanation: "Operations started the review.",
                        }),
                      "Status permintaan diperbarui.",
                    )
                  }
                  type="button"
                >
                  Mulai peninjauan
                </button>
              )}
              {request.status === "UNDER_REVIEW" && technicians.data && (
                <form
                  onSubmit={(event) => void submitAssignment(event, request.id)}
                  className="mt-4 flex flex-wrap items-end gap-3"
                >
                  <label className="min-w-60 text-sm font-semibold">
                    Tugaskan teknisi
                    <select className="account-input mt-1" name="technicianId" required>
                      <option value="">Pilih teknisi aktif</option>
                      {technicians.data.map((technician) => (
                        <option key={technician.id} value={technician.id}>
                          {technician.displayName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="rounded-lg bg-motolantic-navy px-4 py-3 text-sm font-bold text-white" type="submit">
                    Tugaskan
                  </button>
                </form>
              )}
              {["SOURCING", "OFFERS_AVAILABLE"].includes(request.status) && (
                <div className="mt-5 grid gap-5 lg:grid-cols-2">
                  <form
                    onSubmit={(event) => void submitOffer(event, request.id)}
                    className="space-y-3 rounded-xl bg-slate-50 p-4"
                  >
                    <h3 className="font-bold">Catat supplier offer</h3>
                    <select className="account-input" name="supplierId" required defaultValue="">
                      <option value="">Pilih supplier</option>
                      {(suppliers.data ?? []).map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name} · {supplier.verification}
                        </option>
                      ))}
                    </select>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input className="account-input" name="partReference" placeholder="Nomor part" required />
                      <select className="account-input" name="condition">
                        <option value="NEW">Baru</option><option value="USED">Bekas</option><option value="EITHER">Belum dipastikan</option>
                      </select>
                      <input className="account-input" name="quotedPrice" type="number" min={0} step="0.01" placeholder="Harga" required />
                      <input className="account-input" name="currency" defaultValue="IDR" aria-label="Mata uang" required maxLength={3} />
                      <select className="account-input" name="availability">
                        <option value="NOT_CHECKED">Belum diperiksa</option>
                        <option value="INQUIRY_SENT">Inquiry dikirim</option>
                        <option value="RESPONSE_RECEIVED">Respons diterima</option>
                        <option value="CONFIRMED">Dikonfirmasi supplier</option>
                        <option value="OUT_OF_STOCK">Habis</option>
                        <option value="UNKNOWN">Tidak diketahui</option>
                        <option value="EXPIRED">Kedaluwarsa</option>
                      </select>
                      <input className="account-input" name="availabilityCheckedAt" type="datetime-local" aria-label="Waktu konfirmasi" />
                    </div>
                    <input className="account-input" name="availabilitySource" placeholder="Sumber konfirmasi ketersediaan" />
                    <input className="account-input" name="evidenceReference" placeholder="Referensi bukti/source (opsional)" />
                    <button className="account-primary-button" type="submit">Simpan offer</button>
                  </form>

                  <form
                    onSubmit={(event) => void submitQuote(event, request.id)}
                    className="space-y-3 rounded-xl bg-slate-50 p-4"
                  >
                    <h3 className="font-bold">Siapkan estimasi quotation</h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input className="account-input" name="itemPrice" type="number" min={0} step="0.01" placeholder="Harga item (IDR)" required />
                      <input className="account-input" name="internationalShipping" type="number" min={0} step="0.01" placeholder="Pengiriman internasional" required />
                      <input className="account-input" name="estimatedImportDuty" type="number" min={0} step="0.01" placeholder="Estimasi bea/pajak" required />
                      <input className="account-input" name="domesticDelivery" type="number" min={0} step="0.01" placeholder="Pengiriman domestik" required />
                    </div>
                    <label className="block text-sm font-semibold">
                      Berlaku sampai
                      <input className="account-input mt-1" name="validUntil" type="datetime-local" required />
                    </label>
                    <p className="text-xs text-motolantic-steel">
                      Total dihitung server dari konfigurasi owner. Estimasi ini
                      tidak memproses pembayaran atau pengadaan.
                    </p>
                    <button className="account-primary-button" type="submit">
                      Hitung dan kirim untuk tinjauan
                    </button>
                  </form>
                </div>
              )}
            </li>
          ))}
          {queue.data.length === 0 && (
            <li className="rounded-xl bg-white p-5 text-motolantic-steel">
              Belum ada permintaan.
            </li>
          )}
        </ul>
      )}
    </main>
  );
}
