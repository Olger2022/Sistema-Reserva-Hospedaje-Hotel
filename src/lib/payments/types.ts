export type PaymentProviderName =
  | "STRIPE"
  | "PAYPAL"
  | "PAYPHONE"
  | "BANK_TRANSFER"
  | "HOTEL_CASH"
  | "CARD_POS";

export interface CheckoutInitInput {
  reservationId: string;
  reservationCode: string;
  amount: number;
  currency: string;
  customerEmail: string;
  customerName: string;
  isDeposit: boolean;
  returnUrl: string;
  cancelUrl: string;
  bankReference?: string;
  proofUrl?: string;
}

export interface CheckoutInitResult {
  status: "COMPLETED" | "PENDING" | "UNDER_REVIEW" | "REDIRECT";
  transactionId: string;
  redirectUrl?: string;
  message: string;
}

export interface RefundResult {
  success: boolean;
  providerRefundId: string;
  message: string;
}

export interface PaymentGateway {
  provider: PaymentProviderName;
  initPayment(input: CheckoutInitInput): Promise<CheckoutInitResult>;
  verifyWebhook(rawBody: string, signature: string | null): Promise<{
    valid: boolean;
    eventId?: string;
    transactionId?: string;
    reservationCode?: string;
    amount?: number;
    status?: "COMPLETED" | "FAILED" | "REFUNDED";
  }>;
  refundPayment(transactionId: string, amount: number): Promise<RefundResult>;
}
