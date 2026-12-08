'use client';

import { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Crosshair,
  Crown,
  Eye,
  EyeOff,
  Flag,
  History,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Shuffle,
  Skull,
  WifiOff,
  X,
} from 'lucide-react';
import { CARD_TYPES, NOPE_WINDOW_MS, type Card, type CardType } from '../../lib/game';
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
  AlertDialogTrigger,
} from '../ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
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
  return getCardMeta(type).thai;
}

function ResponseBar({
  pending,
  me,
  alive,
  nopeCards,
  busy,
  onAction,
}: {
  pending: PendingAction;
  me: string;
  alive: boolean;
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

  return (
    <section
      className="my-5 rounded-2xl border-2 border-ink bg-amber p-4 shadow-(--shadow-card) sm:p-5"
      aria-label="ช่วงตอบโต้ Nope"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <b className="text-base font-bold text-ink">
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
          </div>
          <p className="text-sm font-medium text-ink-2 tabular-nums">
            ตอบโต้ได้อีก {secondsLeft} วินาที
          </p>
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

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={busy || passed || !alive}
            onClick={() => onAction({ type: 'pass' })}
            className="meow-btn inline-flex min-h-11 items-center gap-1.5 bg-paper-3 px-4 py-2 text-sm font-bold text-ink"
          >
            {passed && <Check className="size-4 text-mint-deep" aria-hidden="true" />}
            <span>{passed ? 'ผ่านแล้ว' : 'ผ่าน'}</span>
          </button>

          <button
            type="button"
            disabled={busy || !nopeCard}
            onClick={() => onAction({ type: 'nope', cardId: nopeCard?.id })}
            className="meow-btn inline-flex min-h-11 items-center gap-2 bg-ink px-5 py-2 text-sm font-extrabold text-paper"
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
      className="my-5 space-y-4 rounded-2xl border-2 border-ink bg-mint p-5 shadow-(--shadow-card)"
      aria-label="ใส่ระเบิดคืนกอง"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <b className="text-base font-bold text-ink">
            ปลดชนวนแล้ว เลือกตำแหน่งใส่ระเบิดคืน
          </b>
          <p className="text-xs text-ink-2 tabular-nums">
            0 คือใบบนสุดที่จะจั่วคนแรก · {deckCount} คือใต้สุดของกอง
          </p>
        </div>
        <span className="rounded-xl border-2 border-ink bg-paper-3 px-3 py-1 font-display text-sm font-bold text-ink tabular-nums">
          ตำแหน่ง {safePos} / {deckCount}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onPositionChange(0)}
          className={cn(
            'meow-btn min-h-11 px-3.5 py-2 text-xs font-bold text-ink',
            safePos === 0 ? 'bg-amber' : 'bg-paper-3'
          )}
        >
          บนสุด (0)
        </button>
        <button
          type="button"
          onClick={() => onPositionChange(middle)}
          className={cn(
            'meow-btn min-h-11 px-3.5 py-2 text-xs font-bold text-ink tabular-nums',
            safePos === middle && middle !== 0 ? 'bg-amber' : 'bg-paper-3'
          )}
        >
          กลางกอง ({middle})
        </button>
        <button
          type="button"
          onClick={() => onPositionChange(deckCount)}
          className={cn(
            'meow-btn min-h-11 px-3.5 py-2 text-xs font-bold text-ink tabular-nums',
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
          className="meow-btn inline-flex size-11 items-center justify-center bg-paper-3 text-ink"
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
          className="meow-btn inline-flex size-11 items-center justify-center bg-paper-3 text-ink"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={busy}
          onClick={() => onInsert(safePos)}
          className="meow-btn min-h-11 bg-coral px-5 py-2 text-sm font-bold text-ink"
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
  busy,
  onAction,
  onReplay,
  onAbandon,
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
  motion: 'draw' | 'play' | 'shuffle' | null;
  shuffleTick?: number;
  busy: boolean;
  onAction: (input: GameActionInput) => void;
  onReplay: () => void;
  onAbandon: () => void;
  onCloseRoom: () => void;
  onError: (msg: string) => void;
}) {
  const g = room.game!;
  const me = room.playerId;
  const mine = g.currentPlayerId === me;
  const mePlayer = g.players.find((p) => p.id === me);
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
        (c.type === singleCard.type ||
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
  const actorName =
    g.players.find((p) => p.id === g.pending?.actorId)?.name ?? '';
  const targetName =
    g.players.find((p) => p.id === g.pending?.targetId)?.name ?? '';

  const currentIndex = Math.max(
    0,
    g.players.findIndex((p) => p.id === g.currentPlayerId)
  );
  const turnQueue = Array.from({ length: g.players.length }, (_, offset) => {
    return g.players[(currentIndex + offset) % g.players.length];
  }).filter((p) => p.alive);
  const opponents = g.players.filter((p) => p.id !== me);
  const myQueuePos = turnQueue.findIndex((q) => q.id === me);
  const myIsTarget = g.pending?.targetId === me;

  return (
    <section className={cn('pb-16', motion ? `motion-${motion}` : 'motion-idle')}>
      <RoomHeader
        code={room.code}
        playerCount={room.players.length}
        isHost={room.host === me}
        busy={busy}
        onCloseRoom={onCloseRoom}
      />

      <div className="pt-5">
        <GameCues
          game={g}
          me={me}
          isOpeningTurn={
            g.phase === 'turn' && g.log.length === 1 && g.discard.length === 0
          }
        />

        <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px]">
          {/* Left column: opponents, center tabletop, prompts, and player's own zone */}
          <div className="min-w-0 space-y-5">
            {/* Opponents strip */}
            <section aria-label="ฝั่งเพื่อนและคู่แข่ง" className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold text-ink-2">
                  ฝั่งเพื่อน ({opponents.length} คน)
                </h3>
                <span className="text-xs text-ink-2 tabular-nums">
                  รอด {opponents.filter((p) => p.alive).length} / {opponents.length} คน
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                {opponents.map((p) => {
                  const connected =
                    room.players.find((q) => q.id === p.id)?.connected ?? false;
                  const isCurrent = p.id === g.currentPlayerId && g.phase !== 'finished';
                  const isTarget = g.pending?.targetId === p.id;
                  const queuePos = turnQueue.findIndex((q) => q.id === p.id);
                  return (
                    <div
                      key={p.id}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl border-2 border-ink/30 bg-paper-3 p-3',
                        isCurrent &&
                          'border-mint-deep bg-mint shadow-(--shadow-sm) outline-2 outline-offset-2 outline-mint-deep',
                        isTarget && 'border-danger shadow-[3px_3px_0_var(--color-danger)]',
                        !p.alive && 'opacity-60'
                      )}
                    >
                      <PlayerAvatar avatar={p.avatar} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <b className="truncate text-sm font-bold text-ink">
                            {p.name}
                          </b>
                          {p.id === room.host && (
                            <Crown
                              className="size-3.5 shrink-0 text-ink-2"
                              aria-label="เจ้าของห้อง"
                            />
                          )}
                          {!connected && (
                            <WifiOff
                              className="size-3.5 shrink-0 text-danger"
                              aria-label="หลุดการเชื่อมต่อ"
                            />
                          )}
                        </div>
                        {isTarget && (
                          <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-danger">
                            <Crosshair className="size-3" aria-hidden="true" />
                            <span>เป้าหมาย</span>
                          </span>
                        )}
                        <small className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-2 tabular-nums">
                          {p.alive ? (
                            <>
                              <span>{p.handCount} ใบ</span>
                              {g.phase !== 'finished' && queuePos >= 0 && (
                                <span
                                  className={cn(
                                    'rounded-full border px-1.5 py-0.5 text-[11px] font-semibold',
                                    queuePos === 0
                                      ? 'border-mint-deep bg-paper-3 text-ink'
                                      : queuePos === 1
                                        ? 'border-ink/35 bg-amber-soft text-ink'
                                        : 'border-ink/20 bg-paper text-ink-2'
                                  )}
                                >
                                  {queuePos === 0
                                    ? 'กำลังเล่น'
                                    : queuePos === 1
                                      ? 'ถัดไป'
                                      : `คิว ${queuePos + 1}`}
                                </span>
                              )}
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-danger">
                              <Skull className="size-3" aria-hidden="true" />
                              <span>ระเบิดแล้ว</span>
                            </span>
                          )}
                        </small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Center tabletop: winner spotlight OR draw/discard piles */}
            {g.phase === 'finished' ? (
              <div className="table-felt flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:justify-center sm:gap-8 sm:p-8">
                <div className="rounded-2xl border-2 border-ink bg-amber p-2 shadow-(--shadow-card)">
                  <CardArt type="winner" className="size-24 sm:size-28" />
                </div>
                <div className="space-y-3">
                  <span className="inline-block rounded-full border-2 border-ink bg-mint px-3 py-0.5 text-xs font-bold text-ink">
                    ผู้รอดชีวิตตัวสุดท้าย
                  </span>
                  <div className="flex items-center justify-center gap-3">
                    <PlayerAvatar avatar={winner?.avatar} size="md" />
                    <h2 className="text-3xl font-extrabold text-ink">
                      {winner?.name ?? ''}
                    </h2>
                  </div>
                  {room.host === me ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onReplay}
                      className="meow-btn inline-flex min-h-11 items-center gap-2 bg-coral px-5 py-2.5 text-sm font-bold text-ink"
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      <span>กลับล็อบบี้ เล่นอีกครั้ง</span>
                    </button>
                  ) : (
                    <p className="text-sm text-ink-2">
                      รอเจ้าของห้องกดเริ่มรอบใหม่
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="table-felt flex flex-col items-center justify-center gap-6 p-5 sm:flex-row sm:gap-12 sm:p-7">
                <div className="space-y-1 text-center">
                  <span className="text-xs font-semibold text-ink-2">
                    {mine ? 'ถึงตาคุณแล้ว' : 'รอตาของเพื่อน'}
                  </span>
                  <h2 className="text-2xl font-extrabold text-ink sm:text-3xl">
                    {g.players.find((p) => p.id === g.currentPlayerId)?.name ?? ''}
                  </h2>
                  <p className="text-sm font-semibold text-ink-2 tabular-nums">
                    เหลือ {g.turnsOwed} เทิร์น
                  </p>
                </div>

                <div className="flex items-center gap-5 sm:gap-7">
                  <button
                    type="button"
                    className="deck-pile"
                    disabled={busy || !mine || g.phase !== 'turn'}
                    onClick={() => onAction({ type: 'draw' })}
                  >
                    <CardArt type="back" />
                    <b className="text-sm font-bold text-ink">จั่วไพ่</b>
                    <small className="text-xs text-ink-2 tabular-nums">
                      เหลือ {g.deckCount} ใบ
                    </small>
                  </button>

                  <div className="discard-pile">
                    <small className="text-xs text-ink-2 tabular-nums">
                      กองทิ้ง ({g.discard.length} ใบ)
                    </small>
                    <CardArt
                      key={lastDiscard?.id ?? 'empty'}
                      type={lastDiscard?.type ?? 'back'}
                      className="discard-art"
                    />
                    <b className="text-sm font-bold text-ink">
                      {lastDiscard ? getCardMeta(lastDiscard.type).thai : 'ยังไม่มีไพ่'}
                    </b>
                  </div>
                </div>
              </div>
            )}

            {/* Public target notice */}
            {g.pending?.targetId && (
              <section
                className={cn(
                  'rounded-2xl border-2 border-ink bg-amber-soft px-5 py-4 break-words',
                  g.pending.targetId === me && 'border-[3px] bg-coral-soft'
                )}
                role="status"
                aria-live="polite"
              >
                <div className="flex items-center gap-2 font-bold text-ink">
                  <Crosshair className="size-4 text-danger" aria-hidden="true" />
                  <span>
                    {g.pending.targetId === me
                      ? 'คุณเป็นเป้าหมายของแอคชั่น'
                      : 'เป้าหมายของแอคชั่น'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-ink">
                  {actorName} ใช้ {getActionLabel(g.pending.type)} ให้ {targetName}
                  {g.pending.targetId === me ? ' (คุณ)' : ''}
                </p>
                {g.phase === 'response' && (
                  <small className="mt-1 block text-xs text-ink-2">
                    {g.pending.nopes % 2
                      ? 'แอคชั่นกำลังถูก Nope ยกเลิก'
                      : 'ใช้ Nope หรือกดผ่านในช่วงตอบโต้ได้'}
                  </small>
                )}
              </section>
            )}

            {/* Nope 8s response window */}
            {g.phase === 'response' && g.pending && (
              <ResponseBar
                pending={g.pending}
                me={me}
                alive={Boolean(mePlayer?.alive)}
                nopeCards={g.hand.filter((c) => c.type === 'nope')}
                busy={busy}
                onAction={onAction}
              />
            )}

            {/* Private action prompts */}
            {g.privatePrompt?.type === 'pair_shuffle' && (
              <section className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-mint p-4 shadow-(--shadow-card)">
                <b className="flex-1 text-sm font-bold text-ink">
                  เพื่อนลง Pair ใส่คุณ สับตำแหน่งไพ่ก่อนให้เลือกได้
                </b>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onAction({ type: 'pair_shuffle' })}
                  className="meow-btn inline-flex min-h-11 items-center gap-2 bg-paper-3 px-4 py-2 text-sm font-bold text-ink"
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
                  className="meow-btn inline-flex min-h-11 items-center gap-2 bg-coral px-4 py-2 text-sm font-bold text-ink"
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
              <p className="py-3 text-center text-sm font-medium text-ink-2">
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
                  className="meow-btn min-h-11 bg-coral px-5 py-2 text-sm font-bold text-ink"
                >
                  ให้ไพ่ที่เลือก
                </button>
              </section>
            )}

            {!g.privatePrompt &&
              ['future', 'alter_future', 'insert', 'favor'].includes(g.phase) && (
                <p className="py-3 text-center text-sm font-medium text-ink-2">
                  รอเพื่อนเลือก ({getActionLabel(g.phase)})
                </p>
              )}

            {/* Player's own zone */}
            <section
              id="my-hand"
              aria-label="ฝั่งของคุณ"
              className={cn(
                'rounded-3xl border-2 border-ink bg-paper-2 p-4 shadow-(--shadow-card) sm:p-5',
                mine &&
                  g.phase !== 'finished' &&
                  'border-mint-deep outline-2 outline-offset-2 outline-mint-deep',
                myIsTarget && 'border-danger'
              )}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <PlayerAvatar avatar={mePlayer?.avatar} size="sm" />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-extrabold text-ink-2">
                        ฝั่งของคุณ
                      </span>
                      <b className="text-base font-extrabold text-ink">
                        {mePlayer?.name ?? ''}
                      </b>
                      {me === room.host && (
                        <Crown
                          className="size-3.5 shrink-0 text-ink-2"
                          aria-label="เจ้าของห้อง"
                        />
                      )}
                      {mePlayer?.alive && g.phase !== 'finished' && myQueuePos >= 0 && (
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[11px] font-bold',
                            myQueuePos === 0
                              ? 'border-mint-deep bg-mint text-ink'
                              : myQueuePos === 1
                                ? 'border-ink/35 bg-amber-soft text-ink'
                                : 'border-ink/20 bg-paper-3 text-ink-2'
                          )}
                        >
                          {myQueuePos === 0
                            ? 'กำลังเล่น'
                            : myQueuePos === 1
                              ? 'ถัดไป'
                              : `คิว ${myQueuePos + 1}`}
                        </span>
                      )}
                      {!mePlayer?.alive && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-coral-soft px-2 py-0.5 text-[11px] font-bold text-danger">
                          <Skull className="size-3" aria-hidden="true" />
                          <span>ระเบิดแล้ว</span>
                        </span>
                      )}
                      {myIsTarget && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-danger bg-coral-soft px-2 py-0.5 text-[11px] font-bold text-danger">
                          <Crosshair className="size-3" aria-hidden="true" />
                          <span>เป้าหมาย</span>
                        </span>
                      )}
                    </div>
                    {mePlayer?.alive && (
                      <p className="mt-0.5 text-xs text-ink-2 tabular-nums">
                        ไพ่ในมือ {g.hand.length} ใบ (แตะไพ่เพื่อดูคำอธิบาย)
                      </p>
                    )}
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
                      'meow-btn inline-flex min-h-10 items-center gap-2 px-3.5 py-1.5 text-xs font-bold text-ink',
                      g.deadPeekAllowed ? 'bg-mint' : 'bg-paper-3'
                    )}
                  >
                    {g.deadPeekAllowed ? (
                      <Eye className="size-4 text-mint-deep" aria-hidden="true" />
                    ) : (
                      <EyeOff className="size-4 text-ink-2" aria-hidden="true" />
                    )}
                    <span>
                      {g.deadPeekAllowed
                        ? 'คนตายดูไพ่ฉันได้: เปิด'
                        : 'คนตายดูไพ่ฉันได้: ปิด'}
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
                    onConfirm={(card) => {
                      if (g.phase === 'response' && card.type === 'nope') {
                        onAction({ type: 'nope', cardId: card.id });
                        return;
                      }
                      if (g.privatePrompt?.type === 'favor') {
                        onAction({ type: 'give', cardId: card.id });
                        return;
                      }
                      if (!mine || g.phase !== 'turn') {
                        onError('ยังไม่ถึงตา ใช้ได้เฉพาะ Nope ในช่วงตอบโต้');
                        return;
                      }
                      if (
                        ['bomb', 'defuse', 'nope'].includes(card.type) ||
                        card.type.startsWith('cat')
                      ) {
                        onError('ใบนี้ใช้เดี่ยวไม่ได้ กด “เลือกเพิ่มเป็นคอมโบ” เพื่อเลือก 2 หรือ 3 ใบ');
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
                    render={(card) => <CardFace card={card} />}
                  />

                  {/* Selected cards / combo action bar */}
                  {chosen.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-paper-3 p-4 shadow-(--shadow-card)">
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
                          className="meow-btn min-h-11 bg-amber px-4 py-2 text-xs font-bold text-ink"
                        >
                          เลือกเพิ่มเป็นคอมโบ
                        </button>
                      )}

                      {singleBlocked && (
                        <span className="text-xs font-semibold text-ink-2">
                          {hasComboPartner
                            ? 'ใบนี้ใช้เดี่ยวไม่ได้ แตะไพ่ชื่อเดียวกันเพิ่มเป็น 2 ถึง 3 ใบ'
                            : 'ใบนี้ใช้เดี่ยวไม่ได้'}
                        </span>
                      )}

                      {invalidCombo && (
                        <span className="text-xs font-semibold text-danger">
                          คอมโบต้องใช้ไพ่ชื่อเดียวกัน 2 ถึง 3 ใบ (หรือ Attack คู่ Targeted Attack)
                        </span>
                      )}

                      {needsTarget && (
                        <Select value={effectiveTarget} onValueChange={onTargetChange}>
                          <SelectTrigger
                            aria-label="เลือกเป้าหมาย"
                            className="min-h-11 min-w-44 border-2 border-ink bg-paper text-sm font-semibold text-ink"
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
                            className="min-h-11 min-w-44 border-2 border-ink bg-paper text-sm font-semibold text-ink"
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
                          className="meow-btn min-h-11 bg-coral px-5 py-2 text-sm font-bold text-ink"
                        >
                          เล่นไพ่
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCombo(false);
                            onSelect([]);
                          }}
                          className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 py-2 text-sm font-semibold text-ink-2 hover:bg-paper-2 hover:text-ink"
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
                  aria-label="โหมดผู้ชมสำหรับผู้เล่นที่ออกแล้ว"
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-2">
                      <Eye className="size-5 text-ink" aria-hidden="true" />
                      <h3 className="text-lg font-bold text-ink">
                        โหมดผู้ชม (ดูไพ่เพื่อนที่อนุญาต)
                      </h3>
                    </div>
                    <span className="text-xs font-medium text-ink-2 tabular-nums">
                      เปิดให้ดู {g.spectateHands?.length ?? 0} คน
                    </span>
                  </div>

                  {!g.spectateHands || g.spectateHands.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-ink/35 bg-paper-3 px-4 py-6 text-center text-sm text-ink-2">
                      ยังไม่มีผู้เล่นที่ยังมีชีวิตเปิดให้คนตายดูไพ่
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {g.spectateHands.map((entry) => (
                        <div
                          key={entry.playerId}
                          className="rounded-2xl border-2 border-ink bg-paper-3 p-4"
                        >
                          <div className="mb-3 flex items-center gap-2.5">
                            <PlayerAvatar avatar={entry.avatar} size="sm" />
                            <b className="text-sm font-bold text-ink">{entry.name}</b>
                            <span className="rounded-full border border-ink/25 bg-paper-2 px-2 py-0.5 text-xs font-semibold text-ink-2 tabular-nums">
                              {entry.cards.length} ใบ
                            </span>
                          </div>
                          <div className="flex gap-2.5 overflow-x-auto pb-2">
                            {entry.cards.map((card) => {
                              const meta = getCardMeta(card.type);
                              return (
                                <div
                                  key={card.id}
                                  className={cn(
                                    'play-card w-32 shrink-0 p-2.5',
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

          {/* Right column: turn order queue, live event log, and abandon vote */}
          <aside
            aria-label="ลำดับการเล่นและบันทึกเหตุการณ์"
            className="space-y-4 lg:sticky lg:top-4"
          >
            {g.phase !== 'finished' && turnQueue.length > 0 && (
              <nav
                aria-label="ลำดับการเล่น"
                className="rounded-2xl border-2 border-ink/30 bg-paper-3 p-4"
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-ink">ลำดับการเล่น</span>
                  <span className="rounded-full bg-paper-2 px-2 py-0.5 text-xs font-semibold text-ink-2 tabular-nums">
                    {turnQueue.length} คน
                  </span>
                </div>
                <ol className="space-y-1.5 text-xs">
                  {turnQueue.map((p, idx) => (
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

            <section
              aria-label="บันทึกเหตุการณ์"
              className="rounded-2xl border-2 border-ink/30 bg-paper-3 p-4 text-sm"
            >
              <div className="flex items-center justify-between gap-2 font-bold text-ink">
                <span className="inline-flex items-center gap-2">
                  <History className="size-4 text-ink-2" aria-hidden="true" />
                  <span>บันทึกเหตุการณ์</span>
                </span>
                <span className="rounded-full bg-paper-2 px-2 py-0.5 text-xs font-semibold text-ink-2 tabular-nums">
                  {g.log.length}
                </span>
              </div>
              <ul className="mt-3 max-h-72 space-y-1.5 overflow-y-auto border-t border-ink/15 pt-3 text-xs leading-relaxed text-ink-2 lg:max-h-96">
                {g.log.map((line, i) => (
                  <li
                    key={i}
                    className={cn(
                      i === g.log.length - 1 && 'font-semibold text-ink'
                    )}
                  >
                    {line}
                  </li>
                ))}
              </ul>
            </section>

            {g.phase !== 'finished' && (
              <div className="flex flex-wrap items-center gap-3">
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <button
                      type="button"
                      disabled={busy}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-ink-2 hover:bg-paper-2 hover:text-ink"
                    >
                      <Flag className="size-4" aria-hidden="true" />
                      <span className="tabular-nums">
                        โหวตยุติรอบ ({room.votes.length})
                      </span>
                    </button>
                  </AlertDialogTrigger>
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
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
