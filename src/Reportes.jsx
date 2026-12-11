import React, { useEffect, useState } from "react";
import { req, money, fecha } from "./api.js";
import { Cargando, useToast } from "./ui.jsx";

const NIVELES = [["director_general", "Director general"], ["director_comercial", "Director comercial"], ["supervisor", "Supervisor de tiendas"], ["gerente", "Gerente de tienda"]];
export const n0 = (v) => v == null ? "—" : new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(v);
export const m0 = (v) => v == null ? "—" : "$" + n0(v);
export const pct = (v) => v == null ? "s/d" : Math.round(v) + "%";
export const MES = ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const nombreMes = (m) => { const [y, x] = m.split("-"); return MES[+x] + " " + y; };

// estado del avance contra lo esperado a la fecha: siempre con texto, no solo color
function Estado({ v }) {
  if (v == null) return <span className="cl-muted">s/d</span>;
  const [t, c] = v >= 100 ? ["En ritmo", "var(--brand-verde, #2a7d3f)"] : v >= 70 ? ["Atención", "#b7791f"] : ["Rezagada", "var(--danger, #b3261e)"];
  return <span style={{ color: c, fontWeight: 600 }}>{pct(v)} · {t}</span>;
}

function Barra({ valor, max, color = "var(--chart-1, #1d5fa8)" }) {
  const w = max > 0 ? Math.max(0, Math.min(100, valor / max * 100)) : 0;
  return <div style={{ background: "var(--border, #e4e4e4)", height: 8, borderRadius: 4, minWidth: 80 }}><div style={{ width: w + "%", height: 8, borderRadius: 4, background: color }} /></div>;
}

export function Kpi({ t, v, s }) {
  return <div className="cl-card" style={{ padding: 14, flex: "1 1 170px" }}><div className="cl-muted" style={{ fontSize: 13 }}>{t}</div>
    <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2 }}>{v}</div>{s && <div className="cl-muted" style={{ fontSize: 12 }}>{s}</div>}</div>;
}

export function Bloque({ titulo, children, nota }) {
  return <section className="cl-card" style={{ marginTop: 16 }}><h3 style={{ margin: "0 0 8px" }}>{titulo}</h3>{nota && <p className="cl-muted" style={{ marginTop: 0 }}>{nota}</p>}<div style={{ overflowX: "auto" }}>{children}</div></section>;
}

export function Lista({ filas, k, v, vf = m0 }) {
  const max = Math.max(...filas.map((f) => f[v]), 1);
  return <table className="cl-table"><tbody>{filas.map((f) => <tr key={f[k]}><td>{f[k]}</td><td style={{ width: "40%" }}><Barra valor={f[v]} max={max} /></td><td style={{ textAlign: "right", whiteSpace: "nowrap" }}>{vf(f[v])}</td></tr>)}</tbody></table>;
}

