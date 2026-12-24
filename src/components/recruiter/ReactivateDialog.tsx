"use client";

import React, { useState } from "react";

interface ReactivateDialogProps {
  candidateName: string;
  isOpen: boolean;
  isSaving: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

function ReactivateDialogContent({
  candidateName,
  isSaving,
  errorMessage,
  onClose,
  onConfirm,
}: Omit<ReactivateDialogProps, "isOpen">) {
  const [reason, setReason] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason.trim()) {
      setLocalError("Alasan reaktivasi wajib diisi.");
      return;
    }
    setLocalError(null);
    onConfirm(reason.trim());
  }

  const displayError = localError || errorMessage;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reactivate-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4"
    >
      <div className="w-full max-w-md rounded-[28px] border border-border bg-card p-6 sm:p-7 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="reactivate-title"
              className="font-display text-2xl font-bold text-ink"
            >
              Aktifkan kembali lamaran
            </h2>
            <p className="mt-1 text-sm text-muted">
              Kandidat: <span className="font-semibold text-ink">{candidateName}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Tutup dialog"
            className="rounded-lg px-2 py-1 text-sm font-bold text-muted hover:bg-cream cursor-pointer"
          >
            x
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {displayError && (
            <div className="rounded-xl border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
              {displayError}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reactivate-reason" className="text-sm font-semibold text-ink">
              Alasan reaktivasi
            </label>
            <textarea
              id="reactivate-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (localError) setLocalError(null);
              }}
              disabled={isSaving}
              placeholder="Contoh: Kandidat sudah melampirkan perbaikan unit test sesuai catatan review."
              className="w-full rounded-2xl border border-border bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/70 focus:border-grass focus:bg-card focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="rounded-full border-[1.5px] border-grass bg-card px-5 py-2 text-sm font-semibold text-grass-dark transition-colors hover:bg-cream/50 disabled:opacity-60 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-full bg-grass px-5 py-2 text-sm font-semibold text-surface shadow-[0px_3px_0px_#4c8a3f] transition-all hover:bg-grass-dark active:translate-y-[1px] disabled:opacity-60 cursor-pointer"
            >
              {isSaving ? "Menyimpan..." : "Aktifkan kembali"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReactivateDialog({ isOpen, ...props }: ReactivateDialogProps) {
  if (!isOpen) return null;
  return <ReactivateDialogContent {...props} />;
}
