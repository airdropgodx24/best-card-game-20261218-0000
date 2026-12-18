// main.js — TIDELINE game flow: crossings, banking, win and loss.
// Ferry the market barge past the River Keeper: his hand is face up,
// so every crossing is a read-and-counter decision.
import { buildDeck, makeCard, cardLabel } from "./cards.js";
import { resolveCrossing, bankReward, powerOf } from "./rules.js";
import { keeperLead, keeperAnswer, keeperBankCard, intentOf } from "./opponent.js";
import { renderHand, renderSlot, renderHud, setMessage, addLog, floater, cardHtml } from "./render.js";
import { sounds } from "./audio.js";

const START_HULL = 24, HAND_SIZE = 5;
const $ = id => document.getElementById(id);
const shotMode = new URLSearchParams(location.search).get("shot");

let state, busy = false, bankArmed = false, gameOver = false;

function freshState() {
  return {
    deck: buildDeck(), playerHand: [], keeperHand: [],
    playerHull: START_HULL, keeperHull: START_HULL,
    playerRope: 6, keeperRope: 6, crates: 0, crossing: 1,
    playerLastSuit: null, keeperLastSuit: null,
    leader: "keeper", keeperCard: null, playerCard: null,
  };
}
function draw(hand) {
  while (hand.length < HAND_SIZE && state.deck.length) hand.push(state.deck.pop());
}
function removeFrom(hand, card) {
  const i = hand.findIndex(c => c.id === card.id);
  if (i >= 0) hand.splice(i, 1);
}

function drawTable() {
  renderHud(state);
  renderHand($("keeper-hand"), state.keeperHand, { small: true });
  renderHand($("player-hand"), state.playerHand, {
    keyHints: true, flowSuit: state.playerLastSuit,
    dimIf: c => !bankArmed && c.cost > state.playerRope,
    tagIf: c => bankArmed ? "BANK?" :
      (state.playerLastSuit && c.suit === state.playerLastSuit ? "FLOW +2" : null),
  });
  document.querySelectorAll("#player-hand .card").forEach(el => {
    el.addEventListener("click", () => {
      const card = state.playerHand.find(c => c.id === Number(el.dataset.cardId));
      if (card) chooseCard(card);
    });
  });
  $("bank-button").classList.toggle("armed", bankArmed);
}

function showSlots(playerPower, keeperPower) {
  renderSlot(document.querySelector("#keeper-slot .slot-card"), state.keeperCard,
    keeperPower != null ? `POWER ${keeperPower}` : null);
  renderSlot(document.querySelector("#player-slot .slot-card"), state.playerCard,
    playerPower != null ? `POWER ${playerPower}` : null);
}

function startGame() {
  state = freshState(); busy = false; bankArmed = false; gameOver = false;
  draw(state.playerHand); draw(state.keeperHand);
  $("log").innerHTML = "";
  $("overlay").classList.add("hidden");
  addLog("Cast off! The Keeper leads the first crossing.");
  keeperLeads();
}

function keeperLeads() {
  if (checkEnd()) return;
  state.leader = "keeper"; state.playerCard = null;
  const card = keeperLead(state);
  if (!card) { keeperBanks(); return; }
  removeFrom(state.keeperHand, card);
  state.keeperRope -= card.cost;
  state.keeperCard = card;
  $("keeper-intent").textContent = `Keeper intent: ${intentOf(card, state.keeperLastSuit)}`;
  showSlots(); drawTable(); sounds.flip();
  setMessage(`Keeper leads ${cardLabel(card)}. Counter it — or bank a card.`);
}

function playerLeads() {
  if (checkEnd()) return;
  state.leader = "player"; state.keeperCard = null; state.playerCard = null;
  $("keeper-intent").textContent = "You hold the current — lead any card. His hand is face up.";
  showSlots(); drawTable();
  setMessage("Your lead, Captain. Pick a card (1–5).");
}

