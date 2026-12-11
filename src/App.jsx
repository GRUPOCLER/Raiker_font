import React, { useEffect, useState, useCallback } from "react";
import { Routes, Route, NavLink, Navigate, Link, useNavigate, useLocation } from "react-router-dom";
import { req, setToken, hayToken } from "./api.js";
import { ToastProvider, useToast, Modal, Campo, Cargando } from "./ui.jsx";
import Lista from "./Lista.jsx";
import Nueva from "./Nueva.jsx";
import Detalle from "./Detalle.jsx";
import Tablero from "./Tablero.jsx";
import Admin from "./Admin.jsx";
import Reportes from "./Reportes.jsx";
import Ecommerce from "./Ecommerce.jsx";
import Rentabilidad from "./Rentabilidad.jsx";
import Inicio from "./Inicio.jsx";

function Login({ onOk }) {
  const [u, setU] = useState(""); const [p, setP] = useState("");
  const [err, setErr] = useState(""); const [ocupado, setOcupado] = useState(false);
  async function entrar(e) {
    e.preventDefault(); setErr(""); setOcupado(true);
    try { const r = await req("/api/auth/login", { method: "POST", body: { usuario: u, password: p } }); setToken(r.token); onOk(r.usuario); }
    catch (x) { setErr(x.mensaje); } finally { setOcupado(false); }
  }
  return (
    <div className="cl-login" style={{ minHeight: "100vh" }}>
      <section className="cl-login__marca">
        <span className="cl-login__lema" role="img" aria-label="Raiker, maquinaria y herramientas"></span>
        <h1>Plataforma Raiker</h1>
        <p>Ventas, productos y descuentos en un solo lugar.</p>
      </section>
      <main className="cl-login__card">
        <h2>Inicia sesión</h2>
        <div className="cl-muted">Usa tu usuario de Raiker.</div>
        <form onSubmit={entrar}>
          <Campo label="Usuario" id="u"><input id="u" className="cl-input" autoComplete="username" value={u} onChange={(e) => setU(e.target.value)} /></Campo>
          <Campo label="Contraseña" id="p" error={err}><input id="p" className="cl-input" type="password" autoComplete="current-password" aria-invalid={!!err} value={p} onChange={(e) => setP(e.target.value)} /></Campo>
          <button className="cl-btn cl-btn--primary" disabled={ocupado || !u || !p}>{ocupado ? "Entrando..." : "Entrar"}</button>
        </form>
        <div className="cl-login__pie">Raiker · Maquinaria y herramientas</div>
      </main>
    </div>
  );
}

function CambiarPassword({ onListo }) {
  const toast = useToast();
  const [a, setA] = useState(""); const [n, setN] = useState(""); const [err, setErr] = useState("");
  async function guardar() {
    setErr("");
    if (n.length < 8) return setErr("La contraseña nueva debe tener al menos 8 caracteres");
    try { await req("/api/auth/cambiar-password", { method: "POST", body: { actual: a, nueva: n } }); toast("ok", "Contraseña actualizada"); onListo(); }
    catch (x) { setErr(x.mensaje); }
  }
  return (
    <Modal titulo="Cambia tu contraseña" acciones={<button className="cl-btn cl-btn--primary" onClick={guardar}>Guardar contraseña</button>}>
      <p>Es tu primer acceso o un administrador la restableció. Elige una contraseña nueva.</p>
      <Campo label="Contraseña actual" id="pa"><input id="pa" className="cl-input" type="password" value={a} onChange={(e) => setA(e.target.value)} /></Campo>
      <Campo label="Contraseña nueva" id="pn" error={err}><input id="pn" className="cl-input" type="password" value={n} onChange={(e) => setN(e.target.value)} /></Campo>
    </Modal>
  );
}

const SECCIONES = [
  ["inicio", "Inicio", "/"],
  ["descuentos", "Descuentos", null],
  ["ventas", "Ventas y productos", null],
  ["admin", "Administración", "/admin"],
];

function enlaces(r, resumen) {
  const verRep = ["admin", "consulta", "director_general", "director_comercial", "supervisor", "gerente", "sucursal"].includes(r);
  const desc = [];
  if (["sucursal", "gerente", "admin"].includes(r)) desc.push(["/mias", "Mis solicitudes", resumen.rechazadas]);
  if (["gerente", "admin"].includes(r)) desc.push(["/validar", "Por asignar %", resumen.por_validar]);
  if (["encargado", "admin"].includes(r)) desc.push(["/aplicar", "Por aplicar", resumen.por_aplicar]);
  if (["admin", "consulta", "encargado", "gerente"].includes(r)) desc.push(["/todas", ["admin", "consulta"].includes(r) ? "Todas" : "Historial"]);
  if (["admin", "consulta", "gerente", "encargado"].includes(r)) desc.push(["/panorama", "Panorama"]);
  const ven = [];
  if (verRep) ven.push(["/ventas", "Resumen anual"], ["/ventas/mes", "Mes en curso"]);
  if (["admin", "ecommerce", "director_general"].includes(r)) ven.push(["/ventas/ecommerce", "E-commerce"]);
  if (["admin", "consulta", "director_general", "director_comercial"].includes(r)) ven.push(["/ventas/rentabilidad", "Rentabilidad"]);
  return { descuentos: desc, ventas: ven };
}

function seccionDe(path) {
  if (path.startsWith("/ventas")) return "ventas";
  if (path.startsWith("/admin")) return "admin";
  if (["/mias", "/validar", "/aplicar", "/todas", "/panorama", "/nueva", "/solicitud"].some((p) => path.startsWith(p))) return "descuentos";
  return "inicio";
}

