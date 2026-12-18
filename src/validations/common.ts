import { z } from "zod";

export const uuidSchema = z
  .string()
  .trim()
  .uuid("ID harus berupa UUID yang valid.");
