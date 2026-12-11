import React, { useEffect, useState } from "react";
import { req } from "./api.js";
import { Cargando, useToast } from "./ui.jsx";
import { Kpi, Bloque, m0, n0, nombreMes } from "./Reportes.jsx";

const COLOR = { estrella: "#e3f3e6", volumen: "#e6eefb", joya: "#fdf0d5", revisar: "#f6e4e2" };
const BORDE = { estrella: "#2a7d3f", volumen: "#1d5fa8", joya: "#b7791f", revisar: "#b3261e" };
const NOMBRE = { estrella: "Estrellas", volumen: "Volumen", joya: "Joyas", revisar: "Por revisar" };
const p1 = (v) => v == null ? "—" : v.toFixed(1) + "%";

export default function Rentabilidad({ ir }) {
  const toast = useToast();
  const [f, setF] = useState({ desde: "", hasta: "", categoria: "", grupo: "", q: "" }); const [q, setQ] = useState(""); const [d, setD] = useState(null);
  useEffect(() => { const t = setTimeout(() => setF((x) => ({ ...x, q })), 300); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const p = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    req("/api/rentabilidad?" + p).then(setD).catch((e) => toast("error", e.mensaje));
  }, [f, toast]);
  if (!d) return <Cargando />;
  if (d.vacio) return <div className="cl-card"><p>{d.aviso}</p></div>;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const sc = d.sin_costo;
  return (<>
    <div className="cl-pagehead"><h1>Rentabilidad de productos</h1></div>
    <p className="cl-muted">Tiendas físicas · {nombreMes(d.desde)} a {nombreMes(d.hasta)} · {d.total.skus} SKU con costo · categorías según {d.categoria_origen}. Utilidad bruta estimada con la venta que tiene costo.</p>
    {sc.skus > 0 && <div className="cl-card" style={{ borderLeft: "4px solid #b3261e", marginBottom: 12 }}>
      <b>Faltan costos:</b> {sc.skus} SKU vendidos (${n0(sc.neto)} de venta) no tienen costo y quedan fuera de la matriz. Mayores: {sc.ejemplos.map((e) => e.sku).join(", ")}.
      {ir && <> <button className="cl-btn" style={{ marginLeft: 8 }} onClick={() => ir("ventas", "costos")}>Cargar costos</button></>}
    </div>}
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "8px 0" }}>
      <label>Desde <input className="cl-input" style={{ width: "auto" }} type="month" value={f.desde || d.desde} onChange={set("desde")} /></label>
      <label>Hasta <input className="cl-input" style={{ width: "auto" }} type="month" value={f.hasta || d.hasta} onChange={set("hasta")} /></label>
      <select className="cl-input" style={{ width: "auto" }} aria-label="Categoría" value={f.categoria} onChange={set("categoria")}><option value="">Todas las categorías</option>{d.categorias.map((c) => <option key={c.nombre} value={c.nombre}>{c.nombre} · {c.skus}</option>)}</select>
      <input className="cl-input" style={{ width: 220 }} placeholder="Buscar SKU o producto" value={q} onChange={(e) => setQ(e.target.value)} />
    </div>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <Kpi t="Venta con costo" v={m0(d.total.neto)} s={`${d.total.skus} SKU`} />
      <Kpi t="Utilidad bruta estimada" v={m0(d.total.utilidad)} />
      <Kpi t="Margen bruto" v={p1(d.total.margen)} s="de la venta con costo" />
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "28px 1fr 1fr", gridTemplateRows: "auto auto auto", gap: 12, marginTop: 16, alignItems: "stretch" }}>
      <span />
      <div className="cl-muted" style={{ textAlign: "center", fontSize: 13 }}>Margen bajo</div><div className="cl-muted" style={{ textAlign: "center", fontSize: 13 }}>Margen alto</div>
      {[["Utilidad alta", ["volumen", "estrella"]], ["Utilidad baja", ["revisar", "joya"]]].map(([eje, claves]) => <React.Fragment key={eje}>
        <div className="cl-muted" style={{ writingMode: "vertical-rl", transform: "rotate(180deg)", textAlign: "center", fontSize: 13 }}>{eje}</div>
        {claves.map((c) => d.resumen.find((g) => g.clave === c)).map((g) => <button key={g.clave} onClick={() => setF({ ...f, grupo: f.grupo === g.clave ? "" : g.clave })} aria-pressed={f.grupo === g.clave}
        style={{ textAlign: "left", cursor: "pointer", padding: 14, borderRadius: 8, background: COLOR[g.clave], border: `2px solid ${f.grupo === g.clave ? BORDE[g.clave] : "transparent"}` }}>
        <div style={{ fontWeight: 700 }}>{g.nombre} · {g.skus} SKU</div><div>{g.criterio}</div><div style={{ marginTop: 4 }}>{g.accion}</div>
        <div className="cl-muted" style={{ marginTop: 6, fontSize: 13 }}>{g.participacion != null ? `${g.participacion}% de la venta · ${g.participacion_utilidad}% de la utilidad · margen ${p1(g.margen)}` : "sin ventas"}</div></button>)}
      </React.Fragment>)}
    </div>
    <p className="cl-muted" style={{ fontSize: 13 }}>Mismos 4 cuadrantes del forecast. Alta utilidad = {m0(d.umbrales.utilidad)} o más de utilidad bruta por SKU (cuartil superior). Alto margen = {p1(d.umbrales.margen)} o más (margen promedio ponderado). Toca un grupo para filtrar y otra vez para quitar el filtro.</p>
    {d.lecturas.length > 0 && <Bloque titulo="Lo importante"><ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>{d.lecturas.map((l, i) => <li key={i}>{l}</li>)}</ul></Bloque>}
    <Bloque titulo="Aportación por grupo">
      <table className="cl-table"><thead><tr><th>Grupo</th><th>SKU</th><th>Piezas</th><th>Venta neta</th><th>% venta</th><th>Costo estimado</th><th>Tickets con el SKU</th><th>Venta por ticket</th><th>Utilidad bruta</th><th>% utilidad</th><th>Margen</th></tr></thead>
        <tbody>{d.resumen.map((g) => <tr key={g.clave}><td>{g.nombre}</td><td>{g.skus}</td><td>{n0(g.piezas)}</td><td>{m0(g.neto)}</td><td>{p1(g.participacion)}</td><td>{m0(g.cogs)}</td><td>{n0(g.tickets)}</td><td>{m0(g.venta_por_ticket)}</td><td>{m0(g.utilidad)}</td><td>{p1(g.participacion_utilidad)}</td><td>{p1(g.margen)}</td></tr>)}
          <tr style={{ fontWeight: 700 }}><td>Total clasificado</td><td>{d.total.skus}</td><td>{n0(d.resumen.reduce((a, g) => a + g.piezas, 0))}</td><td>{m0(d.total.neto)}</td><td>100%</td><td>{m0(d.total.cogs)}</td><td></td><td></td><td>{m0(d.total.utilidad)}</td><td>100%</td><td>{p1(d.total.margen)}</td></tr></tbody></table>
    </Bloque>
    <Bloque titulo={f.grupo ? `${NOMBRE[f.grupo]} · ${d.n_filas} SKU` : `Productos · ${d.n_filas} SKU`} nota={d.n_filas > 300 ? "Se muestran los 300 con más utilidad." : ""}>
      <table className="cl-table"><thead><tr><th>SKU</th><th>Producto</th><th>Categoría</th><th>Piezas</th><th>Venta neta</th><th>Costo est.</th><th>Tickets</th><th>Utilidad bruta</th><th>Margen</th><th>Grupo</th></tr></thead>
        <tbody>{d.filas.map((r) => <tr key={r.sku}><td>{r.sku}</td><td>{r.descripcion}</td><td>{r.categoria}</td><td>{n0(r.piezas)}</td><td>{m0(r.neto)}</td><td>{m0(r.cogs)}</td><td>{n0(r.tickets)}</td><td>{m0(r.utilidad)}</td><td>{p1(r.margen)}</td>
          <td><span style={{ background: COLOR[r.grupo], border: `1px solid ${BORDE[r.grupo]}`, borderRadius: 10, padding: "1px 8px", whiteSpace: "nowrap" }}>{NOMBRE[r.grupo]}</span></td></tr>)}</tbody></table>
    </Bloque>
  </>);
}
