import React, { useEffect, useState, useCallback } from "react";
import { descargar, req, money, fecha } from "./api.js";
import { Cargando, useToast } from "./ui.jsx";

const fx = (iso) => iso ? fecha(iso + "T12:00:00") : "";

function Selector({ texto, onFile, ocupado, primario }) {
  return <label className={"cl-btn" + (primario ? " cl-btn--primary" : "")} style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
    {ocupado ? "Procesando..." : texto}<input type="file" accept=".xlsx,.xlsm" hidden disabled={ocupado} onChange={(e) => { const f = e.target.files[0]; e.target.value = ""; if (f) onFile(f); }} /></label>;
}

function CargaVentas({ onListo }) {
  const toast = useToast(); const [arch, setArch] = useState(null); const [r, setR] = useState(null); const [ocupado, setOcupado] = useState(false);
  async function enviar(file, confirmar) {
    setOcupado(true);
    const form = new FormData(); form.append("archivo", file);
    try { const x = await req("/api/ventas/cargar?confirmar=" + confirmar, { method: "POST", form }); setR(x); if (x.aplicado) { toast("ok", "Ventas cargadas"); setArch(null); onListo(); } }
    catch (e) { setR(null); toast("error", e.mensaje + (e.detalle?.errores ? " — " + e.detalle.errores.slice(0, 3).join("; ") : "")); }
    finally { setOcupado(false); }
  }
  function elegir(f) { setArch(f); setR(null); enviar(f, false); }
  return (<>
    <p>Sube el Excel del reporte de ventas <strong>tal como sale de SAP</strong> (sin cambiar encabezados). Primero se revisa y te muestro qué pasaría; hasta que confirmes no se guarda nada.
      Si un documento ya estaba cargado, <strong>se reemplaza</strong> (no se duplica), así que puedes volver a subir el mismo día o periodos que se traslapan.</p>
    <Selector texto="Elegir archivo de ventas" onFile={elegir} ocupado={ocupado} primario={!r} />
    {arch && <span className="cl-muted" style={{ marginLeft: 8 }}>{arch.name}</span>}
    {r && <div style={{ marginTop: 16 }}>
      <p><strong>{r.lineas}</strong> líneas en <strong>{r.documentos}</strong> documentos · del <strong>{fx(r.desde)}</strong> al <strong>{fx(r.hasta)}</strong> · venta neta <strong>{money(r.neto)}</strong> (sin IVA, ya con cancelaciones).
        {r.documentos_a_reemplazar > 0 && <> <strong>{r.documentos_a_reemplazar}</strong> documentos ya existían y se reemplazarán.</>}</p>
      {r.sin_maestro.length > 0 && <p className="cl-error">Almacenes sin registrar en el maestro: {r.sin_maestro.join(", ")}. Se cargan igual, pero no tendrán nombre correcto ni supervisor hasta subir la tabla de almacenes.</p>}
      {r.n_errores > 0 && <div className="cl-error"><p>{r.n_errores} filas con error; corrige el archivo para poder cargar:</p><ul>{r.errores.map((x) => <li key={x}>{x}</li>)}</ul></div>}
      <table className="cl-table"><thead><tr><th>Almacén (SAP)</th><th>Líneas</th><th>Venta neta</th><th>Maestro</th></tr></thead>
        <tbody>{r.almacenes.map((a) => <tr key={a.almacen}><td>{a.almacen}</td><td>{a.lineas}</td><td>{money(a.neto)}</td><td>{a.registrado ? "Sí" : "Falta"}</td></tr>)}</tbody></table>
      {!r.aplicado && <div style={{ marginTop: 12 }}><button className="cl-btn cl-btn--primary" disabled={ocupado || r.n_errores > 0} onClick={() => enviar(arch, true)}>{ocupado ? "Cargando..." : "Confirmar y cargar"}</button>
        <button className="cl-btn cl-btn--ghost" onClick={() => { setR(null); setArch(null); }}>Cancelar</button></div>}
    </div>}</>);
}

function Almacenes({ refresca, onListo }) {
  const toast = useToast(); const [d, setD] = useState(null); const [ocupado, setOcupado] = useState(false);
  const cargar = useCallback(() => req("/api/ventas/almacenes").then(setD).catch((e) => toast("error", e.mensaje)), [toast]);
  useEffect(() => { cargar(); }, [cargar, refresca]);
  async function subir(file) {
    setOcupado(true); const form = new FormData(); form.append("archivo", file);
    try { const x = await req("/api/ventas/almacenes/importar", { method: "POST", form }); toast("ok", `${x.creados} nuevos, ${x.actualizados} actualizados`); cargar(); onListo(); }
    catch (e) { toast("error", e.mensaje); } finally { setOcupado(false); }
  }
  const [rb, setRb] = useState(null);
  async function subirBase(file) {
    setOcupado(true); setRb(null); const form = new FormData(); form.append("archivo", file);
    try { setRb(await req("/api/ventas/base/importar", { method: "POST", form })); toast("ok", "Base importada"); cargar(); onListo(); }
    catch (e) { toast("error", e.mensaje); } finally { setOcupado(false); }
  }
  if (!d) return <Cargando />;
  return (<>
    <p><strong>Base completa:</strong> sube el libro DATOS SUCURSALES (Excel) con las hojas <strong>SUCURSALES Y ALMACENES</strong>, <strong>PRESUPUESTO</strong>, <strong>VENTAS OFFLINE</strong> y <strong>PRESUPUESTO 2025 VS 2026 TIENDA</strong> (venta mensual 2025 para comparar). Cada hoja que traiga reemplaza lo anterior; las demás se ignoran. Se puede volver a subir cuando cambie algo.</p>
    <Selector texto="Subir libro de la base" onFile={subirBase} ocupado={ocupado} primario />
    {rb && <div style={{ margin: "12px 0" }}>
      {rb.almacenes && <p>Almacenes: <strong>{rb.almacenes.creados}</strong> nuevos, <strong>{rb.almacenes.actualizados}</strong> actualizados.</p>}
      {rb.presupuesto && <p>Presupuesto: <strong>{rb.presupuesto.filas}</strong> meses-sucursal ({fx(rb.presupuesto.desde)} a {fx(rb.presupuesto.hasta)}); {rb.presupuesto.omitidas_no_existe} omitidos por "No existe", {rb.presupuesto.invalidas} sin monto.
        {rb.presupuesto.sin_almacen.length > 0 && <span className="cl-error"> Sin almacén en el maestro: {rb.presupuesto.sin_almacen.join(", ")}.</span>}</p>}
      {rb.historial_2025 && <p>Historial 2025: <strong>{rb.historial_2025.filas}</strong> meses-tienda de <strong>{rb.historial_2025.tiendas}</strong> tiendas, total {money(rb.historial_2025.total)}.</p>}
      {rb.metas && <p>Metas: <strong>{rb.metas.filas}</strong> registros de <strong>{rb.metas.vendedores}</strong> vendedor(es).</p>}
    </div>}
    <hr style={{ margin: "16px 0" }} />
    <p>Solo tabla de almacenes (opcional): une el código de SAP con el nombre correcto, supervisor, ciudad y estatus. Sube la tabla <strong>ALMACENES</strong> (columnas ALMACEN, Nombre de almacén, CIUDAD, ESTADO, SUPERVISOR, ESTATUS, TIPO DE ALMACEN, CLASIFICACION); si el código ya existe, se actualiza.</p>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0" }}>
      <button className="cl-btn" onClick={() => descargar("/api/ventas/plantilla-almacenes", "almacenes.xlsx").catch((e) => toast("error", e.mensaje))}>Descargar plantilla (con los códigos ya vistos en ventas)</button>
      <Selector texto="Subir tabla de almacenes" onFile={subir} ocupado={ocupado} primario />
    </div>
    {d.sin_maestro.length > 0 && <p className="cl-error">Códigos en ventas sin registrar ({d.sin_maestro.length}): {d.sin_maestro.join(", ")}</p>}
    {d.maestro.length === 0 ? <p className="cl-muted">Aún no hay almacenes registrados.</p> :
      <table className="cl-table"><thead><tr><th>Código</th><th>Nombre</th><th>Ciudad</th><th>Estado</th><th>Supervisor</th><th>Estatus</th><th>Tipo</th></tr></thead>
        <tbody>{d.maestro.map((a) => <tr key={a.codigo}><td>{a.codigo}</td><td>{a.nombre}</td><td>{a.ciudad}</td><td>{a.estado}</td><td>{a.supervisor}</td><td>{a.estatus}</td><td>{a.tipo}</td></tr>)}</tbody></table>}</>);
}

function Cargado({ refresca }) {
  const [d, setD] = useState(null);
  useEffect(() => { req("/api/ventas/cargas").then(setD).catch(() => setD([])); }, [refresca]);
  if (!d) return <Cargando />;
  if (!d.length) return <p className="cl-muted">Todavía no hay ventas cargadas.</p>;
  return <table className="cl-table"><thead><tr><th>Fecha</th><th>Almacenes</th><th>Líneas</th><th>Venta neta</th></tr></thead>
    <tbody>{d.map((x) => <tr key={x.fecha}><td>{fx(x.fecha)}</td><td>{x.almacenes}</td><td>{x.lineas}</td><td>{money(x.neto)}</td></tr>)}</tbody></table>;
}

