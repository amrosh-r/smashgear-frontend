import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { useCart } from "../context/cartContext";
import "../style/pagescss/checkout.css";


const formatRupees = (val = 0) =>
  `₹${Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const downloadOrderInvoice = (order) => {
  if (!order) return;

  const orderNo = order.order_number || order._id || "ORDER";
  const createdDate = new Date(
    order.created_at || order.createdAt || Date.now()
  ).toLocaleString("en-IN");
  const addr = order.shipping_address || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const subtotal = Number(order.pricing?.subtotal ?? 0);
  const shipping = Number(order.pricing?.shipping_fee ?? 0);
  const total = Number(
    order.pricing?.total_amount ?? subtotal + shipping
  );

  const itemRows = items
    .map((it, idx) => {
      const qty = Number(it.quantity || 1);
      const unit = Number(it.unit_price || 0);
      const line = Number(it.line_total ?? unit * qty);
      return `
        <tr>
          <td>${idx + 1}</td>
          <td>${it.name || "Court Gear"}${
        it.string_tension_lbs ? ` (${it.string_tension_lbs} lbs)` : ""
      }</td>
          <td style="text-align:center;">${qty}</td>
          <td style="text-align:right;">₹${unit.toFixed(2)}</td>
          <td style="text-align:right;">₹${line.toFixed(2)}</td>
        </tr>
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>SmashGear Invoice - ${orderNo}</title>
  <style>
    body { font-family: Arial, sans-serif; color: #111; margin: 32px; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #111; padding-bottom: 14px; margin-bottom: 20px; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: 0.5px; }
    .meta { font-size: 13px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 18px; }
    th, td { border: 1px solid #ddd; padding: 10px; font-size: 13px; }
    th { background: #f4f4f4; text-align: left; }
    .totals { margin-top: 18px; width: 280px; margin-left: auto; font-size: 14px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .grand { font-weight: 800; font-size: 16px; border-top: 2px solid #111; padding-top: 8px; margin-top: 6px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">SMASHGEAR</div>
      <div style="font-size:12px;color:#555;">Premium Badminton Equipment</div>
    </div>
    <div class="meta" style="text-align:right;">
      <strong>TAX INVOICE / RECEIPT</strong><br/>
      Order ID: <strong>${orderNo}</strong><br/>
      Date: ${createdDate}<br/>
      Payment: ${order.payment_method || "COD"} (${order.payment_status || "PENDING"})
    </div>
  </div>

  <div class="meta">
    <strong>Billed &amp; Shipped To:</strong><br/>
    ${addr.full_name || ""}<br/>
    ${addr.address_line1 || ""}${addr.address_line2 ? `, ${addr.address_line2}` : ""}<br/>
    ${addr.city || ""}, ${addr.state || ""} - ${addr.postal_code || ""}<br/>
    Phone: ${addr.phone || ""}
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:40px;">#</th>
        <th>Item Description</th>
        <th style="width:70px;text-align:center;">Qty</th>
        <th style="width:110px;text-align:right;">Unit Price</th>
        <th style="width:120px;text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  <div class="totals">
    <div><span>Subtotal:</span><span>₹${subtotal.toFixed(2)}</span></div>
    <div><span>Shipping:</span><span>${shipping === 0 ? "FREE" : `₹${shipping.toFixed(2)}`}</span></div>
    <div class="grand"><span>Total Paid / Due:</span><span>₹${total.toFixed(2)}</span></div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `SmashGear-Invoice-${orderNo}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

const Checkout = () => {
  const { clearDemoBag } = useCart();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    axiosClient
      .get("/addresses")
      .then(({ data }) => {
        const list = data.addresses || data?.data?.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.is_default) || list[0];
        if (def) setSelectedAddressId(def._id);
      })
      .catch((e) =>
        setErr(e.response?.data?.message || "Failed to load delivery addresses.")
      );
  }, []);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setErr("");
    if (!selectedAddressId) {
      setErr("Please add a delivery address first.");
      return;
    }

    setSubmitting(true);
    try {
      const demoBag = JSON.parse(localStorage.getItem("smashgear_demo_bag") || "[]");
      const { data } = await axiosClient.post("/orders/checkout", {
        address_id: selectedAddressId,
        payment_method: paymentMethod,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(Array.isArray(demoBag) && demoBag.length > 0 ? { demo_items: demoBag } : {}),
      });

      clearDemoBag();
      window.dispatchEvent(new Event("smashgear:bag-updated"));
      setPlacedOrder(data?.order || data?.data?.order || data);
    } catch (error) {
      const detail = error.response?.data?.errors?.[0]?.message;
      const serverMsg = error.response?.data?.message;
      setErr(
        detail ||
          serverMsg ||
          `Could not place order${
            error.response?.status ? ` (HTTP ${error.response.status})` : ""
          }.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    const orderNo = placedOrder.order_number || placedOrder._id;
    const totalAmount = Number(
      placedOrder.pricing?.total_amount ?? placedOrder.total_amount ?? 0
    );
    const items = Array.isArray(placedOrder.items) ? placedOrder.items : [];

    return (
      <div className="checkout-page max-w-[760px] mx-auto px-5 pt-28 pb-16 space-y-6">
        <div className="p-6 sm:p-8 rounded-2xl bg-surface-card border border-lime/50 space-y-5">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-lime text-on-lime flex items-center justify-center font-extrabold text-lg">
              ✓
            </span>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-lime-bright">
                Order Confirmed
              </p>
              <h1 className="text-2xl font-extrabold text-white">
                Thank you for your order!
              </h1>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-obsidian border border-card-border grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
            <div>
              <span className="text-neutral-400 block">ORDER ID</span>
              <span className="text-lime-bright font-bold">{orderNo}</span>
            </div>
            <div>
              <span className="text-neutral-400 block">PAYMENT</span>
              <span className="text-white font-bold">
                {placedOrder.payment_method || "COD"} (
                {placedOrder.payment_status || "PENDING"})
              </span>
            </div>
            <div>
              <span className="text-neutral-400 block">TOTAL AMOUNT</span>
              <span className="text-white font-bold">
                {formatRupees(totalAmount)}
              </span>
            </div>
          </div>

          {items.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase text-neutral-400">
                Items Ordered
              </div>
              {items.map((it, idx) => (
                <div
                  key={it._id || idx}
                  className="flex justify-between text-xs bg-obsidian px-4 py-2.5 rounded-xl border border-card-border/60 text-neutral-200"
                >
                  <span>
                    {it.name} × {it.quantity}
                  </span>
                  <span className="font-mono">
                    {formatRupees(
                      it.line_total ?? Number(it.unit_price || 0) * Number(it.quantity || 1)
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => downloadOrderInvoice(placedOrder)}
              className="px-5 py-3 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider"
            >
              Download Invoice
            </button>
            <Link
              to="/orders"
              className="px-5 py-3 rounded-full bg-surface-high hover:bg-neutral-700 text-white font-bold text-xs uppercase tracking-wider"
            >
              View My Orders →
            </Link>
            <Link
              to="/shop"
              className="px-5 py-3 rounded-full border border-card-border text-neutral-300 hover:text-white font-bold text-xs uppercase tracking-wider"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-page max-w-[760px] mx-auto px-5 pt-28 pb-16 space-y-6">
      <h1 className="text-3xl font-extrabold text-white">Checkout</h1>

      {err && (
        <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
          {err}
        </div>
      )}

      <form
        onSubmit={handlePlaceOrder}
        className="p-6 rounded-2xl bg-surface-card border border-card-border space-y-5"
      >
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-mono uppercase text-neutral-400">
              DELIVERY ADDRESS
            </label>
            <Link
              to="/profile"
              state={{ openAddAddress: true }}
              className="text-xs font-semibold text-lime hover:underline"
            >
              {addresses.length === 0 ? "+ Add Address" : "+ Manage Addresses"}
            </Link>
          </div>

          <select
            value={selectedAddressId}
            onChange={(e) => setSelectedAddressId(e.target.value)}
            className="w-full bg-obsidian text-white p-3 rounded-xl border border-card-border text-sm"
          >
            {addresses.length === 0 ? (
              <option value="">No saved address found</option>
            ) : (
              addresses.map((a) => {
                const upperLabel = String(a.label || "HOME").toUpperCase();
                return (
                  <option key={a._id} value={a._id}>
                    {upperLabel} — {a.full_name || a.recipient_name},{" "}
                    {a.city} ({a.postal_code || a.pincode || a.pin_code})
                  </option>
                );
              })
            )}
          </select>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-neutral-400 mb-2">
            PAYMENT METHOD
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {["COD", "ONLINE"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPaymentMethod(m)}
                className={`py-2.5 rounded-xl text-xs font-mono font-bold border ${
                  paymentMethod === m
                    ? "bg-lime text-on-lime border-lime"
                    : "bg-obsidian text-neutral-300 border-card-border"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-neutral-400 mb-2">
            ORDER NOTES (OPTIONAL, MAX 300 CHARS)
          </label>
          <input
            type="text"
            maxLength={300}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Stringing tension note or delivery instructions..."
            className="w-full bg-obsidian text-white p-3 rounded-xl border border-card-border text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 rounded-full bg-lime hover:bg-lime-bright text-on-lime font-extrabold text-xs uppercase tracking-wider"
        >
          {submitting ? "Confirming Order..." : "Place Order →"}
        </button>
      </form>
    </div>
  );
};

export default Checkout;