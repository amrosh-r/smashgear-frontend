import React, { useState, useEffect, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import axiosClient from "../api/axiosClient";

const formatInrFromPaise = (paise = 0) =>
  `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const resolvePricePaise = (prod, variant) => {
  const paiseCandidate =
    variant?.sale_price_paise ??
    variant?.price_paise ??
    prod?.sale_price_paise ??
    prod?.price_paise ??
    prod?.base_price_paise;

  if (typeof paiseCandidate === "number") return paiseCandidate;
  if (typeof prod?.base_price === "number") return Math.round(prod.base_price * 100);
  if (typeof variant?.price === "number") return Math.round(variant.price * 100);
  return 0;
};

const resolveMrpPaise = (prod, variant) => {
  const mrpCandidate =
    variant?.mrp_paise ?? prod?.mrp_paise ?? prod?.compare_at_price_paise;
  if (typeof mrpCandidate === "number") return mrpCandidate;
  if (typeof prod?.mrp === "number") return Math.round(prod.mrp * 100);
  return 0;
};

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const categoryFilter = searchParams.get("category") || "";
  const searchFilter = searchParams.get("search") || "";
  const sortFilter = searchParams.get("sort") || "newest";

  const fetchShopData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [catRes, prodRes] = await Promise.all([
        axiosClient.get("/categories"),
        axiosClient.get("/products", {
          params: {
            ...(categoryFilter ? { category: categoryFilter } : {}),
            ...(searchFilter ? { search: searchFilter } : {}),
            sort: sortFilter,
          },
        }),
      ]);
      const rawCats = catRes.data?.categories || catRes.data || [];
      setCategories(Array.isArray(rawCats) ? rawCats : []);

      const rawProds = prodRes.data?.products || prodRes.data || [];
      setProducts(Array.isArray(rawProds) ? rawProds : []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load court gear catalog.");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, searchFilter, sortFilter]);

  useEffect(() => {
    fetchShopData();
  }, [fetchShopData]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-5 lg:px-12 py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2 h-2 rounded-full bg-lime-bright" />
            <span className="text-[11px] text-lime-bright tracking-widest uppercase font-bold">
              All Court Gear
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Tournament Catalog
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={sortFilter}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="bg-surface-card text-white text-xs font-bold uppercase tracking-wider px-4 py-2.5 rounded-full border border-card-border focus:outline-none focus:border-lime"
          >
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParam("category", "")}
          className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
            !categoryFilter
              ? "bg-lime text-on-lime"
              : "bg-surface-card text-neutral-300 border border-card-border hover:border-lime/50"
          }`}
        >
          All Gear
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            type="button"
            onClick={() => updateParam("category", cat.slug || cat._id)}
            className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
              categoryFilter === (cat.slug || cat._id)
                ? "bg-lime text-on-lime"
                : "bg-surface-card text-neutral-300 border border-card-border hover:border-lime/50"
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center font-mono text-xs text-neutral-400">
          LOADING TOURNAMENT GEAR...
        </div>
      ) : products.length === 0 ? (
        <div className="p-12 rounded-2xl bg-surface-card border border-card-border text-center space-y-3">
          <p className="text-neutral-300 font-semibold">No gear matched your filter.</p>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="px-5 py-2 rounded-full bg-lime text-on-lime text-xs font-extrabold uppercase tracking-wider"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((prod) => {
            const primaryImg =
              prod.images?.find((i) => i.is_primary)?.url ||
              prod.images?.[0]?.url ||
              prod.image_url ||
              "/images/smashgear-court.svg";
            const minVariant = prod.variants?.[0];
            const salePaise = resolvePricePaise(prod, minVariant);
            const mrpPaise = resolveMrpPaise(prod, minVariant);

            return (
              <Link
                key={prod._id}
                to={`/products/${prod.slug || prod._id}`}
                className="group flex flex-col justify-between p-5 rounded-2xl bg-surface-card hover:bg-surface-container border border-card-border/80 hover:border-lime/40 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-1 rounded bg-surface-highest text-[10px] font-mono font-bold tracking-widest text-white uppercase">
                      {prod.brand || "SMASHGEAR"}
                    </span>
                    <span className="text-xs font-mono text-lime-bright">
                      ★ {Number(prod.avg_rating || 0).toFixed(1)}
                    </span>
                  </div>

                  <div className="w-full aspect-square rounded-xl bg-obsidian flex items-center justify-center p-4 mb-4 overflow-hidden">
                    <img
                      src={primaryImg}
                      alt={prod.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  <h2 className="text-base font-bold text-white group-hover:text-lime-bright transition-colors line-clamp-1">
                    {prod.name}
                  </h2>
                  <p className="text-xs text-neutral-400 mt-1 line-clamp-2">
                    {prod.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-card-border/60 flex items-center justify-between">
                  <div>
                    <div className="text-base font-extrabold text-white font-mono">
                      {formatInrFromPaise(salePaise)}
                    </div>
                    {mrpPaise > salePaise && (
                      <div className="text-[11px] text-neutral-500 line-through font-mono">
                        {formatInrFromPaise(mrpPaise)}
                      </div>
                    )}
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full bg-lime text-on-lime text-[11px] font-extrabold uppercase tracking-wider">
                    Select Spec →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ShopPage;