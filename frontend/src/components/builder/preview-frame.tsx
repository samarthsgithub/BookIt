'use client';

import { useState, type ReactNode } from 'react';
import { Monitor, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Preview area with a desktop / mobile width toggle. The landing page uses container queries, so it reflows. */
export function PreviewFrame({ children, toolbar }: { children: ReactNode; toolbar?: ReactNode }) {
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2">
        <div className="inline-flex rounded-lg bg-slate-100 p-0.5" role="group" aria-label="Preview size">
          {(
            [
              ['desktop', Monitor],
              ['mobile', Smartphone],
            ] as const
          ).map(([d, Icon]) => (
            <button
              key={d}
              type="button"
              onClick={() => setDevice(d)}
              aria-pressed={device === d}
              className={cn('flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs capitalize', device === d ? 'bg-white font-medium shadow-sm' : 'text-slate-500')}
            >
              <Icon className="h-3.5 w-3.5" /> {d}
            </button>
          ))}
        </div>
        {toolbar}
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <div
          className={cn(
            'mx-auto overflow-hidden bg-white shadow-sm transition-all duration-300',
            device === 'mobile' ? 'w-[390px] max-w-full rounded-[1.75rem] border-8 border-slate-800' : 'w-full rounded-lg',
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
