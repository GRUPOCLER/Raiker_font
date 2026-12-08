import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { req, money, fecha, fechaHora, hoyISO } from "./api.js";
import { Modal, Campo, Estado, Cargando, useToast } from "./ui.jsx";

const Dato = ({ k, v }) => <div className="cl-dato"><div className="cl-muted">{k}</div><div>{v || "-"}</div></div>;
const ACC = { creada: "Creada", rechazada: "Rechazada", autorizada: "Autorizada", aplicada: "Aplicada", vencida: "Vencida", datos_corregidos: "Datos corregidos" };

export default function Detalle({ yo }) {
  const { id } = useParams(); const nav = useNavigate(); const toast = useToast();
  const [s, setS] = useState(null); const [err, setErr] = useState(""); const [modal, setModal] = useState(null);
  const cargar = useCallback(() => req("/api/solicitudes/" + id).then(setS).catch((e) => setErr(e.mensaje)), [id]);
  useEffect(() => { cargar(); }, [cargar]);
  const listo = (t) => { toast("ok", t); setModal(null); cargar(); window.dispatchEvent(new Event("rk-refresca")); };
  if (err) return <div className="rk-aviso" role="alert">{err} <Link to="/">Volver</Link></div>;
  if (!s) return <Cargando />;
  const puedeNueva = s.estado === "rechazada" && ["sucursal", "gerente"].includes(yo.rol) && s.creada_por === yo.nombre && !s.corregida_en;
  return (
    <>
      <div className="cl-pagehead">
        <h1>{s.folio} <Estado e={s.estado} /></h1>
        <button className="cl-btn cl-btn--ghost" onClick={() => nav(-1)}>Volver</button>
        {s.puede_corregir_datos && <button className="cl-btn" onClick={() => setModal("datos")}>Corregir datos</button>}
        {s.puede_validar && <button className="cl-btn cl-btn--danger" onClick={() => setModal("rechazar")}>Rechazar</button>}
        {s.puede_validar && <button className="cl-btn cl-btn--primary" onClick={() => setModal("autorizar")}>Capturar porcentaje</button>}
        {s.puede_aplicar && yo.rol === "encargado" && <button className="cl-btn cl-btn--primary" onClick={() => setModal("aplicar")}>Marcar como aplicada</button>}
        {puedeNueva && <button className="cl-btn cl-btn--primary" onClick={() => nav("/nueva?previa=" + s.id)}>Crear solicitud corregida</button>}
      </div>
      {s.estado === "rechazada" && <div className="rk-aviso"><strong>Motivo del rechazo:</strong> {s.motivo_rechazo}{s.corregida_en && <> · Corregida en {s.corregida_en}</>}</div>}
      {s.estado === "vencida" && <div className="rk-aviso">La autorización venció el {fecha(s.vence_en)} sin aplicarse. La sucursal debe solicitar de nuevo.</div>}
      {s.estado === "autorizada" && <div className="rk-aviso">Vence hoy a las 23:59 si no se aplica.</div>}
      {s.preautorizada && <div className="rk-ok">El descuento autorizado está dentro de un descuento preautorizado vigente.</div>}
      {s.exceso_confirmado && <div className="rk-aviso">El monto autorizado excede el máximo por margen ({money(s.limite_monto)}); el gerente lo confirmó.</div>}
      {s.previa_folio && <p className="cl-muted">Corrige la solicitud <Link to={"/solicitud/" + (s.previa_id)}>{s.previa_folio}</Link>.</p>}
      <div className="cl-card" style={{ padding: 16 }}>
        <div className="cl-formgrid">
          <Dato k="Sucursal" v={s.sucursal} /><Dato k="Capturó" v={s.creada_por} /><Dato k="Fecha" v={fechaHora(s.creada_en)} />
          <Dato k="Cliente" v={s.cliente} /><Dato k="Teléfono" v={s.telefono} /><Dato k="Correo" v={s.correo} />
          <Dato k="RFC" v={s.rfc} /><Dato k="Código postal" v={s.cp} /><Dato k="Comentario de la sucursal" v={s.comentario} />
        </div>
      </div>
      <h2 className="rk-sec">Productos</h2>
      <div className="cl-tablewrap"><table className="cl-table">
        <thead><tr><th>SKU</th><th>Descripción</th><th className="cl-num">Cantidad</th><th className="cl-num">Precio</th><th className="cl-num">Importe</th></tr></thead>
        <tbody>{s.partidas.map((p) => <tr key={p.sku}><td className="cl-folio">{p.sku}</td><td>{p.descripcion}</td><td className="cl-num">{p.cantidad}</td><td className="cl-num">{money(p.precio)}</td><td className="cl-num">{money(p.importe)}</td></tr>)}</tbody>
      </table></div>
      <div className="rk-total">
        <div><div className="cl-muted">Total</div><strong>{money(s.total)}</strong></div>
        {s.monto_autorizado != null ? <div><div className="cl-muted">Descuento autorizado</div><strong>{money(s.monto_autorizado)} ({s.pct_autorizado} %)</strong></div> : <div><div className="cl-muted">Descuento</div><strong>Por definir por el gerente</strong></div>}
      </div>
      {s.estado === "aplicada" && <div className="cl-card" style={{ padding: 16 }}><div className="cl-formgrid">
        <Dato k="Folio de la operación en R1" v={s.folio_r1} /><Dato k="Fecha de aplicación" v={fecha(s.fecha_aplicacion)} /><Dato k="Aplicó" v={s.aplicada_por} /></div></div>}
      <h2 className="rk-sec">Bitácora</h2>
      <ul className="rk-bit">{s.bitacora.map((b, i) => <li key={i}><strong>{ACC[b.accion] || b.accion}</strong> · {b.usuario} · <span className="cl-muted">{fechaHora(b.en)}</span>{b.detalle && <div>{b.detalle}</div>}</li>)}</ul>
      {modal === "rechazar" && <Rechazar s={s} onClose={() => setModal(null)} onOk={() => listo("Solicitud rechazada; regresa a la sucursal.")} />}
      {modal === "autorizar" && <Autorizar s={s} onClose={() => setModal(null)} onOk={() => listo("Porcentaje capturado; la solicitud pasa al encargado de aplicar.")} />}
      {modal === "aplicar" && <Aplicar s={s} onClose={() => setModal(null)} onOk={() => listo("Descuento marcado como aplicado.")} />}
      {modal === "datos" && <Datos s={s} onClose={() => setModal(null)} onOk={() => listo("Datos corregidos y registrados en bitácora.")} />}
    </>
  );
}

