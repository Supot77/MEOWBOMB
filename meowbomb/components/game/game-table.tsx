'use client';

import { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Crosshair,
  Crown,
  Dices,
  Eye,
  EyeOff,
  Flag,
  History,
  Layers,
  LogOut,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  Skull,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { CARD_TYPES, NOPE_WINDOW_MS, type Card, type CardType } from '../../lib/game';
import { computeBoardRing, nextShortestAngle, type RingPlayer } from '../../lib/board-ring';
import { getCardMeta } from '../../lib/card-catalog';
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
} from '../ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '../ui/sheet';
import { CardArt, CardFace, PlayerAvatar } from './card-art';
import CardHand from './card-hand';
import FutureViewer from './future-viewer';
import GameCues from './game-cues';
import PairPicker from './pair-picker';
import RoomHeader from './room-header';
import type { GameActionInput, PendingAction, RoomState } from './types';

function getActionLabel(type: string): string {
  if (type === 'pair') return 'คอมโบ 2 ใบ';
  if (type === 'triple') return 'คอมโบ 3 ใบ';
  if (type === 'insert') return 'ใส่ระเบิดคืนกอง';
  return getCardMeta(type).thai;
}

function MiniCardFan({ count }: { count: number }) {
  const shown = Math.min(5, Math.max(0, count));
  if (shown === 0) {
    return <span className="text-[11px] font-bold text-ink-2">หมดมือ (0 ใบ)</span>;
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="inline-flex items-center -space-x-2" aria-hidden="true">
        {Array.from({ length: shown }, (_, i) => {
          const rot = (i - (shown - 1) / 2) * 8;
          return (
            <span
              key={i}
              className="inline-block h-5 w-3.5 rounded-[3px] border border-ink bg-amber shadow-[1px_1px_0_var(--color-ink)]"
              style={{ transform: `rotate(${rot}deg)` }}
            />
          );
        })}
      </span>
      <span className="text-xs font-bold text-ink-2 tabular-nums">{count} ใบ</span>
    </span>
  );
}

