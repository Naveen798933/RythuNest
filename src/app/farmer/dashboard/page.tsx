"use client";

import { useEffect, useState } from "react";
import { Plus, Check, X, ShieldCheck, Globe } from "lucide-react";

const LABELS = {
  en: {
    title: "Farmer Dashboard",
    addCrop: "Publish New Crop",
    orders: "Incoming Orders",
    accept: "Accept & Confirm Date",
    reject: "Reject",
  },
  te: {
    title: "రైతు డాష్‌బోర్డ్ (Farmer Dashboard)",
    addCrop: "కొత్త పంటను చేర్చండి",
    orders: "వచ్చిన ఆర్డర్లు",
    accept: "అంగీకరించండి",
    reject: "తిరస్కరించండి",
  },
  hi: {
    title: "किसान डैशबोर्ड (Farmer Dashboard)",
    addCrop: "नई फसल जोड़ें",
    orders: "आने वाले ऑर्डर",
    accept: "स्वीकार करें",
    reject: "अस्वीकार करें",
  },
};

interface FarmerOrder {
  id: string;
  orderNumber: string;
  fulfillmentType: string;
  subtotal: number;
  status: string;
  buyer?: { name: string };
}

interface FarmerUser {
  farmerProfile?: {
    isVerified: boolean;
    farmName: string;
    village: string;
    district: string;
    ratingAvg?: number;
  };
}

export default function FarmerDashboardPage() {
  const [lang, setLang] = useState<"en" | "te" | "hi">("en");
  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [user, setUser] = useState<FarmerUser | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [cropName, setCropName] = useState("");
  const [retailPrice, setRetailPrice] = useState(30);
  const [totalQty, setTotalQty] = useState(100);
  const [statusMsg, setStatusMsg] = useState("");

  function load() {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setUser(d.user));
    fetch("/api/orders").then((r) => r.json()).then((d) => setOrders(d.orders || []));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleOrderAction(orderId: string, action: string, otp?: string) {
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, otp }),
    });
    load();
  }

  async function handleCreateCrop(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg("");
    // Fetch first category id from /api/crops or use a known category
    const cropsRes = await fetch("/api/crops");
    const cropsData = await cropsRes.json();
    const categoryId = cropsData.crops?.[0]?.categoryId;
    if (!categoryId) {
      setStatusMsg("No category available");
      return;
    }

    const res = await fetch("/api/crops", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId,
        name: cropName,
        description: `Fresh ${cropName} directly from farm.`,
        totalQuantityKg: totalQty,
        retailEnabled: true,
        retailPrice,
        retailUnit: "kg",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setStatusMsg("Crop published to RythuNest marketplace!");
      setCropName("");
      setShowForm(false);
    } else {
      setStatusMsg(data.error || "Failed to publish crop");
    }
  }

  const t = LABELS[lang];
  const totalEarnings = orders
    .filter((o) => o.status === "DELIVERED")
    .reduce((acc, o) => acc + o.subtotal, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t.title}</h1>
          {user?.farmerProfile && (
            <p className="text-sm text-stone-600 flex items-center gap-1.5 mt-1">
              {user.farmerProfile.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
              {user.farmerProfile.farmName} • {user.farmerProfile.village}, {user.farmerProfile.district}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-stone-500" />
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as "en" | "te" | "hi")}
            className="px-3 py-2 rounded-xl border border-stone-200 text-sm font-medium bg-white"
          >
            <option value="en">English</option>
            <option value="te">తెలుగు (Telugu)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </select>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> {t.addCrop}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Total Earnings</div>
          <div className="text-2xl font-bold text-emerald-700">₹{totalEarnings}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Total Orders</div>
          <div className="text-2xl font-bold text-stone-900">{orders.length}</div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Pending</div>
          <div className="text-2xl font-bold text-amber-600">
            {orders.filter((o) => o.status === "PENDING").length}
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-stone-200">
          <div className="text-xs text-stone-500">Rating</div>
          <div className="text-2xl font-bold text-stone-900">
            {user?.farmerProfile?.ratingAvg?.toFixed(1) || "4.8"} ★
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-medium">
          {statusMsg}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreateCrop} className="bg-white p-5 rounded-2xl border border-stone-200 space-y-4">
          <h2 className="font-bold text-stone-900">{t.addCrop}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              type="text"
              required
              placeholder="Crop Name (e.g. Fresh Okra)"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Retail Price (₹/kg)"
              value={retailPrice}
              onChange={(e) => setRetailPrice(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
            <input
              type="number"
              required
              placeholder="Available Qty (kg)"
              value={totalQty}
              onChange={(e) => setTotalQty(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl border border-stone-200 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold"
          >
            Publish Listing
          </button>
        </form>
      )}

      {/* Orders */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-stone-900">{t.orders}</h2>
        {orders.map((order) => (
          <div key={order.id} className="bg-white p-4 rounded-2xl border border-stone-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-bold text-stone-900">
                {order.orderNumber} • {order.fulfillmentType.replace("_", " ")}
              </div>
              <div className="text-xs text-stone-500">
                Buyer: {order.buyer?.name} • ₹{order.subtotal} • Status: {order.status}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {order.status === "PENDING" && (
                <>
                  <button
                    onClick={() => handleOrderAction(order.id, "ACCEPT")}
                    className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> {t.accept}
                  </button>
                  <button
                    onClick={() => handleOrderAction(order.id, "REJECT")}
                    className="px-3 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> {t.reject}
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
