"use client";

import { FormEvent, useEffect, useState } from "react";

type Reservation = { id: string; customerName: string; phone: string | null; tableNumber: number; partySize: number; reservationDate: string; status: string; notes: string | null };

export function ReservationsModule() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [form, setForm] = useState({ customerName: "", phone: "", tableNumber: "", partySize: "2", reservationDate: "", notes: "" });
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch(`/api/reservations${date ? `?date=${date}` : ""}`);
    if (!response.ok) throw new Error("No se pudieron cargar las reservas.");
    setReservations(await response.json());
  }
  useEffect(() => { load().catch((error: Error) => setMessage(error.message)); }, [date]);

  async function createReservation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, tableNumber: Number(form.tableNumber), partySize: Number(form.partySize), reservationDate: new Date(form.reservationDate).toISOString() })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    setReservations((current) => [data, ...current]);
    setForm({ customerName: "", phone: "", tableNumber: "", partySize: "2", reservationDate: "", notes: "" });
    setMessage("Reserva registrada correctamente.");
  }

  async function cancelReservation(reservation: Reservation) {
    if (!window.confirm(`¿Cancelar la reserva de ${reservation.customerName}?`)) return;
    const response = await fetch(`/api/reservations/${reservation.id}`, { method: "DELETE" });
    if (!response.ok) { setMessage("No se pudo cancelar la reserva."); return; }
    setReservations((current) => current.map((item) => item.id === reservation.id ? { ...item, status: "CANCELLED" } : item));
  }

  return <div className="users-page"><div className="module-intro"><div><p className="eyebrow">Atención al cliente</p><h2>Reservas</h2><p className="muted">Consulta disponibilidad y administra reservas por fecha.</p></div><span className="users-count">{reservations.length} reservas</span></div><div className="users-layout"><form className="panel user-form" onSubmit={createReservation}><h2>Nueva reserva</h2><label htmlFor="reservation-name">Cliente</label><input id="reservation-name" required value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} /><label htmlFor="reservation-phone">Teléfono</label><input id="reservation-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /><label htmlFor="reservation-table">Mesa</label><input id="reservation-table" required min="1" type="number" value={form.tableNumber} onChange={(event) => setForm({ ...form, tableNumber: event.target.value })} /><label htmlFor="reservation-party">Comensales</label><input id="reservation-party" required min="1" type="number" value={form.partySize} onChange={(event) => setForm({ ...form, partySize: event.target.value })} /><label htmlFor="reservation-date">Fecha y hora</label><input id="reservation-date" required type="datetime-local" value={form.reservationDate} onChange={(event) => setForm({ ...form, reservationDate: event.target.value })} /><label htmlFor="reservation-notes">Notas</label><input id="reservation-notes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />{message && <p className="form-message">{message}</p>}<button className="primary-button" type="submit">Registrar reserva <span>→</span></button></form><section className="panel users-list"><div className="panel-heading"><div><h2>Reservas registradas</h2><p>Filtra por fecha para consultar disponibilidad.</p></div><input aria-label="Filtrar por fecha" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div><div className="user-table">{reservations.map((reservation) => <div className="user-row" key={reservation.id}><div className="quick-icon blue">▦</div><div><b>{reservation.customerName}</b><small>Mesa {reservation.tableNumber} · {reservation.partySize} personas · {new Date(reservation.reservationDate).toLocaleString("es-CO")}</small></div><span className={`active-badge ${reservation.status === "CANCELLED" ? "off" : "on"}`}>{reservation.status === "CANCELLED" ? "Cancelada" : "Confirmada"}</span><button className="row-delete" disabled={reservation.status === "CANCELLED"} onClick={() => cancelReservation(reservation)}>×</button></div>)}</div></section></div></div>;
}
