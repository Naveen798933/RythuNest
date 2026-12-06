"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Customer (Ananya)", email: "ananya@rythunest.in", role: "CUSTOMER" },
  { label: "Farmer (Rama Rao)", email: "rama@rythunest.in", role: "FARMER" },
  { label: "Wholesale (FreshMart)", email: "wholesale@rythunest.in", role: "WHOLESALE" },
  { label: "Delivery (Suresh)", email: "suresh@rythunest.in", role: "DELIVERY_PARTNER" },
  { label: "Admin", email: "admin@rythunest.in", role: "ADMIN" },
];

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"LOGIN" | "REGISTER">("LOGIN");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("CUSTOMER");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(emailOrPhone: string, pwd: string) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: emailOrPhone, password: pwd }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }
      const userRole = data.user.role;
      if (userRole === "FARMER") router.push("/farmer/dashboard");
      else if (userRole === "DELIVERY_PARTNER") router.push("/delivery/dashboard");
      else if (userRole === "ADMIN") router.push("/admin/dashboard");
      else router.push("/");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, email: identifier, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      router.push(role === "FARMER" ? "/farmer/dashboard" : "/");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
      <div className="text-center space-y-2">
        <img
          src="/logo.png"
          alt="RythuNest Logo"
          className="w-16 h-16 rounded-2xl object-contain mx-auto bg-white border border-stone-200 p-1 shadow-xs"
        />
        <h1 className="text-2xl font-bold text-stone-900">
          {mode === "LOGIN" ? "Sign in to RythuNest" : "Create RythuNest Account"}
        </h1>
        <p className="text-sm text-stone-500">Fresh from Farms. Fair Prices. No Middlemen.</p>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-6 space-y-5 shadow-xs">
        <div className="grid grid-cols-2 gap-2 bg-stone-100 p-1 rounded-xl">
          <button
            onClick={() => setMode("LOGIN")}
            className={`py-2 rounded-lg text-sm font-semibold transition ${
              mode === "LOGIN" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => setMode("REGISTER")}
            className={`py-2 rounded-lg text-sm font-semibold transition ${
              mode === "REGISTER" ? "bg-white text-stone-900 shadow-xs" : "text-stone-600"
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        {mode === "LOGIN" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin(identifier, password);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Phone or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ananya@rythunest.in"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-semibold text-sm hover:bg-emerald-800 transition"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Mobile Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Email (Optional)</label>
              <input
                type="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
              >
                <option value="CUSTOMER">Retail Customer</option>
                <option value="FARMER">Farmer (Seller)</option>
                <option value="WHOLESALE">Wholesale Buyer</option>
                <option value="DELIVERY_PARTNER">Delivery Partner</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-semibold text-sm hover:bg-emerald-800 transition"
            >
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-stone-100 space-y-2">
          <p className="text-xs font-semibold text-stone-500 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Quick Demo Sign-In (Password: password123)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleLogin(acc.email, "password123")}
                className="px-2.5 py-1.5 rounded-lg bg-stone-100 hover:bg-emerald-50 hover:text-emerald-800 text-xs font-medium transition"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
