"use client";

import React from "react";

interface ScoreSelectorProps {
  name: string;
  value: number | null;
  disabled?: boolean;
  onChange: (score: number) => void;
}

const SCORES = [1, 2, 3, 4, 5];

export function ScoreSelector({
  name,
  value,
  disabled = false,
  onChange,
}: ScoreSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label={`Nilai ${name}`}
      className="flex flex-wrap items-center gap-2.5"
    >
      {SCORES.map((score) => {
        const selected = value === score;
        return (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(score)}
            className={`h-11 w-[52px] cursor-pointer rounded-xl border text-sm font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-dark disabled:cursor-not-allowed ${
              selected
                ? "border-grass-dark bg-grass text-surface"
                : "border-border bg-card text-ink hover:bg-cream/60 disabled:hover:bg-card"
            } ${disabled && !selected ? "opacity-60" : ""}`}
          >
            {score}
          </button>
        );
      })}
    </div>
  );
}
