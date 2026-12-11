import React, { useEffect, useState } from "react";
import { req, money, fecha } from "./api.js";
import { Cargando, useToast } from "./ui.jsx";

const NIVELES = [["director_general", "Director general"], ["director_comercial", "Director comercial"], ["supervisor", "Supervisor de tiendas"], ["gerente", "Gerente de tienda"]];
const n0 = (v) => v == null ? "—" : new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(v);
const m0 = (v) => v == null ? "—" : "$" + n0(v);
const pct = (v) => v == null ? "s/d" : Math.round(v) + "%";
const MES = ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const nombreMes = (m) => { const [y, x] = m.split("-"); return MES[+x] + " " + y; };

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

function Kpi({ t, v, s }) {
  return <div className="cl-card" style={{ padding: 14, flex: "1 1 170px" }}><div className="cl-muted" style={{ fontSize: 13 }}>{t}</div>
    <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.2 }}>{v}</div>{s && <div className="cl-muted" style={{ fontSize: 12 }}>{s}</div>}</div>;
}

function Bloque({ titulo, children, nota }) {
  return <section className="cl-card" style={{ marginTop: 16 }}><h3 style={{ margin: "0 0 8px" }}>{titulo}</h3>{nota && <p className="cl-muted" style={{ marginTop: 0 }}>{nota}</p>}<div style={{ overflowX: "auto" }}>{children}</div></section>;
}

function Lista({ filas, k, v, vf = m0 }) {
  const max = Math.max(...filas.map((f) => f[v]), 1);
  return <table className="cl-table"><tbody>{filas.map((f) => <tr key={f[k]}><td>{f[k]}</td><td style={{ width: "40%" }}><Barra valor={f[v]} max={max} /></td><td style={{ textAlign: "right", whiteSpace: "nowrap" }}>{vf(f[v])}</td></tr>)}</tbody></table>;
}

export default function Reportes({ yo }) {
  const toast = useToast();
  const esAdm = ["admin", "consulta"].includes(yo.rol);
  const [mes, setMes] = useState(""); const [nivel, setNivel] = useState("director_general"); const [sup, setSup] = useState(""); const [suc, setSuc] = useState("");
  const [d, setD] = useState(null);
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
    <div className="cl-pagehead" style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between" }}>
      <h1>Reportes · {d.nivel_nombre}</h1>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {esAdm && <select className="cl-input" aria-label="Nivel" value={nivel} onChange={(e) => { setNivel(e.target.value); setSup(""); setSuc(""); }}>{NIVELES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}
        {esAdm && nivel === "supervisor" && d.opciones && <select className="cl-input" aria-label="Supervisor" value={sup} onChange={(e) => setSup(e.target.value)}><option value="">Elige supervisor…</option>{d.opciones.supervisores.map((s) => <option key={s}>{s}</option>)}</select>}
        {esAdm && nivel === "gerente" && d.opciones && <select className="cl-input" aria-label="Tienda" value={suc} onChange={(e) => setSuc(e.target.value)}><option value="">Elige tienda…</option>{d.opciones.sucursales.map((s) => <option key={s}>{s}</option>)}</select>}
        {d.meses && <select className="cl-input" aria-label="Mes" value={d.mes} onChange={(e) => setMes(e.target.value)}>{d.meses.map((m) => <option key={m} value={m}>{nombreMes(m)}</option>)}</select>}
      </div>
    </div>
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
          <tbody>{tiendas.map((t) => <tr key={t.sucursal}><td>{t.sucursal}{t.clasificacion ? <span className="cl-muted"> · {t.clasificacion}</span> : ""}</td>{niv !== "supervisor" && niv !== "gerente" && <td>{t.supervisor || "—"}</td>}
            <td>{m0(t.neto)}</td><td>{n0(t.tickets)}</td><td>{m0(t.ticket_prom)}</td><td>{m0(t.presupuesto)}</td><td>{pct(t.avance)}</td><td><Estado v={t.vs_esperado} /></td></tr>)}</tbody></table>
      </Bloque>}

      {Object.keys(d.canales).length > 0 && <Bloque titulo="Por canal" nota="Tiendas físicas, plataformas digitales (e-commerce) y otros almacenes.">
        <Lista filas={[["sucursal", "Tiendas"], ["ecommerce", "Plataformas digitales"], ["otros", "Otros almacenes"], ["sin_maestro", "Sin clasificar"]].filter(([c]) => d.canales[c]).map(([c, t]) => ({ n: t, v: d.canales[c] }))} k="n" v="v" />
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
