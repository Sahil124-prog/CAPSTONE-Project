export function SkeletonCard() {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 animate-pulse">
      {/* Top Row: Title + Tradition Chip + ICD-10 Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-5 w-32 bg-slate-200 rounded-md" />
          <div className="h-5 w-20 bg-slate-100 rounded-full" />
        </div>
        <div className="h-6 w-24 bg-slate-100 rounded-md" />
      </div>

      {/* Middle Box: ICD-11 TM2 Match Placeholder */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-3.5 space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-3 w-28 bg-slate-200 rounded" />
          <div className="h-4 w-14 bg-slate-200 rounded" />
        </div>
        <div className="h-4 w-3/4 bg-slate-200 rounded" />
      </div>

      {/* Confidence Progress Bar Placeholder */}
      <div className="space-y-1.5">
        <div className="flex justify-between">
          <div className="h-3 w-24 bg-slate-200 rounded" />
          <div className="h-3 w-10 bg-slate-200 rounded" />
        </div>
        <div className="w-full h-2 bg-slate-100 rounded-full" />
      </div>

      {/* Bottom Footer: Action Buttons Placeholder */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-16 bg-slate-100 rounded-lg" />
          <div className="h-7 w-14 bg-slate-100 rounded-lg" />
        </div>
        <div className="h-7 w-24 bg-slate-100 rounded-lg" />
      </div>
    </div>
  );
}