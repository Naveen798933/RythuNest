"use client";

import { useEffect, useState } from "react";
import { Truck, CheckCircle2 } from "lucide-react";

interface DeliveryOrder {
  id: string;
  orderNumber: string;
  distanceKm: number;
  deliveryFee: number;
  status: string;
  deliveryPartnerId: string | null;
  farmer?: { farmName: string };
}

export default function DeliveryDashboardPage() {
  const [orders, setOrders] = useState<DeliveryOrder[]>([]);
  const [otpInput, setOtpInput] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  function load() {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAction(orderId: string, action: string) {
    setMsg("");
    const res = await fetch(`/api/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, otp: otpInput[orderId] }),
    });
    const data = await res.json();
    if (!res.ok) setMsg(data.error || "Action failed");
    else {
      setMsg(`Order updated: ${data.order.status}`);
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-emerald-700 text-white">
          <Truck className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Delivery Partner Dashboard</h1>
          <p className="text-sm text-stone-500">Accept farm pickups, update transit status, and verify delivery with OTP.</p>
        </div>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {msg}
        </div>
      )}

      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="bg-white p-5 rounded-2xl border border-stone-200 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="font-bold text-stone-900">{order.orderNumber}</div>
              <div className="text-xs text-stone-500">
                From {order.farmer?.farmName} • Distance: {order.distanceKm} km • Fee: ₹{order.deliveryFee} • Status: {order.status}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {!order.deliveryPartnerId && (
                <button
                  onClick={() => handleAction(order.id, "ASSIGN_DELIVERY")}
                  className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
                >
                  Accept Delivery
                </button>
              )}
              {order.deliveryPartnerId && order.status === "ACCEPTED" && (
                <button
                  onClick={() => handleAction(order.id, "MARK_IN_TRANSIT")}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold"
                >
                  Mark In Transit
                </button>
              )}
              {order.status === "IN_TRANSIT" && (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Customer OTP"
                    value={otpInput[order.id] || ""}
                    onChange={(e) => setOtpInput({ ...otpInput, [order.id]: e.target.value })}
                    className="w-28 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs"
                  />
                  <button
                    onClick={() => handleAction(order.id, "COMPLETE_DELIVERY")}
                    className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Verify &amp; Deliver
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