function PorNivel({ yo, nivel, sup, suc }) {
  const toast = useToast();
  const esAdm = ["admin", "consulta"].includes(yo.rol);
  const [mes, setMes] = useState(""); const [d, setD] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams({ mes, ...(esAdm ? { nivel } : {}), ...(esAdm && nivel === "supervisor" && sup ? { supervisor: sup } : {}), ...(esAdm && nivel === "gerente" && suc ? { sucursal: suc } : {}) });
    req("/api/reportes?" + q).then(setD).catch((e) => toast("error", e.mensaje));
  }, [mes, nivel, sup, suc, esAdm, toast]);
  if (!d) return <Cargando />;
  const niv = d.nivel;
  const k = d.kpis;
  const tiendas = (d.tiendas || []).filter((t) => t.canal === "sucursal");
  const otros = (d.tiendas || []).filter((t) => t.canal !== "sucursal");
  return (<>
    {d.meses && <div style={{ display: "flex", justifyContent: "flex-end" }}><select className="cl-input" style={{ width: "auto" }} aria-label="Mes" value={d.mes} onChange={(e) => setMes(e.target.value)}>{d.meses.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}</select></div>}
    {d.vacio ? <div className="cl-card"><p>{d.relato[0]}</p></div> : (<>
      <p className="cl-muted">Corte al {fecha(d.corte + "T12:00:00")} · {k.dias_cargados} día(s) con venta cargada · el mes lleva {pct(d.esperado_pct)} transcurrido. Venta neta sin IVA, con cancelaciones descontadas.</p>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Kpi t="Venta neta" v={m0(k.neto)} s={`${k.tiendas_con_venta} tienda(s)`} />
        <Kpi t="Tickets" v={n0(k.tickets)} s={k.ticket_prom != null ? "Ticket promedio " + m0(k.ticket_prom) : ""} />
        <Kpi t="Presupuesto del mes" v={m0(k.presupuesto)} s={k.avance != null ? "Avance " + pct(k.avance) : "sin presupuesto"} />
        <Kpi t="Contra lo esperado" v={pct(k.vs_esperado)} s="a ritmo lineal del mes" />
      </div>
      <Bloque titulo="Lo importante">
        <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>{d.relato.map((r, i) => <li key={i}>{r}</li>)}</ul>
      </Bloque>

      {d.supervisores.length > 0 && <Bloque titulo="Por supervisor" nota="Presupuesto y venta de las tiendas de cada supervisor.">
        <table className="cl-table"><thead><tr><th>Supervisor</th><th>Tiendas</th><th>Venta neta</th><th>Presupuesto</th><th>Avance</th><th>Contra lo esperado</th></tr></thead>
          <tbody>{d.supervisores.map((s) => <tr key={s.supervisor}><td>{s.supervisor}</td><td>{s.tiendas}</td><td>{m0(s.neto)}</td><td>{m0(s.presupuesto)}</td><td>{pct(s.avance)}</td><td><Estado v={s.vs_esperado} /></td></tr>)}</tbody></table>
      </Bloque>}

      {tiendas.length > 0 && <Bloque titulo={niv === "gerente" ? "Tu tienda" : "Tiendas"} nota={niv === "gerente" ? "" : "Ordenadas por venta neta del periodo."}>
        <table className="cl-table"><thead><tr><th>Tienda</th>{niv !== "supervisor" && niv !== "gerente" && <th>Supervisor</th>}<th>Venta neta</th><th>Tickets</th><th>Ticket prom.</th><th>Presupuesto</th><th>Avance</th><th>Contra lo esperado</th></tr></thead>
          <tbody>{tiendas.map((t) => <tr key={t.sucursal}><td>{t.sucursal}{t.clasificacion ? <span className="cl-muted"> · {t.clasificacion}</span> : ""}{t.abierta === false ? <b style={{ color: "var(--danger, #b3261e)" }}> · Cerrada</b> : ""}</td>{niv !== "supervisor" && niv !== "gerente" && <td>{t.supervisor || "—"}</td>}
            <td>{m0(t.neto)}</td><td>{n0(t.tickets)}</td><td>{m0(t.ticket_prom)}</td><td>{m0(t.presupuesto)}</td><td>{pct(t.avance)}</td><td><Estado v={t.vs_esperado} /></td></tr>)}</tbody></table>
      </Bloque>}

      {Object.keys(d.canales).length > 0 && <Bloque titulo="Tiendas y otros almacenes" nota="El e-commerce no se incluye: tiene su propio reporte.">
        <Lista filas={[["sucursal", "Tiendas"], ["otros", "Otros almacenes (no son tiendas)"], ["sin_maestro", "Sin clasificar"]].filter(([c]) => d.canales[c]).map(([c, t]) => ({ n: t, v: d.canales[c] }))} k="n" v="v" />
        {otros.length > 0 && <p className="cl-muted" style={{ marginTop: 8 }}>{otros.map((o) => `${o.sucursal}: ${m0(o.neto)}`).join(" · ")}</p>}
      </Bloque>}

      {d.vendedores.length > 0 && <Bloque titulo="Vendedores" nota="Por código de empleado de SAP."><Lista filas={d.vendedores} k="vendedor" v="neto" /></Bloque>}
      {["director_comercial", "supervisor", "gerente"].includes(niv) && d.categorias.length > 0 && <Bloque titulo="Tipo de producto"><Lista filas={d.categorias} k="nombre" v="neto" /></Bloque>}
      {["director_comercial", "supervisor", "gerente"].includes(niv) && d.grupos.length > 0 && <Bloque titulo="Grupos con más venta"><Lista filas={d.grupos} k="nombre" v="neto" /></Bloque>}
      {["director_comercial", "supervisor", "gerente"].includes(niv) && d.productos.length > 0 && <Bloque titulo="Productos más vendidos">
        <table className="cl-table"><thead><tr><th>SKU</th><th>Descripción</th><th>Piezas</th><th>Venta neta</th></tr></thead><tbody>{d.productos.map((p) => <tr key={p.sku}><td>{p.sku}</td><td>{p.descripcion}</td><td>{n0(p.cantidad)}</td><td>{m0(p.neto)}</td></tr>)}</tbody></table></Bloque>}
      {d.dias.length > 1 && <Bloque titulo="Venta por día"><Lista filas={d.dias.map((x) => ({ n: fecha(x.fecha + "T12:00:00"), v: x.neto }))} k="n" v="v" /></Bloque>}
      <div className="cl-muted" style={{ marginTop: 16, fontSize: 13 }}>{d.avisos.map((a) => <div key={a}>• {a}</div>)}</div>
    </>)}
  </>);
}

