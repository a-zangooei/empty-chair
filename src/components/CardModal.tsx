import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { CardFaceFull } from './CardView';

export function CardModal({
  cardId,
  exhausted,
  statusTextFa,
  onClose,
}: {
  cardId: string | null;
  exhausted?: boolean;
  statusTextFa?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!cardId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cardId, onClose]);

  if (!cardId) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/72"
      role="dialog"
      aria-modal="true"
      aria-label="جزئیات کارت"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] bg-[#14231e] sm:bg-transparent border-t border-[#c49a45]/45 sm:border-0 rounded-t-2xl sm:rounded-none overflow-hidden flex flex-col animate-sheet-up pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle & header close action */}
        <div className="sm:hidden pt-2 pb-1 flex justify-center shrink-0" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[#e6dcc6]/35" />
        </div>
        <div className="px-3 pb-2 sm:px-0 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات کارت"
            className="min-h-[44px] sm:min-h-0 px-4 sm:px-2.5 py-2 sm:py-1.5 rounded-xl sm:rounded-md bg-[#1d312b] sm:bg-[#182924] hover:bg-[#243d34] active:scale-95 border border-[#e6dcc6]/25 text-[#f7f3e9] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a45] transition-all"
          >
            <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span>بستن</span>
          </button>
        </div>

        <div className="overflow-y-auto scroll-thin px-3 pb-4 sm:p-0">
          <CardFaceFull cardId={cardId} exhausted={exhausted} statusTextFa={statusTextFa} />
        </div>
      </div>
    </div>
  );
}
