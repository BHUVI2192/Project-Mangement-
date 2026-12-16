export function SkeletonBlock({ className = 'h-4 w-full' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-md bg-[#E5E7EB]/80 dark:bg-[#2A2D32]/80 ${className}`}
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SkeletonBlock className="h-24 w-full rounded-lg" />
        <SkeletonBlock className="h-24 w-full rounded-lg" />
        <SkeletonBlock className="h-24 w-full rounded-lg" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <SkeletonBlock className="h-64 lg:col-span-2 rounded-lg" />
        <SkeletonBlock className="h-64 rounded-lg" />
      </div>
    </div>
  );
}
