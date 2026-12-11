import React, { useEffect, useState } from "react";
import { req, fecha } from "./api.js";
import { Cargando, useToast } from "./ui.jsx";
import { Kpi, Bloque, Lista, m0, n0, nombreMes } from "./Reportes.jsx";

export default function Ecommerce() {
  const toast = useToast(); const [mes, setMes] = useState(""); const [d, setD] = useState(null);
  useEffect(() => { req("/api/ecommerce?mes=" + mes).then(setD).catch((e) => toast("error", e.mensaje)); }, [mes, toast]);
  if (!d) return <Cargando />;
  return (<>
    <div className="cl-pagehead" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
      <h1>Ventas e-commerce</h1>
      {d.meses && <select className="cl-input" style={{ width: "auto" }} aria-label="Mes" value={d.mes} onChange={(e) => setMes(e.target.value)}>{d.meses.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}</select>}
    </div>
    {d.vacio ? <div className="cl-card"><p>{d.relato[0]}</p></div> : (<>
      <p className="cl-muted">Plataformas digitales (Mercado Libre, FULL, Amazon…), separadas de las tiendas. Corte {fecha(d.corte + "T12:00:00")}. Venta neta sin IVA, con cancelaciones descontadas.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Kpi t="Venta neta" v={m0(d.kpis.neto)} />
        <Kpi t="Pedidos" v={n0(d.kpis.pedidos)} s={d.kpis.ticket_prom != null ? "Ticket promedio " + m0(d.kpis.ticket_prom) : ""} />
      </div>
      <Bloque titulo="Lo importante"><ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>{d.relato.map((r, i) => <li key={i}>{r}</li>)}</ul></Bloque>
      {d.plataformas.length > 0 && <Bloque titulo="Por plataforma"><table className="cl-table"><thead><tr><th>Plataforma</th><th>Venta neta</th><th>Pedidos</th><th>Piezas</th></tr></thead>
        <tbody>{d.plataformas.map((p) => <tr key={p.plataforma}><td>{p.plataforma}</td><td>{m0(p.neto)}</td><td>{n0(p.pedidos)}</td><td>{n0(p.piezas)}</td></tr>)}</tbody></table></Bloque>}
      {d.mensual.length > 1 && <Bloque titulo="Venta por mes"><Lista filas={d.mensual.map((x) => ({ n: nombreMes(x.mes), v: x.neto }))} k="n" v="v" /></Bloque>}
      {d.categorias.length > 0 && <Bloque titulo="Tipo de producto"><Lista filas={d.categorias} k="nombre" v="neto" /></Bloque>}
      {d.grupos.length > 0 && <Bloque titulo="Grupos con más venta"><Lista filas={d.grupos} k="nombre" v="neto" /></Bloque>}
      {d.productos.length > 0 && <Bloque titulo="Productos más vendidos"><table className="cl-table"><thead><tr><th>SKU</th><th>Descripción</th><th>Piezas</th><th>Venta neta</th></tr></thead>
        <tbody>{d.productos.map((p) => <tr key={p.sku}><td>{p.sku}</td><td>{p.descripcion}</td><td>{n0(p.cantidad)}</td><td>{m0(p.neto)}</td></tr>)}</tbody></table></Bloque>}
      {d.dias.length > 1 && <Bloque titulo="Venta por día"><Lista filas={d.dias.map((x) => ({ n: fecha(x.fecha + "T12:00:00"), v: x.neto }))} k="n" v="v" /></Bloque>}
      <div className="cl-muted" style={{ marginTop: 16, fontSize: 13 }}>{d.avisos.map((a) => <div key={a}>• {a}</div>)}</div>
    </>)}
  </>);
}
