import type { OrderStatus, Prisma, UserRole } from "@prisma/client";

export type OrderStatusChangedEvent = {
  orderId: string;
  orderNumber: number;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  changedById: string;
};

export interface OrderStatusObserver {
  update(event: OrderStatusChangedEvent, transaction: Prisma.TransactionClient): Promise<void>;
}

class StatusHistoryObserver implements OrderStatusObserver {
  async update(event: OrderStatusChangedEvent, transaction: Prisma.TransactionClient): Promise<void> {
    await transaction.orderStatusHistory.create({
      data: {
        orderId: event.orderId,
        previousStatus: event.previousStatus,
        newStatus: event.newStatus,
        changedById: event.changedById
      }
    });
  }
}

class UserNotificationObserver implements OrderStatusObserver {
  async update(event: OrderStatusChangedEvent, transaction: Prisma.TransactionClient): Promise<void> {
    const roleRecipients: Record<OrderStatus, readonly UserRole[]> = {
      PENDING: ["ADMIN", "WAITER", "COOK"],
      PREPARING: ["ADMIN", "WAITER", "COOK"],
      READY: ["ADMIN", "WAITER", "COOK"],
      DELIVERED: ["ADMIN", "WAITER", "CASHIER"],
      INVOICED: ["ADMIN", "CASHIER"],
      CANCELLED: ["ADMIN", "WAITER", "COOK"]
    };
    const recipients = await transaction.user.findMany({
      where: {
        active: true,
        role: { in: [...roleRecipients[event.newStatus]] },
        id: { not: event.changedById }
      },
      select: { id: true }
    });
    if (recipients.length === 0) return;

    const statusLabels: Record<OrderStatus, string> = {
      PENDING: "Pendiente",
      PREPARING: "En preparación",
      READY: "Listo",
      DELIVERED: "Entregado",
      INVOICED: "Facturado",
      CANCELLED: "Cancelado"
    };
    await transaction.notification.createMany({
      data: recipients.map(({ id }) => ({
        userId: id,
        title: `Pedido #${event.orderNumber} actualizado`,
        message: `El pedido cambió de ${statusLabels[event.previousStatus]} a ${statusLabels[event.newStatus]}.`
      }))
    });
  }
}

export class OrderStatusSubject {
  constructor(private readonly observers: readonly OrderStatusObserver[]) {}

  async notify(event: OrderStatusChangedEvent, transaction: Prisma.TransactionClient): Promise<void> {
    for (const observer of this.observers) {
      await observer.update(event, transaction);
    }
  }
}

export const orderStatusSubject = new OrderStatusSubject([
  new StatusHistoryObserver(),
  new UserNotificationObserver()
]);
