import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";

const FALLBACK_PRODUCTS = {
  "astrox-99": {
    _id: "65f1a2b3c4d5e6f7a8b9c001",
    isFallback: true,
    slug: "astrox-99",
    brand: "YONEX",
    name: "Astrox 99 Pro Tour Edition",
    description:
      "4U / G5 · Head Heavy · 28-31 lbs max. Engineered for steep smash angles and rapid recovery.",
    images: [{ url: "/images/smashgear-court.svg", is_primary: true }],
    variants: [
      {
        _id: "65f1a2b3c4d5e6f7a8b9c101",
        sku: "AX99P-4UG5",
        variant_label: "4U / G5",
        sale_price_paise: 1849900,
        mrp_paise: 2199900,
        stock: 12,
      },
      {
        _id: "65f1a2b3c4d5e6f7a8b9c102",
        sku: "AX99P-3UG5",
        variant_label: "3U / G5",
        sale_price_paise: 1899900,
        mrp_paise: 2199900,
        stock: 7,
      },
    ],
  },
  "65-z3": {
    _id: "65f1a2b3c4d5e6f7a8b9c002",
    isFallback: true,
    slug: "65-z3",
    brand: "YONEX",
    name: "Power Cushion 65 Z3 Pro",
    description:
      "Lateral Shell · Radial Blade Sole · Seamless Fit for high-speed court footwork.",
    images: [{ url: "/images/smashgear-court.svg", is_primary: true }],
    variants: [
      {
        _id: "65f1a2b3c4d5e6f7a8b9c103",
        sku: "SHB65Z3-41",
        variant_label: "UK 7 / EU 41",
        sale_price_paise: 1499900,
        mrp_paise: 1649900,
        stock: 9,
      },
      {
        _id: "65f1a2b3c4d5e6f7a8b9c104",
        sku: "SHB65Z3-42",
        variant_label: "UK 8 / EU 42",
        sale_price_paise: 1499900,
        mrp_paise: 1649900,
        stock: 11,
      },
    ],
  },
  "nanobrade-66": {
    _id: "65f1a2b3c4d5e6f7a8b9c003",
    isFallback: true,
    slug: "nanobrade-66",
    brand: "VICTOR",
    name: "Nanobrade 66 High-Repulsion Reel",
    description:
      "0.66mm Gauge · Multifilament Core · 200m spool for crisp repulsion and sound.",
    images: [{ url: "/images/smashgear-court.svg", is_primary: true }],
    variants: [
      {
        _id: "65f1a2b3c4d5e6f7a8b9c105",
        sku: "NB66-200M",
        variant_label: "0.66mm · 200m Reel",
        sale_price_paise: 629900,
        mrp_paise: 749900,
        stock: 15,
      },
    ],
  },
  "gp3000-grip": {
    _id: "65f1a2b3c4d5e6f7a8b9c004",
    isFallback: true,
    slug: "gp3000-grip",
    brand: "LI-NING",
    name: "GP3000 Tacky Overgrip Pro Pack",
    description:
      "0.60mm · Sweat-Wicking PU · 12 Rolls pack for dry and humid match play.",
    images: [{ url: "/images/smashgear-court.svg", is_primary: true }],
    variants: [
      {
        _id: "65f1a2b3c4d5e6f7a8b9c106",
        sku: "GP3000-12PK",
        variant_label: "12 Rolls Pack",
        sale_price_paise: 129900,
        mrp_paise: 159900,
        stock: 25,
      },
    ],
  },
};

