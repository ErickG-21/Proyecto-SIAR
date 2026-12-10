"use client";

import { FormEvent, useEffect, useState } from "react";
import { LoginScreen } from "./LoginScreen";
import { AuthProvider, useAuth } from "../state/auth-state";
import { MenuModule } from "./MenuModule";
import { OrdersModule } from "./OrdersModule";
import { InventoryModule } from "./InventoryModule";
import { ReservationsModule } from "./ReservationsModule";
import { BillingModule } from "./BillingModule";
import { ReportsModule } from "./ReportsModule";
import { NotificationBell } from "./NotificationBell";
import { ROLE_MODULES } from "../../lib/auth/roles";

type Module = "Resumen" | "Pedidos" | "Menú" | "Inventario" | "Reservas" | "Facturación" | "Reportes" | "Usuarios";
type User = { id: string; name: string; email: string; role: "ADMIN" | "WAITER" | "CASHIER" | "COOK"; active: boolean; createdAt: string };

const modules: { name: Module; icon: string }[] = [
  { name: "Resumen", icon: "⌂" },
  { name: "Pedidos", icon: "▣" },
  { name: "Menú", icon: "☷" },
  { name: "Inventario", icon: "◫" },
  { name: "Reservas", icon: "▦" },
  { name: "Facturación", icon: "$" },
  { name: "Reportes", icon: "▥" },
  { name: "Usuarios", icon: "♙" }
];

const orders = [
  { id: "#1048", table: "Mesa 04", client: "Carlos Mendoza", total: "$ 48.500", status: "En preparación", tone: "orange" },
  { id: "#1047", table: "Mesa 02", client: "Laura Gómez", total: "$ 32.000", status: "Listo para entregar", tone: "green" },
  { id: "#1046", table: "Domicilio", client: "Andrés Ruiz", total: "$ 61.500", status: "Pendiente", tone: "blue" },
  { id: "#1045", table: "Mesa 07", client: "Sofía Torres", total: "$ 27.000", status: "Entregado", tone: "gray" }
];

const stock = [
  { name: "Tomate chonto", category: "Vegetales", amount: "3.2 kg", progress: 24, tone: "red" },
  { name: "Carne de res", category: "Proteínas", amount: "12.5 kg", progress: 68, tone: "green" },
  { name: "Pan brioche", category: "Panadería", amount: "36 und.", progress: 45, tone: "orange" }
];

export function SiarApp() {
  return <AuthProvider><AuthenticatedApp /></AuthProvider>;
}

function AuthenticatedApp() {
  const [activeModule, setActiveModule] = useState<Module>("Resumen");
  const { state, dispatch } = useAuth();
  const currentUser = state.status === "authenticated" ? state.user : null;
  useEffect(() => setActiveModule("Resumen"), [currentUser?.id]);

  if (state.status === "loading") return <main className="login-page"><p className="muted">Cargando sesión...</p></main>;
  if (!currentUser) return <LoginScreen />;
  const visibleModules = modules.filter((module) => ROLE_MODULES[currentUser.role].includes(module.name));

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      dispatch({ type: "LOGOUT" });
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">S</div><strong>SIAR</strong><small>ADMINISTRACIÓN</small></div>
        <div className="restaurant-switch"><span className="restaurant-icon">🍴</span><span><b>La Esquina</b><small>Restaurante principal</small></span><span className="chevron">⌄</span></div>
        <p className="nav-label">MENÚ PRINCIPAL</p>
        <nav>{visibleModules.map((module) => <button key={module.name} className={activeModule === module.name ? "nav-item active" : "nav-item"} onClick={() => setActiveModule(module.name)}><span>{module.icon}</span>{module.name}{module.name === "Pedidos" && <em>4</em>}</button>)}</nav>
        <div className="sidebar-bottom"><button className="nav-item"><span>⚙</span>Configuración</button><button className="nav-item logout" onClick={() => void logout()}><span>↪</span>Cerrar sesión</button><div className="user-mini"><div className="avatar">{currentUser.name.slice(0, 2).toUpperCase()}</div><span><b>{currentUser.name}</b><small>{currentUser.role}</small></span><span>•••</span></div></div>
      </aside>
      <section className="content">
        <header className="topbar"><div><p className="breadcrumb">Inicio / <b>{activeModule}</b></p><h1>{activeModule === "Resumen" ? `Buenos días, ${currentUser.name}` : activeModule}</h1></div><div className="top-actions"><button className="icon-button" aria-label="Buscar">⌕</button><NotificationBell /><div className="header-avatar">{currentUser.name.slice(0, 2).toUpperCase()}</div></div></header>
        {activeModule === "Resumen" ? <Dashboard /> :
          activeModule === "Usuarios" ? <UsersModule /> :
          activeModule === "Menú" ? <MenuModule canManage={currentUser.role === "ADMIN"} /> :
          activeModule === "Pedidos" ? <OrdersModule role={currentUser.role} /> :
          activeModule === "Inventario" ? <InventoryModule canManage={currentUser.role === "ADMIN" || currentUser.role === "COOK"} /> :
          activeModule === "Reservas" ? <ReservationsModule /> :
          activeModule === "Facturación" ? <BillingModule /> :
          <ReportsModule />}
      </section>
    </main>
  );
}

