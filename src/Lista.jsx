import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { req, money, fecha } from "./api.js";
import { Estado, Vacio, Cargando } from "./ui.jsx";

const TITULOS = { mias: "Mis solicitudes", validar: "Por asignar porcentaje", aplicar: "Descuentos por aplicar", todas: "Solicitudes" };
const AYUDA = {
  validar: "Solicitudes guardadas de tu sucursal, sin porcentaje. No aparecen las que capturaste tú.",
  aplicar: "Autorizadas de tu zona. Vencen al terminar eldía de la autorización.",
};

export default function Lista({ vista, yo }) {
  const nav = useNavigate();
  const [items, setItems] = useState(null); const [err, setErr] = useState("");
  const [estado, setEstado] = useState(""); const [q, setQ] = useState(""); const [suc, setSuc] = useState("");
  const [sucs, setSucs] = useState([]);
  const puedeCrear = ["sucursal", "gerente", "admin"].includes(yo.rol) && vista === "mias";
  const verSuc = ["admin", "consulta"].includes(yo.rol) && vista === "todas";
  useEffect(() => { if (verSuc) req("/api/sucursales").then(setSucs).catch(() => {}); }, [verSuc]);
  useEffect(() => {
    setItems(null); setErr("");
    const p = new URLSearchParams({ vista }); if (estado) p.set("estado", estado); if (q.trim()) p.set("q", q.trim()); if (suc) p.set("sucursal_id", suc);
    const t = setTimeout(() => req("/api/solicitudes?" + p).then(setItems).catch((e) => setErr(e.mensaje)), q ? 300 : 0);
    return () => clearTimeout(t);
  }, [vista, estado, q, suc]);
  const colSuc = yo.rol !== "sucursal" && yo.rol !== "gerente";
  return (
    <>
      <div className="cl-pagehead">
        <h1>{TITULOS[vista]}</h1>
        {puedeCrear && <button className="cl-btn cl-btn--primary" onClick={() => nav("/nueva")}>Nueva solicitud</button>}
      </div>
      {AYUDA[vista] && <p className="cl-muted">{AYUDA[vista]}</p>}
      <div className="cl-filters">
        <div className="cl-field"><label htmlFor="fq">Buscar</label><input id="fq" className="cl-input" placeholder="Folio o cliente" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {!["validar", "aplicar"].includes(vista) && (
          <div className="cl-field"><label htmlFor="fe">Estatus</label>
            <select id="fe" className="cl-input" value={estado} onChange={(e) => setEstado(e.target.value)}>
              <option value="">Todos</option>{["guardada", "autorizada", "aplicada", "rechazada", "vencida"].map((e) => <option key={e} value={e}>{e[0].toUpperCase() + e.slice(1)}</option>)}
            </select></div>)}
        {verSuc && (
          <div className="cl-field"><label htmlFor="fs">Sucursal</label>
            <select id="fs" className="cl-input" value={suc} onChange={(e) => setSuc(e.target.value)}><option value="">Todas</option>{sucs.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></div>)}
        <span className="cl-spacer"></span>
        <button className="cl-btn cl-btn--ghost" onClick={() => { setQ(""); setEstado(""); setSuc(""); }}>Limpiar filtros</button>
      </div>
      {err && <div className="rk-aviso" role="alert">{err}</div>}
      {!items && !err ? <Cargando /> : items && items.length === 0 ? (
        <Vacio titulo="Sin solicitudes" texto={vista === "validar" ? "No hay solicitudes guardadas por asignar." : vista === "aplicar" ? "No hay descuentos pendientes de aplicar." : "No hay solicitudes con estos filtros."} />
      ) : items && (
        <div className="cl-tablewrap"><table className="cl-table">
          <thead><tr><th>Folio</th><th>Fecha</th>{colSuc || vista !== "mias" ? <th>Sucursal</th> : null}<th>Cliente</th><th className="cl-num">Total</th><th className="cl-num">Descuento</th><th>Estatus</th></tr></thead>
          <tbody>{items.map((s) => (
            <tr key={s.id} className="rk-click" tabIndex={0} onClick={() => nav("/solicitud/" + s.id)} onKeyDown={(e) => e.key === "Enter" && nav("/solicitud/" + s.id)}>
              <td className="cl-folio">{s.folio}</td><td>{fecha(s.creada_en)}</td>
              {colSuc || vista !== "mias" ? <td>{s.sucursal}</td> : null}
              <td>{s.cliente}</td><td className="cl-num">{money(s.total)}</td>
              <td className="cl-num">{s.monto_autorizado != null ? <>{money(s.monto_autorizado)} <span className="cl-muted">({s.pct_autorizado} %)</span></> : <span className="cl-muted">Por definir</span>}</td>
              <td><Estado e={s.estado} /></td>
            </tr>))}</tbody>
        </table></div>
      )}
    </>
  );
}
