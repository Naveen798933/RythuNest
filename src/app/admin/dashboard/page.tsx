"use client";

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

interface AdminFarmer {
  id: string;
  farmName: string;
  village: string;
  district: string;
  state: string;
  isVerified: boolean;
  user: { name: string };
}

interface AdminData {
  stats: {
    totalGmv: number;
    totalOrders: number;
    verifiedFarmers: number;
    totalFarmers: number;
    totalDeliveryPartners: number;
  };
  farmers: AdminFarmer[];
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [error, setError] = useState("");

  function load() {
    fetch("/api/admin")
      .then(async (r) => {
        if (!r.ok) throw new Error("Administrator access required");
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleVerify(targetType: "FARMER" | "DELIVERY_PARTNER", targetId: string, isVerified: boolean) {
    await fetch("/api/admin", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetType, targetId, isVerified }),
    });
    load();
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-800 p-6 rounded-2xl text-sm font-medium">
        {error}
      </div>
    );
  }
  if (!data) return <div className="p-8 text-center text-stone-500">Loading admin console...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-700 text-white">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Administrator Console</h1>
          <p className="text-sm text-stone-500">Platform verification, analytics, and audit logs.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Total GMV</div>
          <div className="text-2xl font-bold text-emerald-700">₹{data.stats.totalGmv}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Total Orders</div>
          <div className="text-2xl font-bold text-stone-900">{data.stats.totalOrders}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Verified Farmers</div>
          <div className="text-2xl font-bold text-stone-900">
            {data.stats.verifiedFarmers} / {data.stats.totalFarmers}
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Delivery Partners</div>
          <div className="text-2xl font-bold text-stone-900">{data.stats.totalDeliveryPartners}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
        <h2 className="font-bold text-stone-900">Farmer Verification</h2>
        <div className="space-y-3">
          {data.farmers.map((f) => (
            <div key={f.id} className="flex items-center justify-between p-3 rounded-xl bg-stone-50">
              <div>
                <div className="font-semibold text-sm text-stone-900">
                  {f.farmName} ({f.user.name})
                </div>
                <div className="text-xs text-stone-500">
                  {f.village}, {f.district}, {f.state}
                </div>
              </div>
              <button
                onClick={() => toggleVerify("FARMER", f.id, !f.isVerified)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  f.isVerified
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {f.isVerified ? "Verified ✓" : "Verify Farmer"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
