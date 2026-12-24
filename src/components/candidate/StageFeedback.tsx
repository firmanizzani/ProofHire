import React from "react";
import type { QualitativeFeedbackItem } from "@/types/api";

const LABELS: Record<QualitativeFeedbackItem["label"], string> = {
  "Sangat Baik": "Sangat baik",
  Baik: "Baik",
  Cukup: "Cukup",
  Kurang: "Kurang",
};

export function StageFeedback({ items }: { items: QualitativeFeedbackItem[] }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-semibold text-muted">Feedback</p>
      <dl className="mt-2 flex flex-col gap-2">
        {items.map((item, index) => (
          <div
            key={`${item.dimension}-${index}`}
            className="flex items-start justify-between gap-4 text-[13px]"
          >
            <dt className="min-w-0 break-words text-muted">{item.dimension}</dt>
            <dd className="shrink-0 font-semibold text-ink">
              {LABELS[item.label]}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
