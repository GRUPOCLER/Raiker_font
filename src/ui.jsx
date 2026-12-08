import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((tipo, texto) => {
    const id = Math.random();
    setItems((x) => [...x, { id, tipo, texto }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 5000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="cl-toasts" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className="cl-toast" role={i.tipo === "error" ? "alert" : "status"}>
            <strong className={i.tipo === "error" ? "is-error" : "is-ok"}>{i.tipo === "error" ? "Error" : "Listo"}</strong> {i.texto}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function Modal({ titulo, children, acciones, onClose }) {
  useEffect(() => {
    const f = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);
  return (
    <div className="cl-scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="cl-modal" role="dialog" aria-modal="true" aria-label={titulo}>
        <h2>{titulo}</h2>
        {children}
        <div className="cl-modal__actions">{acciones}</div>
      </div>
    </div>
  );
}

export function Campo({ label, id, ayuda, error, children }) {
  return (
    <div className="cl-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <span className="cl-error">{error}</span> : ayuda ? <span className="cl-help">{ayuda}</span> : null}
    </div>
  );
}

const EST = {
  pendiente: ["pendiente", "Pendiente"], autorizada: ["proceso", "Autorizada"], aplicada: ["completado", "Aplicada"],
  rechazada: ["error", "Rechazada"], vencida: ["neutro", "Vencida"],
};
export const Estado = ({ e }) => <span className={"cl-badge cl-badge--" + (EST[e]?.[0] || "neutro")}>{EST[e]?.[1] || e}</span>;

export const Vacio = ({ titulo, texto, children }) => (
  <div className="cl-empty"><h3>{titulo}</h3>{texto && <p>{texto}</p>}{children}</div>
);
export const Cargando = () => <div style={{ padding: 16, display: "grid", gap: 8 }}><div className="cl-skeleton" /><div className="cl-skeleton" style={{ width: "70%" }} /></div>;
