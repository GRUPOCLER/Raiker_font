# Raiker - Solicitud de descuentos (front)

React + Vite con el sistema de diseño RAIKER UI (`src/raiker-ui.css`, clases `cl-*`).

## Variables (Railway)
- `VITE_API_URL`: URL publica del backend (Raiker_back), sin diagonal final. Se define **antes** del build.

## Local
`npm install && npm run dev` (usa proxy a http://127.0.0.1:8000, o `VITE_PROXY`).

## Pantallas por rol
- Sucursal: Mis solicitudes, Nueva solicitud, detalle.
- Gerente: Por validar (autorizar con monto / rechazar con motivo / corregir datos), Historial, Tablero.
- Encargado de zona: Por aplicar (fecha + folio R1), Historial, Tablero.
- Consulta / Administrador: Solicitudes, Tablero; Administración (usuarios, zonas, márgenes, catálogo, lista de precios).
