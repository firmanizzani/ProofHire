"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiClientError, authApi } from "@/lib/api-client";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!email.trim() || !password) {
      setErrorMessage("Email dan password wajib diisi.");
      return;
    }

    setIsLoading(true);
    try {
      const user = await authApi.login({
        email: email.trim(),
        password,
      });

      setSuccessMessage(`Berhasil masuk sebagai ${user.name}. Mengarahkan...`);
      const destination =
        user.role === "CANDIDATE"
          ? "/candidate/challenges"
          : "/recruiter/challenges/create";
      router.push(destination);
    } catch (error) {
      if (error instanceof ApiClientError) {
        setErrorMessage(error.message);
      } else {
        setErrorMessage("Gagal masuk. Periksa koneksi lalu coba lagi.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <h2 className="font-display text-3xl font-bold text-ink">Masuk</h2>
        <p className="mt-1.5 text-sm text-muted">
          Selamat datang kembali. Masuk untuk melanjutkan.
        </p>
      </div>

      {errorMessage && <AlertBanner variant="error">{errorMessage}</AlertBanner>}
      {successMessage && (
        <AlertBanner variant="success">{successMessage}</AlertBanner>
      )}

      <Input
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="caca@contoh.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={isLoading}
        required
      />

      <Input
        label="Password"
        type="password"
        name="password"
        autoComplete="current-password"
        placeholder="••••••••••"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        disabled={isLoading}
        required
      />

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={isLoading}
        loadingText="Memproses..."
        className="mt-1"
      >
        Masuk →
      </Button>

      <p className="text-center text-sm text-muted">
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-semibold text-grass-dark hover:underline"
        >
          Daftar
        </Link>
      </p>
    </form>
  );
}