function Rechazar({ s, onClose, onOk }) {
  const [m, setM] = useState(""); const [e, setE] = useState("");
  async function go() {
    if (!m.trim()) return setE("El motivo es obligatorio");
    try { await req(`/api/solicitudes/${s.id}/validar`, { method: "POST", body: { accion: "rechazar", motivo: m } }); onOk(); } catch (x) { setE(x.mensaje); }
  }
  return <Modal titulo={`Rechazar ${s.folio}`} onClose={onClose} acciones={<><button className="cl-btn" onClick={onClose}>Cancelar</button><button className="cl-btn cl-btn--danger" onClick={go}>Rechazar solicitud</button></>}>
    <Campo label="Motivo del rechazo" id="mo" error={e}><textarea id="mo" className="cl-input" rows={4} value={m} onChange={(x) => setM(x.target.value)} /></Campo></Modal>;
}

function Autorizar({ s, onClose, onOk }) {
  const [pct, setPct] = useState(s.ref_preautorizado_pct ? String(s.ref_preautorizado_pct) : ""); const [e, setE] = useState(""); const [conf, setConf] = useState(null);
  const v = parseFloat(pct) || 0; const monto = s.total * v / 100;
  async function go(confirmar) {
    setE("");
    if (!(v > 0 && v <= 100)) return setE("Captura un porcentaje mayor a 0 y hasta 100");
    try { await req(`/api/solicitudes/${s.id}/validar`, { method: "POST", body: { accion: "autorizar", porcentaje: v, confirmar_exceso: confirmar } }); onOk(); }
    catch (x) { if (x.status === 409) setConf(x.mensaje); else setE(x.mensaje); }
  }
  if (conf) return <Modal titulo="Confirma la autorización" onClose={onClose} acciones={<><button className="cl-btn" onClick={() => setConf(null)}>Cambiar porcentaje</button><button className="cl-btn cl-btn--primary" onClick={() => go(true)}>Confirmar autorización</button></>}>
    <p>{conf}</p><p>Si continúas, la excepción queda registrada en la bitácora a tu nombre.</p></Modal>;
  return <Modal titulo={`Capturar porcentaje en ${s.folio}`} onClose={onClose} acciones={<><button className="cl-btn" onClick={onClose}>Cancelar</button><button className="cl-btn cl-btn--primary" onClick={() => go(false)}>Guardar porcentaje y autorizar</button></>}>
    <p>Total de la solicitud: {money(s.total)}.</p>
    {s.ref_preautorizado_pct != null && <p className="cl-muted">Descuento preautorizado vigente para estos productos: hasta {s.ref_preautorizado_pct} %.</p>}
    {s.ref_limite_pct != null && <p className="cl-muted">Máximo por margen: {s.ref_limite_pct} %. Arriba de eso pide confirmación.</p>}
    <Campo label="Porcentaje de descuento (%)" id="ma" error={e} ayuda={v > 0 ? `Descuento de ${money(monto)}. Total con descuento: ${money(Math.max(s.total - monto, 0))}` : ""}>
      <input id="ma" className="cl-input" inputMode="decimal" value={pct} onChange={(x) => setPct(x.target.value)} /></Campo></Modal>;
}

