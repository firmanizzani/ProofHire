"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiClientError, authApi } from "@/lib/api-client";
import type { UserRole } from "@/types/auth";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { RoleSelectorCard } from "@/components/auth/RoleSelectorCard";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("CANDIDATE");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setEmailError(undefined);
    setSuccessMessage(null);

    if (!name.trim() || !email.trim() || !password) {
      setErrorMessage("Nama lengkap, email, dan password wajib diisi.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password minimal 8 karakter.");
      return;
    }

    setIsLoading(true);
    try {
      const user = await authApi.register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });

      setSuccessMessage(`Akun ${user.name} berhasil dibuat! Mengarahkan...`);
      const destination =
        user.role === "CANDIDATE"
          ? "/candidate/challenges"
          : "/recruiter/challenges/create";
      router.push(destination);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
        if (error.status === 409) {
          setEmailError(error.message);
        }
      } else {
        setErrorMessage("Registrasi gagal. Periksa koneksi lalu coba lagi.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-3xl font-bold text-ink">Buat akun</h2>
        <p className="mt-1.5 text-sm text-muted">
          Daftar untuk mulai mengirim karya atau membuat tantangan.
        </p>
      </div>

      {errorMessage && <AlertBanner variant="error">{errorMessage}</AlertBanner>}
      {successMessage && (
        <AlertBanner variant="success">{successMessage}</AlertBanner>
      )}

      <Input
        label="Nama lengkap"
        type="text"
        name="name"
        autoComplete="name"
        placeholder="Caca Pratama"
        value={name}
        onChange={(e) => setName(e.target.value)}
        disabled={isLoading}
        required
      />

      <Input
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="caca@contoh.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (emailError) setEmailError(undefined);
        }}
        error={emailError}
        disabled={isLoading}
        required
      />

      <Input
        label="Password"
        type="password"
        name="password"
        autoComplete="new-password"
        placeholder="Minimal 8 karakter"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        disabled={isLoading}
        required
      />

      <RoleSelectorCard
        value={role}
        onChange={setRole}
        disabled={isLoading}
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={isLoading}
        loadingText="Mendaftarkan akun..."
        className="mt-1"
      >
        Daftar sekarang →
      </Button>

      <p className="text-center text-sm text-muted">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-semibold text-grass-dark hover:underline"
        >
          Masuk
        </Link>
      </p>
    </form>
  );
}
