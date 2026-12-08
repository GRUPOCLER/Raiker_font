import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { req, money } from "./api.js";
import { Campo, useToast } from "./ui.jsx";

const vacia = () => ({ sku: "", descripcion: "", cantidad: "1", precio: "", fuera: false });

function Buscador({ onElegir }) {
  const [q, setQ] = useState(""); const [res, setRes] = useState([]); const [abierto, setAbierto] = useState(false);
  const ref = useRef();
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return; }
    const t = setTimeout(() => req("/api/productos?q=" + encodeURIComponent(q.trim())).then(setRes).catch(() => setRes([])), 250);
    return () => clearTimeout(t);
  }, [q]);
  useEffect(() => { const f = (e) => !ref.current?.contains(e.target) && setAbierto(false); document.addEventListener("mousedown", f); return () => document.removeEventListener("mousedown", f); }, []);
  return (
    <div className="cl-field rk-sug" ref={ref}>
      <label htmlFor="bp">Agregar producto (SKU o descripcion)</label>
      <input id="bp" className="cl-input" autoComplete="off" value={q} onChange={(e) => { setQ(e.target.value); setAbierto(true); }} onFocus={() => setAbierto(true)} placeholder="Ej. HYE7250 o generador" />
      {abierto && q.trim().length >= 2 && (
        <ul role="listbox">
          {res.map((p) => (
            <li key={p.sku} role="option" onClick={() => { onElegir(p); setQ(""); setRes([]); setAbierto(false); }}>
              <strong>{p.sku}</strong> {p.descripcion}<div className="cl-muted">{p.grupo} · {p.familia}{p.precio_lista ? " · Lista " + money(p.precio_lista) : ""}</div>
            </li>))}
          {res.length === 0 && <li className="cl-muted" onClick={() => { onElegir({ sku: q.trim().toUpperCase(), descripcion: "", fuera: true }); setQ(""); setAbierto(false); }}>Sin resultados. Agregar "{q.trim()}" como producto fuera de catálogo</li>}
        </ul>)}
    </div>
  );
}

