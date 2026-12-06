"use client";

import { useEffect, useState } from "react";
import { Users, MapPin, CheckCircle2 } from "lucide-react";

interface GroupBuy {
  id: string;
  title: string;
  locality: string;
  targetQtyKg: number;
  currentQtyKg: number;
  bulkPricePerKg: number;
  status: string;
  crop: {
    name: string;
    retailPrice: number | null;
    farmer: { farmName: string; village: string };
  };
}

export default function GroupBuyPage() {
  const [groupBuys, setGroupBuys] = useState<GroupBuy[]>([]);
  const [joinQty, setJoinQty] = useState<Record<string, number>>({});
  const [message, setMessage] = useState("");

  function load() {
    fetch("/api/group-buys")
      .then((r) => r.json())
      .then((d) => setGroupBuys(d.groupBuys || []));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleJoin(id: string) {
    setMessage("");
    const qty = joinQty[id] || 5;
    const res = await fetch("/api/group-buys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupBuyId: id, quantityKg: qty }),
    });
    if (res.ok) {
      setMessage(`Joined group buy with ${qty} kg!`);
      load();
    } else {
      setMessage("Please sign in to join a group buy.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-stone-900">Neighborhood Group Buying</h1>
        <p className="text-sm text-stone-500">
          Combine orders with neighbours in your apartment or locality to unlock wholesale farm prices.
        </p>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {groupBuys.map((gb) => {
          const pct = Math.min(100, Math.round((gb.currentQtyKg / gb.targetQtyKg) * 100));
          return (
            <div key={gb.id} className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-emerald-700">{gb.crop.name}</span>
                  <h2 className="text-lg font-bold text-stone-900">{gb.title}</h2>
                  <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" /> {gb.locality} • From {gb.crop.farmer.farmName}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800">
                  {gb.status}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span>{gb.currentQtyKg} kg joined</span>
                  <span>Target: {gb.targetQtyKg} kg</span>
                </div>
                <div className="w-full h-2.5 bg-stone-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                <div>
                  <span className="text-xl font-bold text-stone-900">₹{gb.bulkPricePerKg}/kg</span>
                  {gb.crop.retailPrice && (
                    <span className="text-xs text-stone-400 line-through ml-2">
                      ₹{gb.crop.retailPrice}/kg
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    value={joinQty[gb.id] || 5}
                    onChange={(e) => setJoinQty({ ...joinQty, [gb.id]: Number(e.target.value) })}
                    className="w-16 px-2 py-1.5 rounded-lg border border-stone-200 text-sm"
                  />
                  <button
                    onClick={() => handleJoin(gb.id)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 flex items-center gap-1.5"
                  >
                    <Users className="w-3.5 h-3.5" /> Join
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
