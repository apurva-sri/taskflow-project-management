import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/config/prisma.js";

const seedManager = async () => {
  const name = process.env.MANAGER_NAME;
  const email = process.env.MANAGER_EMAIL?.trim().toLowerCase();
  const password = process.env.MANAGER_PASSWORD;

  if (!name || !email || !password) {
    throw new Error(
      "MANAGER_NAME, MANAGER_EMAIL and MANAGER_PASSWORD are required",
    );
  }

  if (password.length < 8) {
    throw new Error("Manager password must be at least 8 characters");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const manager = await prisma.user.upsert({
    where: { email },
    update: {
      name,
      passwordHash,
      role: "MANAGER",
    },
    create: {
      name,
      email,
      passwordHash,
      role: "MANAGER",
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  console.log("Manager account provisioned successfully:");
  console.log(manager);
};

seedManager()
  .catch((error) => {
    console.error("Manager seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
