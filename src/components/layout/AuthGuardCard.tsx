"use client";

import React from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface AuthGuardCardProps {
  message?: string;
}

export function AuthGuardCard({
  message = "Halaman ini hanya untuk pengguna yang sudah masuk. Kamu akan diarahkan ke halaman Masuk.",
}: AuthGuardCardProps) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <Card className="w-full max-w-[440px]">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cream font-display text-2xl font-bold text-dirt-dark">
            !
          </div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Silakan masuk dulu
          </h1>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-muted">{message}</p>
        <div className="mt-6">
          <Link href="/login" className="block">
            <Button variant="primary" fullWidth>
              Masuk sekarang
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
