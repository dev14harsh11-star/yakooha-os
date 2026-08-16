"use client";

import { Button } from "@/components/ui/primitives";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="border border-dashed border-line-strong px-6 py-12 text-center">
      <p className="eyebrow">Something went wrong</p>
      <p className="mt-2 text-sm text-ink-2">
        {error.message || "The request couldn't be completed."}
      </p>
      <div className="mt-5 flex justify-center">
        <Button variant="secondary" onClick={() => reset()}>
          Try again
        </Button>
      </div>
    </div>
  );
}
