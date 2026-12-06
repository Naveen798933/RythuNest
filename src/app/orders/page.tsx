"use client";

import { useEffect, useState } from "react";
import { Package, Star, CheckCircle2, KeyRound } from "lucide-react";

interface Order {
  id: string;
  orderNumber: string;
  orderType: string;
  fulfillmentType: string;
  status: string;
  distanceKm: number;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  pickupOtp: string | null;
  deliveryOtp: string | null;
  farmer: { farmName: string; village: string; district: string };
  items: { id: string; quantity: number; unit: string; crop: { name: string } }[];
  review: { overallRating: number; comment: string | null } | null;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  function loadOrders() {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((d) => setOrders(d.orders || []))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    loadOrders();
  }, []);

  async function submitReview(orderId: string) {
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        qualityRating: rating,
        freshnessRating: rating,
        reliabilityRating: rating,
        packagingRating: rating,
        deliveryRating: rating,
        comment,
      }),
    });
    if (res.ok) {
      setReviewOrderId(null);
      setComment("");
      loadOrders();
    }
  }

  if (loading) return <div className="p-8 text-center text-stone-500">Loading orders...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-stone-900">My Orders</h1>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-2">
          <Package className="w-10 h-10 text-stone-300 mx-auto" />
          <p className="font-semibold text-stone-800">No orders yet</p>
          <p className="text-sm text-stone-500">Browse the marketplace to order fresh produce directly from farmers.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-stone-900">{order.orderNumber}</span>
                  <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-stone-100 text-stone-700 font-medium">
                    {order.orderType} • {order.fulfillmentType.replace("_", " ")}
                  </span>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800">
                  {order.status}
                </span>
              </div>

              <div className="text-sm text-stone-600">
                From <span className="font-semibold text-stone-800">{order.farmer.farmName}</span> ({order.farmer.village}, {order.farmer.district})
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-stone-100 text-sm">
                <div>
                  {order.items.map((item) => (
                    <div key={item.id} className="font-medium text-stone-800">
                      {item.crop.name} — {item.quantity} {item.unit}
                    </div>
                  ))}
                </div>
                <div className="text-right">
                  <div className="font-bold text-stone-900">₹{order.totalAmount}</div>
                  <div className="text-xs text-stone-500">Delivery: ₹{order.deliveryFee}</div>
                </div>
              </div>

              {(order.pickupOtp || order.deliveryOtp) && order.status !== "DELIVERED" && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-center gap-2 text-xs font-semibold text-amber-900">
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {order.pickupOtp ? `Farm Pickup OTP: ${order.pickupOtp}` : `Delivery Verification OTP: ${order.deliveryOtp}`}
                  </span>
                </div>
              )}

              {order.status === "DELIVERED" && !order.review && (
                <div className="pt-2">
                  {reviewOrderId === order.id ? (
                    <div className="bg-stone-50 p-4 rounded-xl space-y-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold">Rating:</span>
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button key={s} onClick={() => setRating(s)} aria-label={`Rate ${s} stars`}>
                            <Star className={`w-5 h-5 ${s <= rating ? "fill-amber-400 text-amber-400" : "text-stone-300"}`} />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        placeholder="Write your verified review..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-stone-200 text-sm"
                      />
                      <button
                        onClick={() => submitReview(order.id)}
                        className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold"
                      >
                        Submit Verified Review
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setReviewOrderId(order.id)}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      + Write Verified Purchase Review
                    </button>
                  )}
                </div>
              )}

              {order.review && (
                <div className="text-xs text-emerald-800 bg-emerald-50 p-2.5 rounded-lg flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Reviewed ({order.review.overallRating}★): {order.review.comment}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
