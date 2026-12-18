import React from "react";
import type { ApplicationStatus } from "@/types/challenge";

interface SubmissionStepsProps {
  status: ApplicationStatus;
}

export function SubmissionSteps({ status }: SubmissionStepsProps) {
  const step1Done =
    status === "APPLIED" || status === "SUBMITTED" || status === "ASSESSED";
  const step2Active = status === "APPLIED";
  const step2Done = status === "SUBMITTED" || status === "ASSESSED";
  const step3Active = status === "SUBMITTED" || status === "ASSESSED";

  const steps = [
    {
      num: "1",
      label: "Lamar",
      done: step1Done,
      active: status === "NOT_APPLIED",
    },
    {
      num: "2",
      label: "Kirim karya",
      done: step2Done,
      active: step2Active,
    },
    {
      num: "3",
      label: "Hasil",
      done: status === "ASSESSED",
      active: step3Active,
    },
  ];

  return (
    <div
      aria-label="Tahapan pengerjaan tantangan"
      className="flex flex-wrap items-center gap-2 sm:gap-3"
    >
      {steps.map((step, index) => (
        <React.Fragment key={step.num}>
          <div className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                step.done
                  ? "bg-grass text-surface"
                  : step.active
                    ? "border-2 border-grass bg-grass/15 text-grass-dark"
                    : "border border-border bg-surface text-muted"
              }`}
            >
              {step.done ? "✓" : step.num}
            </span>
            <span
              className={`text-xs font-semibold sm:text-sm ${
                step.done || step.active ? "text-ink" : "text-muted"
              }`}
            >
              {step.label}
            </span>
          </div>
          {index < steps.length - 1 && (
            <div
              aria-hidden="true"
              className={`h-[2px] w-5 rounded-full sm:w-7 ${
                step.done ? "bg-grass" : "bg-border"
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
