import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const [orders, invoices, products, inventory] = await Promise.all([
    prisma.order.findMany({ include: { items: { include: { product: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.invoice.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.product.findMany({ include: { orderItems: true } }),
    prisma.inventoryItem.findMany({ include: { product: { select: { name: true, category: true } } } })
  ]);

  const sales = invoices.reduce((sum, invoice) => sum + Number(invoice.total), 0);
  const productSales = products.map((product) => ({
    id: product.id,
    name: product.name,
    units: product.orderItems.reduce((sum, item) => sum + item.quantity, 0),
    revenue: product.orderItems.reduce((sum, item) => sum + item.quantity * Number(item.unitPrice), 0)
  })).sort((a, b) => b.units - a.units);
  const lowStock = inventory.filter((item) => Number(item.currentStock) <= Number(item.minimumStock)).map((item) => ({
    name: item.product.name,
    currentStock: Number(item.currentStock),
    minimumStock: Number(item.minimumStock),
    unit: item.unit
  }));

  return NextResponse.json({
    sales,
    invoiceCount: invoices.length,
    orderCount: orders.length,
    ordersByStatus: orders.reduce<Record<string, number>>((counts, order) => {
      counts[order.status] = (counts[order.status] || 0) + 1;
      return counts;
    }, {}),
    productSales: productSales.slice(0, 10),
    lowStock
  });
}
