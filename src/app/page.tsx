"use client";

import { useEffect, useState } from "react";
import {
  Search,
  MapPin,
  ShieldCheck,
  Truck,
  Store,
  Star,
  Calendar,
  ShoppingCart,
  X,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

import { getDemoCrops, type CropItem } from "@/lib/demo-catalog";

interface Address {
  id: string;
  label: string;
  addressLine: string;
  villageOrCity: string;
  latitude: number;
  longitude: number;
}

const CATEGORIES = [
  { slug: "all", name: "All Produce" },
  { slug: "vegetables", name: "Vegetables" },
  { slug: "fruits", name: "Fruits" },
  { slug: "leafy-greens", name: "Leafy Greens" },
  { slug: "grains-pulses", name: "Grains & Pulses" },
  { slug: "spices", name: "Spices" },
];

const LOCATION_PRESETS = [
  { label: "Brodipet, Guntur (~4.3 km)", lat: 16.345, lng: 80.4365 },
  { label: "Mangalagiri (~10.0 km)", lat: 16.3966, lng: 80.4365 },
  { label: "Tenali (~20.0 km)", lat: 16.4865, lng: 80.4365 },
];

export default function MarketplacePage() {
  const [crops, setCrops] = useState<CropItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [mode, setMode] = useState<"RETAIL" | "WHOLESALE">("RETAIL");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [preHarvestOnly, setPreHarvestOnly] = useState(false);
  const [coords, setCoords] = useState({ lat: 16.345, lng: 80.4365, label: "Brodipet, Guntur (~4.3 km)" });
  const [addresses, setAddresses] = useState<Address[]>([]);

  // Checkout Modal State
  const [selectedCrop, setSelectedCrop] = useState<CropItem | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [fulfillmentType, setFulfillmentType] = useState<"DELIVERY" | "FARM_PICKUP">("DELIVERY");
  const [selectedAddressId, setSelectedAddressId] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [orderStatus, setOrderStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user?.addresses?.length) {
          setAddresses(d.user.addresses);
          setSelectedAddressId(d.user.addresses[0].id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      if (new URLSearchParams(window.location.search).get("demo") === "1") {
        setDemoMode(true);
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (demoMode) {
      return;
    }
    let active = true;
    const params = new URLSearchParams({
      mode,
      category,
      search,
      preHarvest: String(preHarvestOnly),
      lat: String(coords.lat),
      lng: String(coords.lng),
    });
    Promise.resolve()
      .then(() => {
        if (active) {
          setLoading(true);
          setCatalogError(false);
        }
        return fetch(`/api/crops?${params.toString()}`);
      })
      .then(async (r) => {
        if (!r.ok) throw new Error("Catalog unavailable");
        const data = await r.json();
        if (!Array.isArray(data.crops)) throw new Error("Invalid catalog data");
        return data.crops;
      })
      .then((items) => {
        if (active) setCrops(items);
      })
      .catch(() => {
        if (active) {
          setCrops([]);
          setCatalogError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, category, search, preHarvestOnly, coords, demoMode, retryKey]);

  const displayedCrops = demoMode
    ? getDemoCrops({ mode, category, search, preHarvestOnly, lat: coords.lat, lng: coords.lng })
    : crops;
  const displayedLoading = demoMode ? false : loading;
  const displayedCatalogError = demoMode ? false : catalogError;

  function openCheckout(crop: CropItem) {
    if (demoMode || crop.id.startsWith("demo-")) return;
    setSelectedCrop(crop);
    setQuantity(mode === "WHOLESALE" ? crop.minWholesaleQty : 1);
    const eligible = mode === "RETAIL" ? crop.retailDeliveryEligible : crop.wholesaleDeliveryEligible;
    setFulfillmentType(eligible ? "DELIVERY" : "FARM_PICKUP");
    setOrderStatus(null);
  }

  async function handlePlaceOrder() {
    if (!selectedCrop || demoMode || selectedCrop.id.startsWith("demo-")) return;
    setSubmitting(true);
    setOrderStatus(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cropId: selectedCrop.id,
          quantity,
          orderType: mode,
          fulfillmentType,
          deliveryAddressId: fulfillmentType === "DELIVERY" ? selectedAddressId : undefined,
          paymentMethod: fulfillmentType === "FARM_PICKUP" && paymentMethod === "COD" ? "PAY_AT_FARM" : paymentMethod,
          idempotencyKey: `${selectedCrop.id}-${Date.now()}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOrderStatus({ type: "error", message: data.error || "Order failed" });
      } else {
        setOrderStatus({
          type: "success",
          message: `Order ${data.order.orderNumber} placed! ${
            data.order.pickupOtp
              ? `Pickup OTP: ${data.order.pickupOtp}`
              : `Delivery OTP: ${data.order.deliveryOtp}`
          }`,
        });
      }
    } catch {
      setOrderStatus({ type: "error", message: "Network error placing order" });
    } finally {
      setSubmitting(false);
    }
  }

  const unitPrice = selectedCrop
    ? mode === "WHOLESALE"
      ? selectedCrop.wholesalePrice || 0
      : selectedCrop.retailPrice || 0
    : 0;
  const subtotal = Math.round(unitPrice * quantity * 100) / 100;
  const estDeliveryFee =
    fulfillmentType === "FARM_PICKUP" || !selectedCrop
      ? 0
      : mode === "RETAIL"
      ? Math.round(20 + selectedCrop.distanceKm * 4)
      : Math.round(150 + selectedCrop.distanceKm * 12);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-emerald-900 text-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-600/60 text-emerald-50 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> 100% Direct Farmer-to-Consumer • Zero Middlemen
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight">
              Fresh from Farms. Fair Prices.
            </h1>
            <p className="text-emerald-100 text-sm sm:text-base">
              Buy directly from verified local farmers. Retail delivery within 10 km, farm pickup at ₹0 fee, and bulk wholesale logistics.
            </p>
          </div>

          {/* Retail / Wholesale Switcher */}
          <div className="bg-emerald-950/50 p-1.5 rounded-xl inline-flex self-start md:self-center border border-emerald-600/40">
            <button
              onClick={() => setMode("RETAIL")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                mode === "RETAIL" ? "bg-white text-emerald-900 shadow" : "text-emerald-100 hover:text-white"
              }`}
            >
              Retail (Home)
            </button>
            <button
              onClick={() => setMode("WHOLESALE")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                mode === "WHOLESALE" ? "bg-white text-emerald-900 shadow" : "text-emerald-100 hover:text-white"
              }`}
            >
              Wholesale (Bulk)
            </button>
          </div>
        </div>
      </section>

      {/* Search, Location & Filters */}
      <section className="bg-white rounded-2xl border border-stone-200 p-4 space-y-4 shadow-xs">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tomatoes, bananas, rice, chillies..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-700 shrink-0" />
            <select
              value={coords.label}
              onChange={(e) => {
                const preset = LOCATION_PRESETS.find((p) => p.label === e.target.value);
                if (preset) setCoords(preset);
              }}
              className="px-3 py-2.5 rounded-xl border border-stone-200 text-sm bg-stone-50 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {LOCATION_PRESETS.map((p) => (
                <option key={p.label} value={p.label}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setPreHarvestOnly(!preHarvestOnly)}
            className={`px-4 py-2.5 rounded-xl text-sm font-medium border transition inline-flex items-center gap-2 ${
              preHarvestOnly
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-white border-stone-200 text-stone-700 hover:bg-stone-50"
            }`}
          >
            <Calendar className="w-4 h-4" />
            Pre-Harvest Only
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => setCategory(cat.slug)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                category === cat.slug
                  ? "bg-emerald-700 text-white"
                  : "bg-stone-100 text-stone-700 hover:bg-stone-200"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </section>

      {demoMode && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-3" role="status">
          <div>
            <p className="font-semibold text-amber-950">Demo catalog — read-only</p>
            <p className="text-sm text-amber-900">Sample prices, produce and farms are illustrative. No orders or payments are possible.</p>
          </div>
          <button className="text-sm font-semibold text-amber-950 underline" onClick={() => { setDemoMode(false); setSelectedCrop(null); }}>Return to live catalog</button>
        </section>
      )}

      {/* Product Grid */}
      {displayedLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-stone-200 animate-pulse" />
          ))}
        </div>
      ) : displayedCatalogError ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-4" role="alert">
          <p className="text-lg font-semibold text-stone-800">Live catalog temporarily unavailable</p>
          <p className="text-sm text-stone-500">Try again, or explore the read-only demo with sample products.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button className="px-4 py-2 rounded-lg border border-emerald-700 text-emerald-800 font-semibold" onClick={() => setRetryKey((value) => value + 1)}>Retry</button>
            <button className="px-4 py-2 rounded-lg bg-emerald-700 text-white font-semibold" onClick={() => setDemoMode(true)}>Explore demo catalog</button>
          </div>
        </div>
      ) : displayedCrops.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200 p-12 text-center space-y-2">
          <p className="text-lg font-semibold text-stone-800">No crops match your filters</p>
          <p className="text-sm text-stone-500">Try switching between Retail and Wholesale or clearing your search.</p>
          {!demoMode && <button className="mt-3 text-emerald-700 font-semibold underline" onClick={() => setDemoMode(true)}>Explore demo catalog</button>}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedCrops.map((crop) => {
            const price = mode === "WHOLESALE" ? crop.wholesalePrice : crop.retailPrice;
            const unit = mode === "WHOLESALE" ? crop.wholesaleUnit : crop.retailUnit;
            const eligible =
              mode === "RETAIL" ? crop.retailDeliveryEligible : crop.wholesaleDeliveryEligible;

            return (
              <div
                key={crop.id}
                className="bg-white rounded-2xl border border-stone-200 overflow-hidden flex flex-col hover:shadow-md transition"
              >
                <div className="relative h-48 bg-stone-100">
                  {demoMode ? (
                    <div className="w-full h-full bg-emerald-50 flex flex-col items-center justify-center gap-2 text-emerald-800">
                      <Store className="h-9 w-9" aria-hidden="true" />
                      <span className="font-semibold">{crop.name}</span>
                      <span className="text-xs">Sample listing</span>
                    </div>
                  ) : (
                    <img
                      src={crop.images[0] || "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80"}
                      alt={crop.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 text-stone-800 text-xs font-semibold shadow-xs">
                      {crop.distanceKm} km away
                    </span>
                    {crop.isPreHarvest && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-xs font-semibold shadow-xs">
                        Pre-Harvest
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span className="font-medium text-emerald-700">{crop.category.name}</span>
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {crop.farmer.ratingAvg.toFixed(1)} ({crop.farmer.ratingCount})
                      </span>
                    </div>

                    <h2 className="font-bold text-lg text-stone-900 leading-snug">{crop.name}</h2>
                    <p className="text-xs text-stone-500 line-clamp-2">{crop.description}</p>

                    <div className="flex items-center gap-1.5 pt-1 text-xs text-stone-700">
                      {crop.farmer.isVerified && (
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      <span className="font-medium truncate">
                        {crop.farmer.farmName} • {crop.farmer.village}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-stone-100">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-2xl font-bold text-stone-900">₹{price}</span>
                        <span className="text-xs text-stone-500 ml-1">/ {unit}</span>
                      </div>
                      <span className="text-xs font-medium text-stone-500">
                        {crop.availableQuantityKg} kg avail.
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-medium">
                      {eligible ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-50 text-emerald-800">
                          <Truck className="w-3.5 h-3.5" />
                          {mode === "RETAIL" ? "Delivery ≤ 10 km" : "Wholesale Delivery"}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 text-amber-800">
                          <Store className="w-3.5 h-3.5" />
                          Farm Pickup Only (&gt; 10 km)
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => openCheckout(crop)}
                      disabled={demoMode}
                      className="w-full py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 transition flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:bg-stone-400"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {demoMode ? "Preview only" : crop.isPreHarvest ? "Reserve Pre-Harvest" : "Order Direct"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Checkout Modal */}
      {selectedCrop && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-stone-900">
                Direct Order — {selectedCrop.name}
              </h3>
              <button
                onClick={() => setSelectedCrop(null)}
                aria-label="Close checkout modal"
                className="p-1.5 rounded-lg hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Quantity ({mode === "WHOLESALE" ? selectedCrop.wholesaleUnit : selectedCrop.retailUnit})
                </label>
                <input
                  type="number"
                  min={mode === "WHOLESALE" ? selectedCrop.minWholesaleQty : 1}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Fulfillment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFulfillmentType("DELIVERY")}
                    className={`p-3 rounded-xl border text-left text-xs font-semibold transition ${
                      fulfillmentType === "DELIVERY"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-stone-200 text-stone-600"
                    }`}
                  >
                    <Truck className="w-4 h-4 mb-1" />
                    Home Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setFulfillmentType("FARM_PICKUP")}
                    className={`p-3 rounded-xl border text-left text-xs font-semibold transition ${
                      fulfillmentType === "FARM_PICKUP"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-stone-200 text-stone-600"
                    }`}
                  >
                    <Store className="w-4 h-4 mb-1" />
                    Farm Pickup (₹0 Fee)
                  </button>
                </div>
              </div>

              {fulfillmentType === "DELIVERY" && (
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Delivery Address
                  </label>
                  {addresses.length > 0 ? (
                    <select
                      value={selectedAddressId}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                    >
                      {addresses.map((addr) => (
                        <option key={addr.id} value={addr.id}>
                          {addr.label} — {addr.addressLine}, {addr.villageOrCity}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-lg">
                      Please sign in as a customer (e.g. ananya@rythunest.in) to use saved delivery addresses, or choose Farm Pickup.
                    </p>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Payment Method (Sandbox)
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                >
                  <option value="UPI">UPI (Instant)</option>
                  <option value="CARD">Debit / Credit Card</option>
                  <option value="NETBANKING">Net Banking</option>
                  <option value="COD">Cash on Delivery</option>
                </select>
              </div>

              {/* Transparent Price Breakdown */}
              <div className="bg-stone-50 rounded-xl p-4 space-y-2 text-xs">
                <div className="flex justify-between text-stone-600">
                  <span>Farmer Produce Subtotal</span>
                  <span>₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-stone-600">
                  <span>Transportation / Delivery Fee</span>
                  <span>₹{estDeliveryFee}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Middleman / Hidden Commission</span>
                  <span>₹0</span>
                </div>
                <div className="flex justify-between font-bold text-sm text-stone-900 pt-2 border-t border-stone-200">
                  <span>Total Payable</span>
                  <span>₹{subtotal + estDeliveryFee}</span>
                </div>
              </div>

              {orderStatus && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium flex items-start gap-2 ${
                    orderStatus.type === "success"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-red-50 text-red-800"
                  }`}
                >
                  {orderStatus.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{orderStatus.message}</span>
                </div>
              )}

              <button
                onClick={handlePlaceOrder}
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-700 text-white font-semibold text-sm hover:bg-emerald-800 transition disabled:opacity-50"
              >
                {submitting ? "Processing..." : `Confirm Order • ₹${subtotal + estDeliveryFee}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
