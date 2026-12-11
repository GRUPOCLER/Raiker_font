import React, { useEffect, useState } from "react";
import { req, money } from "./api.js";
import { Cargando, Vacio } from "./ui.jsx";

export default function Tablero() {
  const [dias, setDias] = useState(30); const [d, setD] = useState(null); const [err, setErr] = useState("");
  useEffect(() => { setD(null); req("/api/tablero?dias=" + dias).then(setD).catch((e) => setErr(e.mensaje)); }, [dias]);
  return (
    <>
      <div className="cl-pagehead"><h1>Panorama de descuentos</h1>
        <div className="cl-segmented" role="group" aria-label="Periodo">
          {[[7, "7 días"], [30, "30 días"], [90, "90 días"]].map(([n, t]) => <button key={n} aria-pressed={dias === n} onClick={() => setDias(n)}>{t}</button>)}
        </div></div>
      {err && <div className="rk-aviso" role="alert">{err}</div>}
      {!d && !err ? <Cargando /> : d && (
        <>
          <div className="cl-kpis">
            <div className="cl-kpi"><div className="cl-kpi__label">Solicitudes</div><div className="cl-kpi__value">{d.total}</div><div className="cl-kpi__note">Últimos {d.dias} días</div></div>
            <div className="cl-kpi"><div className="cl-kpi__label">Guardadas</div><div className="cl-kpi__value">{d.estados.guardada}</div><div className="cl-kpi__note">{d.estados.autorizada} autorizadas por aplicar</div></div>
            <div className="cl-kpi"><div className="cl-kpi__label">Descuento aplicado</div><div className="cl-kpi__value">{money(d.monto_aplicado)}</div><div className="cl-kpi__note">{d.estados.aplicada} aplicadas</div></div>
            <div className="cl-kpi"><div className="cl-kpi__label">Tiempo de validacion</div><div className="cl-kpi__value">{d.horas_validacion_prom ?? "-"}{d.horas_validacion_prom != null ? " h" : ""}</div><div className="cl-kpi__note">{d.estados.rechazada} rechazadas · {d.estados.vencida} vencidas</div></div>
          </div>
          <h2 className="rk-sec">Por sucursal</h2>
          {d.por_sucursal.length === 0 ? <Vacio titulo="Sin solicitudes en el periodo" /> : (
            <div className="cl-tablewrap"><table className="cl-table">
              <thead><tr><th>Sucursal</th><th className="cl-num">Solicitudes</th><th className="cl-num">Autorizado</th><th className="cl-num">Rechazadas</th></tr></thead>
              <tbody>{d.por_sucursal.map((s) => <tr key={s.sucursal}><td>{s.sucursal}</td><td className="cl-num">{s.solicitudes}</td><td className="cl-num">{money(s.autorizado)}</td><td className="cl-num">{s.rechazadas}</td></tr>)}</tbody>
            </table></div>)}
        </>)}
    </>
  );
}
