import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import {
  TicketPercent,
  Save,
  RefreshCw,
  X,
  Check,
  Loader2,
} from "lucide-react";
import { API_BASE_URL } from "../../components/Api";
import { alertSuccess, alertError } from "../../utils/alert";

const emptyForm = {
  code: "",
  name: "",
  description: "",
  discountType: "percentage",
  discountValue: "",
  minOrderAmount: "0",
  maxDiscountAmount: "",
  startDate: "",
  expiryDate: "",
  usageLimit: "",
  perCustomerLimit: "1",
  firstOrderOnly: false,
  applicableCategories: [],
  applicableProducts: [],
  freeShipping: false,
  status: "active",
};

const toLocalInput = (dateStr) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const MultiSelect = ({ label, items, selected, onChange, getLabel, getValue, placeholder }) => {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter((i) => getLabel(i).toLowerCase().includes(q));
  }, [items, query, getLabel]);

  const toggle = (value) => {
    onChange(
      selected.includes(value)
        ? selected.filter((v) => v !== value)
        : [...selected, value]
    );
  };

  return (
    <div>
      <label className="text-sm font-bold text-slate-600">{label}</label>
      <p className="text-[11px] text-slate-400 mb-2">Leave empty to apply to all</p>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder || "Search..."}
        className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#E5B236] mb-2"
      />
      <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
        {filtered.length === 0 && (
          <p className="p-3 text-xs text-slate-400">No matches</p>
        )}
        {filtered.map((item) => {
          const value = getValue(item);
          const checked = selected.includes(value);
          return (
            <label
              key={value}
              className={`flex items-center gap-2 px-3 py-2 text-sm cursor-pointer hover:bg-amber-50 ${
                checked ? "bg-amber-50 font-semibold" : "text-slate-600"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggle(value)}
                className="accent-[#E5B236]"
              />
              <span className="truncate">{getLabel(item)}</span>
            </label>
          );
        })}
      </div>
      {selected.length > 0 && (
        <p className="text-[11px] text-[#b8860b] mt-1 font-semibold">
          {selected.length} selected
        </p>
      )}
    </div>
  );
};

const CouponForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState(emptyForm);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [fetching, setFetching] = useState(isEdit);

  useEffect(() => {
    const fetchMeta = async () => {
      try {
        const [catRes, prodRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/categories`),
          axios.get(`${API_BASE_URL}/products`, { params: { limit: "all" } }),
        ]);
        setCategories(Array.isArray(catRes.data) ? catRes.data : catRes.data.categories || []);
        setProducts(prodRes.data.products || prodRes.data || []);
      } catch (e) {
        console.error(e);
      }
    };
    fetchMeta();

    if (isEdit) {
      axios
        .get(`${API_BASE_URL}/coupons/${id}`)
        .then((res) => {
          const c = res.data;
          setForm({
            code: c.code || "",
            name: c.name || "",
            description: c.description || "",
            discountType: c.discountType || "percentage",
            discountValue: c.discountValue ?? "",
            minOrderAmount: c.minOrderAmount ?? "0",
            maxDiscountAmount: c.maxDiscountAmount ?? "",
            startDate: toLocalInput(c.startDate),
            expiryDate: toLocalInput(c.expiryDate),
            usageLimit: c.usageLimit ?? "",
            perCustomerLimit: c.perCustomerLimit ?? "",
            firstOrderOnly: !!c.firstOrderOnly,
            applicableCategories: c.applicableCategories || [],
            applicableProducts: (c.applicableProducts || []).map((p) =>
              typeof p === "object" ? p._id : p
            ),
            freeShipping: !!c.freeShipping,
            status: c.status || "active",
          });
        })
        .catch(() => alertError("Failed to load coupon"))
        .finally(() => setFetching(false));
    }
  }, [id, isEdit]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const generateCode = async () => {
    setGenerating(true);
    try {
      const res = await axios.get(`${API_BASE_URL}/coupons/generate-code`);
      set("code", res.data.code);
    } catch {
      alertError("Failed to generate code");
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.discountValue || !form.startDate || !form.expiryDate) {
      alertError("Please fill all required fields");
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount) || 0,
        maxDiscountAmount: form.maxDiscountAmount === "" ? null : Number(form.maxDiscountAmount),
        usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
        perCustomerLimit: form.perCustomerLimit === "" ? null : Number(form.perCustomerLimit),
        startDate: new Date(form.startDate).toISOString(),
        expiryDate: new Date(form.expiryDate).toISOString(),
      };
      if (isEdit) {
        await axios.put(`${API_BASE_URL}/coupons/${id}`, payload);
        alertSuccess("Coupon updated successfully");
      } else {
        await axios.post(`${API_BASE_URL}/coupons`, payload);
        alertSuccess("Coupon created successfully");
      }
      navigate("/manage-coupons");
    } catch (err) {
      alertError(err.response?.data?.message || "Failed to save coupon");
    } finally {
      setLoading(false);
    }
  };

  const inputCls =
    "w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-[#E5B236] bg-white";
  const labelCls = "block text-sm font-bold text-slate-600 mb-1.5";

  if (fetching) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-400">
        <Loader2 className="animate-spin mr-2" /> Loading coupon...
      </div>
    );
  }

  return (
    <div className="p-6 min-h-screen">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-black text-slate-800 flex items-center gap-3">
          <TicketPercent className="text-[#E5B236]" />
          {isEdit ? "Edit Coupon" : "Create Coupon"}
        </h1>
        <button
          onClick={() => navigate("/manage-coupons")}
          className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50"
        >
          <X size={16} /> Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8 max-w-5xl">
        {/* Code & Name */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <label className={labelCls}>Coupon Code *</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={form.code}
                onChange={(e) => set("code", e.target.value.toUpperCase())}
                placeholder="e.g. SAVE20"
                className={`${inputCls} font-mono font-bold uppercase`}
                required
              />
              <button
                type="button"
                onClick={generateCode}
                disabled={generating}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-bold text-slate-600 flex items-center gap-2 whitespace-nowrap"
                title="Auto-generate code"
              >
                {generating ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                Generate
              </button>
            </div>
          </div>
          <div>
            <label className={labelCls}>Coupon Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Diwali Special 20% Off"
              className={inputCls}
              required
            />
          </div>
        </div>

        <div className="mb-6">
          <label className={labelCls}>Description</label>
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={2}
            placeholder="Internal note about this coupon"
            className={`${inputCls} resize-none`}
          />
        </div>

        {/* Discount */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div>
            <label className={labelCls}>Discount Type *</label>
            <select
              value={form.discountType}
              onChange={(e) => set("discountType", e.target.value)}
              className={inputCls}
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (₹)</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>
              Discount Value * {form.discountType === "percentage" ? "(%)" : "(₹)"}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.discountValue}
              onChange={(e) => set("discountValue", e.target.value)}
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className={labelCls}>
              Max Discount {form.discountType === "percentage" ? "(₹, optional)" : ""}
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.maxDiscountAmount}
              onChange={(e) => set("maxDiscountAmount", e.target.value)}
              disabled={form.discountType !== "percentage"}
              placeholder={form.discountType === "percentage" ? "No cap" : "N/A"}
              className={`${inputCls} disabled:bg-slate-50 disabled:text-slate-400`}
            />
          </div>
        </div>

        {/* Amounts & Dates */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div>
            <label className={labelCls}>Min Order Amount (₹)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.minOrderAmount}
              onChange={(e) => set("minOrderAmount", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Start Date *</label>
            <input
              type="datetime-local"
              value={form.startDate}
              onChange={(e) => set("startDate", e.target.value)}
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Expiry Date *</label>
            <input
              type="datetime-local"
              value={form.expiryDate}
              onChange={(e) => set("expiryDate", e.target.value)}
              className={inputCls}
              required
            />
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select
              value={form.status}
              onChange={(e) => set("status", e.target.value)}
              className={inputCls}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="scheduled">Scheduled</option>
            </select>
          </div>
        </div>

        {/* Usage limits */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div>
            <label className={labelCls}>Total Usage Limit</label>
            <input
              type="number"
              min="1"
              value={form.usageLimit}
              onChange={(e) => set("usageLimit", e.target.value)}
              placeholder="Unlimited"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Per Customer Limit</label>
            <input
              type="number"
              min="1"
              value={form.perCustomerLimit}
              onChange={(e) => set("perCustomerLimit", e.target.value)}
              placeholder="Unlimited"
              className={inputCls}
            />
          </div>
          <div className="flex items-end gap-6 pb-1">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.firstOrderOnly}
                onChange={(e) => set("firstOrderOnly", e.target.checked)}
                className="accent-[#E5B236] w-4 h-4"
              />
              <span className="text-sm font-semibold text-slate-600">First Order Only</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.freeShipping}
                onChange={(e) => set("freeShipping", e.target.checked)}
                className="accent-[#E5B236] w-4 h-4"
              />
              <span className="text-sm font-semibold text-slate-600">Free Shipping</span>
            </label>
          </div>
        </div>

        {/* Applicability */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <MultiSelect
            label="Applicable Categories"
            items={categories}
            selected={form.applicableCategories}
            onChange={(v) => set("applicableCategories", v)}
            getLabel={(c) => c.name}
            getValue={(c) => c.name}
            placeholder="Search categories..."
          />
          <MultiSelect
            label="Applicable Products"
            items={products}
            selected={form.applicableProducts}
            onChange={(v) => set("applicableProducts", v)}
            getLabel={(p) => `${p.name} (₹${p.price})`}
            getValue={(p) => p._id}
            placeholder="Search products..."
          />
        </div>

        <div className="flex gap-3 justify-end border-t border-slate-200 pt-6">
          <button
            type="button"
            onClick={() => navigate("/manage-coupons")}
            className="px-6 py-3 border border-slate-300 rounded-xl font-bold text-slate-600 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3 bg-[#E5B236] hover:bg-[#d4a12f] text-white rounded-xl font-bold flex items-center gap-2 transition-all disabled:opacity-60"
          >
            {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
            {isEdit ? "Update Coupon" : "Create Coupon"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CouponForm;
