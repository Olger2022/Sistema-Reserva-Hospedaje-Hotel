# Documentación de la API REST — Hospedaje Caballerito

Base URL: `http://localhost:3000/api`

## 1. Salud y Público
| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Verifica estado de la app y conexión Prisma/BD. |
| `GET` | `/api/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&adults=2&children=0&rooms=1` | Disponibilidad en tiempo real, tarifas por temporada/feriados y servicios extra. |
| `POST` | `/api/coupons/validate` | Valida código de cupón (`{ code, amount }`). |
| `POST` | `/api/public/newsletter` | Suscripción al boletín de ofertas con consentimiento LOPDP. |
| `POST` | `/api/waitlist` | Registro en lista de espera cuando no hay disponibilidad. |
| `GET` | `/api/ical/[token].ics` | Exporta calendario iCal (RFC 5545) de una habitación para Booking/Airbnb. |

## 2. Autenticación y Cuenta (`/api/auth/*`, `/api/account/*`)
| Método | Ruta | Descripción |
|---|---|---|
| `GET/POST` | `/api/auth/[...nextauth]` | Endpoints Auth.js (Credenciales + Google OAuth + Sesión JWT). |
| `POST` | `/api/auth/register` | Registro de huésped con validación de contraseña, LOPDP y token de verificación. |
| `POST` | `/api/auth/verify-email` | Verifica token de correo electrónico. |
| `POST` | `/api/auth/forgot-password` | Envía enlace temporal (1h) para restablecer contraseña. |
| `POST` | `/api/auth/reset-password` | Restablece contraseña e incrementa `tokenVersion`. |
| `POST` | `/api/auth/2fa/setup` | Genera secreto TOTP Base32 y código QR para Google Authenticator. |
| `POST` | `/api/auth/2fa/verify` | Activa o desactiva 2FA (bloquea desactivación para Admin/SuperAdmin). |
| `POST` | `/api/auth/logout-all` | Cierra todas las sesiones activas en todos los dispositivos. |
| `GET/PATCH` | `/api/account/profile` | Obtiene/actualiza perfil, cambia contraseña y consulta actividad. |

## 3. Reservas, Pagos y Facturación
| Método | Ruta | Descripción |
|---|---|---|
| `GET/POST` | `/api/reservations` | Lista reservas del usuario o crea una reserva atómica dentro de `$transaction`. |
| `GET/PATCH` | `/api/reservations/[code]` | Consulta por código o cancela/modifica según política configurable. |
| `GET` | `/api/reservations/[code]/pdf` | Descarga comprobante PDF con código QR integrado. |
| `POST` | `/api/payments/checkout` | Procesa pago total/anticipo vía Stripe, PayPal, PayPhone, Transferencia o Hotel. |
| `POST` | `/api/payments/webhooks/[provider]` | Recibe webhooks (`stripe`, `paypal`, `payphone`) con verificación de firma e idempotencia. |
| `GET` | `/api/invoices/[id]/pdf` | Descarga factura secuencial PDF con clave de acceso SRI de 49 dígitos. |

## 4. Chatbot IA, Chat en Vivo y WhatsApp
| Método | Ruta | Descripción |
|---|---|---|
| `GET/POST` | `/api/chat` | Envía mensajes al Chatbot IA (consulta BD, reservas, disponibilidad), captura leads o escala a agente en vivo. |
| `GET/POST` | `/api/whatsapp/webhook` | Verificación (`hub.challenge`) y recepción de mensajes entrantes desde WhatsApp Business Cloud API. |
| `GET/POST` | `/api/admin/chat` | Bandeja unificada para responder chats en vivo/WhatsApp, notas internas y asignar agentes. |

## 5. Panel Administrativo (Protegidos por RBAC)
- `GET /api/admin/overview` — KPIs (Ocupación, ADR, RevPAR, ingresos, tendencias).
- `GET/POST/PATCH /api/admin/reservations` — Recepción, Timeline Drag & Drop, Check-in/Check-out.
- `GET/POST/PATCH /api/admin/rooms` — Habitaciones, mantenimiento e importación iCal.
- `GET/POST /api/admin/rates` — Temporadas, feriados, promociones y cupones.
- `GET/PATCH /api/admin/guests` — CRM huéspedes, fidelidad y lista negra.
- `GET/PATCH /api/admin/payments` — Aprobación de transferencias, caja y reembolsos.
- `GET/POST/PATCH /api/admin/housekeeping` — Tareas de limpieza y tickets de mantenimiento.
- `GET/POST /api/admin/services` — Servicios extra y cargos a habitación.
- `GET/POST/PATCH /api/admin/content` — Reseñas, Blog, FAQs y plantillas.
- `GET/POST/PATCH /api/admin/users` & `GET/PATCH /api/admin/roles` — Usuarios, matriz editable de permisos y bitácora de auditoría.
- `GET/PATCH /api/admin/settings` — Configuración global del hotel (`Setting`).
- `GET /api/admin/reports/export?type=...&format=pdf|xlsx|csv` — Exportación de reportes.
