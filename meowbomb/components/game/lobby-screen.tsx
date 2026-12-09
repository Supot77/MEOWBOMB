'use client';

import {
  Check,
  Clock,
  Crown,
  Eye,
  LogOut,
  Play,
  Plus,
  UserPlus,
  WifiOff,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { PlayerAvatar } from './card-art';
import RoomHeader from './room-header';
import type { RoomState } from './types';

export default function LobbyScreen({
  room,
  busy,
  onReady,
  onStart,
  onTakeSeat,
  onToSpectator,
  onLeave,
  onCloseRoom,
}: {
  room: RoomState;
  busy: boolean;
  onReady: (ready: boolean) => void;
  onStart: () => void;
  onTakeSeat: () => void;
  onToSpectator: () => void;
  onLeave: () => void;
  onCloseRoom: () => void;
}) {
  const me = room.playerId;
  const self = room.players.find((p) => p.id === me);
  const spectators = room.spectators ?? [];
  const meSpectator = spectators.find((s) => s.id === me);
  const isSpectator = Boolean(room.isSpectator || (!self && meSpectator));
  const connected = room.players.filter((p) => p.connected);
  const canStart =
    me === room.host &&
    connected.length >= 2 &&
    connected.every((p) => p.ready);

  return (
    <section className="pb-16">
      <RoomHeader
        code={room.code}
        playerCount={room.players.length}
        spectatorCount={spectators.length}
        isHost={room.host === me}
        busy={busy}
        onCloseRoom={onCloseRoom}
      />

      <div className="pt-8">
        <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">
          รอแมวให้ครบวง
        </h1>
        <p className="mt-2 text-sm text-ink-2 sm:text-base">
          แชร์ลิงก์หรือรหัสห้องให้เพื่อน แล้วกดพร้อมเมื่ออยากเริ่มเล่น (ระบบจะสุ่มผู้เล่นคนแรกให้อัตโนมัติ)
        </p>

        {isSpectator && (
          <div
            role="status"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-ink bg-lavender p-4 shadow-(--shadow-sm)"
          >
            <div className="flex items-center gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-ink bg-paper-3 text-ink">
                <Eye className="size-5" aria-hidden="true" />
              </span>
              <div>
                <b className="block text-sm font-extrabold text-ink">
                  คุณอยู่ในโหมดผู้ชม (Spectator)
                </b>
                <p className="text-xs text-ink-2">
                  {room.players.length < 5
                    ? 'มีที่นั่งว่างในวง กด “เข้าร่วมเล่น” เพื่อลงเล่นรอบถัดไปได้ หรือรอชมต่อได้เลย'
                    : 'ที่นั่งเล่นครบ 5 คนแล้ว คุณสามารถรอชมรอบถัดไปได้'}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="my-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {room.players.map((p) => (
            <div
              key={p.id}
              className={cn(
                'flex flex-col items-center gap-3 rounded-2xl border-2 border-ink bg-paper-3 p-4 text-center shadow-(--shadow-sm)',
                p.ready && 'bg-mint/45',
                !p.connected && 'opacity-65'
              )}
            >
              <PlayerAvatar avatar={p.avatar} size="lg" />
              <div className="min-w-0 max-w-full space-y-1">
                <b className="block truncate text-sm font-bold text-ink">
                  {p.name}
                  {p.id === me ? ' (คุณ)' : ''}
                </b>
                <div className="flex flex-wrap items-center justify-center gap-1 text-xs">
                  {p.id === room.host && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-ink bg-amber px-2 py-0.5 font-semibold text-ink">
                      <Crown className="size-3" aria-hidden="true" />
                      <span>เจ้าของห้อง</span>
                    </span>
                  )}
                  <span
                    className={cn(
                      'inline-flex items-center gap-1 rounded-full border border-ink px-2 py-0.5 font-semibold',
                      p.ready
                        ? 'bg-mint text-ink'
                        : 'bg-paper text-ink-2'
                    )}
                  >
                    {p.ready ? (
                      <Check className="size-3" aria-hidden="true" />
                    ) : (
                      <Clock className="size-3" aria-hidden="true" />
                    )}
                    <span>{p.ready ? 'พร้อมแล้ว' : 'กำลังเตรียมตัว'}</span>
                  </span>
                </div>
                {!p.connected && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
                    <WifiOff className="size-3" aria-hidden="true" />
                    <span>หลุดการเชื่อมต่อ</span>
                  </span>
                )}
              </div>
            </div>
          ))}

          {Array.from({ length: Math.max(0, 5 - room.players.length) }, (_, i) => (
            <div
              key={`empty-${i}`}
              className="flex min-h-44 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/35 bg-paper-2/50 p-4 text-ink-2"
            >
              <Plus className="size-6 opacity-60" aria-hidden="true" />
              <span className="text-xs font-semibold">ที่นั่งว่าง</span>
            </div>
          ))}
        </div>

        {spectators.length > 0 && (
          <section
            aria-label="รายชื่อผู้ชมในห้อง"
            className="mb-6 rounded-2xl border-2 border-ink/30 bg-paper-2 p-4"
          >
            <div className="mb-2.5 flex items-center gap-2 text-xs font-extrabold text-ink-2">
              <Eye className="size-4" aria-hidden="true" />
              <span>ผู้ชมในห้อง ({spectators.length} คน)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {spectators.map((s) => (
                <div
                  key={s.id}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-paper-3 px-3 py-1.5 text-xs font-bold text-ink',
                    !s.connected && 'opacity-60'
                  )}
                >
                  <PlayerAvatar avatar={s.avatar} size="sm" className="size-6" />
                  <span>
                    {s.name}
                    {s.id === me ? ' (คุณ)' : ''}
                  </span>
                  {!s.connected && (
                    <WifiOff
                      className="size-3.5 text-danger"
                      aria-label="หลุดการเชื่อมต่อ"
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-center gap-3">
          {isSpectator ? (
            room.players.length < 5 && (
              <button
                type="button"
                disabled={busy}
                onClick={onTakeSeat}
                className="meow-btn inline-flex min-h-12 items-center gap-2 bg-coral px-6 py-3 text-sm font-bold text-ink"
              >
                <UserPlus className="size-4" aria-hidden="true" />
                <span>เข้าร่วมเล่น</span>
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => onReady(!self?.ready)}
                className={cn(
                  'meow-btn inline-flex min-h-12 items-center gap-2 px-6 py-3 text-sm font-bold text-ink',
                  self?.ready ? 'bg-paper-3' : 'bg-coral'
                )}
              >
                <Check className="size-4" aria-hidden="true" />
                <span>{self?.ready ? 'ยังไม่พร้อม' : 'พร้อมแล้ว'}</span>
              </button>

              {me === room.host && (
                <button
                  type="button"
                  disabled={busy || !canStart}
                  onClick={onStart}
                  className="meow-btn inline-flex min-h-12 items-center gap-2 bg-mint px-6 py-3 text-sm font-bold text-ink"
                >
                  <Play className="size-4" aria-hidden="true" />
                  <span>เริ่มเกม</span>
                </button>
              )}

              {room.players.length > 1 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={onToSpectator}
                  className="meow-btn inline-flex min-h-12 items-center gap-2 bg-paper-3 px-4 py-3 text-sm font-semibold text-ink"
                >
                  <Eye className="size-4" aria-hidden="true" />
                  <span>สลับเป็นผู้ชม</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={onLeave}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-ink-2 hover:bg-paper-2 hover:text-ink"
          >
            <LogOut className="size-4" aria-hidden="true" />
            <span>ออกจากห้อง</span>
          </button>
        </div>

        {!isSpectator && me === room.host && !canStart && (
          <p className="mt-3 text-xs font-medium text-ink-2">
            {connected.length < 2
              ? 'ต้องมีผู้เล่นออนไลน์อย่างน้อย 2 คนจึงจะเริ่มเกมได้'
              : 'รอผู้เล่นที่ออนไลน์ทุกคนกดพร้อมก่อนเริ่มเกม'}
          </p>
        )}
      </div>
    </section>
  );
}
