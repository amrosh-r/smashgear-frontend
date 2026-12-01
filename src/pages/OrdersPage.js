import React, { useState, useEffect, useCallback } from "react";
import axiosClient from "../api/axiosClient";

const formatInr = (paise = 0) =>
  `₹${(Number(paise || 0) / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  })}`;

const OrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setErr("");
    try {
      const { data } = await axiosClient.get("/orders/my");
      const list = data.orders || data?.data?.orders || data?.data || [];
      setOrders(Array.isArray(list) ? list : []);
    } catch (error) {
      setErr(error.response?.data?.message || "Failed to load your orders.");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancel = async (orderId) => {
    setErr("");
    try {
      await axiosClient.patch(`/orders/${orderId}/cancel`);
      await loadOrders();
    } catch (error) {
      setErr(error.response?.data?.message || "Could not cancel order.");
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-5 lg:px-12 py-10 space-y-6">
      <h1 className="text-3xl font-extrabold text-white">My Orders</h1>

      {err && (
        <div className="p-3.5 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs">
          {err}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center font-mono text-xs text-neutral-400">
          LOADING ORDERS...
        </div>
      ) : orders.length === 0 ? (
        <div className="p-10 rounded-2xl bg-surface-card border border-card-border text-neutral-400 text-sm">
          No orders placed yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const canCancel = !["CANCELLED", "DELIVERED", "SHIPPED"].includes(
              ord.order_status
            );
            return (
              <div
                key={ord._id}
                className="p-5 rounded-2xl bg-surface-card border border-card-border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-mono font-bold text-lime-bright">
                    {ord.order_number || ord._id}
                  </div>
                  <div className="text-xs text-neutral-400 font-mono mt-1">
                    STATUS: <span className="text-white">{ord.order_status}</span> ·
                    PAYMENT: <span className="text-white">{ord.payment_status}</span> (
                    {ord.payment_method || "COD"})
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-base font-extrabold text-white font-mono">
                    {formatInr(ord.total_amount_paise)}
                  </div>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => handleCancel(ord._id)}
                      className="px-3.5 py-1.5 rounded-full bg-red-950/60 hover:bg-red-900/70 border border-red-500/40 text-xs font-bold text-red-200"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrdersPage;