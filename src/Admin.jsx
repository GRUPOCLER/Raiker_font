import React, { useEffect, useState, useCallback } from "react";
import { descargar, req, money, fecha } from "./api.js";
import { Modal, Campo, Cargando, useToast } from "./ui.jsx";
import { useLocation } from "react-router-dom";
import Ventas, { Pendientes } from "./Ventas.jsx";

const ROLES = [["sucursal", "Sucursal"], ["gerente", "Gerente"], ["encargado", "Encargado de aplicar"], ["consulta", "Consulta"], ["director_general", "Director general"], ["director_comercial", "Director comercial"], ["supervisor", "Supervisor de tiendas (su nombre debe ser igual al del maestro)"], ["ecommerce", "E-commerce"], ["admin", "Administrador"]];

export default function Admin() {
  const loc = useLocation(); const est = loc.state || {};
  const [tab, setTab] = useState(est.tab || "pendientes"); const [sub, setSub] = useState(est.sub || "carga"); const [cuenta, setCuenta] = useState(null);
  const ir = (t, s) => { setTab(t); if (s) setSub(s); };
  useEffect(() => { req("/api/pendientes").then((x) => setCuenta(x.total)).catch(() => {}); }, []);
  const T = [["pendientes", "Pendientes" + (cuenta ? ` (${cuenta})` : "")], ["ventas", "Cargar ventas y base"], ["catalogo", "Catálogo y precios"], ["reglas", "Reglas de descuento"], ["personas", "Personas y zonas"]];
  return (<>
    <div className="cl-pagehead"><h1>Administración</h1></div>
    <div className="cl-tabs" role="tablist">{T.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
    <div style={{ paddingTop: 16 }}>
      {tab === "personas" && <><Usuarios /><h2 className="rk-sec" style={{ marginTop: 32 }}>Zonas y sucursales</h2><Zonas /></>}{tab === "reglas" && <><Márgenes /><h2 className="rk-sec" style={{ marginTop: 32 }}>Descuentos preautorizados</h2><Preautorizados /></>}{tab === "catalogo" && <><Catálogo /><h2 className="rk-sec" style={{ marginTop: 32 }}>Lista de precios y costos</h2><Precios /></>}{tab === "ventas" && <Ventas key={sub} inicial={sub} onCambio={() => req("/api/pendientes").then((x) => setCuenta(x.total)).catch(() => {})} />}{tab === "pendientes" && <Pendientes ir={ir} onCuenta={setCuenta} />}
    </div></>);
}

function Usuarios() {
  const toast = useToast();
  const [us, setUs] = useState(null); const [sucs, setSucs] = useState([]); const [zs, setZs] = useState([]); const [m, setM] = useState(null);
  const cargar = useCallback(() => { req("/api/admin/usuarios").then(setUs); req("/api/sucursales").then(setSucs); req("/api/admin/zonas").then(setZs); }, []);
  useEffect(() => { cargar(); }, [cargar]);
  if (!us) return <Cargando />;
  const sn = (id) => sucs.find((s) => s.id === id)?.nombre, zn = (id) => zs.find((z) => z.id === id)?.nombre;
  return (<>
    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}><button className="cl-btn" onClick={() => setM({ rol: "sucursal", activo: true })}>Nuevo usuario</button></div>
    <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Sucursal / zona</th><th>Estatus</th><th></th></tr></thead>
      <tbody>{us.map((u) => <tr key={u.id}><td className="cl-folio">{u.usuario}</td><td>{u.nombre}</td><td>{ROLES.find((r) => r[0] === u.rol)?.[1]}</td><td>{sn(u.sucursal_id) || zn(u.zona_id) || "-"}</td>
        <td><span className={"cl-badge cl-badge--" + (u.activo ? "completado" : "neutro")}>{u.activo ? "Activo" : "Inactivo"}</span></td>
        <td><button className="cl-btn cl-btn--ghost" onClick={() => setM({ ...u, password: "" })}>Editar</button></td></tr>)}</tbody></table></div>
    {m && <UsuarioModal u={m} sucs={sucs} zs={zs} onClose={() => setM(null)} onOk={() => { setM(null); toast("ok", "Usuario guardado"); cargar(); }} />}
  </>);
}

function UsuarioModal({ u, sucs, zs, onClose, onOk }) {
  const [f, setF] = useState({ usuario: "", nombre: "", correo: "", sucursal_id: null, zona_id: null, password: "", ...u }); const [e, setE] = useState("");
  const set = (k) => (x) => setF({ ...f, [k]: x.target.value });
  const nuevo = !u.id;
  async function go() {
    setE("");
    try {
      await req(nuevo ? "/api/admin/usuarios" : "/api/admin/usuarios/" + u.id, { method: nuevo ? "POST" : "PUT", body: {
        usuario: f.usuario, nombre: f.nombre, correo: f.correo || null, rol: f.rol, activo: f.activo, password: f.password || null,
        sucursal_id: ["sucursal", "gerente"].includes(f.rol) ? Number(f.sucursal_id) || null : null, zona_id: f.rol === "encargado" ? Number(f.zona_id) || null : null } });
      onOk();
    } catch (x) { setE(x.mensaje); }
  }
  return <Modal titulo={nuevo ? "Nuevo usuario" : "Editar usuario"} onClose={onClose} acciones={<><button className="cl-btn" onClick={onClose}>Cancelar</button><button className="cl-btn cl-btn--primary" onClick={go}>Guardar usuario</button></>}>
    <Campo label="Usuario" id="uu"><input id="uu" className="cl-input" disabled={!nuevo} value={f.usuario} onChange={set("usuario")} /></Campo>
    <Campo label="Nombre" id="un"><input id="un" className="cl-input" value={f.nombre} onChange={set("nombre")} /></Campo>
    <Campo label="Correo" id="uc"><input id="uc" className="cl-input" value={f.correo || ""} onChange={set("correo")} /></Campo>
    <Campo label="Rol" id="ur"><select id="ur" className="cl-input" value={f.rol} onChange={set("rol")}>{ROLES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></Campo>
    {["sucursal", "gerente"].includes(f.rol) && <Campo label="Sucursal" id="us"><select id="us" className="cl-input" value={f.sucursal_id || ""} onChange={set("sucursal_id")}><option value="">Elegir</option>{sucs.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>}
    {f.rol === "encargado" && <Campo label="Zona" id="uz"><select id="uz" className="cl-input" value={f.zona_id || ""} onChange={set("zona_id")}><option value="">Elegir</option>{zs.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}</select></Campo>}
    <Campo label={nuevo ? "Contraseña inicial (mínimo 8)" : "Nueva contraseña (opcional)"} id="up" ayuda="El usuario deberá cambiarla al entrar."><input id="up" className="cl-input" type="password" autoComplete="new-password" value={f.password} onChange={set("password")} /></Campo>
    <Campo label="Estatus" id="ua"><select id="ua" className="cl-input" value={f.activo ? "1" : "0"} onChange={(x) => setF({ ...f, activo: x.target.value === "1" })}><option value="1">Activo</option><option value="0">Inactivo</option></select></Campo>
    {e && <span className="cl-error">{e}</span>}</Modal>;
}

function Zonas() {
  const toast = useToast();
  const [sucs, setSucs] = useState(null); const [zs, setZs] = useState([]); const [nz, setNz] = useState(""); const [e, setE] = useState("");
  const cargar = useCallback(() => { req("/api/sucursales").then(setSucs); req("/api/admin/zonas").then(setZs); }, []);
  useEffect(() => { cargar(); }, [cargar]);
  async function crear() { setE(""); try { await req("/api/admin/zonas", { method: "POST", body: { nombre: nz } }); setNz(""); toast("ok", "Zona creada"); cargar(); } catch (x) { setE(x.mensaje); } }
  async function asignar(s, zona_id) { try { await req("/api/admin/sucursales/" + s.id, { method: "PUT", body: { zona_id: zona_id ? Number(zona_id) : null, activa: s.activa } }); cargar(); } catch (x) { toast("error", x.mensaje); } }
  if (!sucs) return <Cargando />;
  return (<>
    <div className="rk-row"><Campo label="Nueva zona" id="nz" error={e}><input id="nz" className="cl-input" value={nz} onChange={(x) => setNz(x.target.value)} /></Campo><button className="cl-btn" onClick={crear} disabled={!nz.trim()}>Agregar zona</button></div>
    <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>Sucursal</th><th>Zona</th></tr></thead>
      <tbody>{sucs.map((s) => <tr key={s.id}><td>{s.nombre}</td><td><select className="cl-input" aria-label={"Zona de " + s.nombre} value={s.zona_id || ""} onChange={(x) => asignar(s, x.target.value)}><option value="">Sin zona</option>{zs.map((z) => <option key={z.id} value={z.id}>{z.nombre}</option>)}</select></td></tr>)}</tbody></table></div></>);
}

function Márgenes() {
  const toast = useToast();
  const [d, setD] = useState(null); const [v, setV] = useState({}); const [sm, setSm] = useState({ margen_minimo: "0", margen_recomendado: "10" });
  useEffect(() => { req("/api/admin/semaforo").then((r) => setSm({ margen_minimo: String(r.margen_minimo), margen_recomendado: String(r.margen_recomendado) })).catch(() => {}); }, []);
  useEffect(() => { req("/api/admin/margenes").then((r) => { setD(r); const o = {}; r.margenes.forEach((m) => (o[m.tipo + "|" + m.clave] = String(m.descuento_max_pct))); setV(o); }); }, []);
  if (!d) return <Cargando />;
  const inp = (k, label) => <div className="cl-field" key={k}><label htmlFor={k}>{label}</label><input id={k} className="cl-input" inputMode="decimal" placeholder="Sin tope" value={v[k] || ""} onChange={(x) => setV({ ...v, [k]: x.target.value })} /></div>;
  async function guardar() {
    const items = Object.entries(v).filter(([, x]) => x !== "").map(([k, x]) => { const [tipo, ...c] = k.split("|"); return { tipo, clave: c.join("|"), descuento_max_pct: parseFloat(x) }; });
    if (items.some((i) => !(i.descuento_max_pct >= 0 && i.descuento_max_pct <= 100))) return toast("error", "Los porcentajes deben estar entre 0 y 100");
    try { await req("/api/admin/margenes", { method: "PUT", body: items }); toast("ok", "Márgenes guardados"); } catch (x) { toast("error", x.mensaje); }
  }
  async function guardarSem() {
    try { await req("/api/admin/semaforo", { method: "PUT", body: { margen_minimo: parseFloat(sm.margen_minimo), margen_recomendado: parseFloat(sm.margen_recomendado) } }); toast("ok", "Semáforo guardado"); } catch (x) { toast("error", x.mensaje); }
  }
  return (<>
    <h2 className="rk-sec">Semáforo de margen</h2>
    <p className="cl-muted">Se calcula con el costo (sin IVA) de la lista cargada y el precio de la solicitud menos el descuento. Verde: margen igual o mayor al recomendado. Amarillo (no recomendado): margen entre el mínimo y el recomendado, o descuento arriba del máximo por margen; el gerente debe confirmar. Rojo: margen menor al mínimo; no se puede autorizar.</p>
    <div className="rk-row" style={{ alignItems: "flex-end" }}>
      <div className="cl-field"><label htmlFor="smn">Margen mínimo (%)</label><input id="smn" className="cl-input" inputMode="decimal" value={sm.margen_minimo} onChange={(x) => setSm({ ...sm, margen_minimo: x.target.value })} /></div>
      <div className="cl-field"><label htmlFor="smr">Margen recomendado (%)</label><input id="smr" className="cl-input" inputMode="decimal" value={sm.margen_recomendado} onChange={(x) => setSm({ ...sm, margen_recomendado: x.target.value })} /></div>
      <button className="cl-btn cl-btn--primary" onClick={guardarSem}>Guardar semáforo</button></div>
    <h2 className="rk-sec">Descuento máximo por margen</h2>
    <p className="cl-muted">Descuento máximo permitido en %, sobre el precio con IVA. Prioridad: familia, luego grupo, luego general. Si el gerente autoriza arriba del tope, debe confirmarlo y queda registrado.</p>
    <div className="rk-row" style={{ alignItems: "flex-end" }}>{inp("general|*", "General (todos los productos)")}<button className="cl-btn cl-btn--primary" onClick={guardar}>Guardar margenes</button></div>
    {d.grupos.map((g) => <div key={g}><h2 className="rk-sec">{g}</h2><div className="rk-row">{inp("grupo|" + g, "Grupo " + g + " (%)")}</div>
      <div className="rk-row">{d.familias.filter((f) => f.grupo === g).map((f) => inp("familia|" + f.familia, f.familia + " (%)"))}</div></div>)}</>);
}

function Catálogo() {
  const toast = useToast();
  const [q, setQ] = useState(""); const [rev, setRev] = useState(true); const [tp, setTp] = useState(""); const [d, setD] = useState(null); const [m, setM] = useState(null);
  const cargar = useCallback(() => { const p = new URLSearchParams({ q, solo_revisar: rev, tipo: tp }); req("/api/admin/catalogo?" + p).then(setD); }, [q, rev, tp]);
  useEffect(() => { const t = setTimeout(cargar, 250); return () => clearTimeout(t); }, [cargar]);
  return (<>
    <div className="cl-filters"><div className="cl-field"><label htmlFor="cq">Buscar</label><input id="cq" className="cl-input" value={q} onChange={(x) => setQ(x.target.value)} /></div>
      <div className="cl-field"><label htmlFor="cr">Mostrar</label><select id="cr" className="cl-input" value={rev ? "1" : "0"} onChange={(x) => setRev(x.target.value === "1")}><option value="1">Solo por revisar</option><option value="0">Todos</option></select></div>
      <div className="cl-field"><label htmlFor="ct">Tipo</label><select id="ct" className="cl-input" value={tp} onChange={(x) => setTp(x.target.value)}><option value="">Todos</option><option value="equipo">Equipos</option><option value="accesorio">Accesorios</option><option value="refaccion">Refacciones</option></select></div></div>
    {!d ? <Cargando /> : <>
      <p className="cl-muted">{d.por_revisar} productos por revisar (traducción automatica, sin familia clara o descripcion repetida).</p>
      <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>SKU</th><th>Descripción</th><th>Tipo</th><th>Grupo / familia</th><th className="cl-num">Lista</th><th></th></tr></thead>
        <tbody>{d.items.map((p) => <tr key={p.sku}><td className="cl-folio">{p.sku}</td><td>{p.descripcion}</td><td>{{ equipo: "Equipo", accesorio: "Accesorio", refaccion: "Refacción" }[p.tipo]}</td><td>{p.grupo} / {p.familia}</td><td className="cl-num">{money(p.precio_lista)}</td><td><button className="cl-btn cl-btn--ghost" onClick={() => setM(p)}>Editar</button></td></tr>)}</tbody></table></div></>}
    {m && <ProductoModal p={m} onClose={() => setM(null)} onOk={() => { setM(null); toast("ok", "Producto actualizado"); cargar(); }} />}</>);
}

function ProductoModal({ p, onClose, onOk }) {
  const [f, setF] = useState({ descripcion: p.descripcion, grupo: p.grupo, familia: p.familia, tipo: p.tipo || "equipo" }); const [e, setE] = useState("");
  const set = (k) => (x) => setF({ ...f, [k]: x.target.value });
  async function go() { try { await req("/api/admin/catalogo/" + encodeURIComponent(p.sku), { method: "PUT", body: { ...f, revisar: false } }); onOk(); } catch (x) { setE(x.mensaje); } }
  return <Modal titulo={"Producto " + p.sku} onClose={onClose} acciones={<><button className="cl-btn" onClick={onClose}>Cancelar</button><button className="cl-btn cl-btn--primary" onClick={go}>Guardar y marcar revisado</button></>}>
    {p.original && <p className="cl-muted">Original: {p.original}</p>}
    <Campo label="Descripción" id="pd"><textarea id="pd" className="cl-input" rows={3} value={f.descripcion} onChange={set("descripcion")} /></Campo>
    <Campo label="Tipo de producto" id="pt"><select id="pt" className="cl-input" value={f.tipo} onChange={set("tipo")}><option value="equipo">Equipo</option><option value="accesorio">Accesorio</option><option value="refaccion">Refacción</option></select></Campo>
    <Campo label="Grupo" id="pg"><input id="pg" className="cl-input" value={f.grupo} onChange={set("grupo")} /></Campo>
    <Campo label="Familia" id="pf"><input id="pf" className="cl-input" value={f.familia} onChange={set("familia")} /></Campo>{e && <span className="cl-error">{e}</span>}</Modal>;
}

function Precios() {
  const toast = useToast(); const [r, setR] = useState(null); const [ocupado, setOcupado] = useState(false);
  async function bajar(modo, n) { try { await descargar("/api/admin/plantilla?modo=" + modo, n); } catch (e) { toast("error", e.mensaje); } }
  async function subir(x) {
    const file = x.target.files[0]; if (!file) return; setOcupado(true); setR(null);
    const form = new FormData(); form.append("archivo", file);
    try { setR(await req("/api/admin/precios/importar", { method: "POST", form })); toast("ok", "Lista de precios importada"); } catch (e) { toast("error", e.mensaje); } finally { setOcupado(false); x.target.value = ""; }
  }
  return (<>
    <p>Sube un Excel o CSV con una columna <strong>SKU</strong> y, en la primera fila, <strong>Precio</strong> (IVA incluido) y/o <strong>Costo</strong> (sin IVA, para el semáforo de margen); opcionalmente una columna <strong>Tipo</strong> (equipo, accesorio o refaccion) para clasificar el catálogo. Mientras no haya lista, la sucursal captura el precio a mano.</p>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0" }}>
      <button className="cl-btn" onClick={() => bajar("vacia", "plantilla_productos.xlsx")}>Descargar plantilla vacía</button>
      <button className="cl-btn" onClick={() => bajar("catalogo", "catalogo_actual.xlsx")}>Descargar catálogo actual (con precios y costos)</button>
    </div>
    <label className="cl-btn cl-btn--primary" style={{ display: "inline-flex", alignItems: "center", cursor: "pointer" }}>{ocupado ? "Importando..." : "Elegir archivo de precios"}<input type="file" accept=".xlsx,.csv" hidden onChange={subir} disabled={ocupado} /></label>
    {r && <div style={{ marginTop: 16 }}><p><strong>{r.actualizados}</strong> productos actualizados ({r.costos} costos), <strong>{r.omitidos}</strong> omitidos.</p>{r.detalle_omitidos.length > 0 && <ul>{r.detalle_omitidos.map((x) => <li key={x}>{x}</li>)}</ul>}</div>}</>);
}

const VACIA = { nombre: "", tipo: "familia", clave: "", pct: "", desde: "", hasta: "", activo: true };

function Preautorizados() {
  const toast = useToast();
  const [rs, setRs] = useState(null); const [arbol, setArbol] = useState([]); const [m, setM] = useState(null);
  const cargar = useCallback(() => { req("/api/preautorizados").then(setRs); }, []);
  useEffect(() => { cargar(); req("/api/catalogo/arbol").then(setArbol); }, [cargar]);
  if (!rs) return <Cargando />;
  return (<>
    <p className="cl-muted">Al autorizar, el gerente ve el porcentaje preautorizado vigente como referencia y queda marcado cuando el descuento cae dentro. Prioridad: SKU, luego grupo de producto, luego categoría.</p>
    <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 8 }}><button className="cl-btn" onClick={() => setM({ ...VACIA })}>Nuevo preautorizado</button></div>
    {rs.length === 0 ? <p>Aún no hay descuentos preautorizados.</p> : (
      <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>Nombre</th><th>Aplica a</th><th className="cl-num">Máx.</th><th>Vigencia</th><th>Estatus</th><th></th></tr></thead>
        <tbody>{rs.map((r) => <tr key={r.id}><td>{r.nombre}</td><td>{{ sku: "SKU", familia: "Grupo", grupo: "Categoría" }[r.tipo]} {r.clave}</td><td className="cl-num">{r.pct} %</td>
          <td>{r.desde || r.hasta ? `${r.desde ? fecha(r.desde + "T12:00:00") : "Sin inicio"} al ${r.hasta ? fecha(r.hasta + "T12:00:00") : "sin fin"}` : "Sin fechas"}</td>
          <td><span className={"cl-badge cl-badge--" + (r.activo ? "completado" : "neutro")}>{r.activo ? "Activo" : "Inactivo"}</span></td>
          <td><button className="cl-btn cl-btn--ghost" onClick={() => setM({ ...r, pct: String(r.pct), desde: r.desde || "", hasta: r.hasta || "" })}>Editar</button></td></tr>)}</tbody></table></div>)}
    {m && <PreModal r={m} arbol={arbol} onClose={() => setM(null)} onOk={() => { setM(null); toast("ok", "Preautorizado guardado"); cargar(); }} />}
  </>);
}

function PreModal({ r, arbol, onClose, onOk }) {
  const [f, setF] = useState(r); const [e, setE] = useState("");
  const set = (k) => (x) => setF({ ...f, [k]: x.target.value });
  async function go() {
    setE("");
    try { await req(f.id ? "/api/admin/preautorizados/" + f.id : "/api/admin/preautorizados", { method: f.id ? "PUT" : "POST", body: { nombre: f.nombre, tipo: f.tipo, clave: f.clave, pct: parseFloat(f.pct), desde: f.desde || null, hasta: f.hasta || null, activo: f.activo } }); onOk(); }
    catch (x) { setE(x.mensaje); }
  }
  const opciones = f.tipo === "grupo" ? arbol.map((g) => g.grupo) : f.tipo === "familia" ? arbol.flatMap((g) => g.familias) : null;
  return <Modal titulo={f.id ? "Editar preautorizado" : "Nuevo preautorizado"} onClose={onClose} acciones={<><button className="cl-btn" onClick={onClose}>Cancelar</button><button className="cl-btn cl-btn--primary" onClick={go}>Guardar preautorizado</button></>}>
    <Campo label="Nombre" id="pn"><input id="pn" className="cl-input" placeholder="Ej. Promoción de motosierras" value={f.nombre} onChange={set("nombre")} /></Campo>
    <Campo label="Aplica a" id="pt"><select id="pt" className="cl-input" value={f.tipo} onChange={(x) => setF({ ...f, tipo: x.target.value, clave: "" })}><option value="familia">Grupo de producto</option><option value="grupo">Categoría</option><option value="sku">SKU</option></select></Campo>
    <Campo label={f.tipo === "sku" ? "SKU exacto" : "Elegir"} id="pc">{opciones ? <select id="pc" className="cl-input" value={f.clave} onChange={set("clave")}><option value="">Elegir</option>{[...new Set(opciones)].map((o) => <option key={o} value={o}>{o}</option>)}</select> : <input id="pc" className="cl-input" value={f.clave} onChange={set("clave")} />}</Campo>
    <Campo label="Descuento máximo (%)" id="pp"><input id="pp" className="cl-input" inputMode="decimal" value={f.pct} onChange={set("pct")} /></Campo>
    <div className="rk-row"><Campo label="Vigente desde (opcional)" id="pd"><input id="pd" type="date" className="cl-input" value={f.desde} onChange={set("desde")} /></Campo><Campo label="Vigente hasta (opcional)" id="ph"><input id="ph" type="date" className="cl-input" value={f.hasta} onChange={set("hasta")} /></Campo></div>
    <Campo label="Estatus" id="pa"><select id="pa" className="cl-input" value={f.activo ? "1" : "0"} onChange={(x) => setF({ ...f, activo: x.target.value === "1" })}><option value="1">Activo</option><option value="0">Inactivo</option></select></Campo>
    {e && <span className="cl-error">{e}</span>}</Modal>;
}
