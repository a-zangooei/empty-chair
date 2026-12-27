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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 animate-pop"
      role="dialog"
      aria-modal="true"
      aria-label="جزئیات کارت"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[92vh] overflow-y-auto scroll-thin flex flex-col gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن جزئیات کارت"
            className="px-2.5 py-1.5 rounded-md bg-[#182924] hover:bg-[#243d34] border border-[#e6dcc6]/25 text-[#f7f3e9] text-xs inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c49a45]"
          >
            <X className="w-3.5 h-3.5" />
            <span>بستن</span>
          </button>
        </div>
        <CardFaceFull cardId={cardId} exhausted={exhausted} statusTextFa={statusTextFa} />
      </div>
    </div>
  );
}
