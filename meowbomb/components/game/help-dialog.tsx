'use client';

import { BookOpen, ExternalLink } from 'lucide-react';
import { CARD_TYPES } from '../../lib/game';
import { getCardMeta } from '../../lib/card-catalog';
import { Badge } from '../ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { CardArt } from './card-art';
import { cn } from '../../lib/utils';

export default function HelpDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[88dvh] max-w-2xl flex-col overflow-hidden border-2 border-ink bg-paper p-0 text-ink shadow-(--shadow-lg) sm:max-w-3xl">
        <DialogHeader className="border-b-2 border-ink/15 px-6 pt-6 pb-4 text-left">
          <div className="inline-flex items-center gap-2 text-ink">
            <BookOpen className="size-5 text-coral" aria-hidden="true" />
            <DialogTitle className="text-2xl font-bold">
              รอดเป็นตัวสุดท้าย
            </DialogTitle>
          </div>
          <DialogDescription className="text-sm leading-relaxed text-ink-2">
            เล่นไพ่ได้หลายใบแล้วจั่วเพื่อจบตา ถ้าจั่วระเบิด ระบบใช้ Defuse
            ให้เมื่อมี แล้วคุณเลือกตำแหน่งใส่ระเบิดคืนแบบลับ ถ้าไม่มีคุณออกจากเกม
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <div className="rounded-2xl border-2 border-ink bg-paper-2 p-4 text-sm leading-relaxed text-ink">
            <ul className="space-y-1.5">
              <li>
                <strong>Attack และ Skip:</strong> Attack สะสมเทิร์นค้างได้ ส่วน
                Skip จบแค่หนึ่งเทิร์น
              </li>
              <li>
                <strong>หน้าต่าง Nope 15 วินาที:</strong>{' '}
                ทุกแอคชั่นเปิดโอกาสให้โต้ด้วย Nope 15 วินาที
                กดผ่านเพื่อให้เกมเดินเร็วขึ้นได้
              </li>
              <li>
                <strong>คอมโบไพ่แมวที่ไม่มีแอคชั่น:</strong> ลงไพ่แมวชื่อเดียวกัน
                2 ใบเพื่อขโมยสุ่ม หรือ 3 ใบเพื่อขอไพ่ระบุชื่อจากเพื่อน
                (การ์ดแอคชั่นใช้คอมโบขโมยไม่ได้ ยกเว้น Attack คู่ Targeted Attack)
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CARD_TYPES.map((type) => {
              const meta = getCardMeta(type);
              return (
                <div
                  key={type}
                  className="flex items-start gap-3 rounded-xl border-2 border-ink bg-paper-3 p-3"
                >
                  <CardArt type={type} className="size-16" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <b className="text-sm font-bold text-ink">{meta.thai}</b>
                      <Badge
                        variant="outline"
                        className={cn(
                          'border-ink text-[11px] font-semibold text-ink',
                          meta.tone === 'danger' && 'bg-coral-soft',
                          meta.tone === 'safe' && 'bg-mint',
                          meta.tone === 'future' && 'bg-lavender',
                          meta.tone === 'nope' && 'bg-amber',
                          meta.tone === 'neutral' && 'bg-paper-2'
                        )}
                      >
                        {meta.category}
                      </Badge>
                    </div>
                    <p className="font-display text-xs text-muted-foreground">
                      {meta.english}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-2">
                      {meta.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <DialogFooter className="flex-row flex-wrap items-center justify-between gap-3 border-t-2 border-ink/15 bg-paper px-6 py-4 sm:justify-between">
          <a
            href="https://www.explodingkittens.com/pages/rules-kittens"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink underline underline-offset-4 hover:text-accent-deep"
          >
            <span>คู่มือ Original Edition ปี 2025</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            className="meow-btn min-h-11 bg-mint px-5 py-2 text-sm font-bold text-ink"
            onClick={() => onOpenChange(false)}
          >
            เข้าใจแล้ว
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
