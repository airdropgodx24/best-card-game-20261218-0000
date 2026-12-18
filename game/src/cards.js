// cards.js — the deck: four river suits, told apart by colour AND shape.
export const SUITS = {
  tide:  { name: "TIDE",  glyph: "≈", colour: "#1479c9", dark: "#0b4f8a", beats: "stone",
           shape: '<path d="M6 30 Q18 16 30 30 T54 30" fill="none" stroke-width="7" stroke-linecap="round"/><path d="M6 46 Q18 32 30 46 T54 46" fill="none" stroke-width="7" stroke-linecap="round"/>' },
  stone: { name: "STONE", glyph: "⬢", colour: "#7a6a58", dark: "#4d4234", beats: "reed",
           shape: '<polygon points="30,6 52,19 52,43 30,56 8,43 8,19" fill="currentColor"/>' },
  reed:  { name: "REED",  glyph: "▲", colour: "#2e9e4f", dark: "#1c6b34", beats: "gull",
           shape: '<polygon points="30,4 54,54 6,54" fill="currentColor"/><rect x="27" y="30" width="6" height="26" fill="#fff8e7"/>' },
  gull:  { name: "GULL",  glyph: "⌒", colour: "#e8821e", dark: "#a85a0d", beats: "tide",
           shape: '<path d="M4 38 Q18 14 30 32 Q42 14 56 38" fill="none" stroke-width="8" stroke-linecap="round"/><circle cx="30" cy="46" r="5" fill="currentColor"/>' },
};
export const SUIT_KEYS = Object.keys(SUITS);

// Rope cost printed on every card: cheap low cards, dear high cards.
export function ropeCost(value) {
  if (value <= 4) return 1;
  if (value <= 7) return 2;
  return 3;
}

let nextId = 1;
export function makeCard(suit, value) {
  return { id: nextId++, suit, value, cost: ropeCost(value) };
}

// 36 cards: every suit, values 2–10.
export function buildDeck(random = Math.random) {
  const deck = [];
  for (const suit of SUIT_KEYS)
    for (let value = 2; value <= 10; value++) deck.push(makeCard(suit, value));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardLabel(card) {
  return `${card.value} ${SUITS[card.suit].name}`;
}
