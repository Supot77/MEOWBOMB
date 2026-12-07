'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, Cat, Clock, Flame, Play, Trophy, X } from 'lucide-react';
import { beginsMyTurn, newExplosions, type CueGame } from '../../lib/game-cues';
import { cn } from '../../lib/utils';

export default function GameCues({
  game,
  me,
}: {
  game: CueGame;
  me: string;
}) {
  const previous = useRef<CueGame | null>(null);
  const [turn, setTurn] = useState(false);
  const [turnTick, setTurnTick] = useState(0);
  const [explosion, setExplosion] = useState<{
    names: string;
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
            <small className="block text-xs text-ink-2 tabular-nums">
              {mine ? 'คุณ' : 'ผู้เล่นคนนี้'}เหลือ {game.turnsOwed} เทิร์น
              {game.phase !== 'turn' ? ' (กำลังทำแอคชั่น)' : ''}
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
