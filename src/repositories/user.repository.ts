import "server-only";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const publicUserSelect = { id: true, name: true, email: true, role: true, createdAt: true } as const;

export const userRepository = {
  findByEmail: (email: string) =>
    prisma.user.findUnique({ where: { email: email.toLowerCase() } }),

  findById: (id: string) =>
    prisma.user.findUnique({ where: { id }, select: publicUserSelect }),

  create: (data: { name: string; email: string; passwordHash: string; role: Role }) =>
    prisma.user.create({
      data: { ...data, email: data.email.toLowerCase() },
      select: publicUserSelect,
    }),
};