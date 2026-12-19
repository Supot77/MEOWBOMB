'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, Bomb, Cat, Clock, Crosshair, Dices, Flame, Play, ShieldCheck, Sparkles, Trophy, X } from 'lucide-react';
import { getCardMeta } from '../../lib/card-catalog';
import {
  beginsMyTurn,
  newBombDefused,
  newExplosions,
  newReceivedCard,
  newTargetedAction,
  type CueGame,
  type ReceivedCardCue,
  type TargetedActionCue,
} from '../../lib/game-cues';
import { cn } from '../../lib/utils';
import { CardArt } from './card-art';

type SparkParticle = {
  angle: number;
  distance: number;
  delay: number;
  duration: number;
  size: number;
  spin: number;
  kind: 'ray' | 'ember' | 'scrap';
  tone: 'amber' | 'coral' | 'danger' | 'cream' | 'ink';
};

type SmokePuff = {
  angle: number;
  distance: number;
  size: number;
  delay: number;
  shade: 'dark' | 'warm' | 'peach';
};

const SPARK_PARTICLES: SparkParticle[] = Array.from({ length: 28 }, (_, i) => {
  const angle = Math.round((i * 360) / 28 + ((i % 3) - 1) * 5);
  const spread = [0.72, 1.05, 0.88, 1.18, 0.94][i % 5];
  const kinds: SparkParticle['kind'][] = ['ray', 'ember', 'scrap', 'ember'];
  const tones: SparkParticle['tone'][] = ['amber', 'coral', 'danger', 'cream', 'ink'];
  return {
    angle,
    distance: Math.round(240 + 190 * spread),
    delay: (i % 7) * 28,
    duration: 950 + (i % 5) * 160,
    size: i % 4 === 0 ? 16 : i % 3 === 0 ? 11 : 8,
    spin: (i % 2 === 0 ? 1 : -1) * (240 + (i % 4) * 120),
    kind: kinds[i % kinds.length],
    tone: tones[i % tones.length],
  };
});

const SMOKE_PUFFS: SmokePuff[] = Array.from({ length: 12 }, (_, i) => {
  const shades: SmokePuff['shade'][] = ['dark', 'warm', 'peach'];
  return {
    angle: i * 30 + (i % 2) * 8,
    distance: 135 + (i % 3) * 48,
    size: 88 + (i % 4) * 28,
    delay: 60 + (i % 4) * 55,
    shade: shades[i % shades.length],
  };
});