export default function Nueva({ yo }) {
  const nav = useNavigate(); const toast = useToast(); const [sp] = useSearchParams();
  const previa = sp.get("previa");
  const [f, setF] = useState({ cliente: "", telefono: "", correo: "", rfc: "", ciudad: "", comentario: "" });
  const [ps, setPs] = useState([]); const [desc, setDesc] = useState("");
  const [errs, setErrs] = useState({}); const [ocupado, setOcupado] = useState(false); const [msg, setMsg] = useState("");
  const [sucs, setSucs] = useState([]); const [suc, setSuc] = useState("");
  useEffect(() => { if (yo.rol === "admin") req("/api/sucursales").then(setSucs); }, [yo.rol]);
  useEffect(() => {
    if (!previa) return;
    req("/api/solicitudes/" + previa).then((d) => {
      setF({ cliente: d.cliente, telefono: d.telefono, correo: d.correo || "", rfc: d.rfc || "", ciudad: d.ciudad || "", comentario: "" });
      setPs(d.partidas.map((p) => ({ sku: p.sku, descripcion: p.descripcion, cantidad: String(p.cantidad), precio: String(p.precio) })));
      setDesc(String(d.descuento_sugerido));
    }).catch((e) => setMsg(e.mensaje));
  }, [previa]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const total = ps.reduce((a, p) => a + (parseFloat(p.cantidad) || 0) * (parseFloat(p.precio) || 0), 0);
  const d = parseFloat(desc) || 0;
  const agregar = (p) => setPs((x) => x.some((y) => y.sku === p.sku) ? x : [...x, { sku: p.sku, descripcion: p.descripcion, cantidad: "1", precio: p.precio_lista ? String(p.precio_lista) : "", fuera: p.fuera }]);
  const cambia = (i, k, v) => setPs(ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

  async function enviar(e) {
    e.preventDefault(); setMsg("");
    const er = {};
    if (!f.cliente.trim()) er.cliente = "Escribe el nombre o razón social";
    if (f.telefono.replace(/\D/g, "").length < 10) er.telefono = "Captura un telefono de 10 digitos";
    if (f.correo && !/^\S+@\S+\.\S+$/.test(f.correo)) er.correo = "El correo no parece valido";
    if (!ps.length) er.ps = "Agrega al menos un producto";
    ps.forEach((p, i) => { if (!(parseFloat(p.cantidad) > 0) || !(parseFloat(p.precio) > 0)) er["p" + i] = "Cantidad y precio deben ser mayores a cero"; if (p.fuera && !p.descripcion.trim()) er["p" + i] = "Escribe la descripcion del producto"; });
    if (!(d > 0)) er.desc = "Captura el descuento sugerido"; else if (d > total) er.desc = "No puede ser mayor al total";
    if (yo.rol === "admin" && !suc) er.suc = "Elige la sucursal";
    setErrs(er);
    if (Object.keys(er).length) return;
    setOcupado(true);
    try {
      const r = await req("/api/solicitudes", { method: "POST", body: { ...f, correo: f.correo || null, rfc: f.rfc || null, ciudad: f.ciudad || null, comentario: f.comentario || null,
        descuento_sugerido: d, previa_id: previa ? Number(previa) : null, sucursal_id: suc ? Number(suc) : null,
        partidas: ps.map((p) => ({ sku: p.sku, descripcion: p.descripcion, cantidad: parseFloat(p.cantidad), precio: parseFloat(p.precio) })) } });
      toast("ok", `Solicitud ${r.folio} enviada al gerente.`); window.dispatchEvent(new Event("rk-refresca")); nav("/solicitud/" + r.id);
    } catch (x) { setMsg(x.mensaje); } finally { setOcupado(false); }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <div className="cl-pagehead">
        <h1>{previa ? "Nueva solicitud corregida" : "Nueva solicitud"}</h1>
        <Link className="cl-btn" to="/">Cancelar</Link>
        <button className="cl-btn cl-btn--primary" disabled={ocupado}>{ocupado ? "Enviando..." : "Enviar solicitud"}</button>
      </div>
      {previa && <p className="cl-muted">Se copiaron los datos de la solicitud rechazada. Ajusta lo necesario; quedará ligada a la anterior.</p>}
      {msg && <div className="rk-aviso" role="alert">{msg}</div>}
      <h2 className="rk-sec">Cliente</h2>
      <div className="rk-row">
        <Campo label="Nombre o razón social" id="c" error={errs.cliente}><input id="c" className="cl-input" value={f.cliente} onChange={set("cliente")} aria-invalid={!!errs.cliente} /></Campo>
        <Campo label="Teléfono" id="t" error={errs.telefono}><input id="t" className="cl-input" inputMode="tel" value={f.telefono} onChange={set("telefono")} aria-invalid={!!errs.telefono} /></Campo>
        <Campo label="Correo (recomendado)" id="m" error={errs.correo}><input id="m" className="cl-input" type="email" value={f.correo} onChange={set("correo")} /></Campo>
      </div>
      <div className="rk-row">
        <Campo label="RFC (opcional)" id="r"><input id="r" className="cl-input" value={f.rfc} onChange={set("rfc")} /></Campo>
        <Campo label="Ciudad (opcional)" id="ci"><input id="ci" className="cl-input" value={f.ciudad} onChange={set("ciudad")} /></Campo>
        {yo.rol === "admin" && <Campo label="Sucursal" id="su" error={errs.suc}><select id="su" className="cl-input" value={suc} onChange={(e) => setSuc(e.target.value)}><option value="">Elegir</option>{sucs.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>}
      </div>
      <h2 className="rk-sec">Productos</h2>
      <Buscador onElegir={agregar} />
      {errs.ps && <span className="cl-error">{errs.ps}</span>}
      {ps.length > 0 && (
        <div className="cl-tablewrap"><table className="cl-table">
          <thead><tr><th>SKU</th><th>Descripción</th><th className="cl-num">Cantidad</th><th className="cl-num">Precio unitario (IVA incl.)</th><th className="cl-num">Importe</th><th></th></tr></thead>
          <tbody>{ps.map((p, i) => (
            <React.Fragment key={p.sku}>
              <tr>
                <td className="cl-folio">{p.sku}</td>
                <td>{p.fuera ? <input className="cl-input" aria-label="Descripción" value={p.descripcion} onChange={(e) => cambia(i, "descripcion", e.target.value)} /> : p.descripcion}</td>
                <td className="cl-num"><input className="cl-input" aria-label={"Cantidad " + p.sku} inputMode="decimal" style={{ width: 90 }} value={p.cantidad} onChange={(e) => cambia(i, "cantidad", e.target.value)} /></td>
                <td className="cl-num"><input className="cl-input" aria-label={"Precio " + p.sku} inputMode="decimal" style={{ width: 130 }} value={p.precio} onChange={(e) => cambia(i, "precio", e.target.value)} /></td>
                <td className="cl-num">{money((parseFloat(p.cantidad) || 0) * (parseFloat(p.precio) || 0))}</td>
                <td><button type="button" className="cl-btn cl-btn--ghost" onClick={() => setPs(ps.filter((_, j) => j !== i))}>Quitar</button></td>
              </tr>
              {errs["p" + i] && <tr><td colSpan={6}><span className="cl-error">{p.sku}: {errs["p" + i]}</span></td></tr>}
            </React.Fragment>))}</tbody>
        </table></div>)}
      <h2 className="rk-sec">Descuento</h2>
      <div className="rk-row">
        <Campo label="Descuento sugerido (pesos)" id="d" error={errs.desc} ayuda={d > 0 && total > 0 ? `Equivale a ${(d / total * 100).toFixed(2)} % del total` : "Monto en pesos, IVA incluido"}>
          <input id="d" className="cl-input" inputMode="decimal" value={desc} onChange={(e) => setDesc(e.target.value)} aria-invalid={!!errs.desc} /></Campo>
        <div className="rk-total"><div><div className="cl-muted">Total de la solicitud</div><strong>{money(total)}</strong></div>
          <div><div className="cl-muted">Total con descuento</div><strong>{money(Math.max(total - d, 0))}</strong></div></div>
      </div>
      <Campo label="Comentario (opcional)" id="co"><textarea id="co" className="cl-input" rows={3} value={f.comentario} onChange={set("comentario")} /></Campo>
    </form>
  );
}
