"use client";

import { FormEvent, useEffect, useState } from "react";

type Order = { id: string; number: number; total: string; status: string; customer: string | null };
type Invoice = { id: string; number: number; subtotal: string; tax: string; discount: string; total: string; paymentMethod: string; paidAmount: string; changeAmount: string };

export function BillingModule() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [form, setForm] = useState({ orderId: "", discount: "0", paymentMethod: "EFECTIVO", paidAmount: "" });
  const [message, setMessage] = useState("");

  async function load() {
    const [ordersResponse, invoicesResponse] = await Promise.all([fetch("/api/orders"), fetch("/api/invoices")]);
    if (!ordersResponse.ok || !invoicesResponse.ok) throw new Error("No se pudo cargar la facturación.");
    setOrders(await ordersResponse.json());
    setInvoices(await invoicesResponse.json());
  }
  useEffect(() => { load().catch((error: Error) => setMessage(error.message)); }, []);

  async function createInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, discount: Number(form.discount), paidAmount: Number(form.paidAmount) })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    setInvoices((current) => [data, ...current]);
    setOrders((current) => current.map((order) => order.id === form.orderId ? { ...order, status: "INVOICED" } : order));
    setForm({ orderId: "", discount: "0", paymentMethod: "EFECTIVO", paidAmount: "" });
    setMessage("Factura generada correctamente.");
  }

  return <div className="users-page"><div className="module-intro"><div><p className="eyebrow">Caja y pagos</p><h2>Facturación</h2><p className="muted">Calcula impuestos, aplica descuentos y registra pagos.</p></div><span className="users-count">{invoices.length} facturas</span></div><div className="users-layout"><form className="panel user-form" onSubmit={createInvoice}><h2>Generar factura</h2><label htmlFor="invoice-order">Pedido</label><select id="invoice-order" required value={form.orderId} onChange={(event) => setForm({ ...form, orderId: event.target.value })}><option value="">Selecciona un pedido</option>{orders.filter((order) => order.status !== "INVOICED" && order.status !== "CANCELLED").map((order) => <option key={order.id} value={order.id}>#{order.number} · ${Number(order.total).toLocaleString("es-CO")}</option>)}</select><label htmlFor="invoice-discount">Descuento</label><input id="invoice-discount" min="0" step="0.01" type="number" value={form.discount} onChange={(event) => setForm({ ...form, discount: event.target.value })} /><label htmlFor="invoice-payment">Método de pago</label><select id="invoice-payment" value={form.paymentMethod} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}><option value="EFECTIVO">Efectivo</option><option value="TARJETA">Tarjeta</option><option value="TRANSFERENCIA">Transferencia</option></select><label htmlFor="invoice-paid">Monto recibido</label><input id="invoice-paid" required min="0" step="0.01" type="number" value={form.paidAmount} onChange={(event) => setForm({ ...form, paidAmount: event.target.value })} />{message && <p className="form-message">{message}</p>}<button className="primary-button" type="submit">Generar factura <span>→</span></button></form><section className="panel users-list"><div className="panel-heading"><div><h2>Facturas registradas</h2><p>Resumen de cobros realizados.</p></div></div><div className="user-table">{invoices.map((invoice) => <div className="user-row" key={invoice.id}><div className="quick-icon green">$</div><div><b>Factura #{invoice.number}</b><small>{invoice.paymentMethod} · Cambio ${Number(invoice.changeAmount).toLocaleString("es-CO")}</small></div><span>Subtotal ${Number(invoice.subtotal).toLocaleString("es-CO")}</span><span>IVA ${Number(invoice.tax).toLocaleString("es-CO")}</span><b>${Number(invoice.total).toLocaleString("es-CO")}</b></div>)}</div></section></div></div>;
}
