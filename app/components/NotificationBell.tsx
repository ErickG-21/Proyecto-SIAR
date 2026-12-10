"use client";

import { useCallback, useEffect, useState } from "react";

type Notification = {
  id: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
};

export function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);

  const loadNotifications = useCallback(async () => {
    const response = await fetch("/api/notifications");
    if (!response.ok) return;
    setNotifications(await response.json());
  }, []);

  useEffect(() => {
    void loadNotifications();
    const timer = window.setInterval(() => void loadNotifications(), 30_000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  async function markAsRead(notification: Notification) {
    if (!notification.readAt) {
      const response = await fetch(`/api/notifications/${notification.id}`, { method: "PATCH" });
      if (!response.ok) return;
      setNotifications((current) =>
        current.map((item) => item.id === notification.id ? { ...item, readAt: new Date().toISOString() } : item)
      );
    }
  }

  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  return (
    <div className="notification-wrap">
      <button
        className="icon-button notification"
        aria-label={`Notificaciones${unreadCount ? `: ${unreadCount} sin leer` : ""}`}
        aria-expanded={open}
        onClick={() => {
          setOpen((current) => !current);
          void loadNotifications();
        }}
      >
        ♢{unreadCount > 0 && <i />}
      </button>
      {open && (
        <div className="notification-menu">
          <div className="notification-menu-heading">
            <b>Notificaciones</b>
            <button className="text-button" onClick={() => void loadNotifications()}>Actualizar</button>
          </div>
          {notifications.length === 0 ? <p className="muted">No tienes notificaciones.</p> : notifications.map((notification) => (
            <button
              className={notification.readAt ? "notification-item" : "notification-item unread"}
              key={notification.id}
              onClick={() => void markAsRead(notification)}
            >
              <b>{notification.title}</b>
              <span>{notification.message}</span>
              <small>{new Date(notification.createdAt).toLocaleString("es-CO")}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
