"use client";

import { useEffect, useState } from "react";

type Report = {
  sales: number;
  invoiceCount: number;
  orderCount: number;
  ordersByStatus: Record<string, number>;
  productSales: { id: string; name: string; units: number; revenue: number }[];
  lowStock: { name: string; currentStock: number; minimumStock: number; unit: string }[];
  lowStockIngredients: { name: string; currentStock: number; minimumStock: number; unit: string }[];
};

export function ReportsModule() {
  const [report, setReport] = useState<Report | null>(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    fetch("/api/reports").then(async (response) => {
      if (!response.ok) throw new Error("No se pudo generar el reporte.");
      setReport(await response.json());
    }).catch((error: Error) => setMessage(error.message));
  }, []);

  return <div className="users-page"><div className="module-intro"><div><p className="eyebrow">Análisis del negocio</p><h2>Reportes</h2><p className="muted">Ventas, pedidos, productos e inventario en una sola consulta.</p></div></div>{!report ? <p className="muted">{message || "Generando reporte..."}</p> : <>
    <section className="metrics"><Metric title="Ventas facturadas" value={`$ ${report.sales.toLocaleString("es-CO")}`} /><Metric title="Pedidos" value={String(report.orderCount)} /><Metric title="Facturas" value={String(report.invoiceCount)} /><Metric title="Alertas de inventario" value={String(report.lowStock.length)} /></section>
    <div className="main-grid"><section className="panel"><h2>Pedidos por estado</h2><div className="user-table">{Object.entries(report.ordersByStatus).map(([status, count]) => <div className="user-row" key={status}><div className="quick-icon blue">▣</div><b>{status}</b><span>{count} pedidos</span></div>)}</div></section><section className="panel"><h2>Productos más vendidos</h2><div className="user-table">{report.productSales.map((product) => <div className="user-row" key={product.id}><div className="quick-icon orange">☷</div><div><b>{product.name}</b><small>{product.units} unidades</small></div><b>${product.revenue.toLocaleString("es-CO")}</b></div>)}</div></section></div>
    <section className="panel" style={{ marginTop: "16px" }}><h2>Reporte de inventario</h2><div className="user-table">{[...report.lowStock, ...report.lowStockIngredients].map((item) => <div className="inventory-row" key={`${item.name}-${item.unit}`}><div className="stock-dot red" /><div><b>{item.name}</b><small>Mínimo: {item.minimumStock} {item.unit}</small></div><strong>{item.currentStock} {item.unit}</strong><span className="active-badge off">Reponer</span></div>)}</div>{report.lowStock.length + report.lowStockIngredients.length === 0 && <p className="muted">No hay existencias por debajo del mínimo.</p>}</section>
  </>}</div>;
}

function Metric({ title, value }: { title: string; value: string }) {
  return <article className="metric"><div className="metric-title">{title}</div><strong>{value}</strong></article>;
}
