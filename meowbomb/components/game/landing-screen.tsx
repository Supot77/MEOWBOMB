'use client';

import { useRef, useState } from 'react';
import { Eye, LogIn, Plus, ShieldCheck } from 'lucide-react';
import { AVATAR_CHOICES, getCardMeta } from '../../lib/card-catalog';
import { cn } from '../../lib/utils';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { CardArt, PlayerAvatar } from './card-art';

const HERO_CARDS = [
  { type: 'bomb', tilt: '-rotate-3 translate-y-1', bg: 'bg-coral-soft' },
  { type: 'defuse', tilt: 'rotate-2 -translate-y-0.5', bg: 'bg-mint' },
  { type: 'nope', tilt: '-rotate-2 translate-y-0.5', bg: 'bg-amber' },
  { type: 'future', tilt: 'rotate-3 translate-y-1', bg: 'bg-lavender' },
];

export default function LandingScreen({
  name,
  onNameChange,
  code,
  onCodeChange,
  avatar,
  onAvatarChange,
  busy,
  roomFull = false,
  onCreate,
  onJoin,
  onSpectate,
}: {
  name: string;
  onNameChange: (value: string) => void;
  code: string;
  onCodeChange: (value: string) => void;
  avatar: string;
  onAvatarChange: (value: string) => void;
  busy: boolean;
  roomFull?: boolean;
  onCreate: () => void;
  onJoin: () => void;
  onSpectate: () => void;
}) {
  const [nameTouched, setNameTouched] = useState(false);
  const [codeTouched, setCodeTouched] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const trimmedName = name.trim();
  const nameInvalid = nameTouched && !trimmedName;
  const codeInvalid = codeTouched && code.length !== 6;
  const selectedAvatar =
    AVATAR_CHOICES.find((item) => item.id === avatar) ?? AVATAR_CHOICES[0];

  function handleCreate() {
    setNameTouched(true);
    if (!trimmedName) {
      nameRef.current?.focus();
      return;
    }
    onCreate();
  }

  function handleJoin(spectateOnly = false) {
    setNameTouched(true);
    setCodeTouched(true);
    if (!trimmedName) {
      nameRef.current?.focus();
      return;
    }
    if (code.length !== 6) {
      codeRef.current?.focus();
      return;
    }
    if (spectateOnly) {
      onSpectate();
    } else {
      onJoin();
    }
  }

  return (
    <section className="grid grid-cols-1 items-center gap-8 py-8 lg:grid-cols-[1.15fr_0.95fr] lg:gap-12 lg:py-12">
      <div className="min-w-0 space-y-6">
        <div className="space-y-4">
          <h1 className="text-[clamp(38px,5.2vw,64px)] font-extrabold leading-[1.14] tracking-tight text-ink">
            เพื่อนรัก
            <br />
            อย่าเพิ่งระเบิด
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-ink-2 sm:text-lg">
            เกมไพ่เหมียวระเบิดสำหรับเล่นกับเพื่อน 2 ถึง 5 คน ตั้งห้อง
            ส่งลิงก์ให้เพื่อน แล้วมาลุ้นว่าใครจะรอด
          </p>
        </div>

        {/* Real product showcase using the hand-drawn card-atlas art */}
        <div className="table-felt relative overflow-hidden p-5 sm:p-6">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <div className="overflow-hidden rounded-2xl border-2 border-ink bg-paper-3 p-1.5 shadow-(--shadow-card)">
                <CardArt type="party" className="size-20 sm:size-24" />
              </div>
              <div className="space-y-1 text-left">
                <span className="inline-block rounded-full border-2 border-ink bg-mint px-3 py-0.5 text-xs font-bold text-ink">
                  ชุดพื้นฐานและการ์ดเสริม 62 ใบ
                </span>
                <p className="text-sm font-bold text-ink">
                  เปิดวงบนมือถือหรือคอม
                </p>
                <p className="text-xs text-ink-2">
                  จั่ว ลุ้น Nope 15 วินาที ปลดชนวน
                </p>
              </div>
            </div>

            <div
              className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-4 sm:gap-3"
              aria-hidden="true"
            >
              {HERO_CARDS.map((card) => {
                const meta = getCardMeta(card.type);
                return (
                  <div
                    key={card.type}
                    className={cn(
                      'min-w-0 rounded-xl border-2 border-ink p-1.5 shadow-(--shadow-sm)',
                      card.bg,
                      card.tilt
                    )}
                  >
                    <CardArt type={card.type} className="w-full" />
                    <span className="mt-1 block truncate text-center text-[11px] font-bold text-ink">
                      {meta.thai}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <section
        className="meow-panel w-full max-w-lg justify-self-center p-6 sm:p-8 lg:justify-self-end"
        aria-label="ตั้งห้องหรือเข้าร่วมวง"
      >
        <h2 className="text-2xl font-bold text-ink sm:text-3xl">
          คืนนี้ใครจะรอด?
        </h2>

        <div className="mt-5 space-y-5">
          <div>
            <Label
              htmlFor="player-name"
              className="text-sm font-semibold text-ink"
            >
              ชื่อเล่นของคุณ
            </Label>
            <Input
              ref={nameRef}
              id="player-name"
              maxLength={24}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              onBlur={() => setNameTouched(true)}
              placeholder="เช่น โมจิ"
              aria-invalid={nameInvalid}
              aria-describedby="player-name-help"
              className="mt-2 h-11 border-2 border-ink bg-paper text-base text-ink placeholder:text-muted-foreground"
            />
            <p
              id="player-name-help"
              className={cn(
                'mt-1 min-h-5 text-xs',
                nameInvalid ? 'font-semibold text-danger' : 'text-ink-2'
              )}
            >
              {nameInvalid
                ? 'กรอกชื่อเล่นก่อนสร้างหรือเข้าห้อง'
                : 'ความยาวไม่เกิน 24 ตัวอักษร'}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <span
                id="avatar-picker-label"
                className="text-sm font-semibold text-ink"
              >
                เลือกแมวประจำตัว
              </span>
              <span className="text-xs font-semibold text-ink-2">
                {selectedAvatar.label}
              </span>
            </div>
            <div
              role="radiogroup"
              aria-labelledby="avatar-picker-label"
              className="mt-2 grid grid-cols-4 gap-2"
            >
              {AVATAR_CHOICES.map((choice) => {
                const chosen = choice.id === selectedAvatar.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    aria-label={choice.label}
                    onClick={() => onAvatarChange(choice.id)}
                    className={cn(
                      'meow-btn flex min-h-14 flex-col items-center justify-center gap-1 p-1.5',
                      chosen
                        ? 'bg-mint ring-2 ring-mint-deep'
                        : 'bg-paper hover:bg-paper-2'
                    )}
                  >
                    <PlayerAvatar avatar={choice.id} size="sm" />
                    <span className="max-w-full text-[11px] font-semibold text-ink">
                      {choice.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={handleCreate}
            className="meow-btn flex min-h-12 w-full items-center justify-between bg-coral px-5 py-3 text-base font-bold text-ink"
          >
            <span>สร้างห้องใหม่</span>
            <Plus className="size-5" aria-hidden="true" />
          </button>

          <div className="relative flex items-center py-1">
            <div className="h-px flex-1 bg-ink/20" />
            <span className="px-3 text-xs font-semibold text-ink-2">
              หรือเข้าห้องของเพื่อน
            </span>
            <div className="h-px flex-1 bg-ink/20" />
          </div>

          <div>
            <Label
              htmlFor="room-code"
              className="text-sm font-semibold text-ink"
            >
              รหัสห้อง 6 หลัก
            </Label>
            <Input
              ref={codeRef}
              id="room-code"
              maxLength={6}
              value={code}
              onChange={(e) =>
                onCodeChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
              }
              onBlur={() => setCodeTouched(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !busy) {
                  handleJoin();
                }
              }}
              placeholder="ABC123"
              aria-invalid={codeInvalid}
              aria-describedby="room-code-help"
              className="mt-2 h-11 border-2 border-ink bg-paper font-display text-lg font-bold tabular-nums text-ink placeholder:text-muted-foreground"
            />
            <p
              id="room-code-help"
              className={cn(
                'mt-1 min-h-5 text-xs',
                codeInvalid ? 'font-semibold text-danger' : 'text-ink-2'
              )}
            >
              {codeInvalid
                ? 'รหัสห้องต้องมีครบ 6 ตัวอักษร'
                : 'ใส่รหัสจากเพื่อนหรือเปิดผ่านลิงก์เชิญ'}
            </p>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleJoin(false)}
              className="meow-btn flex min-h-12 w-full items-center justify-between bg-paper-3 px-5 py-3 text-base font-bold text-ink"
            >
              <span>เข้าร่วมวง</span>
              <LogIn className="size-5" aria-hidden="true" />
            </button>
            <p className="flex items-center gap-1.5 text-xs text-ink-2">
              <Eye className="size-3.5 shrink-0 text-ink-2" aria-hidden="true" />
              <span>หากเพื่อนกำลังเล่นอยู่ ระบบจะพาเข้าชมเกม (Spectator) ให้อัตโนมัติ</span>
            </p>
          </div>

          {roomFull && (
            <div className="space-y-2.5 rounded-2xl border-2 border-ink bg-lavender p-3.5 shadow-(--shadow-sm)">
              <p className="text-xs font-semibold text-ink">
                ที่นั่งเล่นครบ 5 คนแล้ว แต่ยังสามารถเข้าไปดูเพื่อนเล่นในโหมดผู้ชมได้
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleJoin(true)}
                className="meow-btn flex min-h-11 w-full items-center justify-between bg-paper-3 px-4 py-2 text-sm font-bold text-ink"
              >
                <span>เข้าชมแบบผู้ชม (Spectator)</span>
                <Eye className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-2">
            <ShieldCheck className="size-4 text-mint-deep" aria-hidden="true" />
            <span>ไม่ต้องสมัครสมาชิก ไพ่ในมือเห็นได้เฉพาะคุณ</span>
          </p>
        </div>
      </section>
    </section>
  );
}
