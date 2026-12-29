/**
 * Tipos compartidos por el asistente de reservas paso a paso.
 */

export interface ResultadoHabitacion {
  id: string;
  name: string;
  slug: string;
  shortDesc: string;
  maxGuests: number;
  bedConfig: string;
  images: Array<{ url: string; alt: string }>;
  availableCount: number;
  isAvailable: boolean;
  fitsCapacity: boolean;
  pricing: {
    nights: number;
    rawSubtotal: number;
    promoDiscount: number;
    appliedPromoTitle: string | null;
    averageNightlyRate: number;
  };
}

export interface ServicioExtra {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  pricingUnit: string;
}

export interface AcompananteReserva {
  fullName: string;
  documentType: string;
  documentNumber: string;
  isChild: boolean;
}

export interface CuponAplicado {
  code: string;
  description: string;
  discountAmount: number;
}

export type TipoDocumentoHuesped = "CEDULA" | "PASAPORTE" | "RUC";
export type ProveedorPagoReserva =
  | "STRIPE"
  | "PAYPHONE"
  | "PAYPAL"
  | "BANK_TRANSFER"
  | "HOTEL_CASH";
export type ModalidadPagoReserva = "FULL" | "DEPOSIT";
