'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Layers,
  X,
} from 'lucide-react';
import { getCardMeta } from '../../lib/card-catalog';
import { moveCard, reconcileOrder } from '../../lib/hand-order';
import type { Card } from '../../lib/game';
import { cn } from '../../lib/utils';

type Props = {
  cards: Card[];
  mine: boolean;
  phase: string;
  favor: boolean;
  selected: string[];
  onSelect: (ids: string[]) => void;
  onConfirm: (card: Card) => void;
  render: (card: Card) => ReactNode;
  busy: boolean;
  arrivals: string[];
  orderKey?: string;
  cardLabel?: (card: Card) => string;
  facedown?: boolean;
  combo?: boolean;
  onComboChange?: (combo: boolean) => void;
  shuffleTick?: number;
  compact?: boolean;
};

function readSavedOrder(orderKey?: string): string[] {
  if (!orderKey || typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(orderKey);
    const parsed: unknown = JSON.parse(raw ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export default function CardHand({
  cards: sourceCards,
  mine,
  phase,
  favor,
  selected,
  onSelect,
  onConfirm,
  render,
  busy,
  arrivals,
  orderKey,
  cardLabel,
  facedown = false,
  combo: controlledCombo,
  onComboChange,
  shuffleTick = 0,
  compact = false,
}: Props) {
  const active = mine || favor;
  const [prevActive, setPrevActive] = useState(active);
  const [prevShuffleTick, setPrevShuffleTick] = useState(shuffleTick);
  const [open, setOpen] = useState(active);
  const [center, setCenter] = useState(() =>
    Math.max(0, (sourceCards.length - 1) / 2)
  );
  const [internalCombo, setInternalCombo] = useState(false);
  const combo = controlledCombo ?? internalCombo;
  const setCombo = (next: boolean) => {
    setInternalCombo(next);
    onComboChange?.(next);
  };
  const [width, setWidth] = useState(320);
  const [order, setOrder] = useState<string[]>(() => readSavedOrder(orderKey));
  const [draft, setDraft] = useState<string[]>([]);
  const [arranging, setArranging] = useState(false);
  const [orderMessage, setOrderMessage] = useState('');

  if (prevActive !== active) {
    setPrevActive(active);
    setOpen(active);
    setCenter(Math.max(0, (sourceCards.length - 1) / 2));
    setInternalCombo(false);
  }

  if (prevShuffleTick !== shuffleTick) {
    setPrevShuffleTick(shuffleTick);
    if (shuffleTick > 0) {
      if (order.length > 0) setOrder([]);
      if (draft.length > 0) setDraft([]);
      setArranging(false);
      setCenter(Math.max(0, (sourceCards.length - 1) / 2));
    }
  }

  useEffect(() => {
    if (shuffleTick > 0 && orderKey) {
      try {
        sessionStorage.removeItem(orderKey);
      } catch {
        // Ignore storage access errors.
      }
    }
  }, [shuffleTick, orderKey]);

  const ids = sourceCards.map((c) => c.id);
  const sortedIds = reconcileOrder(arranging ? draft : order, ids);
  const byId = new Map(sourceCards.map((c) => [c.id, c]));
  const cards = sortedIds.map((id) => byId.get(id)!);
  const safeCenter = Math.max(0, Math.min(center, Math.max(0, cards.length - 1)));

  const box = useRef<HTMLDivElement>(null);
  const gesture = useRef({
    x: 0,
    y: 0,
    center: 0,
    moved: false,
    active: false,
  });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const clamp = (n: number) => Math.max(0, Math.min(cards.length - 1, n));
  const step = Math.min(54, Math.max(24, (width - 160) / 5));

  function beginArrange() {
    setDraft(reconcileOrder(order, ids));
    setArranging(true);
    setCombo(false);
    onSelect([]);
    setOpen(true);
    setCenter(Math.round(safeCenter));
    setOrderMessage('');
  }

  function moveArrangeCard(index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= sortedIds.length) return;
    setDraft(moveCard(sortedIds, index, direction));
    setCenter(nextIndex);
  }

  function saveOrder() {
    const next = reconcileOrder(draft, ids);
    setOrder(next);
    setArranging(false);
    setOrderMessage('จัดเรียงไพ่สำเร็จ');
    try {
      if (orderKey) {
        sessionStorage.setItem(orderKey, JSON.stringify(next));
      }
    } catch {
      setOrderMessage('จัดเรียงไพ่สำเร็จ');
    }
  }

  function tap(card: Card) {
    if (gesture.current.moved || arranging) return;
    if (!open) {
      setOpen(true);
      return;
    }
    if (combo) {
      onSelect(
        selected.includes(card.id)
          ? selected.filter((id) => id !== card.id)
          : [...selected, card.id].slice(-3)
      );
      return;
    }
    if (selected.includes(card.id)) {
      onConfirm(card);
      return;
    }
    setCenter(cards.findIndex((c) => c.id === card.id));
    onSelect([card.id]);
  }

  return (
    <section
      className={cn('hand-dock', open ? 'is-open' : 'is-closed', compact && 'is-compact')}
      aria-label="ไพ่ในมือ"
    >
      <div className="flex flex-wrap items-center justify-center gap-3 p-1">
        <button
          type="button"
          className="meow-btn inline-flex min-h-10 items-center gap-2 bg-mint px-4 py-2 text-sm font-semibold text-ink"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? (
            <EyeOff className="size-4" aria-hidden="true" />
          ) : (
            <Eye className="size-4" aria-hidden="true" />
          )}
          <span>{open ? 'หุบไพ่' : 'ดูไพ่ในมือ'}</span>
          <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-bold tabular-nums">
            {cards.length} ใบ
          </span>
        </button>

        {open && !arranging && mine && phase === 'turn' && (
          <button
            type="button"
            className={cn(
              'meow-btn inline-flex min-h-10 items-center gap-2 px-4 py-2 text-sm font-semibold text-ink',
              combo ? 'bg-amber' : 'bg-paper-3'
            )}
            aria-pressed={combo}
            onClick={() => {
              const next = !combo;
              setCombo(next);
              if (!next && selected.length > 1) {
                onSelect(selected.slice(0, 1));
              }
            }}
          >
            <Layers className="size-4" aria-hidden="true" />
            <span>{combo ? 'เลือกใบเดียว' : 'เลือกคอมโบ'}</span>
          </button>
        )}

        {open && orderKey && (
          arranging ? (
            <>
              <button
                type="button"
                className="meow-btn inline-flex min-h-10 items-center gap-2 bg-coral px-4 py-2 text-sm font-bold text-ink"
                disabled={busy}
                onClick={saveOrder}
              >
                <Check className="size-4" aria-hidden="true" />
                <span>ยืนยันการจัดเรียง</span>
              </button>
              <button
                type="button"
                className="meow-btn inline-flex min-h-10 items-center gap-2 bg-paper-3 px-3.5 py-2 text-sm font-semibold text-ink"
                onClick={() => setArranging(false)}
              >
                <X className="size-4" aria-hidden="true" />
                <span>ยกเลิก</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={cards.length < 2}
              className="meow-btn inline-flex min-h-10 items-center gap-2 bg-paper-3 px-4 py-2 text-sm font-semibold text-ink"
              onClick={beginArrange}
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              <span>จัดเรียงไพ่</span>
            </button>
          )
        )}
      </div>

      {orderMessage && (
        <p
          className="mx-auto mt-3 max-w-md rounded-xl border-2 border-success-ink bg-success-bg px-4 py-2 text-center text-sm font-semibold text-success-ink"
          role="status"
        >
          {orderMessage}
        </p>
      )}

      {arranging && (
        <p
          className="mx-2 mt-2 min-h-5 text-center text-xs text-ink-2"
          aria-live="polite"
        >
          แตะไพ่ที่ต้องการ แล้วกดลูกศรบนไพ่เพื่อสลับซ้ายขวาบนมือจริง
        </p>
      )}

      <div
        ref={box}
        className={cn('hand-stage', arranging && 'is-arranging')}
        onPointerDown={(e) => {
          if (arranging && (e.target as HTMLElement).closest('.arrange-pill')) {
            gesture.current.active = false;
            return;
          }
          gesture.current = {
            x: e.clientX,
            y: e.clientY,
            center: safeCenter,
            moved: false,
            active: true,
          };
        }}
        onPointerMove={(e) => {
          const p = gesture.current;
          if (!p.active || !open) return;
          const dx = e.clientX - p.x;
          const dy = e.clientY - p.y;
          if (!p.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
            p.moved = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (p.moved) {
            setCenter(clamp(p.center - dx / step));
            if (!combo) onSelect([]);
          }
        }}
        onPointerUp={() => {
          gesture.current.active = false;
        }}
        onPointerCancel={() => {
          gesture.current.active = false;
          gesture.current.moved = true;
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            setCenter((c) => clamp(Math.round(c) + (e.key === 'ArrowRight' ? 1 : -1)));
            if (!combo) onSelect([]);
          }
        }}
      >
        {cards.map((card, i) => {
          const d = i - safeCenter;
          const shown = open && Math.abs(d) < 4;
          const raised = selected.includes(card.id);
          const isArrangeActive =
            arranging && Math.round(safeCenter) === i && shown;
          const tone = facedown ? 'nope' : getCardMeta(card.type).tone;
          const title = cardLabel?.(card) ?? card.type;
          const cardStyle = {
            '--fan-x': `${open ? d * step : ((i % 5) - 2) * 3}px`,
            '--fan-y': `${open ? Math.min(36, d * d * 3) : 32}px`,
            '--fan-angle': `${
              open
                ? Math.max(-20, Math.min(20, d * 6))
                : ((i % 5) - 2) * 2
            }deg`,
            zIndex: isArrangeActive
              ? 65
              : raised
                ? 60
                : 30 - Math.round(Math.abs(d)),
            visibility: open && !shown ? 'hidden' : 'visible',
          } as CSSProperties;

          if (arranging) {
            return (
              <div
                key={card.id}
                role="group"
                aria-label={`${title} ตำแหน่งที่ ${i + 1}`}
                aria-hidden={!shown}
                className={cn(
                  'play-card fan-card arranging-card',
                  tone !== 'neutral' && `tone-${tone}`,
                  isArrangeActive && 'is-arrange-active',
                  arrivals.includes(card.id) && 'arriving'
                )}
                style={cardStyle}
              >
                {isArrangeActive ? (
                  <div
                    className="arrange-pill"
                    role="toolbar"
                    aria-label={`ย้าย ${title}`}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      disabled={i === 0}
                      aria-label={`ย้าย ${title} ไปซ้าย`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveArrangeCard(i, -1);
                      }}
                      className="meow-btn inline-flex size-10 items-center justify-center bg-amber text-ink"
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-9 text-center text-xs font-extrabold text-ink tabular-nums">
                      {i + 1}/{cards.length}
                    </span>
                    <button
                      type="button"
                      disabled={i === cards.length - 1}
                      aria-label={`ย้าย ${title} ไปขวา`}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveArrangeCard(i, 1);
                      }}
                      className="meow-btn inline-flex size-10 items-center justify-center bg-amber text-ink"
                    >
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <>
                    <span
                      className={cn(
                        'arrange-order-badge tabular-nums',
                        d < 0 ? 'is-left' : 'is-right'
                      )}
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <button
                      type="button"
                      tabIndex={shown ? 0 : -1}
                      aria-label={`เลื่อนดู ${title} เพื่อจัดเรียง`}
                      className="arrange-focus-hit"
                      onClick={(e) => {
                        if (e.detail === 0) gesture.current.moved = false;
                        if (!gesture.current.moved) setCenter(i);
                      }}
                    />
                  </>
                )}
                {render(card)}
              </div>
            );
          }

          return (
            <button
              key={card.id}
              type="button"
              disabled={busy}
              tabIndex={shown ? 0 : -1}
              aria-hidden={!shown}
              aria-pressed={raised}
              className={cn(
                'play-card fan-card',
                tone !== 'neutral' && `tone-${tone}`,
                raised && 'selected',
                arrivals.includes(card.id) && 'arriving'
              )}
              style={cardStyle}
              onClick={(e) => {
                if (e.detail === 0) gesture.current.moved = false;
                tap(card);
              }}
            >
              {render(card)}
            </button>
          );
        })}

        {!open && (
          <button
            type="button"
            className="closed-hand-hit"
            aria-label="เปิดไพ่ในมือ"
            onClick={() => setOpen(true)}
          >
            <span className="inline-flex items-center gap-2 rounded-full border-2 border-ink bg-ink px-5 py-2 text-sm font-semibold text-paper shadow-(--shadow-sm)">
              <Eye className="size-4" aria-hidden="true" />
              <span>เปิดดูไพ่</span>
            </span>
          </button>
        )}
      </div>

      {open && cards.length > 1 && (
        <nav
          className="flex items-center justify-center gap-4 px-2 pb-3 text-xs"
          aria-label="ไล่ดูไพ่"
        >
          <button
            type="button"
            className="meow-btn inline-flex min-h-10 items-center gap-1 bg-paper-3 px-3 py-1.5 text-xs font-semibold text-ink"
            disabled={safeCenter <= 0}
            onClick={() => {
              setCenter((c) => clamp(Math.round(c) - 1));
              if (!combo) onSelect([]);
            }}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span>ใบก่อน</span>
          </button>
          <span className="font-semibold text-ink-2 tabular-nums">
            {Math.round(safeCenter) + 1} / {cards.length}
          </span>
          <button
            type="button"
            className="meow-btn inline-flex min-h-10 items-center gap-1 bg-paper-3 px-3 py-1.5 text-xs font-semibold text-ink"
            disabled={safeCenter >= cards.length - 1}
            onClick={() => {
              setCenter((c) => clamp(Math.round(c) + 1));
              if (!combo) onSelect([]);
            }}
          >
            <span>ใบถัดไป</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}