function buildStarburstPoints(
  outerR: number,
  innerR: number,
  spikes: number,
  phaseDeg = 0
): string {
  const total = spikes * 2;
  const cx = 200;
  const cy = 200;
  const pts: string[] = [];
  for (let i = 0; i < total; i++) {
    const rad = (((i * 360) / total + phaseDeg) * Math.PI) / 180;
    const jitter = i % 2 === 0 ? 1 + ((i % 3) - 1) * 0.08 : 1;
    const r = (i % 2 === 0 ? outerR : innerR) * jitter;
    pts.push(`${(cx + Math.cos(rad) * r).toFixed(1)},${(cy + Math.sin(rad) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

const STAR_OUTER_POINTS = buildStarburstPoints(188, 108, 14, -8);
const STAR_MID_POINTS = buildStarburstPoints(142, 78, 12, 6);
const STAR_CORE_POINTS = buildStarburstPoints(86, 48, 10, 0);

function getTransferSourceLabel(source: ReceivedCardCue['source']): string {
  if (source === 'favor') return 'ได้รับจาก ขอหน่อย (Favor)';
  if (source === 'pair') return 'ขโมยสำเร็จ (คอมโบ 2 ใบ)';
  if (source === 'draw') return 'จั่วไพ่ได้';
  if (source === 'draw_bottom') return 'จั่วไพ่จากใต้กองได้';
  return 'ขอไพ่สำเร็จ (คอมโบ 3 ใบ)';
}

function getTargetedActionSummary(cue: TargetedActionCue): string {
  if (cue.type === 'pair') return 'ใช้คอมโบ 2 ใบ เตรียมสุ่มขโมยไพ่จากคุณ';
  if (cue.type === 'triple') {
    const req = cue.requestedType ? getCardMeta(cue.requestedType).thai : 'ไพ่';
    return `ใช้คอมโบ 3 ใบ ขอ "${req}" จากคุณ`;
  }
  if (cue.type === 'favor') return 'ใช้ ขอหน่อย (Favor) ให้คุณส่งไพ่ 1 ใบ';
  if (cue.type === 'targeted_attack') {
    const turns = cue.attackTurns ?? 2;
    return `ใช้ ล็อกเป้าโจมตี (${turns} เทิร์น) ใส่คุณ`;
  }
  if (cue.type === 'attack') return 'ใช้ โจมตี ส่งเทิร์นถัดไปให้คุณรับ 2 เทิร์น';
  return `ใช้ ${getCardMeta(cue.type).thai} ใส่คุณ`;
}

export default function GameCues({
  game,
  me,
  isOpeningTurn = false,
  hideStrip = false,
}: {
  game: CueGame;
  me: string;
  isOpeningTurn?: boolean;
  hideStrip?: boolean;
}) {
  const previous = useRef<CueGame | null>(null);
  const [turn, setTurn] = useState(false);
  const [turnTick, setTurnTick] = useState(0);
  const [explosion, setExplosion] = useState<{
    names: string;
    mine: boolean;
  } | null>(null);
  const [defuseCue, setDefuseCue] = useState<{
    name: string;
    mine: boolean;
  } | null>(null);
  const [receivedCue, setReceivedCue] = useState<ReceivedCardCue | null>(null);
  const [targetCue, setTargetCue] = useState<TargetedActionCue | null>(null);

  useEffect(() => {
    const old = previous.current;
    const dead = newExplosions(old, game);
    if (dead.length) {
      setExplosion({
        names: dead.map((p) => p.name).join(', '),
        mine: dead.some((p) => p.id === me),
      });
    }
    const defused = newBombDefused(old, game);
    if (defused) {
      setDefuseCue({
        name: defused.name,
        mine: defused.id === me,
      });
    }
    const received = newReceivedCard(old, game);
    if (received) {
      setReceivedCue(received);
    }
    const targeted = newTargetedAction(old, game, me);
    if (targeted) {
      setTargetCue(targeted);
    }
    if (game.phase !== 'response' && game.phase !== 'favor' && game.phase !== 'pair_shuffle') {
      setTargetCue(null);
    }
    if (beginsMyTurn(old, game, me)) {
      setTurn(true);
      setTurnTick((t) => t + 1);
    }
    if (game.currentPlayerId !== me || game.phase === 'finished') {
      setTurn(false);
    }
    previous.current = game;
  }, [game, me]);

  useEffect(() => {
    if (!turn) return;
    const timer = setTimeout(() => setTurn(false), 6000);
    return () => clearTimeout(timer);
  }, [turn, turnTick]);

  useEffect(() => {
    if (!explosion) return;
    const timer = setTimeout(() => setExplosion(null), 6500);
    return () => clearTimeout(timer);
  }, [explosion]);

  useEffect(() => {
    if (!defuseCue) return;
    const timer = setTimeout(() => setDefuseCue(null), 2800);
    return () => clearTimeout(timer);
  }, [defuseCue]);

  useEffect(() => {
    if (!receivedCue) return;
    const timer = setTimeout(() => setReceivedCue(null), 4500);
    return () => clearTimeout(timer);
  }, [receivedCue]);

  useEffect(() => {
    if (!targetCue) return;
    const timer = setTimeout(() => setTargetCue(null), 5500);
    return () => clearTimeout(timer);
  }, [targetCue]);

  const mine = game.currentPlayerId === me && game.phase !== 'finished';
  const currentPlayer = game.players.find(
    (p) => p.id === game.currentPlayerId
  );
  const receivedMeta = receivedCue ? getCardMeta(receivedCue.card.type) : null;

  return (
    <>
      {!hideStrip && (
        <div
          className={cn('turn-strip', mine && 'my-turn')}
          role="status"
          aria-live="polite"
        >
          {game.phase === 'finished' ? (
            <Trophy className="size-7 shrink-0 text-ink" aria-hidden="true" />
          ) : mine ? (
            <Play className="size-7 shrink-0 text-mint-deep" aria-hidden="true" />
          ) : (
            <Clock className="size-7 shrink-0 text-ink-2" aria-hidden="true" />
          )}
          <div>
            <b className="block text-lg font-bold text-ink">
              {game.phase === 'finished'
                ? 'จบรอบแล้ว'
                : mine
                  ? 'ถึงตาคุณแล้ว'
                  : `ตาของ ${currentPlayer?.name ?? ''}`}
            </b>
            {game.phase !== 'finished' && (
              <small className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2 tabular-nums">
                {isOpeningTurn && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-paper-3 px-2 py-0.5 font-semibold text-ink">
                    <Dices className="size-3" aria-hidden="true" />
                    <span>สุ่มเริ่มคนแรก</span>
                  </span>
                )}
                <span>
                  {mine ? 'คุณ' : 'ผู้เล่นคนนี้'}เหลือ {game.turnsOwed} เทิร์น
                  {game.phase !== 'turn' ? ' (กำลังทำแอคชั่น)' : ''}
                </span>
              </small>
            )}
          </div>
        </div>
      )}

      {turn && !explosion && (
        <aside className="turn-pop" aria-label="แจ้งเตือนถึงตาคุณ">
          <button
            type="button"
            className="absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-mint"
            aria-label="ปิดแจ้งเตือนถึงตา"
            onClick={() => setTurn(false)}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          <Cat
            className="mx-auto size-8 text-mint-deep"
            aria-hidden="true"
          />
          <h2 className="mt-1 text-2xl font-bold text-success-ink">
            ถึงตาคุณแล้ว
          </h2>
          <p className="mt-2 mb-4 text-sm text-ink-2 tabular-nums">
            เหลือ {game.turnsOwed} เทิร์น
          </p>
          <a
            href="#my-hand"
            onClick={() => setTurn(false)}
            className="meow-btn inline-flex min-h-11 items-center gap-2 bg-mint px-5 py-2.5 text-sm font-bold text-ink no-underline"
          >
            <span>ไปที่ไพ่ของฉัน</span>
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
        </aside>
      )}

      {targetCue && !explosion && (
        <aside
          key={targetCue.key}
          className="target-alert-pop"
          role="alert"
          aria-live="assertive"
          aria-label="แจ้งเตือนคุณโดนแอคชั่น"
        >
          <button
            type="button"
            className="absolute top-2 right-2 inline-flex size-9 items-center justify-center rounded-lg text-ink hover:bg-paper"
            aria-label="ปิดแจ้งเตือนโดนแอคชั่น"
            onClick={() => setTargetCue(null)}
          >
            <X className="size-4" aria-hidden="true" />
          </button>
          <div className="flex items-start gap-3 pr-7">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-danger text-paper-3">
              <Crosshair className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 text-left">
              <b className="block text-base font-extrabold text-ink">
                คุณเป็นเป้าหมายของแอคชั่น!
              </b>
              <p className="mt-0.5 text-sm font-bold text-ink">
                {targetCue.actorName} {getTargetedActionSummary(targetCue)}
              </p>
            </div>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full border border-ink/40 bg-paper">
            <div className="target-alert-progress h-full w-full origin-left bg-danger" />
          </div>
        </aside>
      )}

      {receivedCue && receivedMeta && !explosion && (
        <aside
          key={receivedCue.id}
          className="card-gain-pop"
          role="status"
          aria-live="polite"
          aria-label="แจ้งเตือนการ์ดที่ได้รับ"
        >
          <button
            type="button"
            className="absolute top-2 right-2 inline-flex size-9 items-center justify-center rounded-lg text-ink hover:bg-paper-2"
            aria-label="ปิดแจ้งเตือนการ์ดที่ได้รับ"
            onClick={() => setReceivedCue(null)}
          >
            <X className="size-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-1.5 pr-8 text-xs font-extrabold text-ink">
            <Sparkles className="size-4 shrink-0 text-accent-deep" aria-hidden="true" />
            <span>{getTransferSourceLabel(receivedCue.source)}</span>
          </div>
          <p className="mt-0.5 text-xs font-semibold text-ink-2">
            {receivedCue.source === 'draw' || receivedCue.source === 'draw_bottom'
              ? `จาก${receivedCue.fromName}`
              : `จากเพื่อน: ${receivedCue.fromName}`}
          </p>

          <div
            className={cn(
              'mt-2.5 flex items-center gap-3 rounded-2xl border-2 border-ink p-2.5',
              receivedMeta.tone === 'danger'
                ? 'bg-coral-soft'
                : receivedMeta.tone === 'safe'
                  ? 'bg-mint'
                  : receivedMeta.tone === 'future'
                    ? 'bg-lavender'
                    : receivedMeta.tone === 'nope'
                      ? 'bg-amber'
                      : 'bg-paper'
            )}
          >
            <CardArt type={receivedCue.card.type} className="size-16" />
            <div className="min-w-0 flex-1 text-left">
              <span className="block font-display text-[11px] font-bold text-ink-2">
                {receivedMeta.english}
              </span>
              <b className="block text-base font-extrabold text-ink">
                {receivedMeta.thai}
              </b>
              <p className="mt-0.5 text-xs leading-snug text-ink-2">
                {receivedMeta.description}
              </p>
            </div>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full border border-ink/40 bg-paper">
            <div className="card-gain-progress h-full w-full origin-left bg-mint-deep" />
          </div>
        </aside>
      )}

      {defuseCue && !explosion && (
        <aside
          className="light-boom"
          role="status"
          aria-live="polite"
          aria-label="แจ้งเตือนจั่วเจอระเบิด"
        >
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-coral-soft text-ink">
            <Bomb className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 text-left">
            <b className="block text-sm font-bold text-ink">
              {defuseCue.mine
                ? 'คุณจั่วเจอเหมียวระเบิด'
                : `${defuseCue.name} จั่วเจอเหมียวระเบิด`}
            </b>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-mint-deep">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>ใช้ Defuse ปลดชนวนทัน</span>
            </span>
          </div>
        </aside>
      )}

      {explosion && (
        <div className="explosion-scene">
          <div className="explosion-flash" aria-hidden="true" />
          <div className="explosion-stage">
            <div className="explosion-sunburst" aria-hidden="true" />

            <div className="explosion-rings" aria-hidden="true">
              <span className="explosion-ring ring-1" />
              <span className="explosion-ring ring-2" />
              <span className="explosion-ring ring-3" />
            </div>

            <div className="explosion-smoke" aria-hidden="true">
              {SMOKE_PUFFS.map((puff, i) => (
                <span
                  key={i}
                  className={cn('smoke-puff', `smoke-${puff.shade}`)}
                  style={
                    {
                      '--puff-angle': `${puff.angle}deg`,
                      '--puff-dist': `${puff.distance}px`,
                      '--puff-size': `${puff.size}px`,
                      '--delay': `${puff.delay}ms`,
                    } as CSSProperties
                  }
                />
              ))}
            </div>

            <div className="explosion-cloud" aria-hidden="true">
              <svg
                viewBox="0 0 400 400"
                className="explosion-starburst"
                focusable="false"
              >
                <polygon
                  points={STAR_OUTER_POINTS}
                  fill="var(--color-danger)"
                  stroke="var(--color-ink)"
                  strokeWidth="7"
                  strokeLinejoin="round"
                />
                <polygon
                  points={STAR_MID_POINTS}
                  fill="var(--color-boom-burst)"
                  stroke="var(--color-ink)"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <polygon
                  points={STAR_CORE_POINTS}
                  fill="var(--color-paper-3)"
                  stroke="var(--color-boom-ray)"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
              </svg>
              <Flame
                className="explosion-cloud-burst size-[min(62vw,420px)]"
                strokeWidth={1.6}
              />
            </div>

            <div className="explosion-sparks" aria-hidden="true">
              {SPARK_PARTICLES.map((p, i) => (
                <i
                  key={i}
                  className={cn('spark', `spark-${p.kind}`, `spark-${p.tone}`)}
                  style={
                    {
                      '--ray': `${p.angle}deg`,
                      '--dist': `${p.distance}px`,
                      '--delay': `${p.delay}ms`,
                      '--dur': `${p.duration}ms`,
                      '--size': `${p.size}px`,
                      '--spin': `${p.spin}deg`,
                    } as CSSProperties
                  }
                />
              ))}
            </div>

            <section className="explosion-message" role="alert">
              <button
                type="button"
                className="absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-amber"
                aria-label="ปิดผลระเบิด"
                onClick={() => setExplosion(null)}
              >
                <X className="size-5" aria-hidden="true" />
              </button>
              <div className="explosion-bomb-card" aria-hidden="true">
                <CardArt type="bomb" className="size-24 sm:size-28" />
              </div>
              <b className="boom-word block">BOOM!</b>
              <h2 className="mx-auto mt-2 max-w-md break-words text-2xl font-extrabold text-ink sm:text-3xl">
                {explosion.mine
                  ? 'คุณโดนเหมียวระเบิด'
                  : `${explosion.names} ระเบิดแล้ว`}
              </h2>
              <p className="mt-2 mb-6 text-sm font-medium text-ink-2">
                ไม่มี Defuse ออกจากรอบนี้
              </p>
              <button
                type="button"
                className="meow-btn inline-flex min-h-11 items-center justify-center bg-coral px-6 py-2.5 text-sm font-bold text-ink"
                onClick={() => setExplosion(null)}
              >
                {explosion.mine ? 'ดูเพื่อนเล่นต่อ' : 'รับทราบ'}
              </button>
            </section>
          </div>
        </div>
      )}
    </>
  );
}
