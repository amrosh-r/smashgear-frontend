import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";

const DEMO_WISHLIST_KEY = "smashgear_demo_wishlist";

const formatInr = (paise = 0) =>
  `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const resolvePricePaise = (item) => {
  const candidate =
    item?.base_price_paise ??
    item?.sale_price_paise ??
    item?.price_paise ??
    item?.variants?.[0]?.sale_price_paise ??
    item?.variants?.[0]?.price_paise;

  if (typeof candidate === "number") return candidate;
  if (typeof item?.base_price === "number") return Math.round(item.base_price * 100);
  return 0;
};

const extractWishlistProducts = (payload) => {
  const root = payload?.data || payload || {};
  const list =
    root.products ||
    root.wishlist?.products ||
    root.items ||
    root.wishlist?.items ||
    [];
  if (!Array.isArray(list)) return [];
  return list.map((entry) => entry?.product_id || entry?.product || entry);
};

const WishlistPage = () => {
  const [products, setProducts] = useState([]);
  const [demoItems, setDemoItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const readDemoWishlist = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_WISHLIST_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  };

  const loadWishlist = useCallback(async () => {
    setLoading(true);
    setError("");
    setDemoItems(readDemoWishlist());

    try {
      const { data } = await axiosClient.get("/wishlist");
      setProducts(extractWishlistProducts(data));
    } catch (err) {
      if (err.response?.status && err.response.status !== 404) {
        setError(err.response?.data?.message || "Failed to load saved gear.");
      }
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  const removeBackendItem = async (productId) => {
    setError("");
    setNotice("");
    try {
      await axiosClient.post("/wishlist/toggle", { product_id: productId });
      setNotice("Removed from saved gear.");
      await loadWishlist();
    } catch (err) {
      setError(err.response?.data?.message || "Could not remove item.");
    }
  };

  const removeDemoItem = (productId) => {
    const next = demoItems.filter((item) => item._id !== productId);
    localStorage.setItem(DEMO_WISHLIST_KEY, JSON.stringify(next));
    setDemoItems(next);
    setNotice("Removed local saved item.");
  };

  const allSaved = [
    ...products.map((p, idx) => ({
      ...p,
      _rowKey: `api-${p._id || idx}`,
      isDemo: false,
    })),
    ...demoItems.map((p, idx) => ({
      ...p,
      _rowKey: `demo-${p._id || idx}`,
      isDemo: true,
    })),
  ];

  return (
    <div className="max-w-[1240px] mx-auto px-5 lg:px-12 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-lime-bright" />
            <span className="text-[11px] text-lime-bright tracking-widest uppercase font-bold">
              Personal Gear Locker
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Saved Gear Wishlist
          </h1>
        </div>

        <Link
          to="/shop"
          className="px-4 py-2 rounded-full bg-surface-card hover:bg-surface-high border border-card-border text-xs font-bold uppercase tracking-wider text-neutral-200 self-start sm:self-auto"
        >
          + Add More Gear
        </Link>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
          {error}
        </div>
      )}
      {notice && (
        <div className="p-3.5 rounded-xl bg-lime/10 border border-lime/40 text-lime-bright text-xs">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center font-mono text-xs text-neutral-400">
          LOADING SAVED GEAR...
        </div>
      ) : allSaved.length === 0 ? (
        <div className="p-12 rounded-2xl bg-surface-card border border-card-border text-center space-y-3">
          <p className="text-neutral-400">No saved gear yet.</p>
          <Link
            to="/shop"
            className="inline-block px-6 py-2.5 rounded-full bg-lime text-on-lime font-extrabold text-xs uppercase tracking-wider"
          >
            Explore Catalog →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {allSaved.map((p) => {
            const imgUrl =
              p.images?.find((i) => i.is_primary)?.url ||
              p.images?.[0]?.url ||
              p.image_url ||
              "/images/smashgear-court.svg";
            const pricePaise = resolvePricePaise(p);

            return (
              <div
                key={p._rowKey}
                className="p-5 rounded-2xl bg-surface-card border border-card-border hover:border-lime/40 transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="w-full h-40 rounded-xl bg-obsidian flex items-center justify-center p-3 mb-4 overflow-hidden">
                    <img
                      src={imgUrl}
                      alt={p.name || "Saved Gear"}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-lime-bright uppercase font-bold">
                      {p.brand || "SMASHGEAR"}
                    </span>
                    {p.isDemo && (
                      <span className="text-[10px] font-mono text-neutral-400 uppercase">
                        Local
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/products/${p.slug || p._id}`}
                    className="text-base font-bold text-white hover:text-lime-bright block mt-1 line-clamp-1"
                  >
                    {p.name || "Court Gear"}
                  </Link>

                  <div className="text-sm font-mono font-bold text-neutral-200 mt-2">
                    {formatInr(pricePaise)}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-card-border/60">
                  <Link
                    to={`/products/${p.slug || p._id}`}
                    className="text-xs font-bold text-lime-bright uppercase hover:underline"
                  >
                    View Spec →
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      p.isDemo ? removeDemoItem(p._id) : removeBackendItem(p._id)
                    }
                    className="text-xs font-semibold text-red-300 hover:text-red-200 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default WishlistPage;