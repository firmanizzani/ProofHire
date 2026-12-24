"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ApiClientError, authApi } from "@/lib/api-client";
import type { User } from "@/types/auth";
import { AlertBanner } from "@/components/ui/AlertBanner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { GrassDirtStrip } from "@/components/ui/GrassDirtStrip";
import { AuthGuardCard } from "@/components/layout/AuthGuardCard";
import { Navbar } from "@/components/layout/Navbar";

type ShellStatus = "checking" | "ready" | "unauthenticated" | "forbidden" | "error";

interface RecruiterShellProps {
  children: React.ReactNode;
}

function ShellFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-sky">
      {children}
      <GrassDirtStrip />
    </div>
  );
}

export function RecruiterShell({ children }: RecruiterShellProps) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<ShellStatus>("checking");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const currentUser = await authApi.me();
        if (!active) return;
        setUser(currentUser);
        setStatus(currentUser.role === "RECRUITER" ? "ready" : "forbidden");
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiClientError && error.status === 401) {
          setStatus("unauthenticated");
          return;
        }
        setErrorMessage(
          error instanceof ApiClientError
            ? error.message
            : "Gagal memeriksa sesi. Silakan muat ulang halaman."
        );
        setStatus("error");
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return (
      <ShellFrame>
        <div className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4">
          <Card className="w-full max-w-md text-center">
            <p className="text-sm font-semibold text-muted">
              Memeriksa sesi pengguna...
            </p>
          </Card>
        </div>
      </ShellFrame>
    );
  }

  if (status === "unauthenticated") {
    return (
      <ShellFrame>
        <AuthGuardCard />
      </ShellFrame>
    );
  }

  if (status === "error") {
    return (
      <ShellFrame>
        <div className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4">
          <div className="w-full max-w-md">
            <AlertBanner variant="error">{errorMessage}</AlertBanner>
          </div>
        </div>
      </ShellFrame>
    );
  }

  if (status === "forbidden" && user) {
    return (
      <ShellFrame>
        <Navbar user={user} />
        <main className="mx-auto flex w-full max-w-[1360px] flex-1 items-center justify-center px-4 py-10">
          <Card className="max-w-lg">
            <h1 className="font-display text-2xl font-bold text-ink">
              Halaman Khusus Recruiter
            </h1>
            <p className="mt-2 text-sm text-muted">
              Kamu sedang masuk sebagai Kandidat. Gunakan menu Kandidat untuk
              melihat tantangan dan mengirim karya.
            </p>
            <div className="mt-6">
              <Link href="/candidate/challenges">
                <Button variant="primary">Ke Halaman Kandidat</Button>
              </Link>
            </div>
          </Card>
        </main>
      </ShellFrame>
    );
  }

  if (!user) return null;

  return (
    <ShellFrame>
      <Navbar user={user} />
      <main className="relative z-10 mx-auto w-full max-w-[1360px] flex-1 px-4 py-7 pb-36 sm:px-10 sm:pb-36">
        <div className="rounded-[32px] border border-border bg-card p-6 has-data-[surface=soft]:bg-surface sm:p-10">
          {children}
        </div>
      </main>
    </ShellFrame>
  );
}
