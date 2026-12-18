import "server-only";
import { Prisma } from "@prisma/client";
import { hashPassword, signAuthToken, verifyPassword } from "@/lib/auth";
import { userRepository } from "@/repositories/user.repository";
import { AppError } from "@/types/api";
import { Role } from "@prisma/client";

export const authService = {
  async register(input: {
    name: string;
    email: string;
    password: string;
    role: Role;
  }) {
    try {
      const user = await userRepository.create({
        name: input.name,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        role: input.role,
      });
      return {
        user,
        token: signAuthToken({
          id: user.id,
          email: user.email,
          role: user.role,
        }),
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2002"
      ) {
        throw new AppError("EMAIL_EXISTS", "Email sudah terdaftar.", 409);
      }
      throw err;
    }
  },

  async login(input: { email: string; password: string }) {
    const record = await userRepository.findByEmail(input.email);
    if (
      !record ||
      !(await verifyPassword(input.password, record.passwordHash))
    ) {
      throw new AppError(
        "INVALID_CREDENTIALS",
        "Email atau password salah.",
        401,
      );
    }
    const { passwordHash: _, ...user } = record;
    return {
      user,
      token: signAuthToken({ id: user.id, email: user.email, role: user.role }),
    };
  },

  async getProfile(userId: string) {
    const user = await userRepository.findById(userId);
    if (!user)
      throw new AppError("NOT_FOUND", "Pengguna tidak ditemukan.", 404);
    return user;
  },
};