function SeatPod({
  player,
  connected,
  isHost,
  isCurrent,
  isNext,
  isTarget,
  turnsOwed,
  compact = false,
}: {
  player: RingPlayer;
  connected: boolean;
  isHost: boolean;
  isCurrent: boolean;
  isNext: boolean;
  isTarget: boolean;
  turnsOwed: number;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'seat-pod rounded-2xl border-2 border-ink p-2.5 shadow-(--shadow-sm)',
        compact ? 'w-full' : 'w-40 lg:w-44',
        !player.alive
          ? 'bg-paper-2 opacity-65'
          : isCurrent
            ? 'seat-pod-active border-mint-deep bg-mint'
            : isTarget
              ? 'seat-pod-target border-danger bg-coral-soft'
              : 'bg-paper-3'
      )}
    >
      <div className="flex items-center gap-2">
        <div className="relative shrink-0">
          <PlayerAvatar avatar={player.avatar} size="sm" />
          {isCurrent && player.alive && (
            <span
              aria-hidden="true"
              className="turn-dot-ping absolute -top-1 -right-1 size-3 rounded-full border border-ink bg-mint-deep"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <b className="truncate text-xs font-extrabold text-ink sm:text-sm">
              {player.name}
            </b>
            {isHost && (
              <Crown
                className="size-3 shrink-0 text-ink-2"
                aria-label="เจ้าของห้อง"
              />
            )}
            {!connected && (
              <WifiOff
                className="size-3 shrink-0 text-danger"
                aria-label="หลุดการเชื่อมต่อ"
              />
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-1">
            {player.alive ? (
              <MiniCardFan count={player.handCount} />
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-danger">
                <Skull className="size-3" aria-hidden="true" />
                <span>ระเบิดแล้ว</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {(isCurrent || isNext || isTarget) && player.alive && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {isCurrent && (
            <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-paper-3 px-2 py-0.5 text-[11px] font-extrabold text-ink tabular-nums">
              <span>กำลังเล่น</span>
              {turnsOwed > 1 && (
                <span className="rounded-full bg-coral px-1.5 text-[10px] font-extrabold text-ink">
                  ×{turnsOwed}
                </span>
              )}
            </span>
          )}
          {!isCurrent && isNext && (
            <span className="rounded-full border border-ink/50 bg-amber px-2 py-0.5 text-[11px] font-bold text-ink">
              ถัดไป
            </span>
          )}
          {isTarget && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-ink bg-danger px-2 py-0.5 text-[11px] font-bold text-paper-3">
              <Crosshair className="size-3" aria-hidden="true" />
              <span>เป้า</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function ResponseBar({
  pending,
  currentPlayerId,
  me,
  alive,
  isSpectator = false,
  nopeCards,
  busy,
  onAction,
}: {
  pending: PendingAction;
  currentPlayerId: string;
  me: string;
  alive: boolean;
  isSpectator?: boolean;
  nopeCards: Card[];
  busy: boolean;
  onAction: (input: GameActionInput) => void;
}) {
  const [now, setNow] = useState(() => pending.deadline - NOPE_WINDOW_MS);

  useEffect(() => {
    const sync = () => setNow(Date.now());
    const immediate = setTimeout(sync, 0);
    const interval = setInterval(sync, 100);
    return () => {
      clearTimeout(immediate);
      clearInterval(interval);
    };
  }, [pending.deadline]);

  const remainingMs = Math.max(0, pending.deadline - now);
  const fraction = Math.max(0, Math.min(1, remainingMs / NOPE_WINDOW_MS));
  const secondsLeft = Math.max(0, Math.ceil(remainingMs / 1000));
  const cancelled = pending.nopes % 2 === 1;
  const passed = pending.passes.includes(me);
  const nopeCard = nopeCards[0];
  const isTurnOwner = me === currentPlayerId || me === pending.actorId;
  const blockedTurnOwner = isTurnOwner && !cancelled;
  const hasNope = nopeCards.length > 0;
  const canRespond = alive && hasNope && !blockedTurnOwner;

  return (
    <section
      className="rounded-2xl border-2 border-ink bg-amber p-3.5 shadow-(--shadow-card) sm:p-4"
      aria-label="ช่วงตอบโต้ Nope"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-sm font-bold text-ink sm:text-base">
              {getActionLabel(pending.type)}
            </b>
            <span
              className={cn(
                'rounded-full border border-ink px-2.5 py-0.5 text-xs font-bold',
                cancelled ? 'bg-mint text-ink' : 'bg-paper-3 text-ink'
              )}
            >
              {cancelled ? 'กำลังถูกยกเลิก' : 'รอมีผล'}
            </span>
            <span className="text-xs font-semibold text-ink-2 tabular-nums">
              เหลือ {secondsLeft} วิ
            </span>
          </div>
          {!isSpectator && (blockedTurnOwner || !hasNope || (isTurnOwner && cancelled)) && (
            <p className="text-xs font-semibold text-ink-2">
              {!alive
                ? 'คุณออกจากเกมแล้ว'
                : blockedTurnOwner
                  ? 'รอเพื่อนตอบโต้'
                  : !hasNope
                    ? 'ไม่มีไพ่ Nope'
                    : 'โดน Nope!'}
            </p>
          )}
          <div
            className="h-2.5 w-full overflow-hidden rounded-full border border-ink bg-paper"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={NOPE_WINDOW_MS / 1000}
            aria-valuenow={secondsLeft}
            aria-label="เวลาที่เหลือสำหรับ Nope"
          >
            <div
              className={cn(
                'h-full w-full origin-left transition-transform duration-100 ease-linear',
                cancelled ? 'bg-mint-deep' : 'bg-danger'
              )}
              style={{ transform: `scaleX(${fraction})` }}
            />
          </div>
        </div>

        {isSpectator ? (
          <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-ink bg-paper-3 px-3.5 py-2 text-xs font-bold text-ink">
            <Eye className="size-4" aria-hidden="true" />
            <span>ผู้ชม</span>
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || passed || !canRespond}
              title={
                blockedTurnOwner
                  ? 'เจ้าของตาไม่สามารถกดผ่านได้ในกรณีปกติ'
                  : !hasNope
                    ? 'กดผ่านได้เฉพาะผู้เล่นที่มีไพ่ Nope'
                    : undefined
              }
              onClick={() => onAction({ type: 'pass' })}
              className="meow-btn inline-flex min-h-10 items-center gap-1.5 bg-paper-3 px-4 py-2 text-sm font-bold text-ink"
            >
              {passed && <Check className="size-4 text-mint-deep" aria-hidden="true" />}
              <span>{passed ? 'ผ่านแล้ว' : 'ผ่าน'}</span>
            </button>

            <button
              type="button"
              disabled={busy || !nopeCard || !canRespond}
              title={
                blockedTurnOwner
                  ? 'เจ้าของตาใช้ Nope ได้เฉพาะตอนโดน Nope ขัดจังหวะ'
                  : !hasNope
                    ? 'ไม่มีไพ่ Nope'
                    : undefined
              }
              onClick={() => onAction({ type: 'nope', cardId: nopeCard?.id })}
              className="meow-btn inline-flex min-h-10 items-center gap-2 bg-ink px-5 py-2 text-sm font-extrabold text-paper"
            >
              <Ban className="size-4 text-coral" aria-hidden="true" />
              <span>NOPE!</span>
              {nopeCards.length > 0 && (
                <span className="rounded-full bg-coral px-2 py-0.5 text-xs text-ink tabular-nums">
                  {nopeCards.length}
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function InsertPrompt({
  deckCount,
  position,
  onPositionChange,
  busy,
  onInsert,
}: {
  deckCount: number;
  position: number;
  onPositionChange: (pos: number) => void;
  busy: boolean;
  onInsert: (pos: number) => void;
}) {
  const safePos = Math.max(0, Math.min(position, deckCount));
  const middle = Math.floor(deckCount / 2);

  return (
    <section
      className="space-y-3 rounded-2xl border-2 border-ink bg-mint p-4 shadow-(--shadow-card)"
      aria-label="ใส่ระเบิดคืนกอง"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b className="text-base font-bold text-ink">
          ปลดชนวนแล้ว เลือกตำแหน่งใส่ระเบิดคืน
        </b>
        <span className="rounded-xl border-2 border-ink bg-paper-3 px-3 py-1 font-display text-sm font-bold text-ink tabular-nums">
          ตำแหน่ง {safePos} / {deckCount}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onPositionChange(0)}
          className={cn(
            'meow-btn min-h-10 px-3 py-1.5 text-xs font-bold text-ink',
            safePos === 0 ? 'bg-amber' : 'bg-paper-3'
          )}
        >
          บนสุด (0)
        </button>
        <button
          type="button"
          onClick={() => onPositionChange(middle)}
          className={cn(
            'meow-btn min-h-10 px-3 py-1.5 text-xs font-bold text-ink tabular-nums',
            safePos === middle && middle !== 0 ? 'bg-amber' : 'bg-paper-3'
          )}
        >
          กลางกอง ({middle})
        </button>
        <button
          type="button"
          onClick={() => onPositionChange(deckCount)}
          className={cn(
            'meow-btn min-h-10 px-3 py-1.5 text-xs font-bold text-ink tabular-nums',
            safePos === deckCount && deckCount !== 0 ? 'bg-amber' : 'bg-paper-3'
          )}
        >
          ล่างสุด ({deckCount})
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={safePos <= 0}
          aria-label="ขยับขึ้นบนกอง"
          onClick={() => onPositionChange(Math.max(0, safePos - 1))}
          className="meow-btn inline-flex size-10 items-center justify-center bg-paper-3 text-ink"
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>

        <input
          type="range"
          min={0}
          max={deckCount}
          value={safePos}
          aria-label="แถบเลือกตำแหน่งใส่ระเบิด"
          onChange={(e) => onPositionChange(Number(e.target.value))}
          className="h-3 flex-1 cursor-pointer accent-ink"
        />

        <button
          type="button"
          disabled={safePos >= deckCount}
          aria-label="ขยับลงล่างกอง"
          onClick={() => onPositionChange(Math.min(deckCount, safePos + 1))}
          className="meow-btn inline-flex size-10 items-center justify-center bg-paper-3 text-ink"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onInsert(safePos)}
          className="meow-btn min-h-10 bg-coral px-5 py-2 text-sm font-bold text-ink"
        >
          ใส่คืนแบบลับ
        </button>
      </div>
    </section>
  );
}

export default function GameTable({
  room,
  selected,
  onSelect,
  target,
  onTargetChange,
  request,
  onRequestChange,
  position,
  onPositionChange,
  arrivals,
  motion,
  shuffleTick = 0,
  deckShuffleTick = 0,
  busy,
  onAction,
  onReplay,
  onAbandon,
  onLeave,
  onCloseRoom,
  onError,
}: {
  room: RoomState;
  selected: string[];
  onSelect: (ids: string[]) => void;
  target: string;
  onTargetChange: (id: string) => void;
  request: CardType;
  onRequestChange: (cardType: CardType) => void;
  position: number;
  onPositionChange: (pos: number) => void;
  arrivals: string[];
  motion: 'draw' | 'play' | 'shuffle' | 'deck_shuffle' | null;
  shuffleTick?: number;
  deckShuffleTick?: number;
  busy: boolean;
  onAction: (input: GameActionInput) => void;
  onReplay: () => void;
  onAbandon: () => void;
  onLeave: () => void;
  onCloseRoom: () => void;
  onError: (msg: string) => void;
}) {
  const g = room.game!;
  const me = room.playerId;
  const mine = g.currentPlayerId === me;
  const mePlayer = g.players.find((p) => p.id === me);
  const spectators = room.spectators ?? [];
  const meSpectator = spectators.find((s) => s.id === me);
  const isSpectator = Boolean(room.isSpectator || (!mePlayer && meSpectator));

  const [logOpen, setLogOpen] = useState(false);
  const [seenLogCount, setSeenLogCount] = useState(g.log.length);
  const [abandonOpen, setAbandonOpen] = useState(false);
  if (logOpen && seenLogCount !== g.log.length) {
    setSeenLogCount(g.log.length);
  }
  const hasUnreadLog = !logOpen && g.log.length > seenLogCount;

  const chosen = g.hand.filter((c) => selected.includes(c.id));
  const needsTarget =
    chosen.length > 1 ||
    ['favor', 'targeted_attack'].includes(chosen[0]?.type ?? '');

  const livingTargets = g.players.filter((p) => p.id !== me && p.alive);
  const validTarget = livingTargets.some((p) => p.id === target) ? target : '';
  const effectiveTarget =
    validTarget || (livingTargets.length === 1 ? livingTargets[0].id : '');

  const [combo, setCombo] = useState(false);
  const activeTurn = mine && g.phase === 'turn';
  const [prevActiveTurn, setPrevActiveTurn] = useState(activeTurn);
  if (prevActiveTurn !== activeTurn) {
    setPrevActiveTurn(activeTurn);
    if (combo) setCombo(false);
  }

  const lostStorageKey = `meowbomb-lost-dismissed:${room.code}:${me}`;
  const [dismissedLostId, setDismissedLostId] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    try {
      return sessionStorage.getItem(lostStorageKey) ?? '';
    } catch {
      return '';
    }
  });
  const [prevLostStorageKey, setPrevLostStorageKey] = useState(lostStorageKey);
  if (prevLostStorageKey !== lostStorageKey) {
    setPrevLostStorageKey(lostStorageKey);
    let saved = '';
    if (typeof window !== 'undefined') {
      try {
        saved = sessionStorage.getItem(lostStorageKey) ?? '';
      } catch {
        // Ignore storage errors.
      }
    }
    setDismissedLostId(saved);
  }
  const dismissLostCard = (id: string) => {
    setDismissedLostId(id);
    try {
      sessionStorage.setItem(lostStorageKey, id);
    } catch {
      // Ignore storage errors.
    }
  };
  const showLostCard =
    !isSpectator &&
    g.phase !== 'finished' &&
    Boolean(g.lostCard) &&
    g.lostCard?.id !== dismissedLostId;

  const singleCard = chosen.length === 1 ? chosen[0] : null;
  const singleBlocked =
    singleCard !== null &&
    (['bomb', 'defuse', 'nope'].includes(singleCard.type) ||
      singleCard.type.startsWith('cat'));
  const hasComboPartner =
    singleCard !== null &&
    g.hand.some(
      (c) =>
        c.id !== singleCard.id &&
        ((singleCard.type.startsWith('cat') && c.type === singleCard.type) ||
          (singleCard.type === 'attack' && c.type === 'targeted_attack') ||
          (singleCard.type === 'targeted_attack' && c.type === 'attack'))
    );
  const isTargetedCombo =
    chosen.length === 2 &&
    chosen.some((c) => c.type === 'attack') &&
    chosen.some((c) => c.type === 'targeted_attack');
  const isSameCombo =
    chosen.length >= 2 &&
    chosen.length <= 3 &&
    chosen[0].type.startsWith('cat') &&
    chosen.every((c) => c.type === chosen[0].type);
  const invalidCombo = chosen.length > 1 && !isTargetedCombo && !isSameCombo;
  const canPlaySelection =
    !busy &&
    mine &&
    g.phase === 'turn' &&
    chosen.length > 0 &&
    !singleBlocked &&
    !invalidCombo &&
    (!needsTarget || Boolean(effectiveTarget));

  const lastDiscard = g.discard.at(-1);
  const winner = g.players.find((p) => p.id === g.winnerId);
  const currentPlayer = g.players.find((p) => p.id === g.currentPlayerId);
  const actorName =
    g.players.find((p) => p.id === g.pending?.actorId)?.name ?? '';
  const targetName =
    g.players.find((p) => p.id === g.pending?.targetId)?.name ?? '';

  const ring = computeBoardRing(g.players, me, g.currentPlayerId, isSpectator);
  const [prevTargetAngle, setPrevTargetAngle] = useState(ring.activeAngleDeg);
  const [pointerAngle, setPointerAngle] = useState(ring.activeAngleDeg);
  if (prevTargetAngle !== ring.activeAngleDeg) {
    setPrevTargetAngle(ring.activeAngleDeg);
    setPointerAngle((prev) => nextShortestAngle(prev, ring.activeAngleDeg));
  }

  const myQueuePos = ring.turnQueue.findIndex((q) => q.id === me);
  const myIsTarget = g.pending?.targetId === me;
  const myMultiTurn =
    !isSpectator && mine && g.phase !== 'finished' && g.turnsOwed > 1;
  const isOpeningTurn =
    g.phase === 'turn' && g.log.length === 1 && g.discard.length === 0;
  const latestLog = g.log.at(-1);

  return (
    <section className={cn('pb-8', motion ? `motion-${motion}` : 'motion-idle')}>
      <RoomHeader
        code={room.code}
        playerCount={room.players.length}
        spectatorCount={spectators.length}
        isHost={room.host === me}
        busy={busy}
        compact
        actions={
          <button
            type="button"
            onClick={() => {
              setLogOpen(true);
              setSeenLogCount(g.log.length);
            }}
            className="meow-btn relative inline-flex min-h-9 items-center gap-1.5 bg-amber px-3 py-1 text-xs font-bold text-ink"
          >
            <History className="size-3.5" aria-hidden="true" />
            <span>บันทึกเหตุการณ์</span>
            <span className="rounded-full bg-paper-3 px-1.5 py-0.5 text-[11px] tabular-nums">
              {g.log.length}
            </span>
            {hasUnreadLog && (
              <span
                aria-label="มีเหตุการณ์ใหม่"
                className="turn-dot-ping absolute -top-1 -right-1 size-2.5 rounded-full border border-ink bg-danger"
              />
            )}
          </button>
        }
        onCloseRoom={onCloseRoom}
      />

      {/* Keep turn-pop, defuse cue, and BOOM explosion overlays active */}
      <GameCues game={g} me={me} isOpeningTurn={isOpeningTurn} hideStrip />

      {/* Slide-over Option A Drawer: turn queue, spectators, event log, and abandon vote */}
      <Sheet open={logOpen} onOpenChange={setLogOpen}>
        <SheetContent
          side="right"
          className="flex flex-col gap-0 border-l-2 border-ink bg-paper p-0 text-ink sm:max-w-sm"
        >
          <SheetHeader className="border-b-2 border-ink/15 bg-paper-2 px-5 py-4">
            <SheetTitle className="flex items-center gap-2 text-lg font-extrabold text-ink">
              <History className="size-5" aria-hidden="true" />
              <span>ข้อมูลวง & บันทึกเหตุการณ์</span>
            </SheetTitle>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {g.phase !== 'finished' && ring.turnQueue.length > 0 && (
              <nav
                aria-label="ลำดับการเล่น"
                className="rounded-2xl border-2 border-ink/30 bg-paper-3 p-3.5"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-ink">ลำดับการเล่น</span>
                  <span className="rounded-full bg-paper-2 px-2 py-0.5 text-xs font-semibold text-ink-2 tabular-nums">
                    {ring.turnQueue.length} คน
                  </span>
                </div>
                <ol className="space-y-1.5 text-xs">
                  {ring.turnQueue.map((p, idx) => (
                    <li
                      key={p.id}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl border px-3 py-2 font-semibold tabular-nums',
                        idx === 0
                          ? 'border-mint-deep bg-mint font-bold text-ink'
                          : idx === 1
                            ? 'border-ink/40 bg-amber-soft text-ink'
                            : 'border-ink/20 bg-paper text-ink-2'
                      )}
                    >
                      <span className="truncate">
                        {idx + 1}. {p.name}
                        {p.id === me ? ' (คุณ)' : ''}
                      </span>
                      <span className="shrink-0 text-[11px] font-bold">
                        {idx === 0
                          ? 'กำลังเล่น'
                          : idx === 1
                            ? 'ถัดไป'
                            : `${p.handCount} ใบ`}
                      </span>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            {spectators.length > 0 && (
              <section
                aria-label="ผู้ชมในห้อง"
                className="rounded-2xl border-2 border-ink/30 bg-paper-3 p-3.5"
              >
                <div className="mb-2.5 flex items-center justify-between gap-2 font-bold text-ink">
                  <span className="inline-flex items-center gap-2 text-sm">
                    <Eye className="size-4 text-ink-2" aria-hidden="true" />
                    <span>ผู้ชมในห้อง</span>
                  </span>
                  <span className="rounded-full bg-lavender px-2 py-0.5 text-xs font-semibold text-ink tabular-nums">
                    {spectators.length} คน
                  </span>
                </div>
                <ul className="flex flex-wrap gap-1.5">
                  {spectators.map((s) => (
                    <li
                      key={s.id}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-xl border border-ink/30 bg-paper-2 px-2.5 py-1 text-xs font-semibold text-ink',
                        !s.connected && 'opacity-60'
                      )}
                    >
                      <PlayerAvatar avatar={s.avatar} size="sm" className="size-5" />
                      <span className="max-w-32 truncate">
                        {s.name}
                        {s.id === me ? ' (คุณ)' : ''}
                      </span>
                      {!s.connected && (
                        <WifiOff
                          className="size-3 text-danger"
                          aria-label="หลุดการเชื่อมต่อ"
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section
              aria-label="บันทึกเหตุการณ์"
              className="rounded-2xl border-2 border-ink/30 bg-paper-3 p-3.5 text-sm"
            >
              <div className="flex items-center justify-between gap-2 font-bold text-ink">
                <span>ประวัติทั้งหมด</span>
                <span className="rounded-full bg-paper-2 px-2 py-0.5 text-xs font-semibold text-ink-2 tabular-nums">
                  {g.log.length}
                </span>
              </div>
              <ul className="mt-2.5 space-y-1.5 border-t border-ink/15 pt-2.5 text-xs leading-relaxed text-ink-2">
                {g.log.map((line, i) => (
                  <li
                    key={i}
                    className={cn(i === g.log.length - 1 && 'font-bold text-ink')}
                  >
                    {line}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {g.phase !== 'finished' && !isSpectator && (
            <div className="border-t-2 border-ink/15 bg-paper-2 p-4">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setLogOpen(false);
                  setAbandonOpen(true);
                }}
                className="meow-btn inline-flex min-h-10 w-full items-center justify-center gap-2 bg-paper-3 px-4 py-2 text-xs font-bold text-ink"
              >
                <Flag className="size-4 text-danger" aria-hidden="true" />
                <span className="tabular-nums">
                  โหวตยุติรอบนี้ ({room.votes.length})
                </span>
              </button>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={abandonOpen} onOpenChange={setAbandonOpen}>
        <AlertDialogContent className="border-2 border-ink bg-paper text-ink shadow-(--shadow-lg)">
          <AlertDialogHeader>
            <AlertDialogTitle>โหวตยุติรอบนี้?</AlertDialogTitle>
            <AlertDialogDescription className="text-ink-2">
              ต้องมีผู้เล่นอย่างน้อย 2 คน
              และผู้เล่นที่ออนไลน์ทุกคนกดเห็นด้วยจึงจะยุติรอบและกลับไปที่ล็อบบี้
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="meow-btn border-2 border-ink bg-paper-3 text-ink hover:bg-paper-2">
              เล่นต่อ
            </AlertDialogCancel>
            <AlertDialogAction
              className="meow-btn border-2 border-ink bg-coral font-bold text-ink hover:bg-coral-soft"
              onClick={onAbandon}
            >
              โหวตยุติรอบ
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Main Single-Viewport Full Arena */}
      <div className="mx-auto mt-3 max-w-5xl space-y-3">
        {isSpectator && (
          <section
            aria-label="สถานะโหมดผู้ชม"
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-ink bg-lavender px-4 py-2 shadow-(--shadow-sm)"
          >
            <div className="flex items-center gap-2 text-sm font-extrabold text-ink">
              <Eye className="size-4" aria-hidden="true" />
              <span>กำลังชมเกม (Spectator)</span>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={onLeave}
              className="meow-btn inline-flex min-h-9 items-center gap-1.5 bg-paper-3 px-3 py-1.5 text-xs font-bold text-ink"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
              <span>ออกจากห้อง</span>
            </button>
          </section>
        )}

        {myMultiTurn && (
          <div
            role="status"
            aria-live="polite"
            aria-label={`ต้องเล่นอีก ${g.turnsOwed} เทิร์น`}
            className="multi-turn-bar sticky top-2 z-30 flex items-center justify-between gap-2 rounded-2xl border-2 border-ink bg-coral-soft px-3 py-2 shadow-(--shadow-card) sm:px-4 sm:py-2.5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-danger text-paper-3">
                <Zap className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <b className="block text-sm leading-tight font-extrabold text-ink">
                  ต้องเล่นอีก{' '}
                  <span className="tabular-nums">{g.turnsOwed}</span> เทิร์น
                </b>
                <span className="block truncate text-[11px] leading-tight font-semibold text-ink-2">
                  จั่ว · Skip · Attack เพื่อลดตา
                </span>
              </div>
            </div>

            <div
              className="flex shrink-0 items-center gap-1.5"
              aria-hidden="true"
            >
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(g.turnsOwed, 6) }, (_, idx) => (
                  <span
                    key={idx}
                    className={cn(
                      'size-2.5 rounded-full border-2 border-ink bg-danger sm:size-3',
                      idx >= 4 && 'hidden sm:inline-block'
                    )}
                  />
                ))}
              </div>
              <span
                key={g.turnsOwed}
                className="multi-turn-count rounded-full border-2 border-ink bg-amber px-2 py-0.5 text-xs font-extrabold text-ink tabular-nums"
              >
                ×{g.turnsOwed}
              </span>
            </div>
          </div>
        )}

        {/* Active Turn Pill + Latest Event Ticker */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {g.phase !== 'finished' && (
            <div
              role="status"
              aria-live="polite"
              className={cn(
                'inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-2 border-ink px-3.5 py-1 text-xs font-extrabold shadow-(--shadow-sm) tabular-nums',
                mine ? 'bg-mint text-ink' : 'bg-paper-3 text-ink'
              )}
            >
              {isOpeningTurn && (
                <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-amber px-2 py-0.5 text-[11px]">
                  <Dices className="size-3" aria-hidden="true" />
                  <span>สุ่มเริ่ม</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={cn(
                    'turn-dot-ping size-2 rounded-full',
                    mine ? 'bg-mint-deep' : 'bg-coral'
                  )}
                />
                <span>
                  {mine ? 'ถึงตาคุณแล้ว' : `ตาของ ${currentPlayer?.name ?? ''}`}
                </span>
              </span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                  myMultiTurn
                    ? 'border border-ink bg-coral font-extrabold text-ink'
                    : 'bg-paper-2 text-ink-2'
                )}
              >
                เหลือ {g.turnsOwed} เทิร์น
              </span>
            </div>
          )}

          {latestLog && (
            <button
              type="button"
              onClick={() => {
                setLogOpen(true);
                setSeenLogCount(g.log.length);
              }}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-ink/30 bg-paper-3 px-3 py-1 text-xs font-medium text-ink-2 hover:border-ink hover:text-ink"
            >
              <History className="size-3.5 shrink-0 text-ink-2" aria-hidden="true" />
              <span className="max-w-72 truncate sm:max-w-sm">ล่าสุด: {latestLog}</span>
            </button>
          )}
        </div>

        {/* Mobile Opponent Strip (< md): avoids crowding 360px horizontally */}
        <section
          aria-label={isSpectator ? 'ผู้เล่นรอบวง' : 'เพื่อนร่วมวง'}
          className="grid grid-cols-2 gap-2 md:hidden"
        >
          {ring.seats.map((slot) => {
            const connected =
              room.players.find((q) => q.id === slot.player.id)?.connected ?? false;
            const isCurrent =
              slot.player.id === g.currentPlayerId && g.phase !== 'finished';
            const isNext = slot.queueIndex === 1 && g.phase !== 'finished';
            const isTarget = g.pending?.targetId === slot.player.id;
            return (
              <div
                key={slot.player.id}
                className={cn(ring.seats.length === 1 && 'col-span-2 mx-auto w-full max-w-xs')}
              >
                <SeatPod
                  player={slot.player}
                  connected={connected}
                  isHost={slot.player.id === room.host}
                  isCurrent={isCurrent}
                  isNext={isNext}
                  isTarget={isTarget}
                  turnsOwed={isCurrent ? g.turnsOwed : 1}
                  compact
                />
              </div>
            );
          })}
        </section>

        {/* UNO-Style Circular Tabletop Arena */}
        <div
          className={cn(
            'relative mx-auto w-full',
            'md:px-24 md:pt-20 lg:px-28',
            isSpectator ? 'md:pb-14' : 'md:pb-2'
          )}
        >
          <div className="uno-oval-felt relative mx-auto flex min-h-[184px] w-full max-w-[660px] flex-col items-center justify-center px-4 py-4 md:h-[232px] lg:h-[246px]">
            {/* Clockwise animated dashed turn track */}
            <svg
              viewBox="0 0 600 260"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
              aria-hidden="true"
            >
              <ellipse
                cx="300"
                cy="130"
                rx="258"
                ry="104"
                fill="none"
                stroke="var(--color-ink)"
                strokeWidth="2.5"
                className={cn(g.phase !== 'finished' && 'turn-ring-dash')}
              />
              {/* Clockwise directional chevrons */}
              <polygon points="306,22 293,26 297,32" fill="var(--color-ink)" />
              <polygon points="562,136 552,125 559,122" fill="var(--color-ink)" />
              <polygon points="294,238 307,234 303,228" fill="var(--color-ink)" />
              <polygon points="38,124 48,135 41,138" fill="var(--color-ink)" />
            </svg>

            {/* Rotating Active-Turn Beacon Arm orbiting between piles & seat pods */}
            {g.phase !== 'finished' && (
              <div
                aria-hidden="true"
                className="turn-beacon-arm pointer-events-none absolute inset-0 z-10 hidden items-center justify-center md:flex"
                style={{ transform: `rotate(${pointerAngle}deg)` }}
              >
                <div className="relative h-[168px] w-1">
                  <span
                    className={cn(
                      'absolute -top-2.5 left-1/2 flex size-6 -translate-x-1/2 items-center justify-center rounded-full border-2 border-ink shadow-(--shadow-sm)',
                      mine ? 'bg-mint' : 'bg-amber'
                    )}
                  >
                    <svg viewBox="0 0 12 12" className="size-3 fill-ink">
                      <polygon points="6,1 11,10 6,8 1,10" />
                    </svg>
                  </span>
                </div>
              </div>
            )}

            {/* Center Tabletop Content */}
            {g.phase === 'finished' ? (
              <div className="relative z-10 flex flex-col items-center gap-3 text-center sm:flex-row sm:gap-6">
                <div className="rounded-2xl border-2 border-ink bg-amber p-1.5 shadow-(--shadow-card)">
                  <CardArt type="winner" className="size-20 sm:size-24" />
                </div>
                <div className="space-y-2">
                  <span className="inline-block rounded-full border-2 border-ink bg-mint px-3 py-0.5 text-xs font-bold text-ink">
                    ผู้รอดชีวิตตัวสุดท้าย
                  </span>
                  <div className="flex items-center justify-center gap-2.5">
                    <PlayerAvatar avatar={winner?.avatar} size="md" />
                    <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
                      {winner?.name ?? ''}
                    </h2>
                  </div>
                  {room.host === me ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onReplay}
                      className="meow-btn inline-flex min-h-10 items-center gap-2 bg-coral px-5 py-2 text-sm font-bold text-ink"
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      <span>กลับล็อบบี้ เล่นอีกครั้ง</span>
                    </button>
                  ) : (
                    <p className="text-xs font-semibold text-ink-2">
                      รอเจ้าของห้องกดเริ่มรอบใหม่
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="relative z-10 flex items-center gap-4 sm:gap-6">
                <button
                  type="button"
                  className={cn(
                    'deck-pile',
                    mine && g.phase === 'turn' && 'deck-ready'
                  )}
                  disabled={busy || !mine || g.phase !== 'turn'}
                  onClick={() => onAction({ type: 'draw' })}
                >
                  <CardArt
                    key={`deck-${deckShuffleTick}`}
                    type="back"
                    className={cn(motion === 'deck_shuffle' && 'deck-shuffle-art')}
                  />
                  <b className="text-xs font-bold text-ink sm:text-sm">จั่วไพ่</b>
                  <small className="text-[11px] text-ink-2 tabular-nums sm:text-xs">
                    เหลือ {g.deckCount} ใบ
                  </small>
                </button>

                <div className="discard-pile">
                  <small className="text-[11px] text-ink-2 tabular-nums sm:text-xs">
                    กองทิ้ง ({g.discard.length} ใบ)
                  </small>
                  <CardArt
                    key={lastDiscard?.id ?? 'empty'}
                    type={lastDiscard?.type ?? 'back'}
                    className="discard-art"
                  />
                  <b className="text-xs font-bold text-ink sm:text-sm">
                    {lastDiscard ? getCardMeta(lastDiscard.type).thai : 'ยังไม่มีไพ่'}
                  </b>
                </div>
              </div>
            )}

            {/* Desktop / Tablet Circular Seat Pods positioned around the oval */}
            <div className="pointer-events-none absolute inset-0 hidden md:block">
              {ring.seats.map((slot) => {
                const connected =
                  room.players.find((q) => q.id === slot.player.id)?.connected ?? false;
                const isCurrent =
                  slot.player.id === g.currentPlayerId && g.phase !== 'finished';
                const isNext = slot.queueIndex === 1 && g.phase !== 'finished';
                const isTarget = g.pending?.targetId === slot.player.id;
                return (
                  <div
                    key={slot.player.id}
                    className="pointer-events-auto absolute z-20 -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${slot.xPct}%`, top: `${slot.yPct}%` }}
                  >
                    <SeatPod
                      player={slot.player}
                      connected={connected}
                      isHost={slot.player.id === room.host}
                      isCurrent={isCurrent}
                      isNext={isNext}
                      isTarget={isTarget}
                      turnsOwed={isCurrent ? g.turnsOwed : 1}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Public target notice */}
        {g.pending?.targetId && (
          <section
            className={cn(
              'rounded-2xl border-2 border-ink bg-amber-soft px-4 py-3 break-words',
              g.pending.targetId === me && 'border-[3px] bg-coral-soft'
            )}
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
              <Crosshair className="size-4 text-danger" aria-hidden="true" />
              <span>
                {actorName} ใช้ {getActionLabel(g.pending.type)} ให้ {targetName}
                {g.pending.targetId === me ? ' (คุณ)' : ''}
              </span>
              {g.phase === 'response' && g.pending.nopes % 2 === 1 && (
                <small className="text-xs font-medium text-ink-2">
                  · กำลังถูก Nope
                </small>
              )}
            </div>
          </section>
        )}

        {/* Nope 15s response window */}
        {g.phase === 'response' && g.pending && (
          <ResponseBar
            pending={g.pending}
            currentPlayerId={g.currentPlayerId}
            me={me}
            alive={Boolean(mePlayer?.alive)}
            isSpectator={isSpectator}
            nopeCards={g.hand.filter((c) => c.type === 'nope')}
            busy={busy}
            onAction={onAction}
          />
        )}

        {/* Private action prompts */}
        {g.privatePrompt?.type === 'shuffle' && (
          <section className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-mint p-4 shadow-(--shadow-card)">
            <div className="min-w-0 flex-1">
              <b className="block text-sm font-bold text-ink">
                สับให้วุ่น! กองจั่วถูกสับแล้ว
              </b>
              <p className="text-xs font-medium text-ink-2 tabular-nums">
                สับแล้ว {g.privatePrompt.count} ครั้ง กดสับเพิ่มได้อีกหลายครั้งก่อนกดเสร็จสิ้น
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction({ type: 'shuffle_deck' })}
              className="meow-btn inline-flex min-h-10 items-center gap-2 bg-paper-3 px-4 py-2 text-sm font-bold text-ink"
            >
              <Shuffle
                className={cn('size-4', motion === 'deck_shuffle' && 'animate-spin')}
                aria-hidden="true"
              />
              <span>สับกองจั่ว</span>
              <span className="rounded-full bg-amber px-2 py-0.5 text-xs font-bold tabular-nums">
                {g.privatePrompt.count}
              </span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction({ type: 'shuffle_ready' })}
              className="meow-btn inline-flex min-h-10 items-center gap-2 bg-coral px-4 py-2 text-sm font-bold text-ink"
            >
              <Check className="size-4" aria-hidden="true" />
              <span>เสร็จสิ้น</span>
            </button>
          </section>
        )}

        {!g.privatePrompt && g.phase === 'shuffle' && (
          <p className="py-2 text-center text-sm font-medium text-ink-2 tabular-nums">
            รอ {actorName || 'เพื่อน'} สับกองจั่วและกดเสร็จสิ้น (สับแล้ว{' '}
            {g.pending?.shuffleCount ?? 1} ครั้ง)
          </p>
        )}

        {g.privatePrompt?.type === 'pair_shuffle' && (
          <section className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-mint p-4 shadow-(--shadow-card)">
            <b className="flex-1 text-sm font-bold text-ink">
              เพื่อนลง Pair ใส่คุณ สับตำแหน่งไพ่ก่อนให้เลือกได้
            </b>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction({ type: 'pair_shuffle' })}
              className="meow-btn inline-flex min-h-10 items-center gap-2 bg-paper-3 px-4 py-2 text-sm font-bold text-ink"
            >
              <Shuffle
                className={cn('size-4', motion === 'shuffle' && 'animate-spin')}
                aria-hidden="true"
              />
              <span>สับตำแหน่งไพ่</span>
              {shuffleTick > 0 && (
                <span className="rounded-full bg-amber px-2 py-0.5 text-xs font-bold tabular-nums">
                  {shuffleTick}
                </span>
              )}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onAction({ type: 'pair_ready' })}
              className="meow-btn inline-flex min-h-10 items-center gap-2 bg-coral px-4 py-2 text-sm font-bold text-ink"
            >
              <Check className="size-4" aria-hidden="true" />
              <span>พร้อม ให้เพื่อนเลือก</span>
            </button>
          </section>
        )}

        {g.privatePrompt?.type === 'pair_pick' && (
          <PairPicker
            count={g.privatePrompt.count}
            busy={busy}
            onPick={(pos) => onAction({ type: 'pair_pick', position: pos })}
          />
        )}

        {['pair_shuffle', 'pair_pick'].includes(g.phase) && !g.privatePrompt && (
          <p className="py-2 text-center text-sm font-medium text-ink-2">
            {g.phase === 'pair_shuffle'
              ? 'รอเป้าหมายสับไพ่และกดพร้อม'
              : 'รอคนลง Pair เลือกไพ่คว่ำ'}
          </p>
        )}

        {g.privatePrompt &&
          (g.privatePrompt.type === 'future' ||
            g.privatePrompt.type === 'alter_future') && (
            <FutureViewer
              cards={g.privatePrompt.cards}
              busy={busy}
              reorder={g.privatePrompt.type === 'alter_future'}
              onDone={(order) =>
                onAction(
                  g.privatePrompt?.type === 'alter_future'
                    ? { type: 'confirm_future_order', order }
                    : { type: 'close_future' }
                )
              }
              render={(card) => <CardFace card={card} compact />}
            />
          )}

        {g.privatePrompt?.type === 'insert' && (
          <InsertPrompt
            deckCount={g.deckCount}
            position={position}
            onPositionChange={onPositionChange}
            busy={busy}
            onInsert={(pos) => onAction({ type: 'insert', position: pos })}
          />
        )}

        {g.privatePrompt?.type === 'favor' && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-mint p-4 shadow-(--shadow-card)">
            <b className="text-sm font-bold text-ink">
              เลือกไพ่จากมือ 1 ใบเพื่อให้เพื่อน
            </b>
            <button
              type="button"
              disabled={busy || selected.length !== 1}
              onClick={() => onAction({ type: 'give', cardId: selected[0] })}
              className="meow-btn min-h-10 bg-coral px-5 py-2 text-sm font-bold text-ink"
            >
              ให้ไพ่ที่เลือก
            </button>
          </section>
        )}

        {!g.privatePrompt &&
          ['future', 'alter_future', 'insert', 'favor'].includes(g.phase) && (
            <p className="py-2 text-center text-sm font-medium text-ink-2">
              รอเพื่อนเลือก ({getActionLabel(g.phase)})
            </p>
          )}

        {/* Private lost card notice after a random Pair steal */}
        {showLostCard && g.lostCard && (
          <section
            role="status"
            aria-live="polite"
            aria-label="แจ้งเตือนไพ่ที่ถูกสุ่มไป"
            className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-danger bg-coral-soft p-3.5 shadow-(--shadow-card)"
          >
            <div className="shrink-0 rounded-xl border-2 border-ink bg-paper-3 p-1.5 shadow-(--shadow-sm)">
              <CardArt
                type={g.lostCard.card.type}
                className="size-12 sm:size-14"
              />
            </div>
            <div className="min-w-0 flex-1">
              <b className="block text-sm font-extrabold text-ink">
                คุณเสียไพ่: {getCardMeta(g.lostCard.card.type).thai}
              </b>
              <p className="text-xs font-medium text-ink-2">
                {g.lostCard.actorName} สุ่มหยิบไพ่{' '}
                <span className="font-display font-semibold text-ink">
                  {getCardMeta(g.lostCard.card.type).english}
                </span>{' '}
                ไปจากมือคุณ
              </p>
            </div>
            <button
              type="button"
              onClick={() => dismissLostCard(g.lostCard!.id)}
              className="meow-btn inline-flex min-h-10 shrink-0 items-center gap-1.5 bg-paper-3 px-3.5 py-2 text-xs font-bold text-ink"
            >
              <Check className="size-4 text-mint-deep" aria-hidden="true" />
              <span>รับทราบ</span>
            </button>
          </section>
        )}

        {/* Bottom Player Dock (6 o'clock seat) OR Spectator Peek Zone */}
        <section
          id="my-hand"
          aria-label={isSpectator ? 'ข้อมูลผู้ชมและการดูไพ่' : 'ฝั่งของคุณ'}
          className={cn(
            'rounded-3xl border-2 border-ink bg-paper-2 p-3 shadow-(--shadow-card) sm:p-4',
            mine &&
              g.phase !== 'finished' &&
              (myMultiTurn
                ? 'my-multi-turn-dock border-danger outline-2 outline-offset-2 outline-danger'
                : 'my-turn-dock border-mint-deep outline-2 outline-offset-2 outline-mint-deep'),
            myIsTarget && 'border-danger'
          )}
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2.5 border-b border-ink/15 pb-2">
            <div className="flex flex-wrap items-center gap-2">
              <PlayerAvatar
                avatar={isSpectator ? meSpectator?.avatar : mePlayer?.avatar}
                size="sm"
              />
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <b className="text-sm font-extrabold text-ink sm:text-base">
                    {isSpectator ? (meSpectator?.name ?? '') : (mePlayer?.name ?? '')}
                  </b>
                  {!isSpectator && me === room.host && (
                    <Crown
                      className="size-3.5 shrink-0 text-ink-2"
                      aria-label="เจ้าของห้อง"
                    />
                  )}
                  {mePlayer?.alive && g.phase !== 'finished' && myQueuePos >= 0 && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold tabular-nums',
                        myQueuePos === 0
                          ? myMultiTurn
                            ? 'border-danger bg-coral font-extrabold text-ink'
                            : 'border-mint-deep bg-mint text-ink'
                          : myQueuePos === 1
                            ? 'border-ink/35 bg-amber-soft text-ink'
                            : 'border-ink/20 bg-paper-3 text-ink-2'
                      )}
                    >
                      {myQueuePos === 0
                        ? myMultiTurn
                          ? `กำลังเล่น ×${g.turnsOwed}`
                          : 'กำลังเล่น'
                        : myQueuePos === 1
                          ? 'ถัดไป'
                          : `คิว ${myQueuePos + 1}`}
                    </span>
                  )}
                  {isSpectator ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-lavender px-2 py-0.5 text-[11px] font-bold text-ink">
                      <Eye className="size-3" aria-hidden="true" />
                      <span>โหมดผู้ชม</span>
                    </span>
                  ) : (
                    !mePlayer?.alive && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-coral-soft px-2 py-0.5 text-[11px] font-bold text-danger">
                        <Skull className="size-3" aria-hidden="true" />
                        <span>ระเบิดแล้ว</span>
                      </span>
                    )
                  )}
                  {myIsTarget && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-coral-soft px-2 py-0.5 text-[11px] font-bold text-danger">
                      <Crosshair className="size-3" aria-hidden="true" />
                      <span>เป้าหมาย</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {mePlayer?.alive && g.phase !== 'finished' && (
              <button
                type="button"
                disabled={busy}
                aria-pressed={Boolean(g.deadPeekAllowed)}
                onClick={() =>
                  onAction({
                    type: 'set_dead_peek',
                    allow: !g.deadPeekAllowed,
                  })
                }
                className={cn(
                  'meow-btn inline-flex min-h-9 items-center gap-1.5 px-3 py-1 text-xs font-bold text-ink',
                  g.deadPeekAllowed ? 'bg-mint' : 'bg-paper-3'
                )}
              >
                {g.deadPeekAllowed ? (
                  <Eye className="size-3.5 text-mint-deep" aria-hidden="true" />
                ) : (
                  <EyeOff className="size-3.5 text-ink-2" aria-hidden="true" />
                )}
                <span>
                  {g.deadPeekAllowed
                    ? 'ให้ผู้ชมดูไพ่: เปิด'
                    : 'ให้ผู้ชมดูไพ่: ปิด'}
                </span>
              </button>
            )}
          </div>

          {mePlayer?.alive ? (
            <>
              <CardHand
                key={`${room.code}:${me}`}
                orderKey={`meowbomb-hand-order:${room.code}:${me}`}
                cardLabel={(c) => getCardMeta(c.type).thai}
                arrivals={arrivals}
                cards={g.hand}
                mine={mine}
                phase={g.phase}
                favor={g.privatePrompt?.type === 'favor'}
                combo={combo}
                onComboChange={setCombo}
                shuffleTick={shuffleTick}
                selected={selected}
                onSelect={onSelect}
                busy={busy}
                compact
                onConfirm={(card) => {
                  if (g.phase === 'response' && card.type === 'nope') {
                    const isTurnOwner =
                      me === g.currentPlayerId || me === g.pending?.actorId;
                    const actionCancelled = (g.pending?.nopes ?? 0) % 2 === 1;
                    if (isTurnOwner && !actionCancelled) {
                      onError('เจ้าของตาใช้ Nope ได้เฉพาะตอนโดน Nope ขัดจังหวะเท่านั้น');
                      return;
                    }
                    onAction({ type: 'nope', cardId: card.id });
                    return;
                  }
                  if (g.privatePrompt?.type === 'favor') {
                    onAction({ type: 'give', cardId: card.id });
                    return;
                  }
                  if (!mine || g.phase !== 'turn') {
                    onError(
                      g.phase === 'response' &&
                        (me === g.currentPlayerId || me === g.pending?.actorId) &&
                        (g.pending?.nopes ?? 0) % 2 === 0
                        ? 'เจ้าของตาใช้ Nope ได้เฉพาะตอนโดน Nope ขัดจังหวะเท่านั้น'
                        : 'ยังไม่ถึงตา ใช้ได้เฉพาะ Nope ในช่วงตอบโต้'
                    );
                    return;
                  }
                  if (['bomb', 'defuse', 'nope'].includes(card.type)) {
                    onError('ใบนี้ใช้เป็นแอคชั่นเดี่ยวและใช้คอมโบไม่ได้');
                    return;
                  }
                  if (card.type.startsWith('cat')) {
                    onError('ไพ่แมวใช้เดี่ยวไม่ได้ กด “เลือกเพิ่มเป็นคอมโบ” เพื่อเลือก 2 หรือ 3 ใบ');
                    return;
                  }
                  if (
                    ['favor', 'targeted_attack'].includes(card.type) &&
                    !effectiveTarget
                  ) {
                    onError('เลือกเพื่อนเป้าหมายด้านล่าง แล้วแตะการ์ดซ้ำเพื่อเล่น');
                    return;
                  }
                  onAction({
                    type: 'play',
                    cardIds: [card.id],
                    targetId: effectiveTarget || undefined,
                  });
                }}
                render={(card) => <CardFace card={card} compact />}
              />

              {/* Selected cards / combo action bar */}
              {chosen.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-paper-3 p-3.5 shadow-(--shadow-card)">
                  <div className="inline-flex items-center gap-2 font-bold text-ink">
                    <Layers className="size-4 text-coral" aria-hidden="true" />
                    <span>
                      {chosen.length > 1
                        ? `คอมโบ ${chosen.length} ใบ`
                        : getCardMeta(chosen[0].type).thai}
                    </span>
                  </div>

                  {singleCard && hasComboPartner && !combo && mine && g.phase === 'turn' && (
                    <button
                      type="button"
                      onClick={() => setCombo(true)}
                      className="meow-btn min-h-10 bg-amber px-3.5 py-1.5 text-xs font-bold text-ink"
                    >
                      เลือกเพิ่มเป็นคอมโบ
                    </button>
                  )}

                  {singleBlocked && (
                    <span className="text-xs font-semibold text-ink-2">
                      ใช้เดี่ยวไม่ได้
                    </span>
                  )}

                  {invalidCombo && (
                    <span className="text-xs font-semibold text-danger">
                      คอมโบได้เฉพาะไพ่แมว 2–3 ใบ หรือ Attack+Targeted Attack
                    </span>
                  )}

                  {needsTarget && (
                    <Select value={effectiveTarget} onValueChange={onTargetChange}>
                      <SelectTrigger
                        aria-label="เลือกเป้าหมาย"
                        className="min-h-10 min-w-44 border-2 border-ink bg-paper text-sm font-semibold text-ink"
                      >
                        <SelectValue placeholder="เลือกเพื่อนเป้าหมาย" />
                      </SelectTrigger>
                      <SelectContent className="z-[80] border-2 border-ink bg-paper-3 text-ink">
                        {livingTargets.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {chosen.length === 3 && (
                    <Select
                      value={request}
                      onValueChange={(val) => onRequestChange(val as CardType)}
                    >
                      <SelectTrigger
                        aria-label="ขอไพ่ชนิด"
                        className="min-h-10 min-w-44 border-2 border-ink bg-paper text-sm font-semibold text-ink"
                      >
                        <SelectValue placeholder="เลือกชนิดไพ่ที่ขอ" />
                      </SelectTrigger>
                      <SelectContent className="z-[80] border-2 border-ink bg-paper-3 text-ink">
                        {CARD_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {getCardMeta(t).thai}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={!canPlaySelection}
                      onClick={() =>
                        onAction({
                          type: 'play',
                          cardIds: selected,
                          targetId: effectiveTarget || undefined,
                          requestedType: request,
                        })
                      }
                      className="meow-btn min-h-10 bg-coral px-5 py-1.5 text-sm font-bold text-ink"
                    >
                      เล่นไพ่
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCombo(false);
                        onSelect([]);
                      }}
                      className="inline-flex min-h-10 items-center gap-1 rounded-xl px-3 py-1.5 text-sm font-semibold text-ink-2 hover:bg-paper-2 hover:text-ink"
                    >
                      <X className="size-4" aria-hidden="true" />
                      <span>ยกเลิก</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div
              aria-label="โหมดผู้ชมสำหรับดูไพ่ที่ได้รับอนุญาต"
              className="space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <Eye className="size-4 text-ink" aria-hidden="true" />
                  <h3 className="text-base font-bold text-ink">
                    ไพ่ที่เปิดให้ชม
                  </h3>
                </div>
                <span className="text-xs font-medium text-ink-2 tabular-nums">
                  {g.spectateHands?.length ?? 0} คน
                </span>
              </div>

              {!g.spectateHands || g.spectateHands.length === 0 ? (
                <div className="rounded-xl border border-dashed border-ink/35 bg-paper-3 px-4 py-4 text-center text-sm text-ink-2">
                  <p>ยังไม่มีใครเปิดให้ดูไพ่</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {g.spectateHands.map((entry) => (
                    <div
                      key={entry.playerId}
                      className="rounded-2xl border-2 border-ink bg-paper-3 p-3.5"
                    >
                      <div className="mb-2.5 flex items-center gap-2">
                        <PlayerAvatar avatar={entry.avatar} size="sm" />
                        <b className="text-sm font-bold text-ink">{entry.name}</b>
                        <span className="rounded-full border border-ink/25 bg-paper-2 px-2 py-0.5 text-xs font-semibold text-ink-2 tabular-nums">
                          {entry.cards.length} ใบ
                        </span>
                      </div>
                      <div className="flex gap-2 overflow-x-auto pb-1.5">
                        {entry.cards.map((card) => {
                          const meta = getCardMeta(card.type);
                          return (
                            <div
                              key={card.id}
                              className={cn(
                                'play-card w-28 shrink-0 p-2',
                                meta.tone !== 'neutral' && `tone-${meta.tone}`
                              )}
                            >
                              <CardFace card={card} compact />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