function Dashboard() {
  return <div className="dashboard">
    <div className="welcome-row"><p>Aquí tienes un resumen de lo que ocurre hoy en <b>La Esquina.</b></p><button className="outline-button">Hoy · 24 Jun 2024 <span>⌄</span></button></div>
    <section className="metrics">
      <Metric title="Ventas del día" value="$ 1.284.500" detail="+12.5% vs. ayer" trend="up" icon="$" />
      <Metric title="Pedidos recibidos" value="38" detail="+8.2% vs. ayer" trend="up" icon="▣" />
      <Metric title="Ticket promedio" value="$ 33.802" detail="-2.4% vs. ayer" trend="down" icon="↗" />
      <Metric title="Productos en stock" value="124" detail="6 requieren atención" trend="alert" icon="◫" />
    </section>
    <div className="main-grid"><section className="panel sales-panel"><div className="panel-heading"><div><h2>Ventas de la semana</h2><p>Comparativo de ingresos diarios</p></div><button className="select-button">Esta semana <span>⌄</span></button></div><div className="chart"><div className="chart-y"><span>$600k</span><span>$400k</span><span>$200k</span><span>$0</span></div><div className="chart-area"><div className="grid-lines"><i /><i /><i /><i /></div><svg viewBox="0 0 640 220" preserveAspectRatio="none" aria-label="Gráfica de ventas"><defs><linearGradient id="fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f47b4c" stopOpacity=".25" /><stop offset="100%" stopColor="#f47b4c" stopOpacity="0" /></linearGradient></defs><path d="M0 180 C35 165 50 130 90 145 S145 170 180 130 S240 115 270 135 S330 95 360 112 S420 120 450 78 S515 92 540 48 S600 78 640 38 L640 220 L0 220Z" fill="url(#fill)" /><path d="M0 180 C35 165 50 130 90 145 S145 170 180 130 S240 115 270 135 S330 95 360 112 S420 120 450 78 S515 92 540 48 S600 78 640 38" fill="none" stroke="#ee7548" strokeWidth="3" /></svg><div className="chart-x"><span>Lun</span><span>Mar</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span>Dom</span></div></div></div></section>
      <section className="panel orders-panel"><div className="panel-heading"><div><h2>Pedidos recientes</h2><p>Últimos pedidos registrados</p></div><button className="text-button">Ver todos →</button></div><div className="order-list">{orders.slice(0, 3).map((order) => <div className="order-row" key={order.id}><div className="order-id"><b>{order.id}</b><small>{order.table}</small></div><div className="order-client">{order.client}<small>Hoy, 12:4{8 - orders.indexOf(order)} pm</small></div><div className="order-total"><b>{order.total}</b><span className={`status ${order.tone}`}>{order.status}</span></div></div>)}</div></section>
    </div>
    <div className="bottom-grid"><section className="panel stock-panel"><div className="panel-heading"><div><h2>Estado del inventario</h2><p>Productos con menor disponibilidad</p></div><button className="text-button">Gestionar inventario →</button></div>{stock.map((item) => <div className="stock-row" key={item.name}><div className="stock-name"><span className={`stock-dot ${item.tone}`} /><span><b>{item.name}</b><small>{item.category}</small></span></div><div className="progress"><i className={item.tone} style={{ width: `${item.progress}%` }} /></div><b className="stock-amount">{item.amount}</b></div>)}</section><section className="panel quick-panel"><h2>Acciones rápidas</h2><p>Accede a las tareas más frecuentes</p><div className="quick-actions"><button><span className="quick-icon orange">+</span><b>Nuevo pedido</b><small>Registrar una orden</small></button><button><span className="quick-icon blue">☷</span><b>Agregar producto</b><small>Actualizar el menú</small></button><button><span className="quick-icon green">♙</span><b>Nuevo usuario</b><small>Invitar a tu equipo</small></button></div></section></div>
  </div>;
}

