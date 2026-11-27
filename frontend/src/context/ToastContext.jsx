import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const counter = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (type, title, message = "", duration = 3800) => {
      counter.current += 1;
      const id = counter.current;
      setToasts((current) => [...current.slice(-3), { id, type, title, message }]);
      window.setTimeout(() => dismiss(id), duration);
      return id;
    },
    [dismiss]
  );

  const toast = {
    push,
    dismiss,
    success: (title, message) => push("success", title, message),
    error: (title, message) => push("error", title, message),
    info: (title, message) => push("info", title, message),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack">
        <AnimatePresence>
          {toasts.map((item) => {
            const Icon = ICONS[item.type] || Info;
            return (
              <motion.div
                key={item.id}
                className={`toast toast--${item.type}`}
                initial={{ opacity: 0, x: 56, scale: 0.94, filter: "blur(6px)" }}
                animate={{ opacity: 1, x: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, x: 40, scale: 0.96, filter: "blur(4px)" }}
                transition={{ type: "spring", stiffness: 360, damping: 30 }}
                onClick={() => dismiss(item.id)}
              >
                <span className="toast-icon">
                  <Icon size={18} />
                </span>
                <span className="toast-copy">
                  <strong>{item.title}</strong>
                  {item.message ? <small>{item.message}</small> : null}
                </span>
                <span className="toast-progress" />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}
