'use client';

import { useState } from 'react';
import { EyeOff } from 'lucide-react';
import type { Card } from '../../lib/game';
import CardHand from './card-hand';

export default function PairPicker({
  count,
  busy,
  onPick,
}: {
  count: number;
  busy: boolean;
  onPick: (position: number) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const cards: Card[] = Array.from({ length: count }, (_, i) => ({
    id: `slot-${i}`,
    type: 'bomb',
  }));

  return (
    <section className="my-5 rounded-2xl border-2 border-ink bg-paper-2 px-3 py-5 text-center shadow-(--shadow-card)">
      <div className="inline-flex items-center gap-2 text-base font-bold text-ink">
        <EyeOff className="size-5" aria-hidden="true" />
        <h3>เลือกไพ่คว่ำหนึ่งใบจากเพื่อน</h3>
      </div>
      <p className="mt-1 text-xs text-ink-2">
        แตะเพื่อยกไพ่ แล้วแตะใบเดิมอีกครั้งเพื่อยืนยัน
      </p>
      <CardHand
        cards={cards}
        mine
        phase="pair_pick"
        favor={false}
        facedown
        selected={selected}
        onSelect={setSelected}
        onConfirm={(c) => onPick(cards.findIndex((x) => x.id === c.id))}
        render={() => (
          <>
            <span className="card-art pair-back" aria-hidden="true" />
            <b className="text-base">ไพ่ของเพื่อน</b>
            <span className="text-xs text-ink-2">ไม่เปิดเผยจนเลือกสำเร็จ</span>
          </>
        )}
        busy={busy}
        arrivals={[]}
      />
    </section>
  );
}
