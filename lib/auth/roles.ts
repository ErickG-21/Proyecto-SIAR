import type { UserRole } from "@prisma/client";

export const ROLE_MODULES: Record<UserRole, readonly string[]> = {
  ADMIN: ["Resumen", "Pedidos", "Menú", "Inventario", "Reservas", "Facturación", "Reportes", "Usuarios"],
  WAITER: ["Resumen", "Pedidos", "Menú", "Reservas"],
  CASHIER: ["Resumen", "Pedidos", "Menú", "Facturación", "Reportes"],
  COOK: ["Resumen", "Pedidos", "Menú", "Inventario"]
};
