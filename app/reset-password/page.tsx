"use client";

import { FormEvent, useEffect, useState } from "react";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const resetToken = new URLSearchParams(window.location.search).get("token") || "";
    setToken(resetToken);
    if (!resetToken) setError("El enlace de recuperación no es válido.");
  }, []);

  async function resetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");
    if (password !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    try {
      const response = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "No se pudo cambiar la contraseña.");
      setMessage(data.message);
      setPassword("");
      setConfirmation("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo cambiar la contraseña.");
    }
  }

  return (
    <main className="login-page">
      <section className="login-brand">
        <div className="brand-mark large">S</div>
        <p className="eyebrow">Sistema Integral de Administración</p>
        <h1>Recupera tu<br /><span>acceso seguro.</span></h1>
      </section>
      <section className="login-card">
        <p className="eyebrow">Restablecimiento</p>
        <h2>Nueva contraseña</h2>
        <p className="muted">El enlace vence después de 30 minutos y solo puede utilizarse una vez.</p>
        <form onSubmit={resetPassword}>
          <label htmlFor="new-password">Contraseña nueva</label>
          <input id="new-password" type="password" minLength={10} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} />
          <label htmlFor="confirm-password">Confirma la contraseña</label>
          <input id="confirm-password" type="password" minLength={10} maxLength={128} required value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          {error && <p className="error">{error}</p>}
          {message && <p className="form-message">{message} <a href="/">Iniciar sesión</a></p>}
          <button className="primary-button" type="submit" disabled={!token}>Guardar contraseña <span>→</span></button>
        </form>
      </section>
    </main>
  );
}
