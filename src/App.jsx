import React, { useEffect, useState, useCallback } from "react";
import { Routes, Route, NavLink, Navigate, Link, useNavigate } from "react-router-dom";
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
        <h1>Solicitud de descuentos</h1>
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

function Shell({ yo, salir, resumen, recargarYo }) {
  const r = yo.rol;
  const nav = useNavigate();
  const links = [];
  const verRep = ["admin", "consulta", "director_general", "director_comercial", "supervisor", "gerente", "sucursal"].includes(r);
  const verRent = ["admin", "consulta", "director_general", "director_comercial"].includes(r);
  const verEco = ["admin", "ecommerce", "director_general"].includes(r);
  if (["director_general", "director_comercial", "supervisor"].includes(r)) links.push(["/reportes", "Ventas de tiendas"]);
  if (r === "ecommerce") links.push(["/ecommerce", "E-commerce"]);
  if (["sucursal", "gerente", "admin"].includes(r)) links.push(["/", "Mis solicitudes", resumen.rechazadas]);
  if (["gerente", "admin"].includes(r)) links.push(["/validar", "Por asignar %", resumen.por_validar]);
  if (["encargado", "admin"].includes(r)) links.push(["/aplicar", "Por aplicar", resumen.por_aplicar]);
  if (["admin", "consulta", "encargado", "gerente"].includes(r)) links.push(["/todas", r === "admin" || r === "consulta" ? "Solicitudes" : "Historial"]);
  if (["admin", "consulta", "gerente", "encargado"].includes(r)) links.push(["/tablero", "Tablero"]);
  if (verRep && !["director_general", "director_comercial", "supervisor"].includes(r)) links.push(["/reportes", "Ventas de tiendas"]);
  if (verRent) links.push(["/rentabilidad", "Rentabilidad"]);
  if (verEco && r !== "ecommerce") links.push(["/ecommerce", "E-commerce"]);
  if (r === "admin") links.push(["/admin", "Administración"]);
  const inicio = links[0]?.[0] || "/";
  return (
    <>
      <header className="cl-topbar">
        <Link className="cl-brand" to={inicio} aria-label="Ir al inicio"><span className="cl-logo" role="img" aria-label="Raiker"></span><small>Solicitud de descuentos</small></Link>
        <nav className="cl-nav" aria-label="Principal">
          {links.map(([to, t, n]) => (
            <NavLink key={to} to={to} end={to === "/"}>{t}{n ? ` (${n})` : ""}</NavLink>
          ))}
        </nav>
        <span className="cl-user">{yo.nombre}{yo.sucursal ? " · " + yo.sucursal : ""}</span>
        <button className="cl-btn cl-btn--ghost" onClick={salir}>Salir</button>
      </header>
      <main className="cl-page">
        <div className="rk-wrap">
          <Routes>
            <Route path="/" element={["sucursal", "gerente", "admin"].includes(r) ? <Lista vista="mias" yo={yo} /> : <Navigate to={inicio === "/" ? "/todas" : inicio} replace />} />
            <Route path="/nueva" element={<Nueva yo={yo} />} />
            <Route path="/validar" element={<Lista vista="validar" yo={yo} />} />
            <Route path="/aplicar" element={<Lista vista="aplicar" yo={yo} />} />
            <Route path="/todas" element={<Lista vista="todas" yo={yo} />} />
            <Route path="/solicitud/:id" element={<Detalle yo={yo} />} />
            <Route path="/reportes" element={verRep ? <Reportes yo={yo} /> : <Navigate to="/" replace />} />
            <Route path="/rentabilidad" element={verRent ? <Rentabilidad ir={r === "admin" ? (t, sub) => nav("/admin", { state: { tab: t, sub } }) : null} /> : <Navigate to="/" replace />} />
            <Route path="/ecommerce" element={verEco ? <Ecommerce /> : <Navigate to="/" replace />} />
            <Route path="/tablero" element={<Tablero />} />
            <Route path="/admin" element={r === "admin" ? <Admin /> : <Navigate to="/" replace />} />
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
