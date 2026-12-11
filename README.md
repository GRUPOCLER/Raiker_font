# Plataforma Raiker (front)

React + Vite con el sistema de diseño RAIKER UI (`src/raiker-ui.css`, clases `cl-*`).

## Variables (Railway)
- `VITE_API_URL`: URL publica del backend (Raiker_back), sin diagonal final. Se define **antes** del build.

## Local
`npm install && npm run dev` (usa proxy a http://127.0.0.1:8000, o `VITE_PROXY`).

## Estructura
Inicio (historia por rol: qué pasa, qué necesita atención, qué hacer) · Descuentos (solicitudes, asignar %, aplicar, historial, panorama) · Ventas y productos (resumen anual, mes en curso, e-commerce, rentabilidad) · Administración (pendientes, cargas, catálogo y precios, reglas de descuento, personas y zonas).

## Quién ve qué
- Sucursal / gerente / encargado / supervisor: solo ven el **semáforo** de viabilidad del descuento (viable, no recomendado, no viable). Nunca costos, márgenes ni límites.
- Administrador, consulta, director general y director comercial: ven márgenes y límites.
- Reportes de ventas por nivel: director general, director comercial, supervisor, gerente. E-commerce: administrador, e-commerce y director general.
