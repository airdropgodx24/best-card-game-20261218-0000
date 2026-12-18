// rules.js — how a crossing (one trick) is won: value, suit current,
// flow chains and mooring snaps. Pure functions, no DOM.
import { SUITS } from "./cards.js";

export const SUIT_BONUS = 3;   // your suit beats theirs
export const FLOW_BONUS = 2;   // repeat the suit you played last crossing
export const SNAP_STEAL = 3;   // equal values: responder steals hull
export const MAX_DAMAGE = 8;

// Effective power of a card against the opposing card.
// lastSuit is the suit its owner played on the previous crossing.
export function powerOf(card, opposing, lastSuit) {
  let power = card.value;
  const notes = [];
  if (opposing && SUITS[card.suit].beats === opposing.suit) {
    power += SUIT_BONUS;
    notes.push(`current +${SUIT_BONUS}`);
  }
  if (lastSuit && card.suit === lastSuit) {
    power += FLOW_BONUS;
    notes.push(`flow +${FLOW_BONUS}`);
  }
  return { power, notes };
}

// Resolve player card vs keeper card. responder is "player" or "keeper":
// whoever answered the lead wins a snap on equal printed values.
export function resolveCrossing(playerCard, keeperCard, playerLastSuit, keeperLastSuit, responder) {
  const p = powerOf(playerCard, keeperCard, playerLastSuit);
  const k = powerOf(keeperCard, playerCard, keeperLastSuit);
  if (playerCard.value === keeperCard.value) {
    return {
      winner: responder, snap: true, damage: SNAP_STEAL,
      playerPower: p.power, keeperPower: k.power,
      playerNotes: p.notes, keeperNotes: k.notes,
      headline: `SNAP! Equal ${playerCard.value}s — the mooring rope whips across.`,
    };
  }
  if (p.power === k.power) {
    return {
      winner: responder, snap: false, damage: 1,
      playerPower: p.power, keeperPower: k.power,
      playerNotes: p.notes, keeperNotes: k.notes,
      headline: "Dead even — the responder holds the line.",
    };
  }
  const winner = p.power > k.power ? "player" : "keeper";
  const damage = Math.min(MAX_DAMAGE, Math.abs(p.power - k.power) + 1);
  return {
    winner, snap: false, damage,
    playerPower: p.power, keeperPower: k.power,
    playerNotes: p.notes, keeperNotes: k.notes,
    headline: winner === "player"
      ? "Your barge shoulders through the current!"
      : "The Keeper's wave slams your hull!",
  };
}

// Banking a card instead of playing it: rope and repairs, at a price.
export function bankReward() {
  return { rope: 3, repair: 1 };
}
