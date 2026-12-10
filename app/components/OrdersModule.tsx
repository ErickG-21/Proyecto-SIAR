"use client";

import { FormEvent, useEffect, useState } from "react";

type Role = "ADMIN" | "WAITER" | "CASHIER" | "COOK";
type Product = { id: string; name: string; price: string; available: boolean };
type OrderItem = { productId: string; quantity: number; product: { id: string; name: string } };
type Order = {
  id: string;
  number: number;
  customer: string | null;
  tableNumber: number | null;
  total: string;
  status: string;
  items: OrderItem[];
};
type DraftItem = { productId: string; quantity: string };
type HistoryItem = {
  id: string;
  previousStatus: string;
  newStatus: string;
  createdAt: string;
  changedBy: { name: string; role: Role };
};

const emptyDraftItem = (): DraftItem => ({ productId: "", quantity: "1" });
const statusLabels: Record<string, string> = {
  PENDING: "Pendiente",
  PREPARING: "En preparación",
  READY: "Listo",
  DELIVERED: "Entregado",
  INVOICED: "Facturado",
  CANCELLED: "Cancelado"
};

export function OrdersModule({ role }: { role: Role }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [items, setItems] = useState<DraftItem[]>([emptyDraftItem()]);
  const [customer, setCustomer] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<{ orderNumber: number; events: HistoryItem[] } | null>(null);

  async function load() {
    const [productsResponse, ordersResponse] = await Promise.all([fetch("/api/products"), fetch("/api/orders")]);
    if (!productsResponse.ok || !ordersResponse.ok) throw new Error("No se pudieron cargar los pedidos.");
    setProducts(await productsResponse.json());
    setOrders(await ordersResponse.json());
  }

  useEffect(() => { load().catch((error: Error) => setMessage(error.message)); }, []);

  function resetForm() {
    setCustomer("");
    setTableNumber("");
    setItems([emptyDraftItem()]);
    setEditingOrderId(null);
  }

  async function saveOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const payload = {
      customer,
      tableNumber: tableNumber ? Number(tableNumber) : null,
      items: items.map((item) => ({ productId: item.productId, quantity: Number(item.quantity) }))
    };
    const response = await fetch(editingOrderId ? `/api/orders/${editingOrderId}` : "/api/orders", {
      method: editingOrderId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    resetForm();
    await load();
    setMessage(editingOrderId ? "Pedido modificado correctamente." : "Pedido creado correctamente.");
  }

  function editOrder(order: Order) {
    setEditingOrderId(order.id);
    setCustomer(order.customer || "");
    setTableNumber(order.tableNumber ? String(order.tableNumber) : "");
    setItems(order.items.map((item) => ({ productId: item.productId, quantity: String(item.quantity) })));
    setMessage(`Editando pedido #${order.number}. Solo se pueden editar pedidos pendientes.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function changeStatus(order: Order, status: string) {
    const response = await fetch(`/api/orders/${order.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    await load();
  }

  async function showHistory(order: Order) {
    const response = await fetch(`/api/orders/${order.id}`);
    const data = await response.json();
    if (!response.ok) { setMessage(data.message || "No se pudo consultar el historial."); return; }
    setHistory({ orderNumber: order.number, events: data });
  }

  const canEdit = role === "ADMIN" || role === "WAITER";
  const canSendToKitchen = role === "ADMIN" || role === "WAITER";
  const canMarkReady = role === "ADMIN" || role === "COOK";
  const canDeliver = role === "ADMIN" || role === "WAITER";
  const canCancel = role === "ADMIN" || role === "WAITER";

  return (
    <div className="users-page">
      <div className="module-intro">
        <div><p className="eyebrow">Operación del restaurante</p><h2>Gestión de pedidos</h2><p className="muted">Administra productos, cocina y estados.</p></div>
        <span className="users-count">{orders.length} pedidos</span>
      </div>
      <div className="users-layout">
        {canEdit && (
          <form className="panel user-form" onSubmit={saveOrder}>
            <h2>{editingOrderId ? "Modificar pedido" : "Nuevo pedido"}</h2>
            <p>Agrega uno o varios productos a la orden.</p>
            {items.map((item, index) => (
              <div className="order-draft-item" key={index}>
                <label htmlFor={`order-product-${index}`}>Producto {index + 1}</label>
                <select
                  id={`order-product-${index}`}
                  required
                  value={item.productId}
                  onChange={(event) => setItems((current) => current.map((entry, row) => row === index ? { ...entry, productId: event.target.value } : entry))}
                >
                  <option value="">Selecciona un producto</option>
                  {products.filter((product) => product.available || product.id === item.productId).map((product) => (
                    <option key={product.id} value={product.id}>{product.name} · ${Number(product.price).toLocaleString("es-CO")}</option>
                  ))}
                </select>
                <label htmlFor={`order-quantity-${index}`}>Cantidad</label>
                <div className="draft-quantity">
                  <input
                    id={`order-quantity-${index}`}
                    required min="1" max="99" type="number" value={item.quantity}
                    onChange={(event) => setItems((current) => current.map((entry, row) => row === index ? { ...entry, quantity: event.target.value } : entry))}
                  />
                  {items.length > 1 && <button type="button" className="row-delete" onClick={() => setItems((current) => current.filter((_, row) => row !== index))} aria-label={`Quitar producto ${index + 1}`}>×</button>}
                </div>
              </div>
            ))}
            <button type="button" className="text-button" onClick={() => setItems((current) => [...current, emptyDraftItem()])}>+ Agregar otro producto</button>
            <label htmlFor="order-table">Mesa</label>
            <input id="order-table" min="1" type="number" value={tableNumber} onChange={(event) => setTableNumber(event.target.value)} placeholder="Ej. 4" />
            <label htmlFor="order-customer">Cliente</label>
            <input id="order-customer" value={customer} onChange={(event) => setCustomer(event.target.value)} placeholder="Nombre opcional" />
            {message && <p className="form-message">{message}</p>}
            <button className="primary-button" type="submit">{editingOrderId ? "Guardar cambios" : "Crear pedido"} <span>→</span></button>
            {editingOrderId && <button type="button" className="text-button" onClick={resetForm}>Cancelar edición</button>}
          </form>
        )}
        <section className="panel users-list">
          <div className="panel-heading"><div><h2>Pedidos registrados</h2><p>El cambio de estado queda en el historial y avisa al equipo.</p></div><button className="text-button" onClick={() => void load()}>Actualizar ↻</button></div>
          <div className="user-table order-list-management">
            {orders.map((order) => (
              <article className="order-card" key={order.id}>
                <div className="order-card-main">
                  <div><b>Pedido #{order.number}</b><small>{order.customer || (order.tableNumber ? `Mesa ${order.tableNumber}` : "Sin mesa")}</small></div>
                  <span className={`active-badge ${order.status === "DELIVERED" || order.status === "INVOICED" ? "on" : "off"}`}>{statusLabels[order.status] || order.status}</span>
                  <strong>${Number(order.total).toLocaleString("es-CO")}</strong>
                </div>
                <p className="order-card-items">{order.items.map((item) => `${item.quantity} × ${item.product.name}`).join(" · ")}</p>
                <div className="order-card-actions">
                  {canEdit && order.status === "PENDING" && <button className="row-action" onClick={() => editOrder(order)}>Editar pedido</button>}
                  {canSendToKitchen && order.status === "PENDING" && <button className="row-action" onClick={() => void changeStatus(order, "PREPARING")}>Enviar a cocina</button>}
                  {canMarkReady && order.status === "PREPARING" && <button className="row-action" onClick={() => void changeStatus(order, "READY")}>Marcar listo</button>}
                  {canDeliver && order.status === "READY" && <button className="row-action" onClick={() => void changeStatus(order, "DELIVERED")}>Marcar entregado</button>}
                  {canCancel && ["PENDING", "PREPARING", "READY"].includes(order.status) && <button className="row-action danger" onClick={() => void changeStatus(order, "CANCELLED")}>Cancelar</button>}
                  <button className="row-action" onClick={() => void showHistory(order)}>Historial</button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>
      {history && (
        <div className="modal-backdrop" role="presentation" onClick={() => setHistory(null)}>
          <section className="panel history-modal" role="dialog" aria-modal="true" aria-label={`Historial del pedido ${history.orderNumber}`} onClick={(event) => event.stopPropagation()}>
            <div className="panel-heading"><h2>Historial pedido #{history.orderNumber}</h2><button className="row-delete" onClick={() => setHistory(null)} aria-label="Cerrar">×</button></div>
            {history.events.length === 0 ? <p className="muted">No hay cambios de estado registrados.</p> : history.events.map((event) => (
              <p className="history-entry" key={event.id}>
                <b>{statusLabels[event.previousStatus]} → {statusLabels[event.newStatus]}</b>
                <span>{event.changedBy.name} · {new Date(event.createdAt).toLocaleString("es-CO")}</span>
              </p>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
