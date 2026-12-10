"use client";

import { FormEvent, useState } from "react";
import { siarFacade } from "../../lib/facades/siar-facade";
import { useAuth } from "../state/auth-state";

export function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const { state, dispatch } = useAuth();

  async function recoverPassword() {
    if (!email.trim()) {
      setMessage("Ingresa tu correo para recuperar la contraseña.");
      return;
    }
    setMessage("");
    try {
      const response = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "No se pudo solicitar la recuperación.");
      setMessage(data.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo solicitar la recuperación.");
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    dispatch({ type: "LOGIN_STARTED" });
    try {
      dispatch({ type: "LOGIN_SUCCEEDED", user: await siarFacade.login(email, password) });
    } catch (error) {
      dispatch({ type: "LOGIN_FAILED", error: error instanceof Error ? error.message : "No se pudo iniciar sesión." });
    }
  }

  return <main className="login-page">
    <section className="login-brand">
      <div className="brand-mark large">S</div>
      <p className="eyebrow">Sistema Integral de Administración</p>
      <h1>Todo tu restaurante,<br /><span>en un solo lugar.</span></h1>
      <p className="brand-copy">Gestiona pedidos, menú e inventario con claridad para que tu equipo se concentre en lo importante.</p>
      <div className="login-decoration"><span>01</span><i /><span>SIAR</span></div>
    </section>
    <section className="login-card">
      <div className="mobile-logo"><div className="brand-mark">S</div><strong>SIAR</strong></div>
      <p className="eyebrow">Bienvenido de nuevo</p>
      <h2>Iniciar sesión</h2>
      <p className="muted">Ingresa tus datos para acceder al sistema.</p>
      <form onSubmit={handleLogin}>
        <label htmlFor="email">Correo electrónico</label>
        <input id="email" type="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} />
        <label htmlFor="password">Contraseña</label>
        <input id="password" type="password" maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} />
        <div className="form-options"><label className="check"><input type="checkbox" defaultChecked /> Recordarme</label><button type="button" onClick={recoverPassword} style={{ background: "transparent", color: "var(--orange)", padding: 0 }}>¿Olvidaste tu contraseña?</button></div>
        {state.status === "error" && <p className="error">{state.error}</p>}
        {message && <p className="form-message">{message}</p>}
        <button className="primary-button" type="submit" disabled={state.status === "loading"}>{state.status === "loading" ? "Validando..." : "Ingresar al sistema"} <span>→</span></button>
      </form>
    </section>
  </main>;
}
