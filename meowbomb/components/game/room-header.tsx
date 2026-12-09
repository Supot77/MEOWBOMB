'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Check, Copy, DoorClosed, Eye, Users } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../ui/alert-dialog';

export default function RoomHeader({
  code,
  playerCount,
  spectatorCount = 0,
  isHost,
  busy,
  compact = false,
  actions,
  onCloseRoom,
}: {
  code: string;
  playerCount: number;
  spectatorCount?: number;
  isHost: boolean;
  busy: boolean;
  compact?: boolean;
  actions?: ReactNode;
  onCloseRoom: () => void;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  async function handleCopy() {
    const link = `${location.origin}/?room=${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.prompt('คัดลอกลิงก์ชวนเพื่อน', link);
    }
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink/20',
        compact ? 'py-2.5 sm:py-3' : 'py-5'
      )}
    >
      <div>
        {!compact && (
          <span className="block text-xs font-semibold text-ink-2">
            รหัสห้องชวนเพื่อน
          </span>
        )}
        <div className={cn('flex flex-wrap items-center gap-2.5', !compact && 'mt-1 gap-3')}>
          <h2
            className={cn(
              'font-display font-extrabold tracking-tight text-ink tabular-nums',
              compact ? 'text-xl sm:text-2xl' : 'text-3xl'
            )}
          >
            {code}
          </h2>
          <button
            type="button"
            data-state={copied ? 'copied' : 'idle'}
            onClick={handleCopy}
            className="meow-btn inline-flex min-h-9 items-center gap-1.5 bg-paper-3 px-3 py-1 text-xs font-semibold text-ink"
          >
            {copied ? (
              <Check className="size-3.5 text-mint-deep" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            <span>{copied ? 'คัดลอกลิงก์แล้ว' : 'คัดลอกลิงก์'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border-2 border-ink bg-paper-2 px-3 py-1 text-xs font-bold text-ink tabular-nums sm:text-sm">
          <Users className="size-3.5 sm:size-4" aria-hidden="true" />
          <span>{playerCount}/5 คน</span>
        </span>

        {spectatorCount > 0 && (
          <span className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border-2 border-ink bg-lavender px-2.5 py-1 text-xs font-bold text-ink tabular-nums sm:text-sm">
            <Eye className="size-3.5 sm:size-4" aria-hidden="true" />
            <span>ผู้ชม {spectatorCount}</span>
          </span>
        )}

        {actions}

        {isHost && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button
                type="button"
                disabled={busy}
                className="meow-btn inline-flex min-h-10 items-center gap-1.5 bg-paper-3 px-3.5 py-1.5 text-xs font-semibold text-danger"
              >
                <DoorClosed className="size-4" aria-hidden="true" />
                <span>ปิดห้อง</span>
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent className="border-2 border-ink bg-paper text-ink shadow-(--shadow-lg)">
              <AlertDialogHeader>
                <AlertDialogTitle>ปิดห้องนี้สำหรับทุกคน?</AlertDialogTitle>
                <AlertDialogDescription className="text-ink-2">
                  เกมที่กำลังเล่นอยู่จะจบลงทันที
                  และผู้เล่นทุกคนจะต้องสร้างหรือเข้าห้องใหม่
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className="meow-btn border-2 border-ink bg-paper-3 text-ink hover:bg-paper-2">
                  ยกเลิก
                </AlertDialogCancel>
                <AlertDialogAction
                  className="meow-btn border-2 border-ink bg-coral font-bold text-ink hover:bg-coral-soft"
                  onClick={onCloseRoom}
                >
                  ยืนยันปิดห้อง
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>
    </div>
  );
}
