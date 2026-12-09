export type RingPlayer = {
  id: string;
  name: string;
  avatar: string;
  alive: boolean;
  handCount: number;
};

export type SeatSlot = {
  player: RingPlayer;
  xPct: number;
  yPct: number;
  angleDeg: number;
  queueIndex: number;
};

const OPPONENT_COORDS: Record<number, Array<{ xPct: number; yPct: number; angleDeg: number }>> = {
  1: [{ xPct: 50, yPct: -12, angleDeg: 0 }],
  2: [
    { xPct: 16, yPct: -4, angleDeg: 312 },
    { xPct: 84, yPct: -4, angleDeg: 48 },
  ],
  3: [
    { xPct: -3, yPct: 50, angleDeg: 270 },
    { xPct: 50, yPct: -12, angleDeg: 0 },
    { xPct: 103, yPct: 50, angleDeg: 90 },
  ],
  4: [
    { xPct: 0, yPct: 68, angleDeg: 245 },
    { xPct: 18, yPct: -6, angleDeg: 318 },
    { xPct: 82, yPct: -6, angleDeg: 42 },
    { xPct: 100, yPct: 68, angleDeg: 115 },
  ],
};

export function computeBoardRing(
  players: RingPlayer[],
  viewerId: string,
  currentPlayerId: string,
  isSpectator: boolean
): {
  seats: SeatSlot[];
  bottomPlayer: RingPlayer | null;
  activeAngleDeg: number;
  turnQueue: RingPlayer[];
} {
  const n = players.length;
  if (n === 0) {
    return { seats: [], bottomPlayer: null, activeAngleDeg: 180, turnQueue: [] };
  }

  const currentIdx = Math.max(
    0,
    players.findIndex((p) => p.id === currentPlayerId)
  );
  const turnQueue = Array.from({ length: n }, (_, offset) => players[(currentIdx + offset) % n]).filter(
    (p) => p.alive
  );
  const queueIndexOf = (id: string) => turnQueue.findIndex((q) => q.id === id);

  const viewerIdx = isSpectator ? -1 : players.findIndex((p) => p.id === viewerId);
  const anchorIdx = viewerIdx >= 0 ? viewerIdx : 0;
  const rotated = Array.from({ length: n }, (_, offset) => players[(anchorIdx + offset) % n]);

  const bottomSeat = rotated[0];
  const others = rotated.slice(1);
  const coords = OPPONENT_COORDS[Math.min(4, others.length)] ?? OPPONENT_COORDS[4];

  const seats: SeatSlot[] = [];
  if (isSpectator) {
    seats.push({
      player: bottomSeat,
      xPct: 50,
      yPct: 103,
      angleDeg: 180,
      queueIndex: queueIndexOf(bottomSeat.id),
    });
  }

  others.forEach((player, i) => {
    const coord = coords[i] ?? coords[coords.length - 1];
    seats.push({
      player,
      xPct: coord.xPct,
      yPct: coord.yPct,
      angleDeg: coord.angleDeg,
      queueIndex: queueIndexOf(player.id),
    });
  });

  const activeSeat = seats.find((s) => s.player.id === currentPlayerId);
  const activeAngleDeg = activeSeat ? activeSeat.angleDeg : 180;

  return {
    seats,
    bottomPlayer: isSpectator ? null : bottomSeat,
    activeAngleDeg,
    turnQueue,
  };
}

export function nextShortestAngle(previousDeg: number, targetDeg: number): number {
  const currentNorm = ((previousDeg % 360) + 360) % 360;
  const targetNorm = ((targetDeg % 360) + 360) % 360;
  let delta = targetNorm - currentNorm;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return previousDeg + delta;
}
