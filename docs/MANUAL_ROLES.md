# Manual Breve de Usuario por Rol — Hospedaje Caballerito

Contraseña inicial de todas las cuentas demo: **`Caballerito2026!`**

## 1. Super Administrador (`superadmin@hospedajecaballerito.com`)
- Acceso total a los 16 modulos del sistema sin restricciones.
- Puede editar la matriz de permisos en `/admin/usuarios`, gestionar configuraciones criticas en `/admin/configuracion` (datos del hotel, WhatsApp, IVA, SRI, IA) y revisar toda la bitacora de auditoria.

## 2. Administrador (`admin@hospedajecaballerito.com`)
- Gestion integral operativa, financiera, usuarios y configuraciones.
- **2FA obligatorio**: Al iniciar sesion se le invita a vincular su cuenta con Google Authenticator/Authy en `/seguridad-2fa`. No puede desactivar 2FA una vez habilitado.

## 3. Gerente (`gerente@hospedajecaballerito.com`)
- Supervision de Dashboard KPIs (Ocupacion, ADR, RevPAR), reservas, habitaciones, tarifas, temporadas/feriados, CRM de huespedes, promociones, consumos y exportacion de reportes PDF/Excel/CSV.

## 4. Recepcionista (`recepcion@hospedajecaballerito.com`)
- Operacion diaria en `/admin/reservas`:
  - Crear reservas presenciales (walk-in) o telefonicas.
  - Usar el **Timeline Drag & Drop** para mover reservas entre habitaciones libres.
  - Ejecutar **Check-in** y **Check-out** digital (lo cual genera automaticamente tarea de limpieza y suma puntos de fidelidad al huesped).
- Atencion en tiempo real desde `/admin/chat` (bandeja de Live Chat escalado y WhatsApp) con notas internas y respuestas rapidas.

## 5. Contador / Finanzas (`finanzas@hospedajecaballerito.com`)
- Acceso a `/admin/pagos` y `/admin/reportes`:
  - Aprobar o rechazar comprobantes de transferencias bancarias (`UNDER_REVIEW`).
  - Emitir y descargar facturas secuenciales PDF listas para el SRI de Ecuador.
  - Procesar solicitudes de reembolso y exportar reportes financieros.

## 6. Housekeeping / Limpieza (`limpieza@hospedajecaballerito.com`)
- Acceso a `/admin/housekeeping` y estado de habitaciones:
  - Visualizar que habitaciones estan `DIRTY` o `CLEAN`.
  - Marcar tareas de limpieza como completadas/verificadas (habilitando la habitacion como `AVAILABLE`).
  - Reportar incidencias o tickets de mantenimiento.

## 7. Marketing / Contenido (`marketing@hospedajecaballerito.com`)
- Acceso a `/admin/tarifas`, `/admin/contenido`, `/admin/huespedes`:
  - Publicar articulos del blog turistico de Logroño y Morona Santiago.
  - Moderar y responder reseñas de huespedes.
  - Gestionar promociones, cupones de descuento, FAQs y plantillas de comunicacion.

## 8. Cliente / Huesped (`huesped@hospedajecaballerito.com`)
- Navega el sitio publico, busca disponibilidad en tiempo real, reserva en 5 pasos y paga con PayPhone, Stripe, PayPal, transferencia o en recepcion.
- En `/mi-cuenta` puede consultar sus reservas, descargar comprobantes PDF/QR y facturas, cancelar dentro de politica, activar 2FA opcional y cerrar sesion en todos sus dispositivos.
