import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register(
  `data:text/javascript,${encodeURIComponent(`
    import { existsSync } from 'node:fs';
    import { fileURLToPath } from 'node:url';
    export async function resolve(specifier, context, nextResolve) {
      if ((specifier.startsWith('./') || specifier.startsWith('../')) && !specifier.endsWith('.ts')) {
        try {
          return await nextResolve(specifier, context);
        } catch (err) {
          if (err && err.code === 'ERR_MODULE_NOT_FOUND' && context.parentURL) {
            const candidate = new URL(specifier + '.ts', context.parentURL);
            if (existsSync(fileURLToPath(candidate))) {
              return nextResolve(specifier + '.ts', context);
            }
          }
          throw err;
        }
      }
      return nextResolve(specifier, context);
    }
  `)}`
);

const {
  joinRoom,
  mutate,
  snapshot,
  MAX_SPECTATORS,
  SPECTATOR_STALE_MS,
} = await import('../lib/rooms.ts');
const { HOST_OFFLINE_MS } = await import('../lib/room-policy.ts');

function makeRoom(now = 1_000_000) {
  return {
    code: 'ABC123',
    revision: 0,
    host: 'p1',
    players: [
      { id: 'p1', name: 'Cat1', avatar: 'cat1', hash: 'h1', ready: true, seen: now },
      { id: 'p2', name: 'Cat2', avatar: 'cat2', hash: 'h2', ready: true, seen: now },
    ],
    spectators: [],
    game: null,
    requests: [],
    votes: [],
    updated: now,
  };
}

test('joining an active game admits newcomer as spectator without affecting players', () => {
  const now = 1_000_000;
  const r = makeRoom(now);
  mutate(r, 'p1', { op: 'start' }, now);
  assert.ok(r.game);

  const role = joinRoom(r, { id: 's1', name: 'LateCat', avatar: 'cat3', hash: 'hs1' }, {}, now + 100);
  assert.equal(role, 'spectator');
  assert.equal(r.players.length, 2);
  assert.equal(r.spectators?.length, 1);

  const specSnap = snapshot(r, 's1', now + 100);
  assert.equal(specSnap.isSpectator, true);
  assert.equal(specSnap.players.length, 2);
  assert.equal(specSnap.spectators.length, 1);
  assert.equal(specSnap.spectators[0].connected, true);
  assert(!('hash' in specSnap.spectators[0]));
  assert(!('hash' in specSnap.players[0]));
  assert.deepEqual(specSnap.game?.hand, []);
  assert.equal(specSnap.game?.privatePrompt, null);

  const playerSnap = snapshot(r, 'p1', now + 100);
  assert.equal(playerSnap.isSpectator, false);
  assert.equal(playerSnap.spectators.length, 1);
});

test('full 5-player room rejects active game join as spectator even at 5 players, and lobby full prompts ROOM_FULL unless spectate=true', () => {
  const now = 1_000_000;
  const r = makeRoom(now);
  for (let i = 3; i <= 5; i++) {
    const role = joinRoom(r, { id: `p${i}`, name: `Cat${i}`, avatar: 'cat1', hash: `h${i}` }, {}, now);
    assert.equal(role, 'player');
    mutate(r, `p${i}`, { op: 'ready', ready: true }, now);
  }
  assert.throws(
    () => joinRoom(r, { id: 'p6', name: 'Cat6', avatar: 'cat2', hash: 'h6' }, {}, now),
    (err) => err instanceof Error && err.code === 'ROOM_FULL'
  );

  // Explicit spectate works in a full lobby
  const lobbySpec = joinRoom(r, { id: 's-lobby', name: 'Watcher', avatar: 'future', hash: 'hsl' }, { spectate: true }, now);
  assert.equal(lobbySpec, 'spectator');

  // Auto-spectate works once a 5-player game is started
  mutate(r, 'p1', { op: 'start' }, now);
  const gameSpec = joinRoom(r, { id: 's-game', name: 'Late6', avatar: 'cat5', hash: 'hsg' }, {}, now);
  assert.equal(gameSpec, 'spectator');
  assert.equal(r.spectators?.length, 2);
});