function Costos({ onListo }) {
  const toast = useToast(); const [r, setR] = useState(null); const [ocupado, setOcupado] = useState(false);
  async function subir(file) {
    setOcupado(true); setR(null); const form = new FormData(); form.append("archivo", file);
    try { setR(await req("/api/pendientes/costos/importar", { method: "POST", form })); toast("ok", "Costos cargados"); onListo(); } catch (e) { toast("error", e.mensaje); } finally { setOcupado(false); }
  }
  return (<>
    <p>Costo por SKU (<strong>sin IVA</strong>) y, si quieres, su <strong>categoría</strong> (Agricultura, Construcción, Bombeo…). Con esto se calculan margen, utilidad y la matriz de rentabilidad. Si el SKU también está en el catálogo de descuentos, ahí se actualiza su costo para el semáforo de margen. Lo que dejes vacío no cambia lo que ya hay.</p>
    <p className="cl-muted">La plantilla trae los SKU vendidos que todavía no tienen costo, de mayor a menor venta.</p>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <button className="cl-btn" onClick={() => descargar("/api/pendientes/plantilla-costos", "costos_por_sku.xlsx").catch((e) => toast("error", e.mensaje))}>Descargar plantilla (SKU sin costo)</button>
      <Selector texto="Subir costos y categorías" onFile={subir} ocupado={ocupado} primario />
    </div>
    {r && <p style={{ marginTop: 12 }}><strong>{r.nuevos}</strong> SKU nuevos, <strong>{r.actualizados}</strong> actualizados, <strong>{r.invalidos}</strong> con costo inválido (omitidos); <strong>{r.actualizados_en_catalogo_de_descuentos}</strong> también en el catálogo de descuentos.</p>}</>);
}

export default function Ventas({ inicial = "carga", onCambio }) {
  const [sub, setSub] = useState(inicial); const [n, setN] = useState(0); const sube = () => { setN((x) => x + 1); onCambio && onCambio(); };
  const S = [["carga", "Cargar ventas"], ["cargado", "Lo ya cargado"], ["almacenes", "Almacenes y base"], ["costos", "Costos y categorías"]];
  return (<>
    <div className="cl-tabs" role="tablist" style={{ marginBottom: 12 }}>{S.map(([k, t]) => <button key={k} role="tab" aria-selected={sub === k} onClick={() => setSub(k)}>{t}</button>)}</div>
    {sub === "carga" && <CargaVentas onListo={sube} />}{sub === "cargado" && <Cargado refresca={n} />}{sub === "almacenes" && <Almacenes refresca={n} onListo={sube} />}{sub === "costos" && <Costos onListo={sube} />}</>);
}


const NIV = { urgente: ["Urgente", "#b3261e", "#fbeae8"], atencion: ["Atención", "#b7791f", "#fdf3df"], pendiente: ["Pendiente", "#1d5fa8", "#e8eefa"] };
const SUBS = { cargar: ["ventas", "carga", "Cargar ventas"], almacenes: ["ventas", "almacenes", "Subir base"], costos: ["ventas", "costos", "Cargar costos"], usuarios: ["usuarios", null, "Ir a usuarios"] };

export function Pendientes({ ir, onCuenta }) {
  const toast = useToast(); const [d, setD] = useState(null);
  const cargar = useCallback(() => req("/api/pendientes").then((x) => { setD(x); onCuenta && onCuenta(x.total); }).catch((e) => toast("error", e.mensaje)), [toast, onCuenta]);
  useEffect(() => { cargar(); }, [cargar]);
  if (!d) return <Cargando />;
  return (<>
    <p>Lo que falta cargar o configurar para que los reportes estén completos. Se calcula con lo que hay en el sistema; al subir la información desaparece solo.</p>
    {d.total === 0 && <p><strong>Todo al día.</strong></p>}
    <div style={{ display: "grid", gap: 10 }}>{d.pendientes.map((p) => { const [t, c, bg] = NIV[p.nivel]; const a = SUBS[p.donde]; return (
      <div key={p.clave} className="cl-card" style={{ borderLeft: `4px solid ${c}`, background: bg }}>
        <div style={{ display: "flex", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}><b style={{ color: c }}>{t}</b><b>{p.titulo}</b></div>
        <div style={{ marginTop: 4 }}>{p.detalle}</div>
        {a && <button className="cl-btn" style={{ marginTop: 8 }} onClick={() => ir(a[0], a[1])}>{a[2]}</button>}
      </div>); })}</div>
    <button className="cl-btn cl-btn--ghost" style={{ marginTop: 12 }} onClick={cargar}>Actualizar</button></>);
}
