"use client";

import React from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  isLoading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
}

export function Button({
  variant = "primary",
  isLoading = false,
  loadingText,
  fullWidth = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const isDisabled = disabled || isLoading;

  const baseStyles =
    "inline-flex items-center justify-center gap-2 rounded-[6px] border-2 border-ink px-6 py-3 text-[15px] font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grass-dark cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";

  const variantStyles: Record<ButtonVariant, string> = {
    primary:
      "bg-grass text-surface shadow-[3px_3px_0px_#2b2a27] hover:bg-grass-dark active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:hover:bg-grass disabled:active:translate-y-0",
    secondary:
      "bg-card text-ink shadow-[3px_3px_0px_#2b2a27] hover:bg-cream/60 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
    ghost:
      "border-transparent bg-transparent text-ink hover:bg-cream/60 px-4 py-2 text-sm",
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`${baseStyles} ${variantStyles[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      <span>{isLoading && loadingText ? loadingText : children}</span>
    </button>
  );
}