function chooseCard(card) {
  if (busy || gameOver || !state) return;
  if (bankArmed) { bankArmed = false; playerBanks(card); return; }
  if (card.cost > state.playerRope) {
    setMessage(`Not enough rope for the ${card.value} — bank a card first (B).`, "bad");
    sounds.splash(); return;
  }
  removeFrom(state.playerHand, card);
  state.playerRope -= card.cost;
  state.playerCard = card;
  sounds.play(); drawTable(); showSlots();
  if (state.leader === "keeper") {
    settle("player");
  } else {
    busy = true;
    setMessage(`You lead ${cardLabel(card)}. The Keeper studies his hand…`);
    setTimeout(() => {
      const answer = keeperAnswer(state, card);
      if (!answer) { keeperBanksAnswering(); return; }
      removeFrom(state.keeperHand, answer);
      state.keeperRope -= answer.cost;
      state.keeperCard = answer;
      $("keeper-intent").textContent = `Keeper answers: ${intentOf(answer, state.keeperLastSuit)}`;
      sounds.flip(); drawTable(); showSlots();
      setTimeout(() => { busy = false; settle("keeper"); }, 650);
    }, 750);
  }
}

function settle(responder) {
  const r = resolveCrossing(state.playerCard, state.keeperCard,
    state.playerLastSuit, state.keeperLastSuit, responder);
  showSlots(r.playerPower, r.keeperPower);
  state.playerLastSuit = state.playerCard.suit;
  state.keeperLastSuit = state.keeperCard.suit;
  const pNotes = r.playerNotes.length ? ` (${r.playerNotes.join(", ")})` : "";
  if (r.winner === "player") {
    state.keeperHull -= r.damage; state.playerRope += 2; state.crates += 1;
    setMessage(`${r.headline} Keeper hull −${r.damage}.`, "good");
    addLog(`Crossing ${state.crossing}: your ${cardLabel(state.playerCard)}${pNotes} beat ${cardLabel(state.keeperCard)} — hull −${r.damage}, crate aboard!`, "good");
    floater(`−${r.damage} HULL`, 300, 250, "#8df0a8");
    r.snap ? sounds.snap() : sounds.win();
  } else {
    state.playerHull -= r.damage; state.keeperRope += 2;
    setMessage(`${r.headline} Your hull −${r.damage}.`, "bad");
    addLog(`Crossing ${state.crossing}: Keeper's ${cardLabel(state.keeperCard)} beat your ${cardLabel(state.playerCard)} — your hull −${r.damage}.`, "bad");
    floater(`−${r.damage} HULL`, 640, 250, "#ffab8a");
    $("stage").classList.remove("shake"); void $("stage").offsetWidth;
    $("stage").classList.add("shake");
    r.snap ? sounds.snap() : sounds.lose();
  }
  state.crossing += 1;
  draw(state.playerHand); draw(state.keeperHand);
  drawTable();
  busy = true;
  setTimeout(() => {
    busy = false;
    if (checkEnd()) return;
    r.winner === "player" ? playerLeads() : keeperLeads();
  }, 1700);
}

function playerBanks(card) {
  removeFrom(state.playerHand, card);
  const reward = bankReward();
  state.playerRope += reward.rope;
  state.playerHull = Math.min(START_HULL, state.playerHull + reward.repair);
  sounds.bank();
  addLog(`You banked the ${cardLabel(card)}: +${reward.rope} rope, hull repaired ${reward.repair}.`);
  if (state.leader === "keeper" && state.keeperCard) {
    // Conceding the crossing: his lead still splashes you, halved.
    const splash = Math.ceil(state.keeperCard.value / 2);
    state.playerHull -= splash; state.keeperRope += 2;
    state.keeperLastSuit = state.keeperCard.suit;
    setMessage(`Banked! +${reward.rope} rope, +${reward.repair} hull — but his wave splashes you for ${splash}.`, "bad");
    addLog(`Conceded crossing ${state.crossing}: splash −${splash} hull.`, "bad");
    state.crossing += 1;
    draw(state.playerHand); draw(state.keeperHand); drawTable();
    busy = true;
    setTimeout(() => { busy = false; if (!checkEnd()) keeperLeads(); }, 1500);
  } else {
    setMessage(`Banked the ${cardLabel(card)}: +${reward.rope} rope, hull +${reward.repair}. Keeper takes the lead.`, "good");
    draw(state.playerHand); drawTable();
    busy = true;
    setTimeout(() => { busy = false; if (!checkEnd()) keeperLeads(); }, 1100);
  }
}

