// Tiny pub/sub alert API — dispatches a window event that AlertHost listens for.
// Replaces native alert()/confirm() with a styled in-app modal.

export const showAlert = ({ type = "info", title, message, confirmText = "OK", cancelText = "Cancel", onConfirm, danger = false }) => {
  window.dispatchEvent(
    new CustomEvent("admin:alert", {
      detail: { type, title, message, confirmText, cancelText, onConfirm, danger },
    })
  );
};

export const alertSuccess = (message, title = "Success") =>
  showAlert({ type: "success", title, message });

export const alertError = (message, title = "Error") =>
  showAlert({ type: "error", title, message });

export const alertInfo = (message, title = "Info") =>
  showAlert({ type: "info", title, message });

// For destructive/important actions that used window.confirm()
export const confirmAction = (message, onConfirm, { title = "Please Confirm", confirmText = "Confirm", danger = true } = {}) =>
  showAlert({ type: "confirm", title, message, confirmText, onConfirm, danger });
