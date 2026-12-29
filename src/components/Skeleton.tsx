export function KpiCardSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Se încarcă indicatorul KPI"
      className="flex flex-col justify-between gap-4 rounded-lg border border-slate-700/50 bg-slate-900/80 p-5 backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-3.5 w-28 animate-pulse rounded bg-slate-800/90" />
        <div className="h-4 w-4 animate-pulse rounded bg-slate-800/90" />
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="h-8 w-20 animate-pulse rounded bg-slate-800/90" />
        <div className="h-3.5 w-16 animate-pulse rounded bg-slate-800/90" />
      </div>
      <div className="h-3 w-36 animate-pulse rounded bg-slate-800/70" />
    </div>
  );
}

export function TableRowSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <tr aria-busy="true" className="border-b border-border-subtle">
      <td className="px-4 py-4">
        <div className="h-5 w-16 animate-pulse rounded bg-slate-800/90" />
      </td>
      <td className="px-4 py-4">
        <div className="space-y-2">
          <div className="h-4 w-64 max-w-full animate-pulse rounded bg-slate-800/90" />
          <div className="h-3 w-44 max-w-full animate-pulse rounded bg-slate-800/60" />
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="w-36 space-y-2">
          <div className="flex justify-between gap-2">
            <div className="h-3 w-16 animate-pulse rounded bg-slate-800/80" />
            <div className="h-3 w-8 animate-pulse rounded bg-slate-800/70" />
          </div>
          <div className="h-1 w-full animate-pulse rounded-full bg-slate-800/80" />
        </div>
      </td>
      <td className="px-4 py-4">
        <div className="h-4 w-20 animate-pulse rounded bg-slate-800/80" />
      </td>
      {columns >= 5 && (
        <td className="px-4 py-4 text-right">
          <div className="ml-auto inline-flex gap-2">
            <div className="h-8 w-16 animate-pulse rounded-md bg-slate-800/80" />
            <div className="h-8 w-16 animate-pulse rounded-md bg-slate-800/70" />
          </div>
        </td>
      )}
    </tr>
  );
}

export function ActivityRowSkeleton() {
  return (
    <div aria-busy="true" className="flex items-start gap-3 px-5 py-3.5">
      <div className="mt-0.5 h-4 w-4 shrink-0 animate-pulse rounded bg-slate-800/90" />
      <div className="flex-1 space-y-2">
        <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-800/90" />
        <div className="h-3 w-3/5 animate-pulse rounded bg-slate-800/60" />
      </div>
    </div>
  );
}

export function ApprovalCardSkeleton() {
  return (
    <div
      aria-busy="true"
      className="overflow-hidden rounded-lg border border-slate-700/50 bg-slate-900/80 p-5 backdrop-blur-md space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
        <div className="h-3.5 w-52 animate-pulse rounded bg-slate-800/90" />
        <div className="h-5 w-28 animate-pulse rounded bg-slate-800/80" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <div className="h-20 w-full animate-pulse rounded-md bg-slate-800/70" />
          <div className="h-3.5 w-5/6 animate-pulse rounded bg-slate-800/60" />
        </div>
        <div className="space-y-2 lg:col-span-5">
          <div className="h-16 w-full animate-pulse rounded-md bg-slate-800/70" />
        </div>
      </div>
      <div className="flex gap-3 border-t border-border-subtle pt-3">
        <div className="h-9 w-24 animate-pulse rounded-md bg-slate-800/80" />
        <div className="h-9 w-20 animate-pulse rounded-md bg-slate-800/70" />
        <div className="h-9 w-36 animate-pulse rounded-md bg-slate-800/70" />
      </div>
    </div>
  );
}