function keeperBanks() {
  const card = keeperBankCard(state);
  removeFrom(state.keeperHand, card);
  const reward = bankReward();
  state.keeperRope += reward.rope;
  state.keeperHull = Math.min(START_HULL, state.keeperHull + reward.repair);
  addLog(`Keeper is short of rope and banks his ${cardLabel(card)}.`);
  setMessage("The Keeper banks a card to mend his rope. You lead!");
  draw(state.keeperHand); drawTable();
  busy = true;
  setTimeout(() => { busy = false; playerLeads(); }, 1200);
}

function keeperBanksAnswering() {
  const card = keeperBankCard(state);
  removeFrom(state.keeperHand, card);
  const reward = bankReward();
  state.keeperRope += reward.rope;
  state.keeperHull = Math.min(START_HULL, state.keeperHull + reward.repair);
  const splash = Math.ceil(state.playerCard.value / 2);
  state.keeperHull -= splash; state.playerRope += 2; state.crates += 1;
  state.playerLastSuit = state.playerCard.suit;
  setMessage(`Keeper cannot answer — he banks, and your wave splashes him for ${splash}!`, "good");
  addLog(`Crossing ${state.crossing}: Keeper banked; splash −${splash} to his hull, crate aboard!`, "good");
  sounds.win();
  state.crossing += 1;
  draw(state.playerHand); draw(state.keeperHand); drawTable();
  busy = true;
  setTimeout(() => { busy = false; if (!checkEnd()) playerLeads(); }, 1500);
}

function checkEnd() {
  if (gameOver) return true;
  const deckDone = !state.deck.length &&
    (!state.playerHand.length || !state.keeperHand.length);
  if (state.keeperHull <= 0 || state.playerHull <= 0 || deckDone) {
    gameOver = true;
    const won = state.keeperHull <= 0 ||
      (state.playerHull > 0 && state.playerHull >= state.keeperHull && deckDone);
    endScreen(won);
    return true;
  }
  return false;
}

function endScreen(won) {
  const title = $("overlay-title");
  title.textContent = won ? "YOU CROSSED!" : "SWAMPED!";
  title.className = won ? "win" : "lose";
  $("overlay-kicker").textContent = won
    ? "THE MARKET BARGE REACHES THE FAR BANK"
    : "THE RIVER KEEPS THE CARGO THIS TIME";
  $("overlay-sub").innerHTML = won
    ? `Crates delivered: <b>${state.crates}</b> · Hull left: <b>${Math.max(0, state.playerHull)}</b> · Crossings: <b>${state.crossing - 1}</b><br>The Keeper tips his hat from the floodwater.`
    : `Crates aboard: <b>${state.crates}</b> · Keeper hull left: <b>${Math.max(0, state.keeperHull)}</b> · Crossings: <b>${state.crossing - 1}</b><br>Chain your suits, snap his equal cards, bank before you sink.`;
  $("overlay-cards").innerHTML =
    [makeCard("gull", 10), makeCard("tide", 9), makeCard("reed", 8)]
      .map(c => cardHtml(c)).join("");
  $("start-button").textContent = "SAIL AGAIN ▶";
  $("overlay").classList.remove("hidden");
  if (won) {
    const colours = ["#ffd23e", "#5db6f2", "#5fd67f", "#ffb35c", "#f3ead2"];
    for (let i = 0; i < 46; i++) {
      const piece = document.createElement("div");
      piece.className = "confetti";
      piece.style.left = `${(i * 173) % 1240 + 14}px`;
      piece.style.top = `${(i * 67) % 150}px`;
      piece.style.background = colours[i % colours.length];
      piece.style.animationDelay = `${(i % 12) * 0.14}s`;
      $("stage").appendChild(piece);
      setTimeout(() => piece.remove(), 4600);
    }
  }
  won ? sounds.win() : sounds.splash();
  drawTable(); showSlots();
}