const formatInrFromPaise = (paise = 0) =>
  `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;

const resolveSalePaise = (prod, variant) => {
  const paiseCandidate =
    variant?.sale_price_paise ??
    variant?.price_paise ??
    prod?.sale_price_paise ??
    prod?.price_paise ??
    prod?.base_price_paise;

  if (typeof paiseCandidate === "number") return paiseCandidate;
  if (typeof variant?.price === "number") return Math.round(variant.price * 100);
  if (typeof prod?.base_price === "number") return Math.round(prod.base_price * 100);
  if (typeof prod?.price === "number") return Math.round(prod.price * 100);
  return 0;
};

const resolveMrpPaise = (prod, variant) => {
  const mrpCandidate =
    variant?.mrp_paise ??
    prod?.mrp_paise ??
    prod?.compare_at_price_paise;

  if (typeof mrpCandidate === "number") return mrpCandidate;
  if (typeof prod?.mrp === "number") return Math.round(prod.mrp * 100);
  return 0;
};

const saveLocalBagItem = (entry) => {
  const existing = JSON.parse(localStorage.getItem("smashgear_demo_bag") || "[]");
  const idx = existing.findIndex(
    (x) => x.product_id === entry.product_id && x.variant_id === entry.variant_id
  );
  if (idx >= 0) {
    existing[idx].quantity += entry.quantity;
  } else {
    existing.push(entry);
  }
  localStorage.setItem("smashgear_demo_bag", JSON.stringify(existing));
};

const ProductDetailPage = () => {
  const { slugOrId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const loadDetail = async () => {
      setLoading(true);
      setErr("");
      try {
        const { data } = await axiosClient.get(`/products/${slugOrId}`);
        const prod = data.product || data;
        const vars = Array.isArray(data.variants)
          ? data.variants
          : Array.isArray(prod.variants)
          ? prod.variants
          : [];
        setProduct(prod);
        setVariants(vars);
        const firstInStock = vars.find((v) => (v.stock ?? 1) > 0) || vars[0];
        if (firstInStock) setSelectedVariantId(firstInStock._id);
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      } catch (e) {
        const fallback = FALLBACK_PRODUCTS[slugOrId];
        if (fallback) {
          setProduct(fallback);
          setVariants(fallback.variants || []);
          if (fallback.variants?.[0]) {
            setSelectedVariantId(fallback.variants[0]._id);
          }
          setReviews([]);
        } else {
          setErr(e.response?.data?.message || "Product not found.");
        }
      } finally {
        setLoading(false);
      }
    };
    loadDetail();
  }, [slugOrId]);

  const activeVariant =
    variants.find((v) => v._id === selectedVariantId) || variants[0] || null;

  const salePaise = resolveSalePaise(product, activeVariant);
  const mrpPaise = resolveMrpPaise(product, activeVariant);
  const stockCount = activeVariant?.stock ?? product?.stock ?? 10;

  const handleAddToCart = async () => {
    setErr("");
    setMsg("");
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (stockCount < quantity) {
      setErr("Selected variant is out of stock.");
      return;
    }

    if (product?.isFallback || !activeVariant?._id) {
      saveLocalBagItem({
        _id: `${product._id}-${activeVariant?._id || "default"}`,
        product_id: product._id,
        variant_id: activeVariant?._id,
        name: product.name,
        variant_label: activeVariant?.variant_label || "Standard",
        sale_price_paise: salePaise,
        quantity,
      });
      window.dispatchEvent(new Event("smashgear:bag-updated"));
      setMsg("Added to your court bag.");
      return;
    }

    try {
      await axiosClient.post("/cart/items", {
        product_id: product._id,
        variant_id: activeVariant._id,
        quantity,
      });
      window.dispatchEvent(new Event("smashgear:bag-updated"));
      setMsg("Added to your court bag.");
    } catch (e) {
      setErr(e.response?.data?.message || "Could not add to cart.");
    }
  };

  const handleWishlist = async () => {
    setErr("");
    setMsg("");
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    if (product?.isFallback) {
      const key = "smashgear_demo_wishlist";
      const existing = JSON.parse(localStorage.getItem(key) || "[]");
      const exists = existing.some((x) => x._id === product._id);
      const next = exists
        ? existing.filter((x) => x._id !== product._id)
        : [
            ...existing,
            {
              _id: product._id,
              slug: product.slug,
              brand: product.brand,
              name: product.name,
              base_price_paise: salePaise,
              images: product.images,
            },
          ];
      localStorage.setItem(key, JSON.stringify(next));
      setMsg(exists ? "Removed from wishlist." : "Saved to wishlist.");
      return;
    }
    try {
      await axiosClient.post("/wishlist/toggle", { product_id: product._id });
      setMsg("Saved gear list updated.");
    } catch (e) {
      setErr(e.response?.data?.message || "Could not update wishlist.");
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center font-mono text-xs text-neutral-400">
        LOADING SPEC SHEET...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-16 text-center space-y-4">
        <p className="text-neutral-300">{err || "Product not found."}</p>
        <Link
          to="/shop"
          className="inline-block px-5 py-2.5 rounded-full bg-lime text-on-lime font-extrabold text-xs uppercase tracking-wider"
        >
          Go to Shop →
        </Link>
      </div>
    );
  }

  const mainImage =
    product.images?.find((i) => i.is_primary)?.url ||
    product.images?.[0]?.url ||
    product.image_url ||
    "/images/smashgear-court.svg";

  return (
    <div className="max-w-[1240px] mx-auto px-5 lg:px-12 py-10 space-y-10">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <div className="p-6 rounded-2xl bg-surface-card border border-card-border aspect-square flex items-center justify-center">
          <img
            src={mainImage}
            alt={product.name}
            className="w-full h-full object-contain"
          />
        </div>

        <div className="p-6 sm:p-8 rounded-2xl bg-surface-card border border-card-border space-y-5">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded bg-surface-highest font-mono text-[11px] font-bold text-lime-bright uppercase">
              {product.brand || "SMASHGEAR"}
            </span>
            {activeVariant?.sku && (
              <span className="text-xs font-mono text-neutral-400">
                SKU: {activeVariant.sku}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            {product.name}
          </h1>
          <p className="text-sm text-neutral-400 leading-relaxed">
            {product.description}
          </p>

          <div className="flex flex-wrap items-baseline gap-3 pt-1">
            <span className="text-2xl font-extrabold text-white font-mono">
              {formatInrFromPaise(salePaise)}
            </span>
            {mrpPaise > salePaise && (
              <span className="text-sm text-neutral-500 line-through font-mono">
                {formatInrFromPaise(mrpPaise)}
              </span>
            )}
            <span className="text-xs font-mono text-lime-bright">
              {stockCount > 0 ? `${stockCount} IN STOCK` : "OUT OF STOCK"}
            </span>
          </div>

          {variants.length > 0 && (
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-neutral-400 mb-2">
                SELECT VARIANT / SPEC
              </label>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => (
                  <button
                    key={v._id}
                    type="button"
                    onClick={() => setSelectedVariantId(v._id)}
                    className={`px-4 py-2 rounded-full text-xs font-mono font-bold border transition-all ${
                      v._id === activeVariant?._id
                        ? "bg-lime text-on-lime border-lime"
                        : "bg-obsidian text-neutral-300 border-card-border hover:border-lime/50"
                    }`}
                  >
                    {v.variant_label || v.sku}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <input
              type="number"
              min={1}
              max={Math.max(1, stockCount)}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              className="w-20 bg-obsidian text-white font-mono text-center py-3 rounded-full border border-card-border"
            />
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={stockCount <= 0}
              className="flex-1 py-3 px-6 rounded-full bg-lime hover:bg-lime-bright disabled:opacity-50 text-on-lime font-extrabold text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(149,225,22,0.35)]"
            >
              Add to Bag →
            </button>
            <button
              type="button"
              onClick={handleWishlist}
              className="w-12 h-12 rounded-full bg-obsidian hover:bg-surface-high border border-card-border flex items-center justify-center text-lime-bright"
              title="Save to Wishlist"
            >
              <span className="material-symbols-outlined">favorite</span>
            </button>
          </div>

          {err && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
              {err}
            </div>
          )}
          {msg && (
            <div className="p-3 rounded-xl bg-lime/10 border border-lime/40 text-lime-bright text-xs">
              {msg}
            </div>
          )}
        </div>
      </div>

      <section className="p-6 rounded-2xl bg-surface-card border border-card-border space-y-4">
        <h2 className="text-lg font-extrabold text-white">
          Verified Player Reviews ({reviews.length})
        </h2>
        {reviews.length === 0 ? (
          <p className="text-xs text-neutral-400">No verified reviews yet.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev._id}
                className="p-4 rounded-xl bg-obsidian border border-card-border/70"
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-white font-bold">
                    {rev.user_id?.full_name || "Verified Player"}
                  </span>
                  <span className="text-lime-bright">★ {rev.rating} / 5</span>
                </div>
                {rev.comment && (
                  <p className="text-xs text-neutral-300 mt-1.5">{rev.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default ProductDetailPage;