// ---------- Resumen anual: la vista principal ----------
function Linea({ meses, anio, anterior, prom }) {
  const W = 760, H = 300, L = 64, R = 16, T = 16, B = 34;
  const vals = meses.flatMap((m) => [m.actual, m.anterior, m.presupuesto]).filter((v) => v != null);
  const max = Math.max(...vals, 1) * 1.08;
  const x = (i) => L + (W - L - R) * (i / 11), y = (v) => T + (H - T - B) * (1 - v / max);
  const sub = (k) => { let out = "", on = false; meses.forEach((m, i) => { if (m[k] == null) { on = false; return; } out += (on ? "L" : "M") + x(i).toFixed(1) + " " + y(m[k]).toFixed(1) + " "; on = true; }); return out; };
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => max * t / 1.08);
  const M = (v) => v >= 1e6 ? (v / 1e6).toFixed(0) + "M" : v >= 1e3 ? (v / 1e3).toFixed(0) + "k" : String(v);
  return <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", maxWidth: 900 }} role="img" aria-label={`Venta mensual de tiendas ${anio} contra ${anterior}`}>
    {ticks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--border, #e4e4e4)" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--ink-3, #666)">{M(t)}</text></g>)}
    {meses.map((m, i) => <text key={m.mes} x={x(i)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--ink-3, #666)">{m.nombre.slice(0, 3)}</text>)}
    {prom && <><line x1={L} x2={W - R} y1={y(prom)} y2={y(prom)} stroke="var(--ink-3, #666)" strokeDasharray="5 4" /><text x={W - R} y={y(prom) - 5} textAnchor="end" fontSize="11" fill="var(--ink-3, #666)">Promedio {M(prom)}</text></>}
    <path d={sub("anterior")} fill="none" stroke="#8a8a8a" strokeWidth="2" />
    <path d={sub("presupuesto")} fill="none" stroke="#b7791f" strokeWidth="1.5" strokeDasharray="2 3" />
    <path d={sub("actual")} fill="none" stroke="var(--chart-1, #1d5fa8)" strokeWidth="2.5" />
    {meses.map((m, i) => m.actual != null && <circle key={m.mes} cx={x(i)} cy={y(m.actual)} r="4" fill={m.parcial ? "var(--surface, #fff)" : "var(--chart-1, #1d5fa8)"} stroke="var(--chart-1, #1d5fa8)" strokeWidth="2"><title>{`${m.nombre} ${anio}: ${m0(m.actual)}${m.parcial ? " (mes en curso)" : ""}`}</title></circle>)}
    {meses.map((m, i) => m.anterior != null && <circle key={"a" + m.mes} cx={x(i)} cy={y(m.anterior)} r="3" fill="#8a8a8a"><title>{`${m.nombre} ${anterior}: ${m0(m.anterior)}`}</title></circle>)}
  </svg>;
}

function Anual({ yo, nivel, sup, suc }) {
  const toast = useToast(); const esAdm = ["admin", "consulta"].includes(yo.rol);
  const [anio, setAnio] = useState(""); const [d, setD] = useState(null);
  useEffect(() => {
    const q = new URLSearchParams({ ...(anio ? { anio } : {}), ...(esAdm ? { nivel } : {}), ...(esAdm && nivel === "supervisor" && sup ? { supervisor: sup } : {}), ...(esAdm && nivel === "gerente" && suc ? { sucursal: suc } : {}) });
    req("/api/reportes/anual?" + q).then(setD).catch((e) => toast("error", e.mensaje));
  }, [anio, nivel, sup, suc, esAdm, toast]);
  if (!d) return <Cargando />;
  if (d.vacio) return <div className="cl-card"><p>{d.relato[0]}</p></div>;
  const var_ = d.acumulado_anterior ? (d.acumulado / d.acumulado_anterior - 1) * 100 : null;
  return (<>
    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
      <p className="cl-muted" style={{ margin: 0 }}>Venta neta de tiendas (sin IVA, con cancelaciones). Corte {d.corte ? fecha(d.corte + "T12:00:00") : ""}.</p>
      <select className="cl-input" style={{ width: "auto" }} aria-label="Año" value={d.anio} onChange={(e) => setAnio(e.target.value)}>{d.anios.map((a) => <option key={a} value={a}>{a}</option>)}</select>
    </div>
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
      <Kpi t={`Acumulado ${d.anio}`} v={m0(d.acumulado)} s="meses completos" />
      <Kpi t={`Mismo periodo ${d.anterior}`} v={m0(d.acumulado_anterior)} s={var_ != null ? (var_ >= 0 ? "▲ " : "▼ ") + pct(Math.abs(var_)) + " vs año anterior" : "sin comparativo"} />
      <Kpi t="Promedio mensual" v={m0(d.promedio)} s="meses completos" />
      <Kpi t="Contra presupuesto" v={d.acumulado_presupuesto ? pct(d.acumulado / d.acumulado_presupuesto * 100) : "s/d"} s={d.acumulado_presupuesto ? "de " + m0(d.acumulado_presupuesto) : ""} />
    </div>
    <Bloque titulo={`Venta mensual ${d.anio} contra ${d.anterior}`}>
      <Linea meses={d.meses} anio={d.anio} anterior={d.anterior} prom={d.promedio} />
      <div className="cl-muted" style={{ fontSize: 13, display: "flex", gap: 16, flexWrap: "wrap" }}>
        <span><b style={{ color: "var(--chart-1, #1d5fa8)" }}>━</b> {d.anio} (círculo vacío = mes en curso)</span><span><b style={{ color: "#8a8a8a" }}>━</b> {d.anterior}</span><span><b style={{ color: "#b7791f" }}>┅</b> Presupuesto</span><span>┄ Promedio mensual</span></div>
    </Bloque>
    <Bloque titulo="Lo importante"><ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>{d.relato.map((r, i) => <li key={i}>{r}</li>)}</ul></Bloque>
    <Bloque titulo="Detalle por mes">
      <table className="cl-table"><thead><tr><th>Mes</th><th>{d.anio}</th><th>{d.anterior}</th><th>Variación</th><th>Presupuesto</th><th>Tickets</th><th>Ticket prom.</th></tr></thead>
        <tbody>{d.meses.map((m) => <tr key={m.mes}><td><span style={{ textTransform: "capitalize" }}>{m.nombre}</span>{m.parcial ? " (en curso)" : ""}</td><td>{m0(m.actual)}</td><td>{m0(m.anterior)}</td>
          <td>{m.var_pct == null ? "—" : (m.var_pct >= 0 ? "▲ " : "▼ ") + pct(Math.abs(m.var_pct))}</td><td>{m0(m.presupuesto)}</td><td>{m.tickets != null ? n0(m.tickets) : "—"}</td><td>{m0(m.ticket_prom)}</td></tr>)}</tbody></table>
    </Bloque>
    {d.tiendas.length > 0 && <Bloque titulo="Tiendas: acumulado contra el año anterior" nota="Mismos meses completos en ambos años.">
      <table className="cl-table"><thead><tr><th>Tienda</th><th>{d.anio}</th><th>{d.anterior}</th><th>Variación</th></tr></thead>
        <tbody>{d.tiendas.map((t) => <tr key={t.sucursal}><td>{t.sucursal}</td><td>{m0(t.actual)}</td><td>{m0(t.anterior)}</td><td>{t.var_pct == null ? "—" : (t.var_pct >= 0 ? "▲ " : "▼ ") + pct(Math.abs(t.var_pct))}</td></tr>)}</tbody></table></Bloque>}
    <div className="cl-muted" style={{ marginTop: 16, fontSize: 13 }}>{d.avisos.map((a) => <div key={a}>• {a}</div>)}</div>
  </>);
}

export default function Reportes({ yo }) {
  const toast = useToast(); void toast;
  const esAdm = ["admin", "consulta"].includes(yo.rol);
  const [tab, setTab] = useState("anual"); const [nivel, setNivel] = useState("director_general"); const [sup, setSup] = useState(""); const [suc, setSuc] = useState("");
  const [op, setOp] = useState(null);
  useEffect(() => { if (esAdm) req("/api/reportes").then((x) => setOp(x.opciones)).catch(() => {}); }, [esAdm]);
  const titulo = esAdm ? NIVELES.find(([v]) => v === nivel)[1] : { director_general: "Director general", director_comercial: "Director comercial", supervisor: "Supervisor de tiendas", gerente: "Gerente de tienda", sucursal: "Gerente de tienda" }[yo.rol] || "";
  return (<>
    <div className="cl-pagehead" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
      <h1>Ventas de tiendas · {titulo}</h1>
      {esAdm && <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <select className="cl-input" aria-label="Nivel" value={nivel} onChange={(e) => { setNivel(e.target.value); setSup(""); setSuc(""); }}>{NIVELES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        {nivel === "supervisor" && op && <select className="cl-input" aria-label="Supervisor" value={sup} onChange={(e) => setSup(e.target.value)}><option value="">Elige supervisor…</option>{op.supervisores.map((s) => <option key={s}>{s}</option>)}</select>}
        {nivel === "gerente" && op && <select className="cl-input" aria-label="Tienda" value={suc} onChange={(e) => setSuc(e.target.value)}><option value="">Elige tienda…</option>{op.sucursales.map((s) => <option key={s}>{s}</option>)}</select>}
      </div>}
    </div>
    <div className="cl-tabs" role="tablist" style={{ marginBottom: 12 }}>{[["anual", "Resumen anual"], ["nivel", "Mes en curso por nivel"]].map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
    {tab === "anual" ? <Anual yo={yo} nivel={nivel} sup={sup} suc={suc} /> : <PorNivel yo={yo} nivel={nivel} sup={sup} suc={suc} />}
  </>);
}
