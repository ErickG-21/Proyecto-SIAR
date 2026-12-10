"use client";

import { FormEvent, useEffect, useState } from "react";

type Product = { id: string; name: string };
type Inventory = {
  id: string;
  currentStock: string;
  minimumStock: string;
  unit: string;
  product: { id: string; name: string; category: string };
};
type Ingredient = { id: string; name: string; currentStock: string; minimumStock: string; unit: string };

export function InventoryModule({ canManage }: { canManage: boolean }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [items, setItems] = useState<Inventory[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [form, setForm] = useState({ productId: "", currentStock: "", minimumStock: "", unit: "unidades" });
  const [ingredientForm, setIngredientForm] = useState({ name: "", currentStock: "", minimumStock: "", unit: "kg" });
  const [message, setMessage] = useState("");

  async function load() {
    const [inventoryResponse, productsResponse, ingredientsResponse] = await Promise.all([
      fetch("/api/inventory"),
      fetch("/api/products"),
      fetch("/api/ingredients")
    ]);
    if (!inventoryResponse.ok || !productsResponse.ok || !ingredientsResponse.ok) {
      throw new Error("No se pudo cargar el inventario.");
    }
    setItems(await inventoryResponse.json());
    setProducts(await productsResponse.json());
    setIngredients(await ingredientsResponse.json());
  }

  useEffect(() => { load().catch((error: Error) => setMessage(error.message)); }, []);

  async function saveItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        currentStock: Number(form.currentStock),
        minimumStock: Number(form.minimumStock)
      })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    setItems((current) => [data, ...current.filter((item) => item.product.id !== data.product.id)]);
    setForm({ productId: "", currentStock: "", minimumStock: "", unit: "unidades" });
    setMessage("Existencias del producto actualizadas.");
  }

  async function saveIngredient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await fetch("/api/ingredients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...ingredientForm,
        currentStock: Number(ingredientForm.currentStock),
        minimumStock: Number(ingredientForm.minimumStock)
      })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    setIngredients((current) => [...current.filter((item) => item.id !== data.id), data].sort((a, b) => a.name.localeCompare(b.name)));
    setIngredientForm({ name: "", currentStock: "", minimumStock: "", unit: "kg" });
    setMessage("Ingrediente registrado correctamente.");
  }

  async function updateStock(item: Inventory) {
    const value = window.prompt(`Nueva cantidad para ${item.product.name}`, item.currentStock);
    if (value === null) return;
    const response = await fetch(`/api/inventory/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentStock: Number(value) })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    setItems((current) => current.map((currentItem) => currentItem.id === data.id ? data : currentItem));
  }

  async function updateIngredient(ingredient: Ingredient) {
    const value = window.prompt(`Nueva cantidad para ${ingredient.name}`, ingredient.currentStock);
    if (value === null) return;
    const currentStock = Number(value);
    if (!Number.isFinite(currentStock) || currentStock < 0) {
      setMessage("Ingresa una cantidad válida, igual o mayor a cero.");
      return;
    }
    const response = await fetch(`/api/ingredients/${ingredient.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentStock })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    setIngredients((current) => current.map((item) => item.id === data.id ? data : item));
  }

  async function editIngredient(ingredient: Ingredient) {
    const name = window.prompt("Nombre del ingrediente", ingredient.name);
    if (name === null) return;
    const minimumStock = window.prompt("Cantidad mínima", ingredient.minimumStock);
    if (minimumStock === null) return;
    const unit = window.prompt("Unidad de medida", ingredient.unit);
    if (unit === null) return;
    const response = await fetch(`/api/ingredients/${ingredient.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, minimumStock: Number(minimumStock), unit })
    });
    const data = await response.json();
    if (!response.ok) { setMessage(data.message); return; }
    setIngredients((current) => current.map((item) => item.id === data.id ? data : item).sort((a, b) => a.name.localeCompare(b.name)));
  }

  async function deleteIngredient(ingredient: Ingredient) {
    if (!window.confirm(`¿Eliminar el ingrediente ${ingredient.name}?`)) return;
    const response = await fetch(`/api/ingredients/${ingredient.id}`, { method: "DELETE" });
    if (!response.ok) { setMessage("No se pudo eliminar el ingrediente."); return; }
    setIngredients((current) => current.filter((item) => item.id !== ingredient.id));
  }

  const availableProducts = products.filter((product) => !items.some((item) => item.product.id === product.id));
  const lowStockCount = items.filter((item) => Number(item.currentStock) <= Number(item.minimumStock)).length
    + ingredients.filter((item) => Number(item.currentStock) <= Number(item.minimumStock)).length;

  return (
    <div className="users-page">
      <div className="module-intro">
        <div><p className="eyebrow">Control de existencias</p><h2>Inventario</h2><p className="muted">Administra productos, ingredientes e insumos.</p></div>
        <span className="users-count">{lowStockCount} requieren atención</span>
      </div>
      <div className="users-layout">
        {canManage && (
          <div className="inventory-forms">
            <form className="panel user-form" onSubmit={saveItem}>
              <h2>Producto del menú</h2><p>Asocia existencias a un producto.</p>
              <label htmlFor="inventory-product">Producto</label>
              <select id="inventory-product" required value={form.productId} onChange={(event) => setForm({ ...form, productId: event.target.value })}>
                <option value="">Selecciona un producto</option>
                {availableProducts.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
              </select>
              <label htmlFor="current-stock">Cantidad actual</label>
              <input id="current-stock" required min="0" step=".01" type="number" value={form.currentStock} onChange={(event) => setForm({ ...form, currentStock: event.target.value })} />
              <label htmlFor="minimum-stock">Cantidad mínima</label>
              <input id="minimum-stock" required min="0" step=".01" type="number" value={form.minimumStock} onChange={(event) => setForm({ ...form, minimumStock: event.target.value })} />
              <label htmlFor="inventory-unit">Unidad</label>
              <input id="inventory-unit" required value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} placeholder="unidades" />
              {message && <p className="form-message">{message}</p>}
              <button className="primary-button" type="submit">Guardar existencias <span>→</span></button>
            </form>
            <form className="panel user-form" onSubmit={saveIngredient}>
              <h2>Ingrediente o insumo</h2><p>Registra existencias que no son productos del menú.</p>
              <label htmlFor="ingredient-name">Nombre</label>
              <input id="ingredient-name" required minLength={2} value={ingredientForm.name} onChange={(event) => setIngredientForm({ ...ingredientForm, name: event.target.value })} placeholder="Ej. Tomate" />
              <label htmlFor="ingredient-stock">Cantidad actual</label>
              <input id="ingredient-stock" required min="0" step=".01" type="number" value={ingredientForm.currentStock} onChange={(event) => setIngredientForm({ ...ingredientForm, currentStock: event.target.value })} />
              <label htmlFor="ingredient-minimum">Cantidad mínima</label>
              <input id="ingredient-minimum" required min="0" step=".01" type="number" value={ingredientForm.minimumStock} onChange={(event) => setIngredientForm({ ...ingredientForm, minimumStock: event.target.value })} />
              <label htmlFor="ingredient-unit">Unidad</label>
              <input id="ingredient-unit" required value={ingredientForm.unit} onChange={(event) => setIngredientForm({ ...ingredientForm, unit: event.target.value })} placeholder="kg, litros, unidades" />
              <button className="primary-button" type="submit">Registrar ingrediente <span>→</span></button>
            </form>
          </div>
        )}
        <div className="inventory-results">
          <section className="panel users-list">
            <div className="panel-heading"><div><h2>Existencias de productos</h2><p>Los productos bajo el mínimo requieren atención.</p></div><button className="text-button" onClick={() => void load()}>Actualizar ↻</button></div>
            <div className="user-table">{items.map((item) => {
              const low = Number(item.currentStock) <= Number(item.minimumStock);
              return <div className="inventory-row" key={item.id}>
                <div className={`stock-dot ${low ? "red" : "green"}`} />
                <div><b>{item.product.name}</b><small>Mínimo: {item.minimumStock} {item.unit}</small></div>
                <strong>{item.currentStock} {item.unit}</strong>
                <span className={`active-badge ${low ? "off" : "on"}`}>{low ? "Reponer" : "Disponible"}</span>
                {canManage && <button className="row-action" onClick={() => void updateStock(item)}>Actualizar</button>}
              </div>;
            })}</div>
          </section>
          <section className="panel users-list">
            <div className="panel-heading"><div><h2>Ingredientes e insumos</h2><p>Existencias independientes de los productos del menú.</p></div></div>
            <div className="user-table">{ingredients.map((ingredient) => {
              const low = Number(ingredient.currentStock) <= Number(ingredient.minimumStock);
              return <div className="inventory-row" key={ingredient.id}>
                <div className={`stock-dot ${low ? "red" : "green"}`} />
                <div><b>{ingredient.name}</b><small>Mínimo: {ingredient.minimumStock} {ingredient.unit}</small></div>
                <strong>{ingredient.currentStock} {ingredient.unit}</strong>
                <span className={`active-badge ${low ? "off" : "on"}`}>{low ? "Reponer" : "Disponible"}</span>
                {canManage && <button className="row-action" onClick={() => void updateIngredient(ingredient)}>Actualizar</button>}
                {canManage && <button className="row-action" onClick={() => void editIngredient(ingredient)}>Editar</button>}
                {canManage && <button className="row-delete" onClick={() => void deleteIngredient(ingredient)} aria-label={`Eliminar ${ingredient.name}`}>×</button>}
              </div>;
            })}</div>
          </section>
          {message && !canManage && <p className="form-message">{message}</p>}
        </div>
      </div>
    </div>
  );
}
