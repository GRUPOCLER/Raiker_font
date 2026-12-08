const BASE = import.meta.env.VITE_API_URL || "";
let token = sessionStorage.getItem("rk_token") || "";
export const setToken = (t) => { token = t || ""; t ? sessionStorage.setItem("rk_token", t) : sessionStorage.removeItem("rk_token"); };
export const hayToken = () => !!token;

export async function req(path, { method = "GET", body, form } = {}) {
  const h = {};
  if (token) h.Authorization = "Bearer " + token;
  let b;
  if (form) b = form; else if (body !== undefined) { h["Content-Type"] = "application/json"; b = JSON.stringify(body); }
  let r;
  try { r = await fetch(BASE + path, { method, headers: h, body: b }); }
  catch { throw { status: 0, mensaje: "No hay conexion con el servidor. Intenta de nuevo." }; }
  if (r.status === 401 && !path.includes("/auth/login")) { setToken(""); window.dispatchEvent(new Event("rk-logout")); }
  const txt = await r.text();
  let d; try { d = txt ? JSON.parse(txt) : {}; } catch { d = {}; }
  if (!r.ok) {
    const det = d.detail;
    throw { status: r.status, detalle: det, mensaje: typeof det === "string" ? det : det?.mensaje || "No se pudo completar la accion" };
  }
  return d;
}

export const money = (n) => n == null ? "" : new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(n);
const TZ = "America/Mexico_City";
export const fecha = (v) => v ? new Intl.DateTimeFormat("es-MX", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(v)) : "";
export const fechaHora = (v) => v ? fecha(v) + " " + new Intl.DateTimeFormat("es-MX", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(v)) : "";
export const hoyISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());

export async function descargar(path, nombre) {
  let r;
  try { r = await fetch(BASE + path, { headers: token ? { Authorization: "Bearer " + token } : {} }); }
  catch { throw { mensaje: "No hay conexion con el servidor. Intenta de nuevo." }; }
  if (!r.ok) throw { mensaje: "No se pudo generar el archivo" };
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement("a"); a.href = url; a.download = nombre; a.click(); URL.revokeObjectURL(url);
}
