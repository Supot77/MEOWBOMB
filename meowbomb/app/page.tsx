'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, BookOpen, Check, X } from 'lucide-react';
import type { Card, CardType } from '../lib/game';
import GameTable from '../components/game/game-table';
import HelpDialog from '../components/game/help-dialog';
import LandingScreen from '../components/game/landing-screen';
import LobbyScreen from '../components/game/lobby-screen';
import type { GameActionInput, RoomState } from '../components/game/types';

type ApiResponse = Partial<RoomState> & {
  error?: string;
  errorCode?: string;
};

export default function Page() {
  const [s, setS] = useState<RoomState | null>(null);
  const [token, setToken] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [avatar, setAvatar] = useState('cat1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [target, setTarget] = useState('');
  const [request, setRequest] = useState<CardType>('defuse');
  const [position, setPosition] = useState(0);
  const [help, setHelp] = useState(false);
  const [arrivals, setArrivals] = useState<string[]>([]);
  const [motion, setMotion] = useState<'draw' | 'play' | 'shuffle' | 'deck_shuffle' | null>(null);
  const [shuffleTick, setShuffleTick] = useState(0);
  const [deckShuffleTick, setDeckShuffleTick] = useState(0);
  const [actionNotice, setActionNotice] = useState('');
  const [roomFull, setRoomFull] = useState(false);

  const turnKey = s?.game
    ? `${s.game.currentPlayerId}:${s.game.privatePrompt?.type ?? ''}:${s.game.turnsOwed}`
    : '';
  const [prevTurnKey, setPrevTurnKey] = useState(turnKey);
  if (prevTurnKey !== turnKey) {
    setPrevTurnKey(turnKey);
    if (selected.length > 0) setSelected([]);
    if (shuffleTick > 0) setShuffleTick(0);
    if (deckShuffleTick > 0) setDeckShuffleTick(0);
  }

  const latest = useRef({ s, token, code });
  const actionLock = useRef(false);
  const pollLock = useRef(false);
  const pollAbort = useRef<AbortController | null>(null);
  const stateEpoch = useRef(0);

  useEffect(() => {
    latest.current = { s, token, code };
  }, [s, token, code]);

  const api = useCallback(
    async (
      op: string,
      extra: Record<string, unknown> = {},
      silent = false
    ) => {
      const isPoll = op === 'state' && silent;
      if (isPoll) {
        if (pollLock.current || actionLock.current) return;
        pollLock.current = true;
      } else {
        if (actionLock.current) return;
        actionLock.current = true;
        pollAbort.current?.abort();
        pollAbort.current = null;
        stateEpoch.current++;
      }
      if (!silent) setBusy(true);

      const epochAtStart = stateEpoch.current;
      const controller = isPoll ? new AbortController() : null;
      if (controller) pollAbort.current = controller;

      try {
        const sendRequest = async (overrideRevision?: number) => {
          const current = latest.current;
          return fetch('/api/room', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller?.signal,
            body: JSON.stringify({
              op,
              code: current.s?.code ?? current.code,
              token: current.token,
              revision: overrideRevision ?? current.s?.revision,
              requestId: crypto.randomUUID(),
              ...extra,
            }),
          });
        };

        let res = await sendRequest();
        let data = (await res.json()) as ApiResponse;

        if (isPoll && epochAtStart !== stateEpoch.current) {
          return;
        }

        const actionInput = extra.input as GameActionInput | undefined;
        if (
          !isPoll &&
          res.status === 409 &&
          op === 'action' &&
          actionInput?.type === 'nope' &&
          data.code &&
          data.game?.phase === 'response' &&
          typeof data.revision === 'number' &&
          data.game.hand.some((c) => c.id === actionInput.cardId)
        ) {
          res = await sendRequest(data.revision);
          data = (await res.json()) as ApiResponse;
        }

        if (data.code && data.players && data.playerId !== undefined) {
          const nextState = data as RoomState;
          const old = latest.current.s?.game;
          if (old && nextState.game) {
            const added = nextState.game.hand.filter(
              (c: Card) => !old.hand.some((o: Card) => o.id === c.id)
            );
            const handOrderChanged =
              old.phase === 'pair_shuffle' &&
              nextState.game.phase === 'pair_shuffle' &&
              old.hand.map((c) => c.id).join('|') !==
                nextState.game.hand.map((c) => c.id).join('|');
            const deckShuffleChanged =
              nextState.game.phase === 'shuffle' &&
              (old.phase !== 'shuffle' ||
                (nextState.game.pending?.shuffleCount ?? 0) >
                  (old.pending?.shuffleCount ?? 0));
            if (added.length) {
              setArrivals(added.map((c: Card) => c.id));
              setMotion('draw');
            } else if (nextState.game.discard.length > old.discard.length) {
              setMotion('play');
            } else if (
              deckShuffleChanged ||
              (!isPoll &&
                op === 'action' &&
                actionInput?.type === 'shuffle_deck')
            ) {
              setMotion('deck_shuffle');
              setDeckShuffleTick((t) => t + 1);
            } else if (
              handOrderChanged ||
              (!isPoll &&
                op === 'action' &&
                actionInput?.type === 'pair_shuffle')
            ) {
              setMotion('shuffle');
              setShuffleTick((t) => t + 1);
            }
          }
          setS(nextState);
          setRoomFull(false);
          if (nextState.token) {
            setToken(nextState.token);
            sessionStorage.setItem(
              'meowbomb',
              JSON.stringify({ code: nextState.code, token: nextState.token })
            );
          }
          setSelected((prev) =>
            prev.filter((id) =>
              nextState.game?.hand.some((c: Card) => c.id === id)
            )
          );
        }

        if (
          (res.status === 410 &&
            ['ROOM_EXPIRED', 'ROOM_CLOSED'].includes(data.errorCode ?? '')) ||
          (res.status === 401 && data.errorCode === 'SESSION_INVALID')
        ) {
          setS(null);
          setToken('');
          setSelected([]);
          setRoomFull(false);
          sessionStorage.removeItem('meowbomb');
          setError(data.error ?? 'ห้องไม่อยู่แล้ว');
          return;
        }

        if (!res.ok) {
          if (data.errorCode === 'ROOM_FULL') {
            setRoomFull(true);
          }
          throw new Error(data.error ?? 'คำสั่งไม่สำเร็จ');
        }

        if (op === 'join' && data.isSpectator) {
          setActionNotice(
            data.game
              ? 'เข้าชมเกมในโหมด Spectator แล้ว'
              : 'เข้าร่วมในโหมด Spectator แล้ว'
          );
        } else if (op === 'action' && actionInput?.type === 'pass') {
          setActionNotice('กดผ่านสำเร็จ');
        }
        if (!silent) {
          setError('');
          setRoomFull(false);
        }
        if (op === 'leave') {
          setS(null);
          setToken('');
          setSelected([]);
          setRoomFull(false);
          sessionStorage.removeItem('meowbomb');
        }
        return data;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') {
          return;
        }
        if (!silent) {
          setError(e instanceof Error ? e.message : 'เชื่อมต่อไม่สำเร็จ');
        }
      } finally {
        if (isPoll) {
          pollLock.current = false;
          if (pollAbort.current === controller) {
            pollAbort.current = null;
          }
        } else {
          actionLock.current = false;
        }
        if (!silent) setBusy(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const invite = new URLSearchParams(location.search).get('room');
    if (invite) {
      queueMicrotask(() => {
        if (active) setCode(invite.toUpperCase());
      });
    }

    try {
      const raw = sessionStorage.getItem('meowbomb');
      const saved = raw ? (JSON.parse(raw) as { code: string; token: string } | null) : null;
      if (saved?.code && saved?.token) {
        queueMicrotask(() => {
          if (!active) return;
          setToken(saved.token);
          setCode(saved.code);
        });
        fetch('/api/room', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ op: 'state', ...saved }),
        })
          .then((r) => r.json() as Promise<ApiResponse>)
          .then((d) => {
            if (!active) return;
            if (d.code && d.players && d.playerId !== undefined) {
              setS(d as RoomState);
            } else {
              sessionStorage.removeItem('meowbomb');
              setToken('');
              setError('ห้องเดิมปิดแล้ว สร้างหรือเข้าห้องใหม่ได้');
            }
          })
          .catch(() => {
            if (active) setError('เชื่อมต่อห้องเดิมไม่ได้');
          });
      }
    } catch {
      // Ignore storage access errors in restricted browsers.
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const refresh = () => {
      if (latest.current.s && !document.hidden) {
        void api('state', {}, true);
      }
    };
    const timer = setInterval(refresh, 850);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [api]);

  useEffect(() => {
    if (!motion) return;
    const t = setTimeout(() => {
      setMotion(null);
      setArrivals([]);
    }, 900);
    return () => clearTimeout(t);
  }, [motion, s?.game?.discard.length, shuffleTick, deckShuffleTick]);

  useEffect(() => {
    if (!actionNotice) return;
    const timer = setTimeout(() => setActionNotice(''), 3500);
    return () => clearTimeout(timer);
  }, [actionNotice, s?.game?.pending?.deadline]);

  const sendAction = (input: GameActionInput) => {
    void api('action', { input });
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col px-[4%] sm:px-[5%]">
      <header
        className={`flex items-center justify-between gap-4 border-b-2 border-ink ${
          s?.game ? 'py-2 sm:py-2.5' : 'py-4 sm:py-5'
        }`}
      >
        <Link href="/" className="group inline-block no-underline">
          <span className="block font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            MEOW<span className="text-accent-deep">BOMB</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setHelp(true)}
          className="meow-btn inline-flex min-h-10 items-center gap-2 bg-paper-3 px-3.5 py-1.5 text-sm font-semibold text-ink sm:min-h-11 sm:px-4 sm:py-2"
        >
          <BookOpen className="size-4" aria-hidden="true" />
          <span>กติกาและวิธีเล่น</span>
        </button>
      </header>

      {error && (
        <div
          role="status"
          className="sticky top-3 z-40 mt-4 flex items-center justify-between gap-3 rounded-xl border-2 border-ink bg-amber px-4 py-3 text-sm font-semibold text-ink shadow-(--shadow-sm)"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <button
            type="button"
            aria-label="ปิดข้อความแจ้งเตือน"
            onClick={() => setError('')}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-paper"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {actionNotice && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-4 left-1/2 z-50 inline-flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-xl border-2 border-success-ink bg-success-bg px-5 py-3 text-sm font-bold text-success-ink shadow-(--shadow-sm)"
        >
          <Check className="size-4 shrink-0" aria-hidden="true" />
          <span>{actionNotice}</span>
        </div>
      )}

      <HelpDialog open={help} onOpenChange={setHelp} />

      <div className="flex-1">
        {!s ? (
          <LandingScreen
            name={name}
            onNameChange={setName}
            code={code}
            onCodeChange={(nextCode) => {
              setCode(nextCode);
              setRoomFull(false);
            }}
            avatar={avatar}
            onAvatarChange={setAvatar}
            busy={busy}
            roomFull={roomFull}
            onCreate={() => void api('create', { name: name.trim(), avatar })}
            onJoin={() => void api('join', { name: name.trim(), code, avatar })}
            onSpectate={() =>
              void api('join', { name: name.trim(), code, avatar, spectate: true })
            }
          />
        ) : !s.game ? (
          <LobbyScreen
            room={s}
            busy={busy}
            onReady={(ready) => void api('ready', { ready })}
            onStart={() => void api('start')}
            onTakeSeat={() => void api('take_seat')}
            onToSpectator={() => void api('to_spectator')}
            onLeave={() => void api('leave')}
            onCloseRoom={() => void api('close')}
          />
        ) : (
          <GameTable
            room={s}
            selected={selected}
            onSelect={setSelected}
            target={target}
            onTargetChange={setTarget}
            request={request}
            onRequestChange={setRequest}
            position={position}
            onPositionChange={setPosition}
            arrivals={arrivals}
            motion={motion}
            shuffleTick={shuffleTick}
            deckShuffleTick={deckShuffleTick}
            busy={busy}
            onAction={sendAction}
            onReplay={() => void api('replay')}
            onAbandon={() => void api('abandon')}
            onLeave={() => void api('leave')}
            onCloseRoom={() => void api('close')}
            onError={setError}
          />
        )}
      </div>

      {!s?.game && (
        <footer className="mt-8 flex items-center justify-between gap-4 border-t-2 border-ink py-5 text-xs text-ink-2">
          <span className="font-display text-sm font-bold text-ink">
            MEOWBOMB
          </span>
          <span>2–5 คน</span>
        </footer>
      )}
    </main>
  );
}
