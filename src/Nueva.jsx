import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { req, money, hoyISO, fecha } from "./api.js";
import { Campo, Modal, useToast } from "./ui.jsx";

const nuevaLinea = () => ({ sku: "", descripcion: "", cantidad: "1", precio: "" });

function vigentes(lista) {
  const h = hoyISO();
  return lista.filter((r) => r.activo && (!r.desde || r.desde <= h) && (!r.hasta || r.hasta >= h));
}

export default function Nueva({ yo }) {
  const nav = useNavigate(); const toast = useToast(); const [sp] = useSearchParams();
  const previa = sp.get("previa");
  const [f, setF] = useState({ cliente: "", telefono: "", correo: "", rfc: "", cp: "", comentario: "" });
  const [ps, setPs] = useState([]); const [desc, setDesc] = useState("");
  const [lin, setLin] = useState(nuevaLinea()); const [errLin, setErrLin] = useState("");
  const [arbol, setArbol] = useState([]); const [grupo, setGrupo] = useState(""); const [familia, setFamilia] = useState("");
  const [prods, setProds] = useState([]); const [buscar, setBuscar] = useState("");
  const [errs, setErrs] = useState({}); const [ocupado, setOcupado] = useState(false); const [msg, setMsg] = useState("");
  const [sucs, setSucs] = useState([]); const [suc, setSuc] = useState("");
  const [pre, setPre] = useState(null); const [verPre, setVerPre] = useState(false); const [lista, setLista] = useState([]);

  useEffect(() => { req("/api/catalogo/arbol").then(setArbol).catch(() => {}); req("/api/preautorizados").then((r) => setLista(vigentes(r))).catch(() => {}); }, []);
  useEffect(() => { if (yo.rol === "admin") req("/api/sucursales").then(setSucs); }, [yo.rol]);
  useEffect(() => {
    if (!grupo && buscar.trim().length < 2) { setProds([]); return; }
    const p = new URLSearchParams({ limite: "300" }); if (grupo) p.set("grupo", grupo); if (familia) p.set("familia", familia); if (buscar.trim()) p.set("q", buscar.trim());
    const t = setTimeout(() => req("/api/productos?" + p).then(setProds).catch(() => setProds([])), 250);
    return () => clearTimeout(t);
  }, [grupo, familia, buscar]);
  useEffect(() => {
    if (!previa) return;
    req("/api/solicitudes/" + previa).then((d) => {
      setF({ cliente: d.cliente, telefono: d.telefono, correo: d.correo || "", rfc: d.rfc || "", cp: d.cp || "", comentario: "" });
      setPs(d.partidas.map((p) => ({ sku: p.sku, descripcion: p.descripcion, cantidad: String(p.cantidad), precio: String(p.precio) })));
      setDesc(String(d.descuento_sugerido));
    }).catch((e) => setMsg(e.mensaje));
  }, [previa]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const total = ps.reduce((a, p) => a + (parseFloat(p.cantidad) || 0) * (parseFloat(p.precio) || 0), 0);
  const d = parseFloat(desc) || 0;
  const familias = useMemo(() => arbol.find((g) => g.grupo === grupo)?.familias || [], [arbol, grupo]);

  // vista previa de preautorizacion
  useEffect(() => {
    if (!ps.length) { setPre(null); return; }
    const t = setTimeout(() => req("/api/solicitudes/simular", { method: "POST", body: { descuento: d, partidas: ps.map((p) => ({ sku: p.sku, descripcion: p.descripcion, cantidad: parseFloat(p.cantidad) || 0, precio: parseFloat(p.precio) || 0 })) } }).then(setPre).catch(() => setPre(null)), 400);
    return () => clearTimeout(t);
  }, [ps, d]);

  function elegir(sku) {
    const p = prods.find((x) => x.sku === sku);
    if (p) setLin({ ...lin, sku: p.sku, descripcion: p.descripcion, precio: p.precio_lista ? String(p.precio_lista) : lin.precio });
  }
  function agregar() {
    setErrLin("");
    const sku = lin.sku.trim().toUpperCase();
    if (!sku) return setErrLin("Elige un producto o escribe el SKU exacto");
    if (!(parseFloat(lin.cantidad) > 0)) return setErrLin("La cantidad debe ser mayor a cero");
    if (!(parseFloat(lin.precio) > 0)) return setErrLin("Captura el precio unitario con IVA");
    if (ps.some((p) => p.sku === sku)) return setErrLin("Ese SKU ya está en la solicitud");
    const enCat = prods.find((x) => x.sku === sku);
    if (!enCat && !lin.descripcion.trim()) return setErrLin("SKU fuera de catálogo: escribe la descripción");
    setPs([...ps, { ...lin, sku, fuera: !enCat && !lin.descripcion }]); setLin(nuevaLinea()); setBuscar("");
  }
  const cambia = (i, k, v) => setPs(ps.map((p, j) => (j === i ? { ...p, [k]: v } : p)));

  async function enviar(e) {
    e.preventDefault(); setMsg("");
    const er = {};
    if (!f.cliente.trim()) er.cliente = "Escribe el nombre o razón social";
    if (f.telefono.replace(/\D/g, "").length < 10) er.telefono = "Captura un teléfono de 10 dígitos";
    if (f.correo && !/^\S+@\S+\.\S+$/.test(f.correo)) er.correo = "El correo no parece válido";
    if (!/^\d{5}$/.test(f.cp.trim())) er.cp = "El código postal tiene 5 dígitos";
    if (!ps.length) er.ps = "Agrega al menos un producto";
    if (!(d > 0)) er.desc = "Captura el descuento sugerido"; else if (d > total) er.desc = "No puede ser mayor al total";
    if (yo.rol === "admin" && !suc) er.suc = "Elige la sucursal";
    setErrs(er);
    if (Object.keys(er).length) return;
    setOcupado(true);
    try {
      const r = await req("/api/solicitudes", { method: "POST", body: { ...f, cp: f.cp.trim(), correo: f.correo || null, rfc: f.rfc || null, comentario: f.comentario || null,
        descuento_sugerido: d, previa_id: previa ? Number(previa) : null, sucursal_id: suc ? Number(suc) : null,
        partidas: ps.map((p) => ({ sku: p.sku, descripcion: p.descripcion, cantidad: parseFloat(p.cantidad), precio: parseFloat(p.precio) })) } });
      toast("ok", r.preautorizada ? `Solicitud ${r.folio} autorizada: está dentro de un descuento preautorizado.` : `Solicitud ${r.folio} enviada al gerente.`);
      window.dispatchEvent(new Event("rk-refresca")); nav("/solicitud/" + r.id);
    } catch (x) { setMsg(x.mensaje); } finally { setOcupado(false); }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <div className="cl-pagehead">
        <h1>{previa ? "Nueva solicitud corregida" : "Nueva solicitud de descuento"}</h1>
        <Link className="cl-btn" to="/">Cancelar</Link>
        <button className="cl-btn cl-btn--primary" disabled={ocupado}>{ocupado ? "Enviando..." : "Enviar solicitud"}</button>
      </div>
      {previa && <p className="cl-muted">Se copiaron los datos de la solicitud rechazada. Ajusta lo necesario; quedará ligada a la anterior.</p>}
      {msg && <div className="rk-aviso" role="alert">{msg}</div>}
      <div className="rk-cols">
        <section className="cl-card rk-panel" aria-labelledby="h-cli">
          <h2 id="h-cli">Datos del cliente</h2>
          {yo.rol === "admin" && <Campo label="Sucursal" id="su" error={errs.suc}><select id="su" className="cl-input" value={suc} onChange={(e) => setSuc(e.target.value)}><option value="">Elegir</option>{sucs.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>}
          <Campo label="Nombre o razón social (obligatorio)" id="c" error={errs.cliente}><input id="c" className="cl-input" placeholder="Nombre completo" value={f.cliente} onChange={set("cliente")} aria-invalid={!!errs.cliente} /></Campo>
          <div className="rk-row">
            <Campo label="Teléfono / WhatsApp (obligatorio)" id="t" error={errs.telefono}><input id="t" className="cl-input" inputMode="tel" placeholder="+52" value={f.telefono} onChange={set("telefono")} aria-invalid={!!errs.telefono} /></Campo>
            <Campo label="Correo (recomendado)" id="m" error={errs.correo}><input id="m" className="cl-input" type="email" value={f.correo} onChange={set("correo")} /></Campo>
          </div>
          <div className="rk-row">
            <Campo label="Código postal (obligatorio)" id="cp" error={errs.cp}><input id="cp" className="cl-input" inputMode="numeric" maxLength={5} placeholder="5 dígitos" value={f.cp} onChange={(e) => setF({ ...f, cp: e.target.value.replace(/\D/g, "") })} aria-invalid={!!errs.cp} /></Campo>
            <Campo label="RFC (opcional)" id="r"><input id="r" className="cl-input" value={f.rfc} onChange={set("rfc")} /></Campo>
          </div>
          <Campo label="Comentario de la sucursal (opcional)" id="co"><textarea id="co" className="cl-input" rows={3} placeholder="Ej. El cliente compra varias piezas" value={f.comentario} onChange={set("comentario")} /></Campo>
        </section>

        <section className="cl-card rk-panel" aria-labelledby="h-prod">
          <h2 id="h-prod">Productos</h2>
          <p className="cl-muted">Explora por categoría y grupo, o escribe el SKU exacto. Captura el precio unitario con IVA.</p>
          <div className="rk-row">
            <Campo label="Categoría" id="g"><select id="g" className="cl-input" value={grupo} onChange={(e) => { setGrupo(e.target.value); setFamilia(""); }}><option value="">Todas</option>{arbol.map((g) => <option key={g.grupo} value={g.grupo}>{g.grupo}</option>)}</select></Campo>
            <Campo label="Grupo de producto" id="fa"><select id="fa" className="cl-input" value={familia} disabled={!grupo} onChange={(e) => setFamilia(e.target.value)}><option value="">{grupo ? "Todos los grupos" : "Elige una categoría"}</option>{familias.map((x) => <option key={x} value={x}>{x}</option>)}</select></Campo>
          </div>
          <Campo label="Producto" id="pr"><select id="pr" className="cl-input" value={prods.some((p) => p.sku === lin.sku) ? lin.sku : ""} onChange={(e) => elegir(e.target.value)}>
            <option value="">{prods.length ? "Elige un producto" : grupo ? "Sin productos" : "Elige una categoría o busca por SKU"}</option>{prods.map((p) => <option key={p.sku} value={p.sku}>{p.sku} · {p.descripcion.slice(0, 70)}</option>)}</select></Campo>
          <div className="rk-row">
            <Campo label="SKU" id="sk"><input id="sk" className="cl-input" placeholder="Escribe el SKU o elige un producto" value={lin.sku} onChange={(e) => { setLin({ ...lin, sku: e.target.value, descripcion: "" }); setBuscar(e.target.value); }} /></Campo>
            <Campo label="Cantidad" id="ca"><input id="ca" className="cl-input" inputMode="decimal" value={lin.cantidad} onChange={(e) => setLin({ ...lin, cantidad: e.target.value })} /></Campo>
            <Campo label="Precio unitario (MXN, con IVA)" id="pu"><input id="pu" className="cl-input" inputMode="decimal" value={lin.precio} onChange={(e) => setLin({ ...lin, precio: e.target.value })} /></Campo>
          </div>
          {lin.sku && !prods.some((p) => p.sku === lin.sku.trim().toUpperCase()) && <Campo label="Descripción (SKU fuera de catálogo)" id="de"><input id="de" className="cl-input" value={lin.descripcion} onChange={(e) => setLin({ ...lin, descripcion: e.target.value })} /></Campo>}
          {errLin && <span className="cl-error">{errLin}</span>}
          <div><button type="button" className="cl-btn" onClick={agregar}>Agregar producto</button></div>

          {errs.ps && <span className="cl-error">{errs.ps}</span>}
          {ps.length > 0 && (
            <div className="cl-tablewrap" style={{ marginTop: 12 }}><table className="cl-table">
              <thead><tr><th>SKU</th><th>Descripción</th><th className="cl-num">Cantidad</th><th className="cl-num">Precio</th><th className="cl-num">Importe</th><th></th></tr></thead>
              <tbody>{ps.map((p, i) => (
                <tr key={p.sku}>
                  <td className="cl-folio">{p.sku}</td><td>{p.descripcion}</td>
                  <td className="cl-num"><input className="cl-input" aria-label={"Cantidad " + p.sku} inputMode="decimal" style={{ width: 72 }} value={p.cantidad} onChange={(e) => cambia(i, "cantidad", e.target.value)} /></td>
                  <td className="cl-num"><input className="cl-input" aria-label={"Precio " + p.sku} inputMode="decimal" style={{ width: 100 }} value={p.precio} onChange={(e) => cambia(i, "precio", e.target.value)} /></td>
                  <td className="cl-num">{money((parseFloat(p.cantidad) || 0) * (parseFloat(p.precio) || 0))}</td>
                  <td><button type="button" className="cl-btn cl-btn--ghost" onClick={() => setPs(ps.filter((_, j) => j !== i))}>Quitar</button></td>
                </tr>))}</tbody>
            </table></div>)}

          <div className="rk-total"><div><div className="cl-muted">Total de la solicitud (MXN)</div><strong>{money(total)}</strong></div></div>
          <Campo label="Descuento sugerido (pesos)" id="d" error={errs.desc} ayuda={d > 0 && total > 0 ? `Equivale a ${(d / total * 100).toFixed(2)} % del total. Total con descuento: ${money(Math.max(total - d, 0))}` : "Monto en pesos, IVA incluido"}>
            <input id="d" className="cl-input" inputMode="decimal" value={desc} onChange={(e) => setDesc(e.target.value)} aria-invalid={!!errs.desc} /></Campo>
          {pre && ps.length > 0 && (
            pre.aplica ? <div className="rk-ok" role="status"><strong>Descuento preautorizado.</strong> Está dentro del máximo de {money(pre.maximo)}; la solicitud se autoriza sola y pasa al encargado.</div>
            : pre.excede_margen ? <div className="rk-aviso" role="status">Entra en un descuento preautorizado, pero supera el tope por margen ({money(pre.limite_margen)}). Pasará a validación del gerente.</div>
            : pre.maximo > 0 ? <div className="rk-aviso" role="status">El máximo preautorizado para estos productos es {money(pre.maximo)}. Si pides más, pasará a validación del gerente.</div>
            : <div className="cl-muted" role="status">Estos productos no tienen descuento preautorizado; el gerente validará la solicitud.</div>)}
          <div><button type="button" className="cl-btn cl-btn--ghost" onClick={() => setVerPre(true)}>Ver descuentos preautorizados vigentes</button></div>
        </section>
      </div>
      {verPre && (
        <Modal titulo="Descuentos preautorizados vigentes" onClose={() => setVerPre(false)} acciones={<button type="button" className="cl-btn" onClick={() => setVerPre(false)}>Cerrar</button>}>
          {lista.length === 0 ? <p>No hay descuentos preautorizados vigentes.</p> : (
            <div className="cl-tablewrap"><table className="cl-table"><thead><tr><th>Descuento</th><th>Aplica a</th><th className="cl-num">Máx.</th><th>Vigencia</th></tr></thead>
              <tbody>{lista.map((r) => <tr key={r.id}><td>{r.nombre}</td><td>{r.tipo === "sku" ? "SKU " : r.tipo === "familia" ? "Grupo " : "Categoría "}{r.clave}</td><td className="cl-num">{r.pct} %</td><td>{r.hasta ? "Hasta " + fecha(r.hasta + "T12:00:00") : "Sin fecha final"}</td></tr>)}</tbody></table></div>)}
        </Modal>)}
    </form>
  );
}
