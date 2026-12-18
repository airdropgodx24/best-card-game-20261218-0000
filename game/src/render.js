// render.js — draws the table: huge readable cards, hull bars, rope pips.
import { SUITS } from "./cards.js";

export function suitSvg(suit) {
  const s = SUITS[suit];
  return `<svg viewBox="0 0 60 60" style="color:${s.colour};stroke:${s.colour}" aria-hidden="true">${s.shape}</svg>`;
}

// One card face. Value is enormous; suit is colour + shape + name;
// rope cost is filled dots in the corner.
export function cardHtml(card, opts = {}) {
  const s = SUITS[card.suit];
  const dots = "●".repeat(card.cost) + "○".repeat(3 - card.cost);
  const classes = ["card", `suit-${card.suit}`];
  if (opts.small) classes.push("small");
  if (opts.dim) classes.push("dim");
  if (opts.selected) classes.push("selected");
  if (opts.flow) classes.push("flow-ready");
  const key = opts.keyHint ? `<div class="key-hint">${opts.keyHint}</div>` : "";
  const tag = opts.tag ? `<div class="card-tag">${opts.tag}</div>` : "";
  return `<div class="${classes.join(" ")}" data-card-id="${card.id}"
      style="--suit:${s.colour};--suit-dark:${s.dark}"
      title="${card.value} ${s.name}, costs ${card.cost} rope">
    <div class="card-top"><span class="card-value">${card.value}</span>
      <span class="card-cost" title="rope cost">${dots}</span></div>
    <div class="card-art">${suitSvg(card.suit)}</div>
    <div class="card-suit-name">${s.glyph} ${s.name}</div>
    ${key}${tag}
  </div>`;
}

export function renderHand(el, hand, opts = {}) {
  el.innerHTML = hand.map((card, i) => cardHtml(card, {
    small: opts.small,
    dim: opts.dimIf ? opts.dimIf(card) : false,
    flow: opts.flowSuit && card.suit === opts.flowSuit,
    keyHint: opts.keyHints ? String(i + 1) : null,
    tag: opts.tagIf ? opts.tagIf(card) : null,
  })).join("");
}

export function renderSlot(el, card, powerText) {
  el.innerHTML = card
    ? cardHtml(card) + (powerText ? `<div class="power-badge">${powerText}</div>` : "")
    : `<div class="empty-slot">·</div>`;
}

function ropePips(n) {
  return "ROPE " + "●".repeat(Math.min(n, 10)) + (n > 10 ? ` +${n - 10}` : "") + ` ${n}`;
}

export function renderHud(state) {
  const set = (id, text) => { document.getElementById(id).textContent = text; };
  set("keeper-hull-text", `HULL ${Math.max(0, state.keeperHull)}`);
  set("player-hull-text", `HULL ${Math.max(0, state.playerHull)}`);
  document.getElementById("keeper-hull-fill").style.width =
    `${Math.max(0, state.keeperHull) / 24 * 100}%`;
  document.getElementById("player-hull-fill").style.width =
    `${Math.max(0, state.playerHull) / 24 * 100}%`;
  set("keeper-rope", ropePips(state.keeperRope));
  set("player-rope", ropePips(state.playerRope));
  set("crossing-text", `CROSSING ${state.crossing}`);
  set("deck-text", `DECK ${state.deck.length} · CRATES ${state.crates}`);
  set("crates-text", `CRATES ABOARD ${"▦".repeat(Math.min(state.crates, 12))} ${state.crates}`);
}

export function setMessage(text, kind = "") {
  const el = document.getElementById("message");
  el.textContent = text;
  el.className = kind;
}

export function addLog(text, kind = "") {
  const log = document.getElementById("log");
  const li = document.createElement("li");
  li.textContent = text;
  if (kind) li.className = kind;
  log.prepend(li);
  while (log.children.length > 7) log.lastChild.remove();
}

export function floater(text, x, y, colour) {
  const el = document.createElement("div");
  el.className = "floater";
  el.textContent = text;
  el.style.left = x + "px"; el.style.top = y + "px"; el.style.color = colour;
  document.getElementById("floaters").appendChild(el);
  setTimeout(() => el.remove(), 1500);
}
