import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { logout } from "wasp/client/auth";
import {
  acceptOrDeclineQuote,
  changeOwnPassword,
  createPartRequest,
  createVehicle,
  getMyWorkspace,
  updateCustomerProfile,
  useQuery,
} from "wasp/client/operations";

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Silakan coba lagi.";
}

export function WorkspacePage() {
  const { data, isLoading, error } = useQuery(getMyWorkspace);
  const [notice, setNotice] = useState("");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);

  if (isLoading) {
    return <p className="p-8 text-center">Memuat akun...</p>;
  }
  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <p role="alert" className="text-red-700">
          {error ? errorMessage(error) : "Data akun tidak tersedia."}
        </p>
        <Link to="/" className="mt-4 inline-block underline">
          Kembali ke beranda
        </Link>
      </div>
    );
  }

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setProblem("");
    setNotice("");
    try {
      await updateCustomerProfile({
        displayName: String(values.get("displayName") ?? ""),
        contactEmail: String(values.get("contactEmail") ?? ""),
        phone: String(values.get("phone") ?? ""),
        contactPreference: String(values.get("contactPreference") ?? "EMAIL"),
      });
      setNotice("Profil tersimpan.");
    } catch (submitError) {
      setProblem(errorMessage(submitError));
    } finally {
      setSaving(false);
    }
  };

  const submitPasswordChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setProblem("");
    setNotice("");
    try {
      await changeOwnPassword({
        currentPassword: String(values.get("currentPassword") ?? ""),
        newPassword: String(values.get("newPassword") ?? ""),
      });
      form.reset();
      setNotice("Kata sandi berhasil diubah.");
    } catch (submitError) {
      setProblem(errorMessage(submitError));
    } finally {
      setSaving(false);
    }
  };

  const submitVehicle = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setProblem("");
    setNotice("");
    try {
      await createVehicle({
        brand: String(values.get("brand") ?? ""),
        model: String(values.get("model") ?? ""),
        productionYear: Number(values.get("productionYear")),
        engineVariant: String(values.get("engineVariant") ?? ""),
        transmissionVariant: String(values.get("transmissionVariant") ?? ""),
        vin: String(values.get("vin") ?? ""),
      });
      form.reset();
      setNotice("Kendaraan tersimpan.");
    } catch (submitError) {
      setProblem(errorMessage(submitError));
    } finally {
      setSaving(false);
    }
  };

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setProblem("");
    setNotice("");
    try {
      await createPartRequest({
        searchMethod: String(values.get("searchMethod")) as
          | "PART_NUMBER"
          | "VEHICLE_DATA",
        partNumber: String(values.get("partNumber") ?? ""),
        componentDescription: String(values.get("componentDescription") ?? ""),
        vehicleId: String(values.get("vehicleId") ?? ""),
        requestedCondition: String(values.get("requestedCondition") ?? "EITHER") as
          | "NEW"
          | "USED"
          | "EITHER",
        installationPosition: String(values.get("installationPosition") ?? ""),
        customerNotes: String(values.get("customerNotes") ?? ""),
      });
      form.reset();
      setNotice("Permintaan tersimpan dan menunggu peninjauan.");
    } catch (submitError) {
      setProblem(errorMessage(submitError));
    } finally {
      setSaving(false);
    }
  };

  const respondToQuote = async (
    quoteId: string,
    response: "ACCEPTED" | "DECLINED",
  ) => {
    setNotice("");
    setProblem("");
    try {
      await acceptOrDeclineQuote({ quoteId, response });
      setNotice(
        response === "ACCEPTED"
          ? "Penerimaan dicatat. Pembayaran dan pengadaan belum diproses pada fase ini."
          : "Penolakan quotation dicatat.",
      );
    } catch (actionError) {
      setProblem(errorMessage(actionError));
    }
  };

  return (
    <div className="min-h-screen">
      <header className="bg-motolantic-navy text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-300">
              Ruang pelanggan
            </p>
            <h1 className="mt-1 text-xl font-black">{data.user.displayName}</h1>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-lg border border-white/30 px-4 py-2 text-sm font-bold hover:bg-white/10"
          >
            Keluar
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:px-8">
        <div className="space-y-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Profil akun</h2>
            <form onSubmit={submitProfile} className="mt-4 space-y-3">
              <label className="block text-sm font-semibold">
                Nama
                <input
                  className="account-input mt-1"
                  name="displayName"
                  defaultValue={data.user.displayName}
                  required
                  minLength={2}
                  maxLength={100}
                />
              </label>
              <label className="block text-sm font-semibold">
                Email kontak (opsional)
                <input
                  className="account-input mt-1"
                  name="contactEmail"
                  type="email"
                  defaultValue={data.profile?.contactEmail ?? ""}
                  maxLength={254}
                />
              </label>
              <label className="block text-sm font-semibold">
                Nomor telepon (opsional)
                <input
                  className="account-input mt-1"
                  name="phone"
                  type="tel"
                  defaultValue={data.profile?.phone ?? ""}
                  maxLength={40}
                />
              </label>
              <label className="block text-sm font-semibold">
                Preferensi kontak
                <select
                  className="account-input mt-1"
                  name="contactPreference"
                  defaultValue={data.profile?.contactPreference ?? "EMAIL"}
                >
                  <option value="EMAIL">Email</option>
                  <option value="PHONE">Telepon</option>
                </select>
              </label>
              <button className="account-primary-button" disabled={saving} type="submit">
                Simpan profil
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Ubah kata sandi</h2>
            <form onSubmit={submitPasswordChange} className="mt-4 space-y-3">
              <label className="block text-sm font-semibold">
                Kata sandi saat ini
                <input
                  className="account-input mt-1"
                  name="currentPassword"
                  type="password"
                  required
                  autoComplete="current-password"
                />
              </label>
              <label className="block text-sm font-semibold">
                Kata sandi baru
                <input
                  className="account-input mt-1"
                  name="newPassword"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                />
              </label>
              <button className="account-primary-button" disabled={saving} type="submit">
                Ubah kata sandi
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Kendaraan saya</h2>
            <form onSubmit={submitVehicle} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Merek
                <select className="account-input mt-1" name="brand" required>
                  <option value="">Pilih merek</option>
                  <option value="Toyota">Toyota</option>
                  <option value="Mitsubishi">Mitsubishi</option>
                  <option value="BYD">BYD</option>
                </select>
              </label>
              <label className="text-sm font-semibold">
                Model
                <input className="account-input mt-1" name="model" required maxLength={100} />
              </label>
              <label className="text-sm font-semibold">
                Tahun produksi
                <input
                  className="account-input mt-1"
                  name="productionYear"
                  type="number"
                  min={1950}
                  max={new Date().getFullYear() + 1}
                  required
                />
              </label>
              <label className="text-sm font-semibold">
                Varian mesin (opsional)
                <input className="account-input mt-1" name="engineVariant" maxLength={80} />
              </label>
              <label className="text-sm font-semibold">
                Transmisi / trim (opsional)
                <input
                  className="account-input mt-1"
                  name="transmissionVariant"
                  maxLength={80}
                />
              </label>
              <label className="text-sm font-semibold">
                VIN (opsional)
                <input className="account-input mt-1" name="vin" maxLength={17} />
              </label>
              <button
                className="account-primary-button sm:col-span-2"
                disabled={saving}
                type="submit"
              >
                Simpan kendaraan
              </button>
            </form>
            <ul className="mt-5 divide-y divide-slate-100">
              {data.vehicles.map((vehicle) => (
                <li key={vehicle.id} className="py-3 text-sm">
                  <strong>{vehicle.brand} {vehicle.model}</strong>
                  <span className="ml-2 text-motolantic-steel">
                    {vehicle.productionYear}
                    {vehicle.engineVariant ? ` · ${vehicle.engineVariant}` : ""}
                  </span>
                </li>
              ))}
              {data.vehicles.length === 0 && (
                <li className="py-3 text-sm text-motolantic-steel">
                  Belum ada kendaraan tersimpan.
                </li>
              )}
            </ul>
          </section>
        </div>

        <div className="space-y-8">
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Ajukan kebutuhan komponen</h2>
            <p className="mt-1 text-sm leading-6 text-motolantic-steel">
              Pencocokan belum dinyatakan terkonfirmasi sampai teknisi mencatat
              bukti yang mendukungnya. Unggahan foto privat belum tersedia.
            </p>
            <form onSubmit={submitRequest} className="mt-4 space-y-3">
              <label className="block text-sm font-semibold">
                Cara memulai
                <select className="account-input mt-1" name="searchMethod">
                  <option value="PART_NUMBER">Nomor part</option>
                  <option value="VEHICLE_DATA">Data kendaraan</option>
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Nomor part (jika diketahui)
                <input className="account-input mt-1" name="partNumber" maxLength={120} />
              </label>
              <label className="block text-sm font-semibold">
                Kendaraan (untuk metode data kendaraan)
                <select className="account-input mt-1" name="vehicleId" defaultValue="">
                  <option value="">Pilih kendaraan tersimpan</option>
                  {data.vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.brand} {vehicle.model} ({vehicle.productionYear})
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-sm font-semibold">
                Komponen yang dibutuhkan
                <input
                  className="account-input mt-1"
                  name="componentDescription"
                  required
                  maxLength={500}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Kondisi komponen
                  <select className="account-input mt-1" name="requestedCondition">
                    <option value="EITHER">Baru atau bekas</option>
                    <option value="NEW">Baru</option>
                    <option value="USED">Bekas</option>
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Posisi pemasangan
                  <input className="account-input mt-1" name="installationPosition" />
                </label>
              </div>
              <label className="block text-sm font-semibold">
                Catatan tambahan
                <textarea className="account-input mt-1" name="customerNotes" rows={3} />
              </label>
              <button className="account-primary-button" disabled={saving} type="submit">
                Simpan permintaan
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Riwayat permintaan</h2>
            <ul className="mt-4 space-y-4">
              {data.requests.map((request) => (
                <li key={request.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-motolantic-steel">
                        {request.reference}
                      </p>
                      <h3 className="mt-1 font-bold">{request.componentDescription}</h3>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">
                      {request.status}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-motolantic-steel">
                    {request.partNumber ? `Part: ${request.partNumber}` : ""}
                    {request.vehicle
                      ? ` · ${request.vehicle.brand} ${request.vehicle.model} ${request.vehicle.productionYear}`
                      : ""}
                  </p>
                  <ol className="mt-3 space-y-2 border-l-2 border-orange-200 pl-3">
                    {request.statusEvents.map((event) => (
                      <li key={`${event.newStatus}-${event.createdAt.toISOString()}`} className="text-xs">
                        <strong>{event.newStatus}</strong>
                        {event.explanation ? ` — ${event.explanation}` : ""}
                      </li>
                    ))}
                  </ol>
                </li>
              ))}
              {data.requests.length === 0 && (
                <li className="text-sm text-motolantic-steel">
                  Belum ada permintaan tersimpan.
                </li>
              )}
            </ul>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-black">Quotation</h2>
            <ul className="mt-4 space-y-4">
              {data.requests.flatMap((request) =>
                request.quotes.map((quote) => {
                  const isAvailable = quote.status === "SENT";
                  const isExpired = new Date(quote.validUntil).getTime() <= Date.now();
                  return (
                    <li key={quote.id} className="rounded-xl border border-slate-200 p-4">
                      <p className="text-xs font-bold text-motolantic-steel">
                        {quote.reference} · {quote.status} · revisi {quote.revision}
                      </p>
                      <h3 className="mt-1 font-bold">{request.componentDescription}</h3>
                      <p className="mt-2 text-sm">
                        Total:{" "}
                        <strong>
                          {new Intl.NumberFormat("id-ID", {
                            style: "currency",
                            currency: quote.currency,
                          }).format(Number(quote.total))}
                        </strong>
                      </p>
                      <dl className="mt-2 grid grid-cols-2 gap-1 text-xs text-motolantic-steel">
                        <dt>Item</dt><dd>{String(quote.itemPrice)}</dd>
                        <dt>Pengiriman internasional</dt><dd>{String(quote.internationalShipping)}</dd>
                        <dt>Bea/pajak estimasi</dt><dd>{String(quote.estimatedImportDuty)}</dd>
                        <dt>Pengiriman domestik</dt><dd>{String(quote.domesticDelivery)}</dd>
                        <dt>Biaya layanan</dt><dd>{String(quote.serviceFee)}</dd>
                      </dl>
                      <p className="mt-2 text-xs text-amber-800">
                        Estimasi, bukan biaya final. Kurs {quote.exchangeRateIdrPerUsd}
                        {" "}IDR/USD · konfigurasi v{quote.businessConfigurationVersion}.
                        Berlaku sampai {new Date(quote.validUntil).toLocaleDateString("id-ID")}.
                      </p>
                      {isAvailable && !isExpired && (
                        <div className="mt-3 flex gap-2">
                          <button
                            className="rounded-lg bg-motolantic-navy px-3 py-2 text-xs font-bold text-white"
                            onClick={() => void respondToQuote(quote.id, "ACCEPTED")}
                            type="button"
                          >
                            Terima
                          </button>
                          <button
                            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold"
                            onClick={() => void respondToQuote(quote.id, "DECLINED")}
                            type="button"
                          >
                            Tolak
                          </button>
                        </div>
                      )}
                    </li>
                  );
                }),
              )}
              {data.requests.every((request) => request.quotes.length === 0) && (
                <li className="text-sm text-motolantic-steel">
                  Belum ada quotation yang dibagikan ke akun ini.
                </li>
              )}
            </ul>
          </section>
        </div>

        {(notice || problem) && (
          <p
            className={`lg:col-span-2 ${problem ? "text-red-700" : "text-green-700"}`}
            role={problem ? "alert" : "status"}
          >
            {problem || notice}
          </p>
        )}
      </main>
    </div>
  );
}
