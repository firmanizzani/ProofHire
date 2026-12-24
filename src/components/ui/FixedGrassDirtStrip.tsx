import React from "react";

export function FixedGrassDirtStrip() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-0 w-full select-none"
    >
      <div className="h-6 w-full bg-grass" />
      <div className="h-28 w-full bg-dirt" />
    </div>
  );
}
