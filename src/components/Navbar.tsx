"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ShoppingBag,
  Users,
  Truck,
  ShieldCheck,
  User,
  LogOut,
  Home,
} from "lucide-react";

interface UserInfo {
  id: string;
  name: string;
  role: string;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user || null))
      .catch(() => setUser(null));
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/auth");
    router.refresh();
  }

  const dashboardHref =
    user?.role === "FARMER"
      ? "/farmer/dashboard"
      : user?.role === "DELIVERY_PARTNER"
      ? "/delivery/dashboard"
      : user?.role === "ADMIN"
      ? "/admin/dashboard"
      : "/orders";

  return (
    <>
      {/* Desktop Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="RythuNest Logo"
              className="w-10 h-10 rounded-xl object-contain bg-white border border-stone-200 p-0.5 shadow-xs"
            />
            <div>
              <span className="font-bold text-lg tracking-tight text-stone-900">
                RythuNest
              </span>
              <span className="hidden sm:block text-[11px] text-emerald-700 font-medium -mt-1">
                Fresh from Farms. Fair Prices.
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600">
            <Link
              href="/"
              className={pathname === "/" ? "text-emerald-700 font-semibold" : "hover:text-stone-900"}
            >
              Marketplace
            </Link>
            <Link
              href="/group-buy"
              className={pathname === "/group-buy" ? "text-emerald-700 font-semibold" : "hover:text-stone-900"}
            >
              Group Buying
            </Link>
            <Link
              href="/legal"
              className={pathname === "/legal" ? "text-emerald-700 font-semibold" : "hover:text-stone-900"}
            >
              Legal Center
            </Link>
            {user && (
              <Link
                href="/orders"
                className={pathname === "/orders" ? "text-emerald-700 font-semibold" : "hover:text-stone-900"}
              >
                My Orders
              </Link>
            )}
            {user?.role === "FARMER" && (
              <Link
                href="/farmer/dashboard"
                className={pathname.startsWith("/farmer") ? "text-emerald-700 font-semibold" : "hover:text-stone-900"}
              >
                Farmer Dashboard
              </Link>
            )}
            {user?.role === "DELIVERY_PARTNER" && (
              <Link
                href="/delivery/dashboard"
                className={pathname.startsWith("/delivery") ? "text-emerald-700 font-semibold" : "hover:text-stone-900"}
              >
                Delivery Dashboard
              </Link>
            )}
            {user?.role === "ADMIN" && (
              <Link
                href="/admin/dashboard"
                className={pathname.startsWith("/admin") ? "text-emerald-700 font-semibold" : "hover:text-stone-900"}
              >
                Admin Console
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <Link
                  href={dashboardHref}
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{user.name}</span>
                  <span className="text-[10px] uppercase bg-emerald-700 text-white px-1.5 py-0.5 rounded-full">
                    {user.role.replace("_", " ")}
                  </span>
                </Link>
                <button
                  onClick={handleLogout}
                  aria-label="Sign out"
                  className="p-2 rounded-lg text-stone-500 hover:text-red-600 hover:bg-stone-100 transition"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition shadow-sm"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-stone-200 flex items-center justify-around h-16 px-2">
        <Link
          href="/"
          className={`flex flex-col items-center gap-1 text-[11px] font-medium ${
            pathname === "/" ? "text-emerald-700" : "text-stone-500"
          }`}
        >
          <Home className="w-5 h-5" />
          <span>Market</span>
        </Link>
        <Link
          href="/group-buy"
          className={`flex flex-col items-center gap-1 text-[11px] font-medium ${
            pathname === "/group-buy" ? "text-emerald-700" : "text-stone-500"
          }`}
        >
          <Users className="w-5 h-5" />
          <span>Group Buy</span>
        </Link>
        <Link
          href="/orders"
          className={`flex flex-col items-center gap-1 text-[11px] font-medium ${
            pathname === "/orders" ? "text-emerald-700" : "text-stone-500"
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span>Orders</span>
        </Link>
        <Link
          href={user ? dashboardHref : "/auth"}
          className={`flex flex-col items-center gap-1 text-[11px] font-medium ${
            pathname.includes("dashboard") || pathname === "/auth"
              ? "text-emerald-700"
              : "text-stone-500"
          }`}
        >
          {user?.role === "DELIVERY_PARTNER" ? (
            <Truck className="w-5 h-5" />
          ) : user?.role === "ADMIN" ? (
            <ShieldCheck className="w-5 h-5" />
          ) : (
            <User className="w-5 h-5" />
          )}
          <span>{user ? "Dashboard" : "Sign In"}</span>
        </Link>
      </nav>
    </>
  );
}