test('spectators cannot act, vote abandon, start, ready, close, or inherit host, but can leave mid-game', () => {
  const now = 1_000_000;
  const r = makeRoom(now);
  mutate(r, 'p1', { op: 'start' }, now);
  joinRoom(r, { id: 's1', name: 'Spec1', avatar: 'cat4', hash: 'hs1' }, {}, now);

  assert.throws(() => mutate(r, 's1', { op: 'action', input: { type: 'draw' } }, now));
  assert.throws(() => mutate(r, 's1', { op: 'abandon' }, now));
  assert.throws(() => mutate(r, 's1', { op: 'close' }, now));
  assert.throws(() => mutate(r, 's1', { op: 'ready', ready: true }, now));
  assert.throws(() => mutate(r, 's1', { op: 'start' }, now));
  assert.throws(() => mutate(r, 's1', { op: 'take_seat' }, now));

  // Even when p1 goes offline for HOST_OFFLINE_MS and p2 is offline too, spectator never becomes host
  const later = now + HOST_OFFLINE_MS + 1000;
  mutate(r, 's1', { op: 'state' }, later);
  assert.equal(r.host, 'p1');

  // Spectators do not block connected players from abandoning the game
  mutate(r, 'p1', { op: 'abandon' }, later + 10);
  assert.ok(r.game);
  mutate(r, 'p2', { op: 'abandon' }, later + 20);
  assert.equal(r.game, null);

  // Start another round and verify spectator can leave mid-game cleanly without error
  mutate(r, 'p1', { op: 'ready', ready: true }, later + 30);
  mutate(r, 'p2', { op: 'ready', ready: true }, later + 30);
  mutate(r, 'p1', { op: 'start' }, later + 30);
  assert.ok(r.game);
  mutate(r, 's1', { op: 'leave' }, later + 40);
  assert.equal(r.spectators?.length, 0);
  assert.ok(r.game);
  assert.equal(r.players.length, 2);
});

test('spectator remains after replay, can take an open seat in lobby, and seated players can switch to spectator', () => {
  const now = 1_000_000;
  const r = makeRoom(now);
  mutate(r, 'p1', { op: 'start' }, now);
  joinRoom(r, { id: 's1', name: 'LateCat', avatar: 'cat3', hash: 'hs1' }, {}, now);

  // Finish the game so host can replay
  r.game.phase = 'finished';
  r.game.winnerId = 'p1';
  mutate(r, 'p1', { op: 'replay' }, now + 100);
  assert.equal(r.game, null);
  assert.equal(r.spectators?.length, 1);

  // Spectator joins the open seat for next round
  mutate(r, 's1', { op: 'take_seat' }, now + 200);
  assert.equal(r.spectators?.length, 0);
  assert.equal(r.players.length, 3);
  assert.equal(r.players[2].id, 's1');
  assert.equal(r.players[2].ready, false);

  // Seated host can switch to spectator in lobby when > 1 player, transferring host
  mutate(r, 'p1', { op: 'to_spectator' }, now + 300);
  assert.equal(r.players.length, 2);
  assert.equal(r.host, 'p2');
  assert.equal(r.spectators?.length, 1);
  assert.equal(r.spectators?.[0].id, 'p1');

  // Remaining players can start while p1 stays in spectators
  mutate(r, 'p2', { op: 'ready', ready: true }, now + 400);
  mutate(r, 's1', { op: 'ready', ready: true }, now + 400);
  mutate(r, 'p2', { op: 'start' }, now + 400);
  assert.equal(r.game?.players.length, 2);
  assert.equal(r.spectators?.length, 1);
  assert.equal(snapshot(r, 'p1', now + 400).isSpectator, true);
});

test('spectator cap prunes stale offline spectators before rejecting new spectators', () => {
  const now = 1_000_000;
  const r = makeRoom(now);
  mutate(r, 'p1', { op: 'start' }, now);

  for (let i = 0; i < MAX_SPECTATORS; i++) {
    joinRoom(r, { id: `s${i}`, name: `Spec${i}`, avatar: 'cat1', hash: `hs${i}` }, {}, now);
  }
  assert.equal(r.spectators?.length, MAX_SPECTATORS);

  // All spectators are still online -> 21st rejected
  assert.throws(() =>
    joinRoom(r, { id: 'extra', name: 'Extra', avatar: 'cat1', hash: 'hx' }, {}, now + 1000)
  );

  // Advance past stale threshold with one spectator refreshed and others offline
  const later = now + SPECTATOR_STALE_MS + 1;
  mutate(r, 's0', { op: 'state' }, later);
  mutate(r, 'p1', { op: 'state' }, later);
  const role = joinRoom(r, { id: 'fresh', name: 'Fresh', avatar: 'cat2', hash: 'hf' }, {}, later);
  assert.equal(role, 'spectator');
  assert.equal(r.spectators?.length, 2);
  assert.deepEqual(
    r.spectators?.map((s) => s.id),
    ['s0', 'fresh']
  );
});
