/**
 * Diccionario centralizado para traducir a español los estados, canales,
 * metodos de pago y enumeraciones provenientes de la base de datos.
 */

const ESTADOS_RESERVA: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  CHECKED_IN: "En estadia",
  CHECKED_OUT: "Finalizada",
  CANCELLED: "Cancelada",
  NO_SHOW: "No se presento",
};

const CANALES_RESERVA: Record<string, string> = {
  WEB: "Sitio Web",
  RECEPTION: "Recepcion",
  PHONE: "Telefono",
  WHATSAPP: "WhatsApp",
  BOOKING: "Booking.com",
  AIRBNB: "Airbnb",
  OTHER: "Otro canal",
};

const ESTADOS_HABITACION: Record<string, string> = {
  AVAILABLE: "Disponible",
  OCCUPIED: "Ocupada",
  MAINTENANCE: "Mantenimiento",
  BLOCKED: "Bloqueada",
};

const ESTADOS_LIMPIEZA: Record<string, string> = {
  CLEAN: "Limpia",
  DIRTY: "Sucia",
  INSPECTING: "En revision",
  CLEANING: "En limpieza",
};

const ESTADOS_PAGO: Record<string, string> = {
  PENDING: "Pendiente",
  UNDER_REVIEW: "En revision",
  COMPLETED: "Pagado",
  PAID: "Pagado",
  SUCCEEDED: "Pagado",
  FAILED: "Fallido",
  REFUNDED: "Reembolsado",
  CANCELLED: "Cancelado",
  REJECTED: "Rechazado",
  PROCESSED: "Procesado",
};

const PROVEEDORES_PAGO: Record<string, string> = {
  PAYPHONE: "PayPhone Ecuador",
  STRIPE: "Stripe (Tarjeta)",
  PAYPAL: "PayPal",
  BANK_TRANSFER: "Transferencia Bancaria",
  HOTEL_CASH: "Pago en Hotel",
};

const ESTADOS_SRI: Record<string, string> = {
  AUTHORIZED: "Autorizada",
  EMITTED: "Emitida",
  PENDING: "Pendiente",
  REJECTED: "Rechazada",
};

const TIPOS_TAREA_LIMPIEZA: Record<string, string> = {
  DAILY_CLEANING: "Limpieza diaria",
  CHECKOUT_CLEANING: "Limpieza de salida",
  DEEP_CLEANING: "Limpieza profunda",
  TURNDOWN: "Cortesia nocturna",
};

const ESTADOS_TAREA_Y_TICKET: Record<string, string> = {
  PENDING: "Pendiente",
  ASSIGNED: "Asignada",
  IN_PROGRESS: "En progreso",
  COMPLETED: "Completada",
  VERIFIED: "Verificada",
  OPEN: "Abierto",
  RESOLVED: "Resuelto",
  CLOSED: "Cerrado",
};

const PRIORIDADES: Record<string, string> = {
  LOW: "Baja",
  MEDIUM: "Media",
  HIGH: "Alta",
  URGENT: "Urgente",
};

const ESTADOS_RESENA: Record<string, string> = {
  PENDING: "Pendiente",
  APPROVED: "Aprobada",
  REJECTED: "Oculta",
};

const ESTADOS_CHAT: Record<string, string> = {
  BOT: "Asistente IA",
  WAITING_AGENT: "Esperando asesor",
  OPEN: "En atencion",
  CLOSED: "Cerrada",
  RESOLVED: "Resuelta",
};

const REMITENTES_CHAT: Record<string, string> = {
  GUEST: "Huesped",
  BOT: "Asistente IA",
  AGENT: "Asesor",
  SYSTEM: "Sistema",
};

const CATEGORIAS_SERVICIO: Record<string, string> = {
  RESTAURANT: "Restaurante",
  TOUR: "Excursion / Tour",
  TRANSPORT: "Transporte",
  SPA: "Bienestar",
  LAUNDRY: "Lavanderia",
  OTHER: "Otro servicio",
};

const MODULOS_SISTEMA: Record<string, string> = {
  dashboard: "Panel Principal",
  reservations: "Reservas",
  rooms: "Habitaciones",
  rates: "Tarifas y Promociones",
  guests: "Huespedes",
  payments: "Pagos y Facturas",
  housekeeping: "Limpieza y Mantenimiento",
  services: "Servicios",
  chat: "Chat en Vivo",
  content: "Contenido",
  reviews: "Reseñas",
  reports: "Reportes",
  users: "Usuarios y Roles",
  settings: "Configuracion",
};

function buscarEtiqueta(mapa: Record<string, string>, valor: string | null | undefined): string {
  if (!valor) return "—";
  return mapa[valor] ?? valor;
}

export const traducirEstadoReserva = (estado: string) => buscarEtiqueta(ESTADOS_RESERVA, estado);
export const traducirCanalReserva = (canal: string) => buscarEtiqueta(CANALES_RESERVA, canal);
export const traducirEstadoHabitacion = (estado: string) => buscarEtiqueta(ESTADOS_HABITACION, estado);
export const traducirEstadoLimpieza = (estado: string) => buscarEtiqueta(ESTADOS_LIMPIEZA, estado);
export const traducirEstadoPago = (estado: string) => buscarEtiqueta(ESTADOS_PAGO, estado);
export const traducirProveedorPago = (proveedor: string) => buscarEtiqueta(PROVEEDORES_PAGO, proveedor);
export const traducirEstadoSri = (estado: string) => buscarEtiqueta(ESTADOS_SRI, estado);
export const traducirTipoTareaLimpieza = (tipo: string) => buscarEtiqueta(TIPOS_TAREA_LIMPIEZA, tipo);
export const traducirEstadoOperativo = (estado: string) => buscarEtiqueta(ESTADOS_TAREA_Y_TICKET, estado);
export const traducirPrioridad = (prioridad: string) => buscarEtiqueta(PRIORIDADES, prioridad);
export const traducirEstadoResena = (estado: string) => buscarEtiqueta(ESTADOS_RESENA, estado);
export const traducirEstadoChat = (estado: string) => buscarEtiqueta(ESTADOS_CHAT, estado);
export const traducirRemitenteChat = (remitente: string) => buscarEtiqueta(REMITENTES_CHAT, remitente);
export const traducirCategoriaServicio = (categoria: string) => buscarEtiqueta(CATEGORIAS_SERVICIO, categoria);
export const traducirModuloSistema = (modulo: string) => buscarEtiqueta(MODULOS_SISTEMA, modulo);
