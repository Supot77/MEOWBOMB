'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, Bomb, Cat, Clock, Dices, Flame, Play, ShieldCheck, Trophy, X } from 'lucide-react';
import { beginsMyTurn, newBombDefused, newExplosions, type CueGame } from '../../lib/game-cues';
import { cn } from '../../lib/utils';

export default function GameCues({
  game,
  me,
  isOpeningTurn = false,
}: {
  game: CueGame;
  me: string;
  isOpeningTurn?: boolean;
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
    const timer = setTimeout(() => setExplosion(null), 5200);
    return () => clearTimeout(timer);
  }, [explosion]);

  useEffect(() => {
    if (!defuseCue) return;
    const timer = setTimeout(() => setDefuseCue(null), 2800);
    return () => clearTimeout(timer);
  }, [defuseCue]);

  const mine = game.currentPlayerId === me && game.phase !== 'finished';
  const currentPlayer = game.players.find(
    (p) => p.id === game.currentPlayerId
  );

  return (
    <>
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
            เหลือ {game.turnsOwed} เทิร์น เลือกไพ่หรือจั่วเพื่อเล่นต่อ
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
          <div className="explosion-cloud" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <i
                key={i}
                style={
                  {
                    '--ray': `${i * 30}deg`,
                    '--delay': `${i * 12}ms`,
                  } as CSSProperties
                }
              />
            ))}
            <Flame
              className="explosion-cloud-burst size-[min(70vw,520px)]"
              strokeWidth={1.5}
            />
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
            <b className="boom-word block">BOOM!</b>
            <h2 className="mx-auto mt-2 max-w-md break-words text-2xl font-bold text-ink">
              {explosion.mine
                ? 'คุณโดนเหมียวระเบิด'
                : `${explosion.names} ระเบิดแล้ว`}
            </h2>
            <p className="mt-2 mb-6 text-sm text-ink-2">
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
      )}
    </>
  );
}
