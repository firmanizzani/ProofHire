import React from "react";

interface IconProps {
  size?: number;
  className?: string;
}

function createIcon(path: React.ReactNode) {
  return function Icon({ size = 16, className }: IconProps) {
    return (
      <svg
        aria-hidden="true"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        {path}
      </svg>
    );
  };
}

export const CheckIcon = createIcon(<polyline points="20 6 9 17 4 12" />);
export const CloseIcon = createIcon(<path d="M18 6 6 18M6 6l12 12" />);
export const LockIcon = createIcon(
  <>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </>
);
export const ArrowUpIcon = createIcon(<path d="M12 19V5M5 12l7-7 7 7" />);
export const ArrowDownIcon = createIcon(<path d="M12 5v14M19 12l-7 7-7-7" />);
export const ChevronDownIcon = createIcon(<polyline points="6 9 12 15 18 9" />);
export const TrashIcon = createIcon(
  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
);
export const AlertIcon = createIcon(
  <>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 8v4M12 16h.01" />
  </>
);
export const SendIcon = createIcon(<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />);
