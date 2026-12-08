# Diagramas del Sistema — Hospedaje Caballerito

## 1. Diagrama Entidad-Relación (ER)

```mermaid
erDiagram
    Role ||--o{ User : "asigna"
    Role ||--o{ RolePermission : "tiene"
    Permission ||--o{ RolePermission : "aplica"
    User ||--o{ Session : "mantiene"
    User ||--o| Guest : "perfil"
    User ||--o{ AuditLog : "registra"

    RoomType ||--o{ Room : "contiene"
    RoomType ||--o{ RoomImage : "galería"
    RoomType ||--o{ RoomTypeAmenity : "incluye"
    Amenity ||--o{ RoomTypeAmenity : "asociada"
    RoomType ||--o{ Rate : "tarifas"
    Season ||--o{ Rate : "temporada"
    RoomType ||--o{ Promotion : "aplica"

    Guest ||--o{ Reservation : "realiza"
    Coupon ||--o{ Reservation : "descuenta"
    Reservation ||--o{ ReservationRoom : "asigna"
    Room ||--o{ ReservationRoom : "ocupa"
    Reservation ||--o{ ReservationCompanion : "acompañantes"
    Reservation ||--o{ ReservationExtra : "consume"
    ExtraService ||--o{ ReservationExtra : "detalle"

    Reservation ||--o{ Payment : "paga"
    Payment ||--o{ Refund : "reembolsa"
    Reservation ||--o{ Invoice : "factura"
    Reservation ||--o{ Review : "califica"

    Room ||--o{ HousekeepingTask : "limpieza"
    Room ||--o{ MaintenanceTicket : "mantenimiento"
    Room ||--o{ IcalFeed : "sincroniza"

    ChatConversation ||--o{ ChatMessage : "mensajes"
    ChatConversation ||--o{ Lead : "captura"
```

---

## 2. Diagrama de Flujo de Reserva y Pago

```mermaid
flowchart TD
    A["Inicio: Buscador Hero / /reservar"] --> B["GET /api/availability\nConsulta habitaciones libres, temporadas, feriados EC y promos"]
    B --> C{"¿Hay disponibilidad?"}
    C -- No --> W["POST /api/waitlist\nLista de Espera"]
    C -- Sí --> D["Paso 1: Elegir Habitación"]
    D --> E["Paso 2: Datos del Huésped + Acompañantes + LOPDP"]
    E --> F["Paso 3: Extras y Cupón\nPOST /api/coupons/validate"]
    F --> G["Paso 4: Resumen (Subtotal + Extras - Descuento + IVA 15%)"]
    G --> H["Paso 5: Selección de Pago\n(Total o Anticipo 30%)"]
    H --> I["POST /api/reservations\nTransacción atómica anti-sobreventa"]
    I --> J["POST /api/payments/checkout"]
    J --> K{"Pasarela elegida"}
    K -- "Stripe / PayPal / PayPhone" --> L["Pago Aprobado / Webhook Idempotente\nEmisión Factura Secuencial SRI"]
    K -- "Transferencia Bancaria" --> M["Estado UNDER_REVIEW\nAprobación por Finanzas"]
    K -- "Pago en Hotel" --> N["Reserva CONFIRMED con garantía\nPago pendiente al Check-in"]
    L --> O["Confirmación /reservar/confirmacion/CODE\nQR + Descarga PDF + WhatsApp"]
    M --> O
    N --> O
```
