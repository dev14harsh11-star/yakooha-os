import { SkeletonRows } from "@/components/ui/feedback";

export default function Loading() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="skeleton h-3 w-20" />
            <div className="skeleton h-8 w-28" />
          </div>
        ))}
      </div>
      <SkeletonRows rows={6} />
    </div>
  );
}