function Metric({ title, value, detail, trend, icon }: { title: string; value: string; detail: string; trend: string; icon: string }) {
  return <article className="metric"><div className={`metric-icon ${trend}`}>{icon}</div><div className="metric-title">{title}<span>ⓘ</span></div><strong>{value}</strong><small className={trend === "down" ? "negative" : trend === "alert" ? "warning" : ""}>{trend === "up" ? "↗" : trend === "down" ? "↘" : "!"} {detail}</small></article>;
}

function UsersModule() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "WAITER" as User["role"] });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadUsers() {
    const response = await fetch("/api/users");
    if (!response.ok) throw new Error("No se pudieron cargar los usuarios.");
    setUsers(await response.json());
  }

  useEffect(() => {
    loadUsers().catch((error: Error) => setMessage(error.message)).finally(() => setLoading(false));
  }, []);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const data = await response.json();
    if (!response.ok) {
      setMessage(data.message || "No se pudo crear el usuario.");
      return;
    }
    setUsers((current) => [data, ...current]);
    setForm({ name: "", email: "", password: "", role: "WAITER" });
    setMessage("Usuario creado correctamente.");
  }

  async function toggleUser(user: User) {
    const response = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !user.active })
    });
    if (!response.ok) {
      setMessage("No se pudo actualizar el estado del usuario.");
      return;
    }
    const updated = await response.json();
    setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
  }

  async function deleteUser(user: User) {
    if (!window.confirm(`¿Eliminar a ${user.name}?`)) return;
    const response = await fetch(`/api/users/${user.id}`, { method: "DELETE" });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setMessage(data?.message || "No se pudo eliminar el usuario.");
      return;
    }
    setUsers((current) => current.filter((item) => item.id !== user.id));
  }

  async function editUser(user: User) {
    const name = window.prompt("Nombre del usuario", user.name);
    if (name === null) return;
    const email = window.prompt("Correo electrónico", user.email);
    if (email === null) return;
    const role = window.prompt("Rol (ADMIN, CASHIER, WAITER o COOK)", user.role);
    if (role === null || !["ADMIN", "WAITER", "CASHIER", "COOK"].includes(role)) return;
    const response = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, role })
    });
    const updated = await response.json();
    if (!response.ok) { setMessage(updated.message || "No se pudo editar el usuario."); return; }
    setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
  }

  return <div className="users-page">
    <div className="module-intro"><div><p className="eyebrow">Equipo del restaurante</p><h2>Gestión de usuarios</h2><p className="muted">Registra y administra los accesos de administradores y meseros.</p></div><span className="users-count">{users.length} usuarios</span></div>
    <div className="users-layout">
      <form className="panel user-form" onSubmit={createUser}><h2>Nuevo usuario</h2><p>Agrega una cuenta para tu equipo.</p><label htmlFor="user-name">Nombre completo</label><input id="user-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Ej. Laura Gómez" /><label htmlFor="user-email">Correo electrónico</label><input id="user-email" required type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="correo@ejemplo.com" /><label htmlFor="user-password">Contraseña (10–128 caracteres)</label><input id="user-password" required minLength={10} maxLength={128} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /><label htmlFor="user-role">Rol</label><select id="user-role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as User["role"] })}><option value="WAITER">Mesero</option><option value="COOK">Cocinero</option><option value="CASHIER">Cajero</option><option value="ADMIN">Administrador</option></select>{message && <p className="form-message">{message}</p>}<button className="primary-button" type="submit">Guardar usuario <span>→</span></button></form>
      <section className="panel users-list"><div className="panel-heading"><div><h2>Usuarios registrados</h2><p>Gestiona los permisos de acceso al sistema.</p></div><button className="text-button" onClick={() => loadUsers()}>Actualizar ↻</button></div>{loading ? <p className="muted">Cargando usuarios...</p> : users.length === 0 ? <p className="muted">No hay usuarios registrados.</p> : <div className="user-table">{users.map((user) => <div className="user-row" key={user.id}><div className="avatar">{user.name.slice(0, 2).toUpperCase()}</div><div><b>{user.name}</b><small>{user.email}</small></div><span className={`role-badge ${user.role === "ADMIN" ? "admin" : "waiter"}`}>{user.role === "ADMIN" ? "Administrador" : user.role === "CASHIER" ? "Cajero" : user.role === "COOK" ? "Cocinero" : "Mesero"}</span><span className={`active-badge ${user.active ? "on" : "off"}`}>{user.active ? "Activo" : "Inactivo"}</span><button className="row-action" onClick={() => editUser(user)}>Editar</button><button className="row-action" onClick={() => toggleUser(user)}>{user.active ? "Desactivar" : "Activar"}</button><button className="row-delete" onClick={() => deleteUser(user)} aria-label={`Eliminar ${user.name}`}>×</button></div>)}</div>}</section>
    </div>
  </div>;
}
