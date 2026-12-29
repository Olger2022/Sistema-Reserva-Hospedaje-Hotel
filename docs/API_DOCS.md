# Documentacion de la API REST — Hospedaje Caballerito

Base URL: `http://localhost:3000/api`

## 1. Salud y Publico
| Metodo | Ruta | Descripcion |
|---|---|---|
| `GET` | `/api/health` | Verifica estado de la app y conexion Prisma/BD. |
| `GET` | `/api/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&adults=2&children=0&rooms=1` | Disponibilidad en tiempo real, tarifas por temporada/feriados y servicios extra. |
| `POST` | `/api/coupons/validate` | Valida codigo de cupon (`{ code, amount }`). |
| `POST` | `/api/public/newsletter` | Suscripcion al boletin de ofertas con consentimiento LOPDP. |
| `POST` | `/api/waitlist` | Registro en lista de espera cuando no hay disponibilidad. |
| `GET` | `/api/ical/[token].ics` | Exporta calendario iCal (RFC 5545) de una habitacion para Booking/Airbnb. |

## 2. Autenticacion y Cuenta (`/api/auth/*`, `/api/account/*`)
| Metodo | Ruta | Descripcion |
|---|---|---|
| `GET/POST` | `/api/auth/[...nextauth]` | Endpoints Auth.js (Credenciales + Google OAuth + Sesion JWT). |
| `POST` | `/api/auth/register` | Registro de huesped con validacion de contraseña, LOPDP y token de verificacion. |
| `POST` | `/api/auth/verify-email` | Verifica token de correo electronico. |
| `POST` | `/api/auth/forgot-password` | Envia enlace temporal (1h) para restablecer contraseña. |
| `POST` | `/api/auth/reset-password` | Restablece contraseña e incrementa `tokenVersion`. |
| `POST` | `/api/auth/2fa/setup` | Genera secreto TOTP Base32 y codigo QR para Google Authenticator. |
| `POST` | `/api/auth/2fa/verify` | Activa o desactiva 2FA (bloquea desactivacion para Admin/SuperAdmin). |
| `POST` | `/api/auth/logout-all` | Cierra todas las sesiones activas en todos los dispositivos. |
| `GET/PATCH` | `/api/account/profile` | Obtiene/actualiza perfil, cambia contraseña y consulta actividad. |

## 3. Reservas, Pagos y Facturacion
| Metodo | Ruta | Descripcion |
|---|---|---|
| `GET/POST` | `/api/reservations` | Lista reservas del usuario o crea una reserva atomica dentro de `$transaction`. |
| `GET/PATCH` | `/api/reservations/[code]` | Consulta por codigo o cancela/modifica segun politica configurable. |
| `GET` | `/api/reservations/[code]/pdf` | Descarga comprobante PDF con codigo QR integrado. |
| `POST` | `/api/payments/checkout` | Procesa pago total/anticipo via Stripe, PayPal, PayPhone, Transferencia o Hotel. |
| `POST` | `/api/payments/webhooks/[provider]` | Recibe webhooks (`stripe`, `paypal`, `payphone`) con verificacion de firma e idempotencia. |
| `GET` | `/api/invoices/[id]/pdf` | Descarga factura secuencial PDF con clave de acceso SRI de 49 digitos. |

## 4. Chatbot IA, Chat en Vivo y WhatsApp
| Metodo | Ruta | Descripcion |
|---|---|---|
| `GET/POST` | `/api/chat` | Envia mensajes al Chatbot IA (consulta BD, reservas, disponibilidad), captura leads o escala a agente en vivo. |
| `GET/POST` | `/api/whatsapp/webhook` | Verificacion (`hub.challenge`) y recepcion de mensajes entrantes desde WhatsApp Business Cloud API. |
| `GET/POST` | `/api/admin/chat` | Bandeja unificada para responder chats en vivo/WhatsApp, notas internas y asignar agentes. |

## 5. Panel Administrativo (Protegidos por RBAC)
- `GET /api/admin/overview` — KPIs (Ocupacion, ADR, RevPAR, ingresos, tendencias).
- `GET/POST/PATCH /api/admin/reservations` — Recepcion, Timeline Drag & Drop, Check-in/Check-out.
- `GET/POST/PATCH /api/admin/rooms` — Habitaciones, mantenimiento e importacion iCal.
- `GET/POST /api/admin/rates` — Temporadas, feriados, promociones y cupones.
- `GET/PATCH /api/admin/guests` — CRM huespedes, fidelidad y lista negra.
- `GET/PATCH /api/admin/payments` — Aprobacion de transferencias, caja y reembolsos.
- `GET/POST/PATCH /api/admin/housekeeping` — Tareas de limpieza y tickets de mantenimiento.
- `GET/POST /api/admin/services` — Servicios extra y cargos a habitacion.
- `GET/POST/PATCH /api/admin/content` — Reseñas, Blog, FAQs y plantillas.
- `GET/POST/PATCH /api/admin/users` & `GET/PATCH /api/admin/roles` — Usuarios, matriz editable de permisos y bitacora de auditoria.
- `GET/PATCH /api/admin/settings` — Configuracion global del hotel (`Setting`).
- `GET /api/admin/reports/export?type=...&format=pdf|xlsx|csv` — Exportacion de reportes.
