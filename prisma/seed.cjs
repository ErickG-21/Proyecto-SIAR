const { PrismaClient, UserRole } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const production = process.env.NODE_ENV === "production";
  if (production && (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD)) {
    throw new Error("ADMIN_EMAIL y ADMIN_PASSWORD son obligatorios en producción.");
  }

  const email = (process.env.ADMIN_EMAIL || "admin@siar.com").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "admin123";
  const name = process.env.ADMIN_NAME || "Andrea García";

  await prisma.user.upsert({
    where: { email },
    update: production
      ? { name, role: UserRole.ADMIN }
      : { name, passwordHash: password, role: UserRole.ADMIN, active: true },
    create: { name, email, passwordHash: password, role: UserRole.ADMIN }
  });

  if (!production) {
    for (const demo of [
      { name: "Carlos Mesero", email: "mesero@siar.com", passwordHash: "mesero123", role: UserRole.WAITER },
      { name: "Carmen Cajera", email: "cajero@siar.com", passwordHash: "cajero123", role: UserRole.CASHIER },
      { name: "Camilo Cocinero", email: "cocinero@siar.com", passwordHash: "cocina123", role: UserRole.COOK }
    ]) {
      await prisma.user.upsert({
        where: { email: demo.email },
        update: { name: demo.name, passwordHash: demo.passwordHash, role: demo.role, active: true },
        create: demo
      });
    }
  }

  console.log(`Usuario administrador listo: ${email}`);
}

main()
  .catch((error) => {
    console.error("No se pudo crear el usuario administrador.", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
