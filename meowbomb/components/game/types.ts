import type { Card, CardType } from "../../lib/game";

export type RoomPlayer = {
  id: string;
  name: string;
  avatar: string;
  ready: boolean;
  connected: boolean;
};

export type RoomSpectator = {
  id: string;
  name: string;
  avatar: string;
  connected: boolean;
};

export type PublicPlayer = {
  id: string;
  name: string;
  avatar: string;
  alive: boolean;
  handCount: number;
};

export type PendingAction = {
  actorId: string;
  type: string;
  targetId?: string;
  requestedType?: CardType;
  deadline: number;
  nopes: number;
  passes: string[];
  attackTurns?: number;
  shuffleCount?: number;
};

export type PrivatePrompt =
  | { type: "shuffle"; count: number }
  | { type: "pair_shuffle" }
  | { type: "pair_pick"; count: number }
  | { type: "future" | "alter_future"; cards: Card[] }
  | { type: "insert"; maxPosition: number }
  | { type: "favor"; actorId: string };

export type SpectatedHand = {
  playerId: string;
  name: string;
  avatar: string;
  cards: Card[];
};

export type ReceivedCardCue = {
  id: string;
  source: "favor" | "pair" | "triple" | "draw" | "draw_bottom";
  fromName: string;
  card: Card;
};

export type LostCardNotice = {
  id: string;
  actorId: string;
  actorName: string;
  card: Card;
  at: number;
};

export type GameView = {
  phase:
    | "turn"
    | "response"
    | "favor"
    | "future"
    | "insert"
    | "finished"
    | "pair_shuffle"
    | "pair_pick"
    | "alter_future"
    | "shuffle";
  currentPlayerId: string;
  turnsOwed: number;
  players: PublicPlayer[];
  hand: Card[];
  deckCount: number;
  discard: Card[];
  pending: PendingAction | null;
  winnerId: string | null;
  log: string[];
  deadPeekAllowed?: boolean;
  spectateHands?: SpectatedHand[];
  receivedCard?: ReceivedCardCue | null;
  lostCard?: LostCardNotice | null;
  privatePrompt: PrivatePrompt | null;
};

export type RoomState = {
  code: string;
  expiresAt?: number;
  revision: number;
  host: string;
  playerId: string;
  isSpectator?: boolean;
  players: RoomPlayer[];
  spectators?: RoomSpectator[];
  game: GameView | null;
  votes: string[];
  token?: string;
};

export type GameActionInput =
  | { type: "draw" }
  | { type: "pass" }
  | { type: "nope"; cardId?: string }
  | { type: "shuffle_deck" }
  | { type: "shuffle_ready" }
  | { type: "pair_shuffle" }
  | { type: "pair_ready" }
  | { type: "pair_pick"; position: number }
  | { type: "confirm_future_order"; order: number[] }
  | { type: "close_future" }
  | { type: "insert"; position: number }
  | { type: "give"; cardId: string }
  | { type: "set_dead_peek"; allow: boolean }
  | {
      type: "play";
      cardIds: string[];
      targetId?: string;
      requestedType?: CardType;
    };
