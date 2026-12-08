import React, { useEffect, useState, useCallback } from "react";
import { CheckCircle2, XCircle, Info, HelpCircle, X } from "lucide-react";

const TYPE_STYLES = {
  success: {
    icon: CheckCircle2,
    iconWrap: "bg-emerald-100 text-emerald-600",
    button: "bg-emerald-600 hover:bg-emerald-700",
  },
  error: {
    icon: XCircle,
    iconWrap: "bg-rose-100 text-rose-600",
    button: "bg-rose-600 hover:bg-rose-700",
  },
  info: {
    icon: Info,
    iconWrap: "bg-sky-100 text-sky-600",
    button: "bg-sky-600 hover:bg-sky-700",
  },
  confirm: {
    icon: HelpCircle,
    iconWrap: "bg-amber-100 text-amber-600",
    button: "bg-amber-600 hover:bg-amber-700",
  },
};

const AlertHost = () => {
  const [alert, setAlert] = useState(null);

  useEffect(() => {
    const handler = (e) => setAlert(e.detail);
    window.addEventListener("admin:alert", handler);
    return () => window.removeEventListener("admin:alert", handler);
  }, []);

  const close = useCallback(() => setAlert(null), []);

  const handleConfirm = () => {
    if (alert?.onConfirm) alert.onConfirm();
    close();
  };

  useEffect(() => {
    if (!alert) return;
    const onKey = (e) => {
      if (e.key === "Escape") close();
      if (e.key === "Enter" && alert.type !== "confirm") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [alert, close]);

  if (!alert) return null;

  const { icon: Icon, iconWrap, button } = TYPE_STYLES[alert.type] || TYPE_STYLES.info;
  const isConfirm = alert.type === "confirm";

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={close}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden animate-[fadeIn_0.2s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end p-3 pb-0">
          <button
            onClick={close}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="px-6 pb-6 pt-2 text-center">
          <div className={`mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4 ${iconWrap}`}>
            <Icon size={28} />
          </div>

          {alert.title && (
            <h3 className="text-lg font-semibold text-gray-900 mb-1">{alert.title}</h3>
          )}
          {alert.message && (
            <p className="text-sm text-gray-500 whitespace-pre-line">{alert.message}</p>
          )}

          <div className="flex gap-3 mt-6">
            {isConfirm && (
              <button
                onClick={close}
                className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
              >
                {alert.cancelText || "Cancel"}
              </button>
            )}
            <button
              onClick={isConfirm ? handleConfirm : close}
              autoFocus={!isConfirm}
              className={`flex-1 px-4 py-2.5 text-sm font-medium text-white rounded-xl transition ${button}`}
            >
              {alert.confirmText || "OK"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AlertHost;
