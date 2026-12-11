import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { req } from "./api.js";
import { Cargando } from "./ui.jsx";
import { Kpi, m0, pct } from "./Reportes.jsx";

const VER_VENTAS = ["admin", "consulta", "director_general", "director_comercial", "supervisor", "gerente", "sucursal"];
const PUESTO = { admin: "Administrador", consulta: "Consulta", director_general: "Dirección general", director_comercial: "Dirección comercial", supervisor: "Supervisión de tiendas", gerente: "Gerencia de tienda", sucursal: "Sucursal", encargado: "Encargado de zona", ecommerce: "E-commerce" };

function saludo() { const h = new Date().getHours(); return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches"; }

// Historia en tres pasos: qué pasa (ventas) -> qué necesita tu atención -> qué hacer ahora.
export default function Inicio({ yo, resumen }) {
  const r = yo.rol;
  const [rep, setRep] = useState(null); const [pend, setPend] = useState(null);
  useEffect(() => {
    if (VER_VENTAS.includes(r)) req("/api/reportes/anual").then(setRep).catch(() => setRep({ vacio: true, relato: [] }));
    else if (r === "ecommerce") req("/api/ecommerce").then(setRep).catch(() => setRep({ vacio: true, relato: [] }));
    else setRep({ vacio: true, relato: [], sinVentas: true });
    if (r === "admin") req("/api/pendientes").then(setPend).catch(() => {});
  }, [r]);

  const tareas = [];
  if (resumen.por_validar > 0) tareas.push({ n: resumen.por_validar, t: resumen.por_validar === 1 ? "solicitud espera tu porcentaje de descuento" : "solicitudes esperan tu porcentaje de descuento", a: "/validar", b: "Asignar porcentaje" });
  if (resumen.por_aplicar > 0) tareas.push({ n: resumen.por_aplicar, t: resumen.por_aplicar === 1 ? "descuento autorizado vence hoy" : "descuentos autorizados vencen hoy", a: "/aplicar", b: "Aplicar en R1" });
  if (resumen.rechazadas > 0) tareas.push({ n: resumen.rechazadas, t: resumen.rechazadas === 1 ? "solicitud rechazada por corregir" : "solicitudes rechazadas por corregir", a: "/mias", b: "Revisar" });
  if (pend && pend.total > 0) tareas.push({ n: pend.total, t: pend.urgentes ? `datos por cargar, ${pend.urgentes} urgente(s)` : "datos por cargar para completar los reportes", a: "/admin", b: "Ver pendientes", urgente: pend.urgentes > 0 });
  const puedeNueva = ["sucursal", "gerente", "admin"].includes(r);
  const ventas = VER_VENTAS.includes(r) || r === "ecommerce";
  const destino = r === "ecommerce" ? "/ventas/ecommerce" : "/ventas";

  return (<>
    <section className="rk-hero">
      <p className="rk-hero__kicker">{PUESTO[r] || r}{yo.sucursal ? " · " + yo.sucursal : ""}</p>
      <h1>{saludo()}, {yo.nombre.split(" ")[0]}</h1>
    </section>

    {ventas && <section aria-labelledby="h-pasa">
      <h2 id="h-pasa" className="rk-sec">1 · Qué está pasando</h2>
      {!rep ? <Cargando /> : rep.vacio ? <div className="cl-card rk-historia"><p>{rep.relato?.[0] || "Aún no hay ventas cargadas."}</p></div> : (
        <div className="cl-card rk-historia">
          <p className="rk-historia__titular">{rep.relato[0]}</p>
          {rep.relato.slice(1, 3).map((x, i) => <p key={i} className="cl-muted">{x}</p>)}
          {rep.acumulado != null && <div className="rk-row" style={{ marginTop: 8 }}>
            <Kpi t={`Acumulado ${rep.anio}`} v={m0(rep.acumulado)} s="meses completos" />
            {rep.acumulado_anterior ? <Kpi t={`Contra ${rep.anterior}`} v={(rep.acumulado >= rep.acumulado_anterior ? "▲ " : "▼ ") + pct(Math.abs((rep.acumulado / rep.acumulado_anterior - 1) * 100))} s="mismo periodo" /> : null}
            {rep.acumulado_presupuesto ? <Kpi t="Contra presupuesto" v={pct(rep.acumulado / rep.acumulado_presupuesto * 100)} s={"de " + m0(rep.acumulado_presupuesto)} /> : null}
          </div>}
          <Link className="cl-btn" to={destino} style={{ marginTop: 8 }}>Ver el detalle de ventas</Link>
        </div>)}
    </section>}

    <section aria-labelledby="h-atn">
      <h2 id="h-atn" className="rk-sec">{ventas ? "2 · Qué necesita tu atención" : "Qué necesita tu atención"}</h2>
      {tareas.length === 0 ? <div className="rk-ok">Todo al día: no tienes pendientes.</div> : (
        <div className="rk-tareas">{tareas.map((t) => (
          <Link key={t.a + t.n} to={t.a} className={"cl-card rk-tarea" + (t.urgente ? " rk-tarea--urgente" : "")}>
            <span className="rk-tarea__n">{t.n}</span><span className="rk-tarea__t">{t.t}</span><span className="rk-tarea__b">{t.b} →</span>
          </Link>))}</div>)}
    </section>

    {(puedeNueva || ventas) && <section aria-labelledby="h-ahora">
      <h2 id="h-ahora" className="rk-sec">{ventas ? "3 · Qué hacer ahora" : "Qué hacer ahora"}</h2>
      <div className="rk-row" style={{ justifyContent: "flex-start" }}>
        {puedeNueva && <Link className="cl-btn cl-btn--primary" to="/nueva">Nueva solicitud de descuento</Link>}
        {["admin", "consulta", "director_general", "director_comercial"].includes(r) && <Link className="cl-btn" to="/ventas/rentabilidad">Revisar rentabilidad de productos</Link>}
        {["admin", "ecommerce", "director_general"].includes(r) && r !== "ecommerce" && <Link className="cl-btn" to="/ventas/ecommerce">Ver e-commerce</Link>}
      </div>
    </section>}
  </>);
}
