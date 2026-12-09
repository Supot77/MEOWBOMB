import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeBoardRing, nextShortestAngle } from '../lib/board-ring.ts';

function makePlayers(count) {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `Cat ${i + 1}`,
    avatar: 'cat1',
    alive: true,
    handCount: 8,
  }));
}

test('player view rotates ring so viewer sits at bottom and opponents follow clockwise order', () => {
  const players = makePlayers(4);
  const ring = computeBoardRing(players, 'p2', 'p3', false);

  assert.equal(ring.bottomPlayer?.id, 'p2');
  assert.deepEqual(
    ring.seats.map((s) => s.player.id),
    ['p3', 'p4', 'p1']
  );
  // 4-player opponent slots are Left (270), Top (0), Right (90)
  assert.deepEqual(
    ring.seats.map((s) => s.angleDeg),
    [270, 0, 90]
  );
  assert.equal(ring.activeAngleDeg, 270);
  assert.deepEqual(
    ring.turnQueue.map((p) => p.id),
    ['p3', 'p4', 'p1', 'p2']
  );

  // When it is viewer's own turn, activeAngleDeg points to bottom (180)
  const myTurnRing = computeBoardRing(players, 'p2', 'p2', false);
  assert.equal(myTurnRing.activeAngleDeg, 180);
});

test('spectator view places all N players around the circular board including bottom seat', () => {
  for (const count of [2, 3, 4, 5]) {
    const players = makePlayers(count);
    const ring = computeBoardRing(players, 'spec-1', 'p1', true);
    assert.equal(ring.bottomPlayer, null);
    assert.equal(ring.seats.length, count);
    assert.equal(ring.seats[0].player.id, 'p1');
    assert.equal(ring.seats[0].angleDeg, 180);
    assert.equal(ring.activeAngleDeg, 180);
  }
});

test('nextShortestAngle always rotates via shortest path across 0/360 boundary', () => {
  assert.equal(nextShortestAngle(318, 42), 402);
  assert.equal(nextShortestAngle(42, 318), -42);
  assert.equal(nextShortestAngle(180, 270), 270);
  assert.equal(nextShortestAngle(402, 115), 475);
});
