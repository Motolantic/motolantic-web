import { useState } from "react";
import { Link } from "react-router";
import { logout } from "wasp/client/auth";
import {
  assignUserRole,
  getAdminUsers,
  updateAccountStatus,
  useQuery,
} from "wasp/client/operations";

const availableRoles = [
  "CUSTOMER",
  "WORKSHOP_MEMBER",
  "OPERATIONS",
  "TECHNICIAN",
  "OWNER",
  "ADMINISTRATOR",
] as const;

function message(error: unknown): string {
  return error instanceof Error ? error.message : "Operasi gagal.";
}

export function AdminPage() {
  const { data, isLoading, error } = useQuery(getAdminUsers);
  const [notice, setNotice] = useState("");

  const changeRole = async (userId: string, role: string) => {
    setNotice("");
    try {
      await assignUserRole({ userId, role });
      setNotice("Peran akun diperbarui dan dicatat.");
    } catch (actionError) {
      setNotice(message(actionError));
    }
  };

  const changeStatus = async (userId: string, status: string) => {
    setNotice("");
    try {
      await updateAccountStatus({ userId, status });
      setNotice("Status akun diperbarui dan dicatat.");
    } catch (actionError) {
      setNotice(message(actionError));
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-motolantic-orange">
            Ruang administrator
          </p>
          <h1 className="mt-1 text-3xl font-black">Akun dan peran</h1>
        </div>
        <div className="flex gap-4 text-sm font-semibold">
          <Link to="/workspace" className="underline">Akun</Link>
          <button onClick={() => void logout()} type="button">Keluar</button>
        </div>
      </div>
      <p className="mt-3 text-sm text-motolantic-steel">
        Administrator tidak dapat memberi atau mengubah peran OWNER/ADMINISTRATOR.
        Setiap perubahan dicatat; audit tidak dapat dihapus melalui aplikasi.
      </p>
      {notice && <p className="mt-4" role="status">{notice}</p>}
      {isLoading && <p className="mt-6">Memuat daftar akun...</p>}
      {error && <p className="mt-6 text-red-700" role="alert">{message(error)}</p>}
      {data && (
        <ul className="mt-6 space-y-3">
          {data.map((user) => (
            <li
              key={user.id}
              className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_auto_auto]"
            >
              <div>
                <p className="font-bold">{user.displayName}</p>
                <p className="text-xs text-motolantic-steel">
                  {user.role} · {user.status} · {user.createdAt.toLocaleDateString("id-ID")}
                </p>
              </div>
              <label className="text-xs font-semibold">
                Peran
                <select
                  className="account-input mt-1"
                  value={user.role}
                  onChange={(event) => void changeRole(user.id, event.target.value)}
                >
                  {availableRoles.map((role) => (
                    <option key={role} value={role}>{role}</option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold">
                Status
                <select
                  className="account-input mt-1"
                  value={user.status}
                  onChange={(event) => void changeStatus(user.id, event.target.value)}
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              </label>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
