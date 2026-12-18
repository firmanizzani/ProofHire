import React from "react";

export function GrassDirtStrip() {
  return (
    <div aria-hidden="true" className="mt-auto w-full select-none">
      <div className="h-4 w-full bg-grass" />
      <div className="h-10 w-full bg-dirt" />
    </div>
  );
}
