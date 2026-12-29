# Hospedaje Caballerito — Sistema Integral de Reservaciones Hoteleras

Sistema web full-stack listo para producción diseñado para **Hospedaje Caballerito** (Logroño, Morona Santiago, Amazonía Ecuatoriana).

## Características Principales
- **Sitio Público Amazónico**: Hero buscador en tiempo real, promociones con cuenta regresiva, galería con lightbox, detalle de habitaciones con calendario de disponibilidad, turismo de Logroño y Morona Santiago, blog, FAQs, mapa interactivo, modo claro/oscuro, i18n preparado (`es`/`en`), SEO (`sitemap.xml`, `robots.txt`, Open Graph) y cumplimiento LOPDP Ecuador.
- **Motor de Reservas sin Sobreventa**: Búsqueda y reserva atómica en `$transaction` con cálculo dinámico de tarifas (temporadas, fines de semana, feriados de Ecuador), cupones, extras, acompañantes, IVA configurable (`15%` por defecto), código QR, PDF descargable, lista de espera, Timeline Drag & Drop para recepción y sincronización iCal (`.ics`) con Booking/Airbnb.
- **Pagos y Facturación Ecuador**: Proveedores intercambiables (Stripe, PayPal, PayPhone Ecuador, Transferencia bancaria con aprobación financiera, Pago en hotel), webhooks con verificación de firma e idempotencia, anticipos/reembolsos y pre-facturación secuencial PDF con clave de acceso SRI de 49 dígitos.
- **Autenticación y RBAC**: Auth.js v5 (Credenciales + Google OAuth), verificación de correo, bloqueo por intentos fallidos, rate limiting, TOTP 2FA (obligatorio para Administradores), cierre de sesión global, matriz editable para 8 roles y bitácora de auditoría con IP.
- **Chatbot IA, Chat en Vivo y WhatsApp**: Asistente 24/7 conectado a la BD (disponibilidad real, consulta por código de reserva, anti-alucinación, leads), escalamiento a chat en vivo, bandeja unificada en `/admin/chat` y botón + Cloud API de WhatsApp leyendo el número desde `Setting` (`+593961167612`).
- **Panel Administrativo y Reportes**: KPIs (Ocupación, ADR, RevPAR), gráficos Recharts, CRM huéspedes, housekeeping, servicios/consumos a habitación y exportación a PDF, Excel (`.xlsx`) y CSV.

---

## Stack Tecnológico
- **Framework**: Next.js 16 (App Router) + TypeScript
- **Estilos y UI**: Tailwind CSS v4 + shadcn/ui + lucide-react
- **ORM y BD**: Prisma ORM 6 + SQLite (desarrollo) / PostgreSQL 16 (producción)
- **Autenticación**: Auth.js v5 (`next-auth`) + bcryptjs + TOTP RFC 6238
- **Tablas, Formularios y Gráficos**: TanStack Table, React Hook Form, Zod, Recharts
- **Pruebas**: Vitest (unitarias) y Playwright (E2E)

---

## Instalación Local

```bash
# 1. Instalar dependencias
npm install --legacy-peer-deps

# 2. Configurar variables de entorno
cp .env.example .env

# 3. Generar cliente Prisma, crear BD y cargar datos semilla
npx prisma generate
npx prisma db push
npm run db:seed

# 4. Iniciar servidor de desarrollo
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

---

## Credenciales Demo (Contraseña: `Caballerito2026!`)

| Rol | Correo |
|---|---|
| Super Administrador | `superadmin@hospedajecaballerito.com` |
| Administrador | `admin@hospedajecaballerito.com` |
| Gerente | `gerente@hospedajecaballerito.com` |
| Recepcionista | `recepcion@hospedajecaballerito.com` |
| Finanzas | `finanzas@hospedajecaballerito.com` |
| Housekeeping | `limpieza@hospedajecaballerito.com` |
| Marketing | `marketing@hospedajecaballerito.com` |
| Huésped | `huesped@hospedajecaballerito.com` |

---

## Scripts Disponibles

| Script | Acción |
|---|---|
| `npm run dev` | Inicia desarrollo |
| `npm run build` | Compila producción |
| `npm run start` | Ejecuta build de producción |
| `npm run lint` | Ejecuta ESLint |
| `npm run db:seed` | Ejecuta seed de Hospedaje Caballerito |
| `npm test` | Ejecuta pruebas unitarias con Vitest |
| `npm run test:e2e` | Ejecuta pruebas E2E con Playwright |

---

## Despliegue con Docker, PostgreSQL, pgAdmin, Supabase y Vercel

```bash
# Levantar aplicación + PostgreSQL 16 (puerto host 5433 -> 5432 interno, enlazado a red postgres-net para pgAdmin)
docker compose up --build -d

# Opcional: levantar también instancia dedicada de pgAdmin 4 (puerto 5051) con servidores precargados
docker compose --profile pgadmin up -d

# Copias de seguridad (Windows PowerShell / Linux)
.\scripts\backup-db.ps1
./scripts/backup-db.sh
```

- **URL de ejecución web (Docker)**: `http://localhost:3000`
- **PostgreSQL 17 (Docker)**: contenedor `caballerito` (`--restart always`) → `postgresql://caballerito:caballerito@localhost:5433/reservas-caballerito?schema=public`
- **pgAdmin 4**: `http://localhost:5050` (servidores registrados en grupo **Hospedaje Caballerito**: Docker Local `caballerito:5432` / BD `reservas-caballerito` y Supabase Cloud `db.hhhesgncvvrugxosynja.supabase.co:5432`; definición versionada en [`pgadmin/servers.json`](./pgadmin/servers.json))
- **Supabase (Producción)**: `https://hhhesgncvvrugxosynja.supabase.co` (41 tablas migradas con RLS habilitado y datos iniciales sincronizados; migración Prisma en [`prisma/migrations/`](./prisma/migrations/))
- **Vercel (Producción)**: configurado con [`vercel.json`](./vercel.json), `postinstall: prisma generate`, y variables `DATABASE_URL` (Transaction Pooler) + `DIRECT_URL` (Direct/Session) + `AUTH_SECRET` + `AUTH_URL` + `NEXT_PUBLIC_APP_URL`.

---

## Colección de Postman

Importa en Postman los archivos listos en la carpeta `postman/`:
- [Colección API REST (`Hospedaje_Caballerito.postman_collection.json`)](./postman/Hospedaje_Caballerito.postman_collection.json)
- [Entorno Local Docker (`Hospedaje_Caballerito.postman_environment.json`)](./postman/Hospedaje_Caballerito.postman_environment.json)

---

## Documentación Adicional
- [Diagramas ER y Flujo de Reserva (Mermaid)](./docs/DIAGRAMS.md)
- [Documentación de la API REST](./docs/API_DOCS.md)
- [Manual Breve de Usuario por Rol](./docs/MANUAL_ROLES.md)
