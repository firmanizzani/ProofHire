import { z } from "zod";

const max72Bytes = (v: string) => Buffer.byteLength(v, "utf8") <= 72;

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).refine(max72Bytes, "Password maksimal 72 byte."),
  role: z.enum(["CANDIDATE", "RECRUITER"]),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).refine(max72Bytes, "Password maksimal 72 byte."),
});