// ---- deterministic scenes for screenshots (real renders of this code) ----
function shotScene(kind) {
  state = freshState(); gameOver = kind === "win" || kind === "loss";
  state.keeperHand = [makeCard("stone", 10), makeCard("gull", 6), makeCard("reed", 9), makeCard("tide", 4)];
  state.playerHand = [makeCard("gull", 9), makeCard("reed", 7), makeCard("tide", 10), makeCard("stone", 5), makeCard("gull", 3)];
  state.deck = state.deck.slice(0, 17);
  state.crossing = 7; state.crates = 5;
  state.playerHull = 18; state.keeperHull = 15;
  state.playerRope = 5; state.keeperRope = 4;
  state.playerLastSuit = "gull"; state.keeperLastSuit = "reed";
  state.keeperCard = makeCard("tide", 8);
  addLog("Crossing 4: SNAP! Equal 6s — you stole 3 hull.", "good");
  addLog("Crossing 5: Keeper's 9 REED beat your 8 TIDE — your hull −3.", "bad");
  addLog("Crossing 6: your 7 GULL (flow +2) beat 6 STONE — hull −4, crate aboard!", "good");
  if (kind === "table") {
    $("overlay").classList.add("hidden");
    $("keeper-intent").textContent = "Keeper intent: 🌊 FLOOD — a heavy card";
    setMessage("Keeper leads 8 TIDE. Your 9 GULL beats TIDE (+3) and chains FLOW (+2)!");
    showSlots(null, powerOf(state.keeperCard, null, state.keeperLastSuit).power);
    drawTable();
  } else if (kind === "win" || kind === "loss") {
    state.playerCard = makeCard("gull", 9);
    if (kind === "win") { state.keeperHull = 0; state.playerHull = 11; state.crates = 9; }
    else { state.playerHull = 0; state.keeperHull = 13; state.crates = 4; }
    showSlots(14, 8); drawTable();
    endScreen(kind === "win");
  } else { // title over the live table
    showSlots(); drawTable();
    setMessage("Keeper leads 8 TIDE. Counter it — or bank a card.");
    $("overlay-cards").innerHTML =
      [makeCard("tide", 10), makeCard("gull", 9), makeCard("reed", 8), makeCard("stone", 7)]
        .map(c => cardHtml(c)).join("");
  }
}

// ---- input ----
$("start-button").addEventListener("click", startGame);
$("bank-button").addEventListener("click", () => {
  if (busy || gameOver) return;
  bankArmed = !bankArmed; sounds.flip(); drawTable();
  setMessage(bankArmed ? "Banking: click a card to trade it for rope and repairs."
                       : "Banking off. Play a card.");
});
$("help-button").addEventListener("click", () => {
  setMessage("Beat his power: value +3 if your suit beats his +2 FLOW for repeating your suit. Equal values SNAP. Bank (B) for rope.");
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && !$("overlay").classList.contains("hidden")) startGame();
  else if (e.key >= "1" && e.key <= "5" && state) {
    const card = state.playerHand[Number(e.key) - 1];
    if (card) chooseCard(card);
  }
  else if (e.key === "b" || e.key === "B") $("bank-button").click();
  else if (e.key === "h" || e.key === "H") $("help-button").click();
});

if (shotMode) shotScene(shotMode);
else {
  state = freshState();
  draw(state.playerHand); draw(state.keeperHand);
  state.keeperCard = null;
  showSlots(); drawTable();
  $("overlay-cards").innerHTML =
    [makeCard("tide", 10), makeCard("gull", 9), makeCard("reed", 8), makeCard("stone", 7)]
      .map(c => cardHtml(c)).join("");
  setMessage("The river is rising. Cast off when ready, Captain.");
}
