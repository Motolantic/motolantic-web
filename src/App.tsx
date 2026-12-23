import { Outlet } from "react-router";
import "./app/globals.css";

export function App() {
  return (
    <main className="min-h-screen bg-motolantic-warmWhite text-motolantic-navy">
      <Outlet />
    </main>
  );
}
