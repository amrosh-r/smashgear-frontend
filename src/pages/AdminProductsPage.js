import React, { useState, useEffect, useCallback } from "react";
import AdminLayout from "../components/AdminLayout";
import axiosClient from "../api/axiosClient";

const formatInr = (paise = 0) =>
  `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const AdminProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  // Quick Add Product State (INR input converted to paise)
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("YONEX");
  const [categoryId, setCategoryId] = useState("");
  const [priceRupees, setPriceRupees] = useState("");
  const [stock, setStock] = useState("10");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const [prodRes, catRes] = await Promise.all([
        axiosClient.get("/products"),
        axiosClient.get("/categories"),
      ]);
      const prods = prodRes.data?.products || prodRes.data || [];
      const cats = catRes.data?.categories || catRes.data || [];
      setProducts(Array.isArray(prods) ? prods : []);
      setCategories(Array.isArray(cats) ? cats : []);
      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0]._id);
      }
    } catch (error) {
      setErr(error.response?.data?.message || "Failed to load products.");
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    const rupeesNum = Number(priceRupees);
    if (!name.trim() || !rupeesNum || rupeesNum <= 0) {
      setErr("Enter product name and valid price in ₹.");
      return;
    }

    setCreating(true);
    try {
      const pricePaise = Math.round(rupeesNum * 100);
      await axiosClient.post("/products", {
        name: name.trim(),
        brand: brand.trim().toUpperCase(),
        ...(categoryId ? { category_id: categoryId } : {}),
        base_price_paise: pricePaise,
        price_paise: pricePaise,
        stock: Number(stock) || 0,
        description: description.trim() || `${brand} tournament badminton gear.`,
      });
      setName("");
      setPriceRupees("");
      setStock("10");
      setDescription("");
      setMsg("Product added to catalog.");
      await loadData();
    } catch (error) {
      setErr(error.response?.data?.message || "Could not create product.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    setErr("");
    setMsg("");
    try {
      await axiosClient.delete(`/products/${id}`);
      setMsg("Product deleted.");
      await loadData();
    } catch (error) {
      setErr(error.response?.data?.message || "Could not delete product.");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">
            Gear &amp; Catalog Management
          </h1>
          <p className="text-sm text-neutral-400 mt-1">
            Add, review, and manage rackets, court shoes, strings, and grips.
          </p>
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

        {/* Create Product Form */}
        <form
          onSubmit={handleCreateProduct}
          className="p-6 rounded-2xl bg-surface-card border border-card-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-mono uppercase text-neutral-400 mb-1.5">
              PRODUCT NAME
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Yonex Nanoflare 800 Pro"
              className="w-full bg-obsidian text-white text-xs px-3.5 py-2.5 rounded-xl border border-card-border"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-neutral-400 mb-1.5">
              BRAND
            </label>
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="YONEX"
              className="w-full bg-obsidian text-white text-xs px-3.5 py-2.5 rounded-xl border border-card-border uppercase"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-neutral-400 mb-1.5">
              CATEGORY
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full bg-obsidian text-white text-xs px-3 py-2.5 rounded-xl border border-card-border"
            >
              <option value="">Select Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-neutral-400 mb-1.5">
              PRICE (₹ INR)
            </label>
            <input
              type="number"
              min="1"
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              placeholder="15999"
              className="w-full bg-obsidian text-white font-mono text-xs px-3.5 py-2.5 rounded-xl border border-card-border"
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 px-4 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider"
            >
              {creating ? "Adding..." : "+ Add Gear"}
            </button>
          </div>
        </form>

        {/* Products Table */}
        <div className="rounded-2xl bg-surface-card border border-card-border overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-card-border text-[11px] font-mono uppercase text-neutral-400">
                <th className="py-3.5 px-5">Product</th>
                <th className="py-3.5 px-5">Brand</th>
                <th className="py-3.5 px-5">Price</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center font-mono text-xs text-neutral-400">
                    LOADING PRODUCTS...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-neutral-400 text-xs">
                    No products found.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const paise =
                    p.variants?.[0]?.sale_price_paise ??
                    p.sale_price_paise ??
                    p.price_paise ??
                    p.base_price_paise ??
                    0;
                  return (
                    <tr key={p._id} className="hover:bg-surface-container/60">
                      <td className="py-3.5 px-5 font-bold text-white">{p.name}</td>
                      <td className="py-3.5 px-5 font-mono text-xs text-lime-bright">
                        {p.brand || "SMASHGEAR"}
                      </td>
                      <td className="py-3.5 px-5 font-mono text-xs text-white">
                        {formatInr(paise)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p._id)}
                          className="px-3 py-1 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-500/30 text-xs font-semibold text-red-200"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminProductsPage;