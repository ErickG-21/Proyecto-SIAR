import nodemailer from "nodemailer";

export class EmailConfigurationError extends Error {
  constructor() {
    super("Configura el servicio SMTP para enviar correos de recuperación.");
    this.name = "EmailConfigurationError";
  }
}

export function isPasswordResetEmailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASSWORD &&
    process.env.SMTP_FROM &&
    process.env.APP_URL
  );
}

export async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || "587");
  const username = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;
  const appUrl = process.env.APP_URL;

  if (!host || !username || !password || !from || !appUrl || !Number.isInteger(port) || port <= 0) {
    throw new EmailConfigurationError();
  }

  const resetUrl = new URL("/reset-password", appUrl);
  resetUrl.searchParams.set("token", token);
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: { user: username, pass: password }
  });

  await transporter.sendMail({
    from,
    to: email,
    subject: "Restablece tu contraseña de SIAR",
    text: `Usa este enlace para crear una contraseña nueva. Vence en 30 minutos: ${resetUrl.toString()}`,
    html: `<p>Usa este enlace para crear una contraseña nueva. Vence en 30 minutos.</p><p><a href="${resetUrl.toString()}">Restablecer contraseña</a></p>`
  });
}
