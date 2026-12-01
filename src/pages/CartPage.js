import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";

const notifyBagUpdated = () => {
  window.dispatchEvent(new Event("smashgear:bag-updated"));
};

const formatInr = (paise = 0) =>
  `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const resolveItemUnitPaise = (item) => {
  const candidate =
    item.unit_price_paise ??
    item.price_paise ??
    item.sale_price_paise ??
    item.variant_id?.sale_price_paise ??
    item.variant_id?.price_paise ??
    item.product_id?.sale_price_paise ??
    item.product_id?.price_paise ??
    item.product_id?.base_price_paise;

  if (typeof candidate === "number") return candidate;
  if (typeof item.product_id?.base_price === "number") {
    return Math.round(item.product_id.base_price * 100);
  }
  return 0;
};

const extractBackendCart = (payload) => {
  const root = payload?.data || payload || {};
  const cartObj = root.cart || root;
  const rawItems = Array.isArray(cartObj.items)
    ? cartObj.items
    : Array.isArray(root.items)
    ? root.items
    : [];
  return { cartObj, rawItems };
};

const CartPage = () => {
  const [backendCart, setBackendCart] = useState(null);
  const [backendItems, setBackendItems] = useState([]);
  const [demoItems, setDemoItems] = useState([]);
  const [couponCode, setCouponCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const navigate = useNavigate();

  const loadDemoBag = () => {
    try {
      const saved = JSON.parse(localStorage.getItem("smashgear_demo_bag") || "[]");
      setDemoItems(Array.isArray(saved) ? saved : []);
    } catch {
      setDemoItems([]);
    }
  };

  const loadCart = useCallback(async () => {
    setLoading(true);
    setErr("");
    loadDemoBag();
    try {
      const { data } = await axiosClient.get("/cart");
      const { cartObj, rawItems } = extractBackendCart(data);
      setBackendCart(cartObj);
      setBackendItems(rawItems);
    } catch (e) {
      if (e.response?.status && e.response.status !== 404) {
        setErr(e.response?.data?.message || "Failed to load bag.");
      }
      setBackendItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCart();
  }, [loadCart]);

  const updateBackendQty = async (itemId, quantity) => {
    setErr("");
    setMsg("");
    try {
      if (quantity < 1) {
        await axiosClient.delete(`/cart/items/${itemId}`);
        setBackendItems((prev) => prev.filter((it) => it._id !== itemId));
      } else {
        await axiosClient.patch(`/cart/items/${itemId}`, { quantity });
        setBackendItems((prev) =>
          prev.map((it) => (it._id === itemId ? { ...it, quantity } : it))
        );
      }
      notifyBagUpdated();
      await loadCart();
    } catch (e) {
      setErr(e.response?.data?.message || "Could not update quantity.");
    }
  };

  const updateDemoQty = (itemId, delta) => {
    const updated = demoItems
      .map((it) =>
        it._id === itemId ? { ...it, quantity: it.quantity + delta } : it
      )
      .filter((it) => it.quantity > 0);
    localStorage.setItem("smashgear_demo_bag", JSON.stringify(updated));
    setDemoItems(updated);
    notifyBagUpdated();
  };

  const clearDemoBag = () => {
    localStorage.removeItem("smashgear_demo_bag");
    setDemoItems([]);
    notifyBagUpdated();
  };

  const applyCoupon = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    if (!couponCode.trim()) return;
    try {
      await axiosClient.post("/cart/coupon", {
        code: couponCode.trim().toUpperCase(),
      });
      setMsg("Coupon applied.");
      await loadCart();
    } catch (e) {
      setErr(e.response?.data?.message || "Invalid or expired coupon.");
    }
  };

  const normalizedBackendItems = backendItems.map((it, idx) => ({
    rowKey: `backend-${it._id || idx}`,
    _id: it._id,
    isDemo: false,
    title: it.product_id?.name || it.name || "Court Gear",
    spec: it.variant_id?.variant_label || it.variant_id?.sku || "Standard",
    unitPaise: resolveItemUnitPaise(it),
    quantity: Number(it.quantity || 1),
  }));

  const normalizedDemoItems = demoItems.map((it, idx) => ({
    rowKey: `demo-${it._id || idx}`,
    _id: it._id,
    isDemo: true,
    title: it.name || "Court Gear",
    spec: `${it.variant_label || "Standard"} · Local Bag`,
    unitPaise: Number(it.sale_price_paise || 0),
    quantity: Number(it.quantity || 1),
  }));

  const allItems = [...normalizedBackendItems, ...normalizedDemoItems];

  const calculatedSubtotalPaise = allItems.reduce(
    (sum, it) => sum + it.unitPaise * it.quantity,
    0
  );
  const subtotalPaise =
    typeof backendCart?.subtotal_paise === "number" && normalizedDemoItems.length === 0
      ? backendCart.subtotal_paise
      : calculatedSubtotalPaise;

  return (
    <div className="max-w-[1240px] mx-auto px-5 lg:px-12 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-extrabold text-white">Court Bag</h1>
        {normalizedDemoItems.length > 0 && (
          <button
            type="button"
            onClick={clearDemoBag}
            className="text-xs font-mono text-neutral-400 hover:text-red-300 underline"
          >
            Clear Local Items
          </button>
        )}
      </div>

      {err && (
        <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
          {err}
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded-xl bg-lime/10 border border-lime/40 text-lime-bright text-xs">
          {msg}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center font-mono text-xs text-neutral-400">
          LOADING BAG...
        </div>
      ) : allItems.length === 0 ? (
        <div className="p-12 rounded-2xl bg-surface-card border border-card-border text-center space-y-4">
          <p className="text-neutral-400">Your court bag is empty.</p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 rounded-full bg-lime text-on-lime font-extrabold text-xs uppercase tracking-wider"
          >
            Browse Gear →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {allItems.map((item) => (
              <div
                key={item.rowKey}
                className="p-5 rounded-2xl bg-surface-card border border-card-border flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-bold text-white">{item.title}</h3>
                  <p className="text-xs font-mono text-neutral-400 mt-0.5">
                    {item.spec} · {formatInr(item.unitPaise)} each
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      item.isDemo
                        ? updateDemoQty(item._id, -1)
                        : updateBackendQty(item._id, item.quantity - 1)
                    }
                    className="w-8 h-8 rounded-full bg-obsidian border border-card-border text-white font-bold"
                    title={item.quantity <= 1 ? "Remove item" : "Decrease quantity"}
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-mono text-sm text-white">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      item.isDemo
                        ? updateDemoQty(item._id, 1)
                        : updateBackendQty(item._id, item.quantity + 1)
                    }
                    className="w-8 h-8 rounded-full bg-obsidian border border-card-border text-white font-bold"
                    title="Increase quantity"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      item.isDemo
                        ? updateDemoQty(item._id, -item.quantity)
                        : updateBackendQty(item._id, 0)
                    }
                    className="ml-2 px-3 py-1.5 rounded-full bg-red-950/60 hover:bg-red-900/70 text-red-200 border border-red-500/30 text-[11px] font-bold uppercase"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-2xl bg-surface-card border border-card-border space-y-4 h-fit">
            <h2 className="text-lg font-extrabold text-white">Order Summary</h2>

            <form onSubmit={applyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="COUPON CODE"
                className="flex-1 bg-obsidian text-white font-mono text-xs px-3.5 py-2.5 rounded-full border border-card-border uppercase"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-full bg-surface-high text-lime-bright text-xs font-bold uppercase"
              >
                Apply
              </button>
            </form>

            <div className="pt-3 border-t border-card-border flex justify-between text-sm font-mono">
              <span className="text-neutral-400">SUBTOTAL</span>
              <span className="text-white font-bold">
                {formatInr(subtotalPaise)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate("/checkout")}
              className="w-full py-3.5 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(149,225,22,0.35)]"
            >
              Proceed to Checkout →
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;