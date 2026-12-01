import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient from "../api/axiosClient";

const CheckoutPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("COD"); // COD | ONLINE
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState("");
  const navigate = useNavigate();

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
      setErr("Please select a delivery address on your Profile first.");
      return;
    }

    setSubmitting(true);
    try {
      const demoBag = JSON.parse(localStorage.getItem("smashgear_demo_bag") || "[]");
      await axiosClient.post("/orders/checkout", {
        address_id: selectedAddressId,
        payment_method: paymentMethod,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(Array.isArray(demoBag) && demoBag.length > 0 ? { demo_items: demoBag } : {}),
      });

      localStorage.removeItem("smashgear_demo_bag");
      window.dispatchEvent(new Event("smashgear:bag-updated"));
      navigate("/orders", { replace: true });
    } catch (error) {
      const detail = error.response?.data?.errors?.[0]?.message;
      const serverMsg = error.response?.data?.message;
      setErr(
        detail ||
          serverMsg ||
          `Could not place order${error.response?.status ? ` (HTTP ${error.response.status})` : ""}.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[760px] mx-auto px-5 py-10 space-y-6">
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
          <label className="block text-xs font-mono uppercase text-neutral-400 mb-2">
            DELIVERY ADDRESS
          </label>
          <select
            value={selectedAddressId}
            onChange={(e) => setSelectedAddressId(e.target.value)}
            className="w-full bg-obsidian text-white p-3 rounded-xl border border-card-border text-sm"
          >
            {addresses.length === 0 ? (
              <option value="">No saved address found</option>
            ) : (
              addresses.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.label || "Address"} — {a.full_name || a.recipient_name},{" "}
                  {a.city} ({a.pincode || a.pin_code})
                </option>
              ))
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

export default CheckoutPage;