function Shell({ yo, salir, resumen, recargarYo }) {
  const r = yo.rol;
  const nav = useNavigate();
  const { pathname } = useLocation();
  const L = enlaces(r, resumen);
  const verRent = ["admin", "consulta", "director_general", "director_comercial"].includes(r);
  const verEco = ["admin", "ecommerce", "director_general"].includes(r);
  const secs = SECCIONES.filter(([k]) => k === "inicio" || (k === "admin" ? r === "admin" : L[k]?.length));
  const actual = seccionDe(pathname);
  const subs = L[actual] || [];
  const aDesc = L.descuentos[0]?.[0], aVen = L.ventas[0]?.[0];
  const destino = (k, fijo) => fijo || (k === "descuentos" ? aDesc : aVen);
  const insignia = (k) => k === "descuentos" ? (resumen.por_validar || 0) + (resumen.por_aplicar || 0) + (resumen.rechazadas || 0) : 0;
  const primeraVentas = L.ventas[0]?.[0] || "/";
  return (
    <>
      <header className="cl-topbar">
        <Link className="cl-brand" to="/" aria-label="Plataforma Raiker, ir al inicio"><span className="cl-logo" role="img" aria-label="Raiker"></span><small>Plataforma</small></Link>
        <nav className="cl-nav" aria-label="Principal">
          {secs.map(([k, t, fijo]) => <Link key={k} to={destino(k, fijo)} className={actual === k ? "active" : ""} aria-current={actual === k ? "page" : undefined}>{t}{insignia(k) ? ` (${insignia(k)})` : ""}</Link>)}
        </nav>
        <span className="cl-user">{yo.nombre}{yo.sucursal ? " · " + yo.sucursal : ""}</span>
        <button className="cl-btn cl-btn--ghost" onClick={salir}>Salir</button>
      </header>
      {subs.length > 1 && <nav className="rk-subnav" aria-label="Secciones">
        <div className="rk-wrap">{subs.map(([to, t, n]) => <NavLink key={to} to={to} end>{t}{n ? ` (${n})` : ""}</NavLink>)}</div>
      </nav>}
      <main className="cl-page">
        <div className="rk-wrap">
          <Routes>
            <Route path="/" element={<Inicio yo={yo} resumen={resumen} />} />
            <Route path="/mias" element={<Lista vista="mias" yo={yo} />} />
            <Route path="/nueva" element={<Nueva yo={yo} />} />
            <Route path="/validar" element={<Lista vista="validar" yo={yo} />} />
            <Route path="/aplicar" element={<Lista vista="aplicar" yo={yo} />} />
            <Route path="/todas" element={<Lista vista="todas" yo={yo} />} />
            <Route path="/solicitud/:id" element={<Detalle yo={yo} />} />
            <Route path="/panorama" element={<Tablero />} />
            <Route path="/ventas" element={L.ventas.some(([t]) => t === "/ventas") ? <Reportes yo={yo} vista="anual" /> : <Navigate to={primeraVentas} replace />} />
            <Route path="/ventas/mes" element={L.ventas.some(([t]) => t === "/ventas/mes") ? <Reportes yo={yo} vista="nivel" /> : <Navigate to="/" replace />} />
            <Route path="/ventas/rentabilidad" element={verRent ? <Rentabilidad ir={r === "admin" ? (t, sub) => nav("/admin", { state: { tab: t, sub } }) : null} /> : <Navigate to="/" replace />} />
            <Route path="/ventas/ecommerce" element={verEco ? <Ecommerce /> : <Navigate to="/" replace />} />
            <Route path="/admin" element={r === "admin" ? <Admin /> : <Navigate to="/" replace />} />
            <Route path="/reportes" element={<Navigate to="/ventas" replace />} />
            <Route path="/ecommerce" element={<Navigate to="/ventas/ecommerce" replace />} />
            <Route path="/rentabilidad" element={<Navigate to="/ventas/rentabilidad" replace />} />
            <Route path="/tablero" element={<Navigate to="/panorama" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
      {yo.debe_cambiar && <CambiarPassword onListo={recargarYo} />}
    </>
  );
}

function Raiz() {
  const [yo, setYo] = useState(null); const [lista, setLista] = useState(!hayToken());
  const [resumen, setResumen] = useState({});
  const nav = useNavigate();
  const cargarYo = useCallback(async () => { try { setYo(await req("/api/auth/yo")); } catch { setYo(null); } setLista(true); }, []);
  useEffect(() => { if (hayToken()) cargarYo(); }, [cargarYo]);
  useEffect(() => { const f = () => setYo(null); window.addEventListener("rk-logout", f); return () => window.removeEventListener("rk-logout", f); }, []);
  useEffect(() => {
    if (!yo) return;
    const f = () => req("/api/resumen").then(setResumen).catch(() => {});
    f(); const t = setInterval(f, 60000); window.addEventListener("rk-refresca", f);
    return () => { clearInterval(t); window.removeEventListener("rk-refresca", f); };
  }, [yo]);
  if (!lista) return <Cargando />;
  if (!yo) return <Login onOk={(u) => { setYo(u); nav("/"); }} />;
  return <Shell yo={yo} resumen={resumen} recargarYo={cargarYo} salir={() => { setToken(""); setYo(null); }} />;
}

export default function App() { return <ToastProvider><Raiz /></ToastProvider>; }
