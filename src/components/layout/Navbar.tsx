"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authApi } from "@/lib/api-client";
import type { User } from "@/types/auth";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { LogoProofHire } from "@/components/ui/LogoProofHire";

interface NavbarProps {
  user: User;
}

export function Navbar({ user }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navItems =
    user.role === "CANDIDATE"
      ? [{ label: "Tantangan", href: "/candidate/challenges" }]
      : [
          { label: "Buat Tantangan", href: "/recruiter/challenges/create" },
          { label: "Penilaian", href: "/recruiter/assessments" },
        ];

  const roleLabel = user.role === "CANDIDATE" ? "Kandidat" : "Recruiter";
  const firstName = user.name.split(" ")[0] || user.name;
  const initial = firstName.charAt(0).toUpperCase();

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await authApi.logout();
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 mx-auto w-full max-w-[1360px] px-4 pt-4 sm:px-10 sm:pt-6">
      <nav
        aria-label="Navigasi utama"
        className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-border bg-card px-5 py-3.5 sm:px-7"
      >
        <div className="flex flex-wrap items-center gap-4 sm:gap-8">
          <Link
            href={
              user.role === "CANDIDATE"
                ? "/candidate/challenges"
                : "/recruiter/challenges/create"
            }
            className="focus-visible:outline-2 focus-visible:outline-grass rounded-lg"
          >
            <LogoProofHire />
          </Link>

          <div className="flex items-center gap-2">
            {navItems.map((item) => {
              const isActive =
                pathname.startsWith(item.href) ||
                (item.href === "/recruiter/assessments" &&
                  pathname.startsWith("/recruiter/applications"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-cream text-ink border border-border"
                      : "text-muted hover:bg-cream/50 hover:text-ink"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center gap-3" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
            className="inline-flex items-center gap-2.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-cream/60 cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-grass text-xs font-bold text-surface">
              {initial}
            </span>
            <span>
              {firstName} · {roleLabel}
            </span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`text-muted transition-transform ${
                dropdownOpen ? "rotate-180" : ""
              }`}
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-[24px] border border-border bg-card p-5 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cream font-display text-xl font-bold text-ink">
                  {initial}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>

              <div className="mt-3">
                <Chip variant={user.role === "RECRUITER" ? "sky" : "grass"}>
                  {roleLabel}
                </Chip>
              </div>

              <hr className="my-4 border-border" />

              <Button
                variant="secondary"
                fullWidth
                isLoading={isLoggingOut}
                loadingText="Keluar..."
                onClick={handleLogout}
              >
                Keluar
              </Button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
