"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CreditCard, CheckCircle2, XCircle, Receipt, RotateCcw, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda, formatCurrency, formatDateEC } from "@/lib/utils";
import {
  traducirEstadoPago,
  traducirEstadoSri,
  traducirProveedorPago,
} from "@/lib/estados-es";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Array<{
    id: string;
    provider: string;
    method: string;
    amount: number;
    status: string;
    bankReference: string | null;
    transactionId: string | null;
    createdAt: string;
    reservation: { code: string; guest: { firstName: string; lastName: string } };
  }>>([]);
  const [invoices, setInvoices] = useState<Array<{
    id: string;
    invoiceNumber: string;
    customerName: string;
    customerDocument: string;
    totalAmount: number;
    sriStatus: string;
    sriAccessKey: string | null;
  }>>([]);
  const [refunds, setRefunds] = useState<Array<{
    id: string;
    amount: number;
    reason: string;
    status: string;
    reservation: { code: string };
  }>>([]);
  const [busquedaPago, setBusquedaPago] = useState("");
  const [filtroEstadoPago, setFiltroEstadoPago] = useState("ALL");
  const [filtroProveedor, setFiltroProveedor] = useState("ALL");

  const pagosFiltrados = useMemo(
    () =>
      payments.filter((p) => {
        if (filtroEstadoPago !== "ALL" && p.status !== filtroEstadoPago) return false;
        if (filtroProveedor !== "ALL" && p.provider !== filtroProveedor) return false;
        return coincideBusqueda(
          [
            p.reservation.code,
            p.reservation.guest.firstName,
            p.reservation.guest.lastName,
            p.bankReference,
            p.transactionId,
            traducirProveedorPago(p.provider),
            traducirEstadoPago(p.status),
          ],
          busquedaPago
        );
      }),
    [payments, busquedaPago, filtroEstadoPago, filtroProveedor]
  );

  const facturasFiltradas = useMemo(
    () =>
      invoices.filter((inv) =>
        coincideBusqueda(
          [inv.invoiceNumber, inv.customerName, inv.customerDocument, inv.sriAccessKey, traducirEstadoSri(inv.sriStatus)],
          busquedaPago
        )
      ),
    [invoices, busquedaPago]
  );

  const applyPaymentsData = useCallback((data: {
    payments?: typeof payments;
    invoices?: typeof invoices;
    refunds?: typeof refunds;
  }) => {
    setPayments(data.payments || []);
    setInvoices(data.invoices || []);
    setRefunds(data.refunds || []);
  }, []);

  async function load() {
    const res = await fetch("/api/admin/payments");
    if (res.ok) {
      applyPaymentsData(await res.json());
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payments")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && active) applyPaymentsData(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [applyPaymentsData]);

  async function handleAction(payload: Record<string, unknown>) {
    await fetch("/api/admin/payments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <CreditCard className="h-6 w-6 text-primary" /> Pagos, Conciliacion y Facturacion SRI
        </h1>
        <p className="text-sm text-muted-foreground">
          Aprueba transferencias bancarias, procesa reembolsos y descarga facturas secuenciales.
        </p>
      </div>

      {/* Pending Transfers & Transactions */}
      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <CardTitle className="text-base">
            Transacciones y Caja ({pagosFiltrados.length} de {payments.length})
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Buscar reserva, huesped o ref..."
                value={busquedaPago}
                onChange={(e) => setBusquedaPago(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={filtroEstadoPago}
              onChange={(e) => setFiltroEstadoPago(e.target.value)}
              className="w-full sm:w-40"
            >
              <option value="ALL">Todos los estados</option>
              <option value="PENDING">Pendiente</option>
              <option value="UNDER_REVIEW">En revision</option>
              <option value="COMPLETED">Pagado</option>
              <option value="FAILED">Fallido</option>
              <option value="REFUNDED">Reembolsado</option>
            </Select>
            <Select
              value={filtroProveedor}
              onChange={(e) => setFiltroProveedor(e.target.value)}
              className="w-full sm:w-44"
            >
              <option value="ALL">Todas las pasarelas</option>
              <option value="PAYPHONE">PayPhone Ecuador</option>
              <option value="STRIPE">Stripe (Tarjeta)</option>
              <option value="PAYPAL">PayPal</option>
              <option value="BANK_TRANSFER">Transferencia Bancaria</option>
              <option value="HOTEL_CASH">Pago en Hotel</option>
              <option value="CARD_POS">Tarjeta POS</option>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Reserva</th>
                <th className="py-2 pr-4">Huesped</th>
                <th className="py-2 pr-4">Pasarela / Ref.</th>
                <th className="py-2 pr-4">Monto</th>
                <th className="py-2 pr-4">Estado</th>
                <th className="py-2 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {pagosFiltrados.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-mono font-bold text-primary">{p.reservation.code}</td>
                  <td className="py-3 pr-4">
                    {p.reservation.guest.firstName} {p.reservation.guest.lastName}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    <strong>{traducirProveedorPago(p.provider)}</strong>
                    <p className="text-muted-foreground">{p.bankReference || p.transactionId}</p>
                  </td>
                  <td className="py-3 pr-4 font-bold">{formatCurrency(p.amount)}</td>
                  <td className="py-3 pr-4">
                    <Badge
                      variant={
                        p.status === "COMPLETED"
                          ? "success"
                          : p.status === "UNDER_REVIEW"
                          ? "warning"
                          : "destructive"
                      }
                    >
                      {traducirEstadoPago(p.status)}
                    </Badge>
                    <p className="text-[10px] text-muted-foreground">{formatDateEC(p.createdAt)}</p>
                  </td>
                  <td className="py-3 text-right space-x-2">
                    {p.status === "UNDER_REVIEW" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() =>
                            handleAction({ action: "APPROVE_TRANSFER", paymentId: p.id })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Aprobar
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            handleAction({ action: "REJECT_TRANSFER", paymentId: p.id })
                          }
                        >
                          <XCircle className="h-3.5 w-3.5" /> Rechazar
                        </Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Invoices */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Receipt className="h-4 w-4 text-primary" /> Facturas Secuenciales (SRI Ecuador)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {facturasFiltradas.map((inv) => (
            <div key={inv.id} className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border/50 pb-3 gap-2">
              <div>
                <p className="font-mono font-bold text-primary">{inv.invoiceNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {inv.customerName} ({inv.customerDocument}) • Clave SRI: {inv.sriAccessKey || "Pendiente"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="success">{traducirEstadoSri(inv.sriStatus)}</Badge>
                <span className="font-bold">{formatCurrency(inv.totalAmount)}</span>
                <a href={`/api/invoices/${inv.id}/pdf`}>
                  <Button size="sm" variant="outline">PDF</Button>
                </a>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Refunds */}
      {refunds.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <RotateCcw className="h-4 w-4 text-primary" /> Solicitudes de Reembolso
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {refunds.map((rf) => (
              <div key={rf.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                <div>
                  <span className="font-mono font-bold">{rf.reservation.code}</span>
                  <p className="text-xs text-muted-foreground">{rf.reason}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold">{formatCurrency(rf.amount)}</span>
                  <Badge variant={rf.status === "PROCESSED" ? "success" : "warning"}>
                    {traducirEstadoPago(rf.status)}
                  </Badge>
                  {rf.status === "PENDING" && (
                    <Button
                      size="sm"
                      onClick={() => handleAction({ action: "PROCESS_REFUND", refundId: rf.id })}
                    >
                      Procesar
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
