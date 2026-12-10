const { PrismaClient, UserRole } = require("@prisma/client");
const { randomBytes, scryptSync } = require("node:crypto");

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

async function main() {
  const production = process.env.NODE_ENV === "production";
  if (production && (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD)) {
    throw new Error("ADMIN_EMAIL y ADMIN_PASSWORD son obligatorios en producción.");
  }

  const email = (process.env.ADMIN_EMAIL || "admin@siar.com").trim().toLowerCase();
  const passwordHash = hashPassword(process.env.ADMIN_PASSWORD || "admin123");
  const name = process.env.ADMIN_NAME || "Andrea García";

  await prisma.user.upsert({
    where: { email },
    update: {},
    create: { name, email, passwordHash, role: UserRole.ADMIN }
  });

  if (!production) {
    for (const demo of [
      { name: "Carlos Mesero", email: "mesero@siar.com", password: "mesero123", role: UserRole.WAITER },
      { name: "Carmen Cajera", email: "cajero@siar.com", password: "cajero123", role: UserRole.CASHIER },
      { name: "Camilo Cocinero", email: "cocinero@siar.com", password: "cocina123", role: UserRole.COOK }
    ]) {
      const demoPasswordHash = hashPassword(demo.password);
      await prisma.user.upsert({
        where: { email: demo.email },
        update: {},
        create: { name: demo.name, email: demo.email, passwordHash: demoPasswordHash, role: demo.role }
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