function Aplicar({ s, onClose, onOk }) {
  const [f, setF] = useState(hoyISO()); const [r1, setR1] = useState(""); const [e, setE] = useState("");
  async function go() {
    if (!r1.trim()) return setE("Captura el folio de la operación en R1");
    try { await req(`/api/solicitudes/${s.id}/aplicar`, { method: "POST", body: { fecha_aplicacion: f, folio_r1: r1 } }); onOk(); } catch (x) { setE(x.mensaje); }
  }
  return <Modal titulo={`Aplicar ${s.folio}`} onClose={onClose} acciones={<><button className="cl-btn" onClick={onClose}>Cancelar</button><button className="cl-btn cl-btn--primary" onClick={go}>Marcar como aplicada</button></>}>
    <p>Descuento autorizado: {money(s.monto_autorizado)}.</p>
    <Campo label="Fecha de aplicación" id="fa"><input id="fa" type="date" className="cl-input" value={f} max={hoyISO()} onChange={(x) => setF(x.target.value)} /></Campo>
    <Campo label="Folio de la operación en R1" id="r1" error={e}><input id="r1" className="cl-input" value={r1} onChange={(x) => setR1(x.target.value)} /></Campo></Modal>;
}

function Datos({ s, onClose, onOk }) {
  const [f, setF] = useState({ cliente: s.cliente, telefono: s.telefono, correo: s.correo || "", rfc: s.rfc || "", cp: s.cp || "" }); const [e, setE] = useState("");
  const set = (k) => (x) => setF({ ...f, [k]: x.target.value });
  async function go() { try { await req(`/api/solicitudes/${s.id}/datos`, { method: "PUT", body: f }); onOk(); } catch (x) { setE(x.mensaje); } }
  return <Modal titulo="Corregir datos del cliente" onClose={onClose} acciones={<><button className="cl-btn" onClick={onClose}>Cancelar</button><button className="cl-btn cl-btn--primary" onClick={go}>Guardar corrección</button></>}>
    <p className="cl-muted">El valor anterior queda en la bitácora.</p>
    {[["cliente", "Cliente"], ["telefono", "Teléfono"], ["correo", "Correo"], ["rfc", "RFC"], ["cp", "Código postal"]].map(([k, t]) => <Campo key={k} label={t} id={"d" + k}><input id={"d" + k} className="cl-input" value={f[k]} onChange={set(k)} /></Campo>)}
    {e && <span className="cl-error">{e}</span>}</Modal>;
}
