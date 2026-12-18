// opponent.js — the River Keeper. His hand is face up, so his intent
// label tells you what he is trying to do; counter it if you can.
import { powerOf, resolveCrossing } from "./rules.js";

export function intentOf(card, lastSuit) {
  if (card.value >= 9) return "🌊 FLOOD — a heavy card";
  if (lastSuit && card.suit === lastSuit) return "🌀 FLOW CHAIN — repeating his suit";
  if (card.value <= 4) return "🪶 FEINT — saving his strength";
  return "⚓ HOLDING THE LINE";
}

// Score a keeper card as a lead: pressure now, without wasting floods
// or rope he cannot spare.
function leadScore(state, card) {
  let score = card.value - card.cost * 1.6;
  if (card.suit === state.keeperLastSuit) score += 2;      // flow chain
  if (card.value >= 9 && state.playerHull > 12) score -= 3; // save the flood
  if (card.value >= 9 && state.playerHull <= 9) score += 6; // finish her
  return score;
}

export function keeperLead(state) {
  const affordable = state.keeperHand.filter(c => c.cost <= state.keeperRope);
  if (!affordable.length) return null; // must bank
  return affordable.reduce((best, c) =>
    leadScore(state, c) > leadScore(state, best) ? c : best);
}

// Answer the player's lead: cheapest card that wins, a snap if offered,
// otherwise shed the weakest card and keep the floods for later.
export function keeperAnswer(state, playerCard) {
  const affordable = state.keeperHand.filter(c => c.cost <= state.keeperRope);
  if (!affordable.length) return null;
  let best = null, bestScore = -Infinity;
  for (const card of affordable) {
    const r = resolveCrossing(playerCard, card, state.playerLastSuit, state.keeperLastSuit, "keeper");
    let score;
    if (r.winner === "keeper") score = 20 + r.damage * 2 - card.cost * 2 - card.value * 0.4;
    else score = -card.value - card.cost; // losing anyway: shed cheap
    if (card.value === playerCard.value) score += 8; // snap steal
    if (score > bestScore) { bestScore = score; best = card; }
  }
  return best;
}

// When the keeper cannot afford any card he banks his weakest.
export function keeperBankCard(state) {
  return state.keeperHand.reduce((a, b) => (a.value <= b.value ? a : b));
}

export { powerOf };
