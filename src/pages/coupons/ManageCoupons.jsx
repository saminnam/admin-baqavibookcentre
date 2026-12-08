import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  TicketPercent,
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Download,
  Power,
  PowerOff,
  X,
  Loader2,
  Users,
  BadgePercent,
  CalendarClock,
  TrendingUp,
} from "lucide-react";
import { API_BASE_URL } from "../../components/Api";
import { alertSuccess, alertError, confirmAction } from "../../utils/alert";

const statusStyles = {
  active: "bg-green-100 text-green-700",
  inactive: "bg-slate-200 text-slate-600",
  scheduled: "bg-blue-100 text-blue-700",
  expired: "bg-red-100 text-red-700",
  exhausted: "bg-orange-100 text-orange-700",
};

const StatusBadge = ({ status }) => (
  <span
    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
      statusStyles[status] || "bg-slate-100 text-slate-600"
    }`}
  >
    {status}
  </span>
);

const ManageCoupons = () => {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const [redemptionsCoupon, setRedemptionsCoupon] = useState(null);
  const [redemptions, setRedemptions] = useState([]);
  const [loadingRedemptions, setLoadingRedemptions] = useState(false);

  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.discountType = typeFilter;
      const res = await axios.get(`${API_BASE_URL}/coupons`, { params });
      setCoupons(res.data);
    } catch (e) {
      console.error(e);
      alertError("Failed to load coupons");
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/coupons/analytics`);
      setAnalytics(res.data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchCoupons();
    fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, typeFilter]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(fetchCoupons, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const toggleStatus = (coupon) => {
    const next = coupon.status === "inactive" ? "active" : "inactive";
    confirmAction(
      `Are you sure you want to ${next === "active" ? "activate" : "deactivate"} coupon "${coupon.code}"?`,
      async () => {
        try {
          await axios.patch(`${API_BASE_URL}/coupons/${coupon._id}/status`, { status: next });
          fetchCoupons();
          fetchAnalytics();
          alertSuccess(`Coupon ${next === "active" ? "activated" : "deactivated"}`);
        } catch {
          alertError("Status update failed");
        }
      }
    );
  };

  const deleteCoupon = (coupon) => {
    confirmAction(
      `Delete coupon "${coupon.code}"? Order history is preserved, but the coupon can no longer be used.`,
      async () => {
        try {
          await axios.delete(`${API_BASE_URL}/coupons/${coupon._id}`);
          fetchCoupons();
          fetchAnalytics();
          alertSuccess("Coupon deleted");
        } catch {
          alertError("Delete failed");
        }
      },
      { title: "Delete Coupon", confirmText: "Delete" }
    );
  };

  const openRedemptions = async (coupon) => {
    setRedemptionsCoupon(coupon);
    setRedemptions([]);
    setLoadingRedemptions(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/coupons/${coupon._id}/redemptions`);
      setRedemptions(res.data);
    } catch {
      alertError("Failed to load usage history");
    } finally {
      setLoadingRedemptions(false);
    }
  };

  const exportCsv = async (coupon) => {
    try {
      const res = await axios.get(`${API_BASE_URL}/coupons/${coupon._id}/export`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: "text/csv" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `coupon-${coupon.code}-usage.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      alertSuccess("Usage report exported");
    } catch {
      alertError("Export failed");
    }
  };

  const statCards = analytics
    ? [
        { label: "Total Coupons", value: analytics.totalCoupons, icon: TicketPercent, color: "border-blue-400", text: "text-blue-500" },
        { label: "Active Coupons", value: analytics.activeCoupons, icon: BadgePercent, color: "border-green-400", text: "text-green-500" },
        { label: "Expired Coupons", value: analytics.expiredCoupons, icon: CalendarClock, color: "border-red-400", text: "text-red-500" },
        { label: "Total Redemptions", value: analytics.totalRedemptions, icon: Users, color: "border-indigo-400", text: "text-indigo-500" },
        { label: "Discount Given", value: `₹${analytics.totalDiscountAmount}`, icon: TrendingUp, color: "border-amber-400", text: "text-amber-500" },
        {
          label: "Most Used",
          value: analytics.mostUsedCoupon ? analytics.mostUsedCoupon.code : "—",
          sub: analytics.mostUsedCoupon ? `${analytics.mostUsedCoupon.totalUses} uses` : "No redemptions yet",
          icon: TrendingUp,
          color: "border-purple-400",
          text: "text-purple-500",
        },
      ]
    : [];

  return (
    <div className="p-6 min-h-screen">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3">
            <TicketPercent className="text-[#E5B236]" /> Coupons & Discounts
          </h1>
          <p className="text-slate-500 text-sm mt-1">Manage promo codes, usage limits and discount analytics</p>
        </div>
        <button
          onClick={() => navigate("/add-coupon")}
          className="flex items-center gap-2 px-5 py-3 bg-[#E5B236] hover:bg-[#d4a12f] text-white rounded-xl font-bold transition-all"
        >
          <Plus size={18} /> Add Coupon
        </button>
      </div>

      {/* ANALYTICS */}
      {analytics && (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
          {statCards.map((s) => (
            <div key={s.label} className={`p-5 bg-white rounded-3xl border shadow-sm border-l-4 ${s.color}`}>
              <s.icon size={18} className={s.text} />
              <p className="text-[10px] font-black uppercase text-slate-500 tracking-wider mt-2">{s.label}</p>
              <p className="text-xl font-black text-slate-800 mt-1 truncate">{s.value}</p>
              {s.sub && <p className="text-[10px] text-slate-400 font-bold mt-0.5">{s.sub}</p>}
            </div>
          ))}
        </div>
      )}

      {/* FILTERS */}
      <div className="bg-white px-4 py-4 rounded-3xl shadow-sm border border-slate-200 mb-6 flex flex-col md:flex-row gap-3">
        <div className="flex items-center flex-1 bg-slate-50 rounded-xl px-3">
          <Search className="text-slate-400 mr-2" size={18} />
          <input
            type="text"
            placeholder="Search by coupon code or name..."
            className="w-full bg-transparent py-2.5 outline-none text-sm font-medium text-slate-700"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 outline-none focus:border-[#E5B236]"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="scheduled">Scheduled</option>
          <option value="expired">Expired</option>
          <option value="exhausted">Exhausted</option>
        </select>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 outline-none focus:border-[#E5B236]"
        >
          <option value="">All Types</option>
          <option value="percentage">Percentage</option>
          <option value="fixed">Fixed Amount</option>
        </select>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400">
            <Loader2 className="animate-spin mr-2" /> Loading coupons...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[900px]">
              <thead className="border-b border-slate-200 bg-slate-50/50">
                <tr>
                  <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Coupon</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Discount</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500 text-center">Uses</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Discount Given</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Expiry</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500 text-center">Status</th>
                  <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-16 text-center text-slate-400 font-semibold">
                      No coupons found. Create your first coupon to get started.
                    </td>
                  </tr>
                )}
                {coupons.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/60 transition-all">
                    <td className="px-6 py-4">
                      <div className="font-black text-slate-800 font-mono">{c.code}</div>
                      <div className="text-xs text-slate-500 font-semibold">{c.name}</div>
                      {c.firstOrderOnly && (
                        <span className="text-[9px] font-black uppercase text-purple-500">First order only</span>
                      )}
                      {c.freeShipping && (
                        <span className="text-[9px] font-black uppercase text-blue-500 ml-1">Free shipping</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="font-black text-slate-700">
                        {c.discountType === "percentage" ? `${c.discountValue}%` : `₹${c.discountValue}`}
                      </span>
                      <div className="text-[10px] text-slate-400 font-bold">
                        {c.discountType === "percentage" && c.maxDiscountAmount
                          ? `max ₹${c.maxDiscountAmount}`
                          : c.minOrderAmount > 0
                          ? `min ₹${c.minOrderAmount}`
                          : "no conditions"}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="font-black text-slate-700">
                        {c.usageCount}
                        {c.usageLimit != null ? ` / ${c.usageLimit}` : " / ∞"}
                      </span>
                      <div className="text-[10px] text-slate-400 font-bold">
                        {c.stats?.totalUses || 0} redeemed
                      </div>
                    </td>
                    <td className="px-6 py-4 font-black text-slate-700">
                      ₹{(c.stats?.totalDiscount || 0).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-slate-600">
                      {c.expiryDate ? new Date(c.expiryDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <StatusBadge status={c.derivedStatus} />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => openRedemptions(c)}
                          className="p-2 bg-slate-100 text-slate-600 hover:bg-indigo-500 hover:text-white rounded-xl transition-all"
                          title="View usage"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => exportCsv(c)}
                          className="p-2 bg-slate-100 text-slate-600 hover:bg-emerald-500 hover:text-white rounded-xl transition-all"
                          title="Export usage report"
                        >
                          <Download size={16} />
                        </button>
                        <button
                          onClick={() => navigate(`/edit-coupon/${c._id}`)}
                          className="p-2 bg-slate-100 text-slate-600 hover:bg-[#E5B236] hover:text-white rounded-xl transition-all"
                          title="Edit coupon"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => toggleStatus(c)}
                          className={`p-2 rounded-xl transition-all ${
                            c.status === "inactive"
                              ? "bg-slate-100 text-slate-600 hover:bg-green-500 hover:text-white"
                              : "bg-slate-100 text-slate-600 hover:bg-orange-500 hover:text-white"
                          }`}
                          title={c.status === "inactive" ? "Activate" : "Deactivate"}
                        >
                          {c.status === "inactive" ? <Power size={16} /> : <PowerOff size={16} />}
                        </button>
                        <button
                          onClick={() => deleteCoupon(c)}
                          className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-xl transition-all"
                          title="Delete coupon"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* REDEMPTIONS MODAL */}
      {redemptionsCoupon && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-3xl shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center">
              <div>
                <h2 className="font-black text-xl text-slate-800 uppercase tracking-tight">
                  Usage — {redemptionsCoupon.code}
                </h2>
                <p className="text-xs text-slate-500 font-bold mt-1">
                  {redemptionsCoupon.name} • {redemptions.length} redemption(s)
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => exportCsv(redemptionsCoupon)}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-500 hover:text-white rounded-xl text-sm font-bold transition-all"
                >
                  <Download size={15} /> Export CSV
                </button>
                <button
                  onClick={() => setRedemptionsCoupon(null)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-all"
                >
                  <X size={22} className="text-slate-600" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto">
              {loadingRedemptions ? (
                <div className="flex items-center justify-center py-16 text-slate-400">
                  <Loader2 className="animate-spin mr-2" /> Loading...
                </div>
              ) : redemptions.length === 0 ? (
                <p className="text-center text-slate-400 font-semibold py-16">
                  This coupon hasn't been used yet.
                </p>
              ) : (
                <table className="w-full text-left">
                  <thead className="border-b border-slate-200 bg-slate-50/50 sticky top-0">
                    <tr>
                      <th className="px-6 py-3 text-[10px] font-black uppercase text-slate-500">Customer</th>
                      <th className="px-6 py-3 text-[10px] font-black uppercase text-slate-500">Order</th>
                      <th className="px-6 py-3 text-[10px] font-black uppercase text-slate-500">Order Amount</th>
                      <th className="px-6 py-3 text-[10px] font-black uppercase text-slate-500">Discount</th>
                      <th className="px-6 py-3 text-[10px] font-black uppercase text-slate-500">Date</th>
                      <th className="px-6 py-3 text-[10px] font-black uppercase text-slate-500">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {redemptions.map((r) => (
                      <tr key={r._id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-3">
                          <div className="font-bold text-sm text-slate-800">{r.customerName || "—"}</div>
                          <div className="text-xs text-slate-500">{r.customerEmail}</div>
                        </td>
                        <td className="px-6 py-3 text-sm font-mono font-bold text-slate-600">
                          #{r.order?._id ? String(r.order._id).slice(-6).toUpperCase() : "—"}
                        </td>
                        <td className="px-6 py-3 text-sm font-bold text-slate-700">₹{r.orderAmount}</td>
                        <td className="px-6 py-3 text-sm font-black text-green-600">-₹{r.discountAmount}</td>
                        <td className="px-6 py-3 text-xs font-semibold text-slate-500">
                          {new Date(r.createdAt).toLocaleString()}
                        </td>
                        <td className="px-6 py-3">
                          <StatusBadge status={r.status === "used" ? "active" : "inactive"} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageCoupons;
