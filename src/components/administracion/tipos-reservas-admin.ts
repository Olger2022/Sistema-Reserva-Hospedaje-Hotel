/**
 * Tipos compartidos para la gestión de reservas en el panel administrativo.
 */

export interface ReservaAdministracion {
  id: string;
  code: string;
  status: string;
  source: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  totalAmount: number;
  paidAmount: number;
  earlyCheckIn: boolean;
  lateCheckOut: boolean;
  guest: { firstName: string; lastName: string; email: string; phone: string | null };
  rooms: Array<{
    roomId: string;
    room: { id: string; number: string };
    roomType: { name: string };
  }>;
}

export interface HabitacionAdministracion {
  id: string;
  number: string;
  status: string;
  roomType: { id: string; name: string };
}

export interface TipoHabitacionAdministracion {
  id: string;
  name: string;
  basePrice: number;
}

export interface DatosNuevaReservaRecepcion {
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  source: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  documentNumber: string;
}
