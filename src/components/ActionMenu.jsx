import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function ActionMenu({
  label,
  icon: Icon,
  badge = null,
  align = 'right',
  variant = 'light', // 'light' | 'dark' | 'primary' | 'nav'
  items = [],
  title = '',
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const visibleItems = items.filter((it) => it && !it.hidden);
  if (visibleItems.length === 0) return null;

  const btnClasses =
    variant === 'nav'
      ? 'px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white'
      : variant === 'dark'
      ? 'px-3.5 py-2 rounded-lg bg-[#333545] hover:bg-[#1F2533] text-xs font-semibold text-white shadow-sm'
      : variant === 'primary'
      ? 'px-3.5 py-2 rounded-lg bg-[#F84464] hover:bg-[#E03554] text-xs font-semibold text-white shadow-sm'
      : 'px-3 py-2 rounded-lg border border-slate-300 bg-white hover:border-[#F84464] text-xs font-semibold text-[#1F2533] shadow-sm';

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={title}
        className={`${btnClasses} flex items-center gap-1.5 transition-colors whitespace-nowrap`}
      >
        {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
        <span>{label}</span>
        {badge !== null && badge !== undefined && badge !== 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-[#F84464] text-white text-[10px] font-mono leading-none">
            {badge}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 opacity-75 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'left'
              ? 'left-0 sm:left-0'
              : 'left-1/2 -translate-x-1/2 sm:translate-x-0 sm:left-auto sm:right-0'
          } mt-1.5 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white shadow-xl py-1.5 z-40`}
        >
          {visibleItems.map((it, idx) => {
            if (it.heading) {
              return (
                <div
                  key={`hd-${idx}`}
                  className={`px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 ${
                    idx > 0 ? 'mt-1 pt-2 border-t border-slate-100' : ''
                  }`}
                >
                  {it.heading}
                </div>
              );
            }
            const ItemIcon = it.icon;
            return (
              <button
                key={it.label + idx}
                type="button"
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false);
                  it.onClick?.();
                }}
                className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors disabled:opacity-40 ${
                  it.danger
                    ? 'text-[#D91B42] hover:bg-[#FFF0F3]'
                    : 'text-[#1F2533] hover:bg-[#F5F5FA]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  {ItemIcon && (
                    <ItemIcon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        it.danger ? 'text-[#D91B42]' : 'text-[#F84464]'
                      }`}
                    />
                  )}
                  <span className="truncate">{it.label}</span>
                </span>
                {it.badge !== undefined && it.badge !== null && it.badge !== 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#FFF0F3] text-[#D91B42] border border-[#F84464]/30 text-[10px] font-mono">
                    {it.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
