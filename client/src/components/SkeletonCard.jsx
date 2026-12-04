export function SkeletonCard() {
  return (
    <div className="bg-[#F7F3E8] border border-[#C8B97A] rounded-[8px] p-5 flex flex-col justify-between gap-4 animate-pulse">
      {/* Top Row: Title + Tradition Chip + ICD-10 Badge */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="h-5 w-32 bg-[#D4CBAA] rounded-[4px]" />
          <div className="h-5 w-20 bg-[#E8E0CC] rounded-[20px]" />
        </div>
        <div className="h-6 w-24 bg-[#E8E0CC] rounded-[20px]" />
      </div>

      {/* Middle Box: ICD-11 TM2 Match Placeholder */}
      <div className="bg-[#EEE8D8] border border-[#C8B97A]/70 rounded-[6px] p-3.5 space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-3 w-28 bg-[#D4CBAA] rounded" />
          <div className="h-4 w-14 bg-[#D4CBAA] rounded" />
        </div>
        <div className="h-4 w-3/4 bg-[#D4CBAA] rounded" />
      </div>

      {/* Confidence Progress Bar Placeholder */}
      <div className="space-y-1.5">
        <div className="flex justify-between">
          <div className="h-3 w-24 bg-[#D4CBAA] rounded" />
          <div className="h-3 w-10 bg-[#D4CBAA] rounded" />
        </div>
        <div className="w-full h-2 bg-[#E8E0CC] rounded-full" />
      </div>

      {/* Bottom Footer: Action Buttons Placeholder */}
      <div className="pt-3 border-t border-[#D9D0B8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-16 bg-[#E8E0CC] rounded-[4px]" />
          <div className="h-7 w-14 bg-[#E8E0CC] rounded-[4px]" />
        </div>
        <div className="h-7 w-24 bg-[#D4CBAA] rounded-[4px]" />
      </div>
    </div>
  );
}
