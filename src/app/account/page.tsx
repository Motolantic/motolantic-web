"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import {
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
  Wrench,
} from "lucide-react";
import LogoPrecision from "@/components/LogoPrecision";
import { getSupabaseClient } from "@/lib/supabase";

type AccountMode = "sign_in" | "sign_up" | "forgot_password" | "update_password";

export default function AccountPage() {
  const supabase = getSupabaseClient();
  const [session, setSession] = useState<Session | null>(null);
  const [mode, setMode] = useState<AccountMode>("sign_in");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);

  useEffect(() => {
    if (!supabase) {
      return;
    }

    const queryMode = new URLSearchParams(window.location.search).get("mode");
    if (queryMode === "update-password") {
      setMode("update_password");
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "PASSWORD_RECOVERY") {
        setMode("update_password");
      }
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (error) {
          setMessage(error.message);
          setMessageIsError(true);
          return;
        }
        setSession(data.session);
      })
      .catch((error: unknown) => {
        setMessage(
          error instanceof Error ? error.message : "Sesi akun tidak dapat dimuat."
        );
        setMessageIsError(true);
      });

    return () => subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (session?.user) {
      setFullName(session.user.user_metadata?.full_name ?? "");
      setPhone(session.user.user_metadata?.phone ?? "");
      setEmail(session.user.email ?? "");
    }
  }, [session]);

  const showMessage = (text: string, isError = false) => {
    setMessage(text);
    setMessageIsError(isError);
  };

  const signInWithGoogle = async () => {
    if (!supabase) return;

    setBusy(true);
    showMessage("");
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/account/`,
        },
      });
      if (error) throw error;
    } catch (error) {
      showMessage(
        error instanceof Error
          ? error.message
          : "Tidak dapat masuk dengan Google. Silakan coba lagi.",
        true
      );
      setBusy(false);
    }
  };

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    setBusy(true);
    showMessage("");

    try {
      if (mode === "sign_up") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim(), phone: phone.trim() },
            emailRedirectTo: `${window.location.origin}/account/`,
          },
        });
        if (error) throw error;

        if (data.session) {
          showMessage("Akun berhasil dibuat. Selamat datang di Motolantic.");
        } else {
          showMessage(
            "Akun dibuat. Periksa email Anda untuk mengonfirmasi alamat email sebelum masuk."
          );
        }
      } else if (mode === "sign_in") {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        showMessage("Berhasil masuk.");
      } else if (mode === "forgot_password") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/account/?mode=update-password`,
        });
        if (error) throw error;
        showMessage(
          "Jika alamat email terdaftar, tautan untuk mengatur ulang kata sandi akan dikirim."
        );
      } else {
        if (newPassword.length < 8) {
          showMessage("Kata sandi baru harus berisi minimal 8 karakter.", true);
          return;
        }
        if (newPassword !== confirmPassword) {
          showMessage("Konfirmasi kata sandi tidak cocok.", true);
          return;
        }

        const { error } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (error) throw error;
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setMode("sign_in");
        showMessage("Kata sandi berhasil diperbarui.");
      }
    } catch (error) {
      showMessage(
        error instanceof Error
          ? error.message
          : "Permintaan tidak dapat diproses. Silakan coba lagi.",
        true
      );
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    setBusy(true);
    showMessage("");
    try {
      const { data, error } = await supabase.auth.updateUser({
        data: { full_name: fullName.trim(), phone: phone.trim() },
      });
      if (error) throw error;
      if (data.user) {
        setSession((current) =>
          current ? { ...current, user: data.user } : current
        );
      }
      showMessage("Profil akun berhasil diperbarui.");
    } catch (error) {
      showMessage(
        error instanceof Error
          ? error.message
          : "Profil tidak dapat diperbarui. Silakan coba lagi.",
        true
      );
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    if (!supabase) return;

    setBusy(true);
    showMessage("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setSession(null);
      setMode("sign_in");
      showMessage("Anda telah keluar dari akun.");
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Tidak dapat keluar dari akun.",
        true
      );
    } finally {
      setBusy(false);
    }
  };

  const isRecovery = mode === "update_password";

  return (
    <main className="min-h-screen bg-motolantic-warmWhite">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <a href="/" aria-label="Kembali ke beranda Motolantic">
            <LogoPrecision variant="dark" showTagline />
          </a>
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-motolantic-steel transition hover:text-motolantic-navy"
          >
            <ArrowLeft className="h-4 w-4" />
            Beranda
          </a>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:gap-16 lg:px-8 lg:py-16">
        <section className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-motolantic-orange">
            <Wrench className="h-3.5 w-3.5" />
            Ruang akun Motolantic
          </span>
          <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight text-motolantic-navy sm:text-5xl">
            Suku cadang tepat, dimulai dari{" "}
            <span className="text-motolantic-orange">akun tepercaya.</span>
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-motolantic-steel">
            Masuk untuk mengelola profil dan melanjutkan perjalanan pencarian
            komponen Anda. Informasi kecocokan tetap berbasis bukti, bukan
            perkiraan.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              {
                icon: ShieldCheck,
                title: "Akun pribadi",
                detail: "Sesi dikelola aman melalui Supabase Auth.",
              },
              {
                icon: CheckCircle2,
                title: "Kejelasan informasi",
                detail: "Profil Anda tidak mengubah hasil verifikasi part.",
              },
            ].map(({ icon: Icon, title, detail }) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <Icon className="h-5 w-5 text-motolantic-orange" />
                <h2 className="mt-3 text-sm font-bold text-motolantic-navy">
                  {title}
                </h2>
                <p className="mt-1 text-xs leading-5 text-motolantic-steel">
                  {detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
          {session && mode !== "update_password" ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-motolantic-orange">
                    Profil pelanggan
                  </p>
                  <h2 className="mt-2 text-2xl font-extrabold text-motolantic-navy">
                    Halo, {session.user.user_metadata?.full_name || "Pelanggan"}
                  </h2>
                  <p className="mt-1 text-sm text-motolantic-steel">
                    Kelola informasi kontak akun Anda.
                  </p>
                </div>
                <div className="rounded-2xl bg-orange-50 p-3 text-motolantic-orange">
                  <UserRound className="h-6 w-6" />
                </div>
              </div>

              <form onSubmit={saveProfile} className="mt-7 space-y-4">
                <label className="block text-sm font-semibold text-motolantic-navy">
                  Nama lengkap
                  <input
                    autoComplete="name"
                    className="account-input mt-2"
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    value={fullName}
                  />
                </label>
                <label className="block text-sm font-semibold text-motolantic-navy">
                  Email
                  <input
                    className="account-input mt-2 bg-slate-50 text-slate-500"
                    readOnly
                    type="email"
                    value={session.user.email ?? ""}
                  />
                  <span className="mt-1 block text-xs font-normal text-motolantic-steel">
                    Email akun tidak dapat diubah dari halaman ini.
                  </span>
                </label>
                <label className="block text-sm font-semibold text-motolantic-navy">
                  Nomor telepon <span className="font-normal text-slate-400">(opsional)</span>
                  <input
                    autoComplete="tel"
                    className="account-input mt-2"
                    onChange={(event) => setPhone(event.target.value)}
                    type="tel"
                    value={phone}
                  />
                </label>
                <button className="account-primary-button" disabled={busy} type="submit">
                  {busy ? "Menyimpan..." : "Simpan profil"}
                </button>
              </form>

              <button
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-motolantic-steel transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                disabled={busy}
                onClick={signOut}
                type="button"
              >
                <LogOut className="h-4 w-4" />
                Keluar dari akun
              </button>
            </>
          ) : (
            <>
              <div className="mb-7">
                <div className="flex items-center gap-2 text-motolantic-orange">
                  {isRecovery ? (
                    <KeyRound className="h-5 w-5" />
                  ) : (
                    <LockKeyhole className="h-5 w-5" />
                  )}
                  <span className="text-xs font-bold uppercase tracking-widest">
                    {mode === "sign_up"
                      ? "Daftar akun"
                      : mode === "forgot_password"
                        ? "Pemulihan akun"
                        : isRecovery
                          ? "Kata sandi baru"
                          : "Akses pelanggan"}
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-extrabold text-motolantic-navy">
                  {mode === "sign_up"
                    ? "Buat akun Motolantic"
                    : mode === "forgot_password"
                      ? "Atur ulang kata sandi"
                      : isRecovery
                        ? "Buat kata sandi baru"
                        : "Selamat datang kembali"}
                </h2>
                <p className="mt-1 text-sm text-motolantic-steel">
                  {mode === "sign_up"
                    ? "Daftar untuk menyimpan informasi kontak Anda."
                    : mode === "forgot_password"
                      ? "Kami akan mengirim tautan pemulihan ke email Anda."
                      : isRecovery
                        ? "Gunakan kata sandi yang kuat dan belum pernah dipakai."
                        : "Masuk untuk membuka profil pelanggan Anda."}
                </p>
              </div>

              {(mode === "sign_in" || mode === "sign_up") && (
                <>
                  <button
                    className="inline-flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-motolantic-navy transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-motolantic-orange disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={busy || !supabase}
                    onClick={signInWithGoogle}
                    type="button"
                  >
                    <svg
                      aria-hidden="true"
                      className="h-5 w-5"
                      viewBox="0 0 48 48"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.25 5.48-4.71 7.18l7.62 5.91c4.45-4.11 7.13-10.17 7.13-17.56Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.55 2.56 10.78l7.97-6.19Z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.84 2.27-8.28 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"
                      />
                    </svg>
                    Lanjutkan dengan Google
                  </button>
                  <div
                    aria-hidden="true"
                    className="my-5 flex items-center gap-3 text-xs font-medium text-slate-400"
                  >
                    <span className="h-px flex-1 bg-slate-200" />
                    atau gunakan email
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                </>
              )}

              <form onSubmit={handleAuth} className="space-y-4">
                {mode === "sign_up" && (
                  <>
                    <label className="block text-sm font-semibold text-motolantic-navy">
                      Nama lengkap
                      <input
                        autoComplete="name"
                        className="account-input mt-2"
                        onChange={(event) => setFullName(event.target.value)}
                        required
                        value={fullName}
                      />
                    </label>
                    <label className="block text-sm font-semibold text-motolantic-navy">
                      Nomor telepon <span className="font-normal text-slate-400">(opsional)</span>
                      <input
                        autoComplete="tel"
                        className="account-input mt-2"
                        onChange={(event) => setPhone(event.target.value)}
                        type="tel"
                        value={phone}
                      />
                    </label>
                  </>
                )}

                {mode !== "update_password" && (
                  <label className="block text-sm font-semibold text-motolantic-navy">
                    Email
                    <span className="relative mt-2 block">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        autoComplete="email"
                        className="account-input pl-10"
                        onChange={(event) => setEmail(event.target.value)}
                        required
                        type="email"
                        value={email}
                      />
                    </span>
                  </label>
                )}

                {(mode === "sign_in" || mode === "sign_up") && (
                  <label className="block text-sm font-semibold text-motolantic-navy">
                    Kata sandi
                    <input
                      autoComplete={mode === "sign_up" ? "new-password" : "current-password"}
                      className="account-input mt-2"
                      minLength={8}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      type="password"
                      value={password}
                    />
                    {mode === "sign_up" && (
                      <span className="mt-1 block text-xs font-normal text-motolantic-steel">
                        Minimal 8 karakter.
                      </span>
                    )}
                  </label>
                )}

                {isRecovery && (
                  <>
                    <label className="block text-sm font-semibold text-motolantic-navy">
                      Kata sandi baru
                      <input
                        autoComplete="new-password"
                        className="account-input mt-2"
                        minLength={8}
                        onChange={(event) => setNewPassword(event.target.value)}
                        required
                        type="password"
                        value={newPassword}
                      />
                    </label>
                    <label className="block text-sm font-semibold text-motolantic-navy">
                      Konfirmasi kata sandi baru
                      <input
                        autoComplete="new-password"
                        className="account-input mt-2"
                        minLength={8}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        required
                        type="password"
                        value={confirmPassword}
                      />
                    </label>
                  </>
                )}

                {!supabase && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900">
                    Autentikasi belum dikonfigurasi. Tambahkan{" "}
                    <code className="font-bold">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
                    dan{" "}
                    <code className="font-bold">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
                    sesuai panduan di README.
                  </p>
                )}

                {message && (
                  <p
                    aria-live="polite"
                    className={`rounded-xl border p-3 text-sm leading-6 ${
                      messageIsError
                        ? "border-red-200 bg-red-50 text-red-800"
                        : "border-emerald-200 bg-emerald-50 text-emerald-800"
                    }`}
                    role={messageIsError ? "alert" : "status"}
                  >
                    {message}
                  </p>
                )}

                <button
                  className="account-primary-button"
                  disabled={busy || !supabase}
                  type="submit"
                >
                  {busy
                    ? "Memproses..."
                    : mode === "sign_up"
                      ? "Buat akun"
                      : mode === "forgot_password"
                        ? "Kirim tautan pemulihan"
                        : isRecovery
                          ? "Simpan kata sandi baru"
                          : "Masuk"}
                </button>
              </form>

              {!isRecovery && (
                <div className="mt-5 space-y-3 text-center text-sm">
                  {mode === "sign_in" && (
                    <>
                      <button
                        className="font-semibold text-motolantic-steel underline-offset-4 hover:text-motolantic-orange hover:underline"
                        onClick={() => {
                          setMode("forgot_password");
                          showMessage("");
                        }}
                        type="button"
                      >
                        Lupa kata sandi?
                      </button>
                      <p className="text-motolantic-steel">
                        Belum punya akun?{" "}
                        <button
                          className="font-bold text-motolantic-orange hover:underline"
                          onClick={() => {
                            setMode("sign_up");
                            showMessage("");
                          }}
                          type="button"
                        >
                          Daftar sekarang
                        </button>
                      </p>
                    </>
                  )}
                  {mode !== "sign_in" && (
                    <button
                      className="inline-flex items-center gap-1 font-semibold text-motolantic-steel hover:text-motolantic-orange"
                      onClick={() => {
                        setMode("sign_in");
                        showMessage("");
                      }}
                      type="button"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Kembali ke masuk
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {message && session && (
            <p
              aria-live="polite"
              className={`mt-4 rounded-xl border p-3 text-sm leading-6 ${
                messageIsError
                  ? "border-red-200 bg-red-50 text-red-800"
                  : "border-emerald-200 bg-emerald-50 text-emerald-800"
              }`}
              role={messageIsError ? "alert" : "status"}
            >
              {message}
            </p>
          )}

          <div className="mt-7 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-motolantic-steel">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Autentikasi akun dikelola oleh Supabase.
          </div>
        </section>
      </div>
    </main>
  );
}
