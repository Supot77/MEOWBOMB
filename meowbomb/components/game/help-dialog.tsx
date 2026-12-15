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
              กติกาและวิธีเล่น
            </DialogTitle>
          </div>
          <DialogDescription className="text-sm leading-relaxed text-ink-2">
            รอดเป็นตัวสุดท้าย · ไพ่ในมือเป็นความลับเฉพาะคุณ (65 ใบ · 2–5 คน)
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <div className="space-y-3 rounded-2xl border-2 border-ink bg-paper-2 p-4 text-sm leading-relaxed text-ink">
            <div>
              <b className="block text-sm font-extrabold text-ink">วิธีเล่นและเทิร์น</b>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs sm:text-sm">
                <li>
                  ระบบสุ่มผู้เล่นคนแรกอัตโนมัติ เมื่อถึงตาคุณ เลือกเล่นไพ่กี่ใบก็ได้ (หรือไม่เล่น) แล้วกด{' '}
                  <strong>จั่วไพ่</strong> เพื่อจบเทิร์น
                </li>
                <li>
                  <strong>วิธีเลือกไพ่:</strong> ลากซ้ายขวาหรือกดปุ่มลูกศรเพื่อดูไพ่ แตะ 1 ครั้งเพื่อเลือก และแตะซ้ำเพื่อเล่น (กด{' '}
                  <strong>จัดเรียงไพ่</strong> เพื่อสลับลำดับในมือได้)
                </li>
                <li>
                  <strong>เหมียวระเบิด (Meowbomb):</strong> หากจั่วเจอและมี{' '}
                  <strong>Defuse</strong> ระบบจะปลดชนวนให้อัตโนมัติ แล้วให้เลือกตำแหน่งใส่ระเบิดคืนแบบลับ (ตำแหน่ง{' '}
                  <code>0</code> คือใบบนสุดที่จะถูกจั่วคนแรก) หากไม่มีจะออกจากเกมทันที
                </li>
              </ul>
            </div>

            <div>
              <b className="block text-sm font-extrabold text-ink">
                ช่วงตอบโต้ Nope (15 วินาที)
              </b>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs sm:text-sm">
                <li>
                  ผู้เล่นที่ <strong>ถือไพ่ Nope และไม่ใช่เจ้าของตา</strong> สามารถกด{' '}
                  <strong>NOPE!</strong> เพื่อยกเลิกแอคชั่น หรือกด <strong>ผ่าน</strong> เพื่อให้เกมเดินเร็วขึ้นได้
                </li>
                <li>
                  <strong>เจ้าของตา</strong> จะกด <code>NOPE!</code> สวนกลับ (Yup) หรือกด{' '}
                  <code>ผ่าน</code> (เพื่อหยุดเวลาและจบช่วงตอบโต้ทันที) ได้เฉพาะตอนที่โดน{' '}
                  <code>NOPE!</code> ขัดจังหวะเท่านั้น
                </li>
                <li>
                  หากไม่มีผู้เล่นอื่นถือไพ่ Nope ระบบจะนับถอยหลังจนครบ 15 วินาทีเพื่อไม่เปิดเผยไพ่ในมือใคร
                </li>
              </ul>
            </div>

            <div>
              <b className="block text-sm font-extrabold text-ink">
                Attack และคอมโบ 2–3 ใบ
              </b>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs sm:text-sm">
                <li>
                  <strong>Attack และ Skip:</strong> Attack สะสมเทิร์นค้างให้เป้าหมายเล่นต่อได้ ส่วน Skip จบแค่ 1 เทิร์น
                </li>
                <li>
                  <strong>คอมโบไพ่แมว:</strong> กด <strong>เลือกคอมโบ</strong> เพื่อลงไพ่แมวที่ไม่มีแอคชั่นชื่อเดียวกัน{' '}
                  2 ใบ (ขโมยไพ่สุ่มจากเป้าหมายที่สับไพ่ให้) หรือ 3 ใบ (ขอไพ่ระบุชื่อ)
                </li>
                <li>
                  การ์ดแอคชั่นไม่สามารถใช้คอมโบขโมยไพ่ได้ ยกเว้น <strong>Attack + Targeted Attack</strong>{' '}
                  ที่รวมเป็นโจมตีล็อกเป้า 4 เทิร์น
                </li>
              </ul>
            </div>

            <div>
              <b className="block text-sm font-extrabold text-ink">
                โหมดผู้ชม (Spectator) & การแชร์ไพ่
              </b>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-xs sm:text-sm">
                <li>
                  ผู้ที่เข้าห้องหลังเกมเริ่มแล้ว หรือเมื่อที่นั่งเล่นครบ 5 คน จะเข้าชมในโหมด{' '}
                  <strong>Spectator</strong> อัตโนมัติ และสามารถกด <strong>เข้าร่วมเล่น</strong> ในล็อบบี้รอบถัดไปได้
                </li>
                <li>
                  ผู้เล่นที่ยังมีชีวิตสามารถกดเปิด/ปิดปุ่ม <strong>ให้ผู้ชมดูไพ่</strong>{' '}
                  เพื่อให้ผู้ชมและผู้เล่นที่ออกจากเกมแล้วเห็นไพ่ในมือของคุณได้
                </li>
              </ul>
            </div>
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
