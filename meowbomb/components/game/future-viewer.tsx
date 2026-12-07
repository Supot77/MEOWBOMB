'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { getCardMeta } from '../../lib/card-catalog';
import type { Card } from '../../lib/game';
import { cn } from '../../lib/utils';

export default function FutureViewer({
  cards,
  busy,
  onDone,
  render,
  reorder = false,
}: {
  cards: Card[];
  busy: boolean;
  reorder?: boolean;
  onDone: (order: number[]) => void;
  render: (card: Card) => ReactNode;
}) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));

  function move(i: number, delta: number) {
    setOrder((prev) => {
      const result = [...prev];
      [result[i], result[i + delta]] = [result[i + delta], result[i]];
      return result;
    });
  }

  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="future-dialog"
      aria-labelledby="future-title"
      aria-describedby="future-description"
      onCancel={(e) => e.preventDefault()}
    >
      <h2 id="future-title" tabIndex={-1} autoFocus className="text-2xl font-bold text-ink">
        {reorder ? 'เปลี่ยนอนาคต' : 'อนาคตของคุณ'}
      </h2>
      <p id="future-description" className="mt-2 text-sm text-ink-2">
        {reorder
          ? 'จัดลำดับได้จนกว่าจะกดยืนยัน คนอื่นมองไม่เห็นไพ่เหล่านี้'
          : 'ดูได้จนกว่าจะกด “ดูเสร็จแล้ว” คนอื่นมองไม่เห็นไพ่เหล่านี้'}
      </p>

      <ol className="future-cards">
        {order.map((index, i) => {
          const card = cards[index];
          const tone = getCardMeta(card.type).tone;
          return (
            <li key={card.id} className="min-w-0">
              <span className="mb-2 block text-xs font-bold text-ink tabular-nums">
                {i === 0 ? 'ใบที่ 1 (บนสุด)' : `ใบที่ ${i + 1}`}
              </span>
              <div
                className={cn(
                  'future-card',
                  tone !== 'neutral' && `tone-${tone}`
                )}
              >
                {render(card)}
              </div>
              {reorder && (
                <div className="mt-2 flex justify-center gap-2">
                  <button
                    type="button"
                    className="meow-btn inline-flex size-11 items-center justify-center bg-paper-3 text-ink"
                    disabled={busy || i === 0}
                    aria-label={`ย้ายใบที่ ${i + 1} ไปก่อน`}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowLeft className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="meow-btn inline-flex size-11 items-center justify-center bg-paper-3 text-ink"
                    disabled={busy || i === order.length - 1}
                    aria-label={`ย้ายใบที่ ${i + 1} ไปหลัง`}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="text-xs text-muted-foreground">
        {reorder
          ? 'ใช้ลูกศรสลับตำแหน่ง ซ้ายสุดคือไพ่ที่จะจั่วก่อน'
          : 'ดูจากซ้ายไปขวา ไพ่ยังอยู่ในลำดับเดิม'}
      </p>

      <button
        type="button"
        className="meow-btn mt-5 inline-flex min-h-12 min-w-48 items-center justify-center gap-2 bg-coral px-6 py-3 text-base font-bold text-ink"
        disabled={busy}
        onClick={() => onDone(order)}
      >
        <Check className="size-5" aria-hidden="true" />
        <span>{reorder ? 'ยืนยันลำดับใหม่' : 'ดูเสร็จแล้ว'}</span>
      </button>
    </dialog>
  );
}
