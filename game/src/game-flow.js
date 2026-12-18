// Match flow: title screen, dealing, alternating plays against Mira's
// face-up plan, skirmish resolution, and the win or loss ending.
import { HAND_SIZE, LANE_NAMES, STARTING_LIFE, applyPlayToLane, emptyLanes, resolveSkirmish } from "./banner-rules.js";
import { counterHintForPlan, describeRivalIntent, planRivalMove, rivalTauntForSkirmish } from "./opponent-mind.js";
import { buildDeck, dealHands, describeCard, makeSeededRandom } from "./suits-and-deck.js";
import { sounds } from "./sound-synth.js";
import { burstSparks, flyCardToLane, laneCenter, renderHands, renderLanes, renderScorebar, shakeLane, showToast } from "./table-render.js";
import { coverState, endState, requestedScreenshotState } from "./screenshot-states.js";
const MATCH_SEED = 20261218;
let random = makeSeededRandom(MATCH_SEED);
let state = freshMatchState();
let busy = false;
function freshMatchState() {
return {
lanes: emptyLanes(),
playerHand: [],
rivalHand: [],
playerLife: STARTING_LIFE,
rivalLife: STARTING_LIFE,
maxLife: STARTING_LIFE,
skirmish: 1,
phase: "title",
selectedUid: null,
aimedLane: 1,
justDealt: false,
rivalPlan: null,
playerStarts: true,
};
}
function turnText() {
if (state.phase === "player") return "Your move, keeper";
if (state.phase === "rival") return "Mira plays…";
if (state.phase === "resolve") return "Banners judged!";
if (state.phase === "over") return state.rivalLife <= 0 ? "Victory" : "Defeat";
return "Three Banners";
}
function intentText() {
if (state.phase === "player" && state.rivalPlan) return describeRivalIntent(state.rivalPlan, LANE_NAMES) + " — " + counterHintForPlan(state.rivalPlan);
if (state.phase === "rival") return "Mira commits her ghost card";
return rivalTauntForSkirmish(state.skirmish, state.rivalLife, state.playerLife);
}
function render() {
renderScorebar(state, turnText(), intentText());
renderLanes(state, handlers);
renderHands(state, handlers);
}
function refreshRivalPlan() {
state.rivalPlan = state.phase === "player" ? planRivalMove(state) : null;
}
const handlers = {
onCardChosen(uid) {
if (busy || state.phase !== "player") return;
state.selectedUid = state.selectedUid === uid ? null : uid;
sounds.select();
render();
},
onLaneAimed(laneIndex) {
if (state.aimedLane === laneIndex) return;
state.aimedLane = laneIndex;
if (state.phase === "player") render();
},
onLaneChosen(laneIndex) {
state.aimedLane = laneIndex;
if (busy || state.phase !== "player" || state.selectedUid === null) { render(); return; }
playPlayerCard(state.selectedUid, laneIndex);
},
};
function handElementFor(uid) {
return document.querySelector('[data-uid="' + uid + '"]');
}
async function animatePlay(card, laneIndex, side) {
const fromElement = handElementFor(card.uid);
await flyCardToLane(card, fromElement, laneIndex, side);
}
function announceResult(result, card, laneIndex, side) {
const center = laneCenter(laneIndex, side);
if (result.clashed) {
sounds.clash();
shakeLane(laneIndex);
showToast("CLASH in " + LANE_NAMES[laneIndex] + "! " + describeCard(card) + " shatters " + describeCard(result.shattered), true);
burstSparks(center.x, center.y, ["#ff5a3c", "#22c7e8", "#fff6df"], 26);
} else if (result.bonded) {
sounds.bond();
showToast("BOND ×2 in " + LANE_NAMES[laneIndex] + " — " + describeCard(card) + " counts double!");
burstSparks(center.x, center.y, ["#f2c14e", "#ffe29a", "#ffffff"], 30);
} else if (side === "player") {
sounds.play();
} else {
sounds.rivalPlay();
}
}
async function playPlayerCard(uid, laneIndex) {
const card = state.playerHand.find((c) => c.uid === uid);
if (!card) return;
busy = true;
state.selectedUid = null;
await animatePlay(card, laneIndex, "player");
state.playerHand = state.playerHand.filter((c) => c.uid !== uid);
const result = applyPlayToLane(state.lanes[laneIndex], "player", card);
state.phase = state.rivalHand.length > 0 ? "rival" : "resolve";
state.rivalPlan = null;
render();
announceResult(result, card, laneIndex, "player");
await wait(result.clashed || result.bonded ? 1050 : 420);
if (state.rivalHand.length > 0) await playRivalTurn();
else await finishSkirmish();
busy = false;
}
async function playRivalTurn() {
const plan = planRivalMove(state);
if (!plan) { await finishSkirmish(); return; }
state.phase = "rival";
state.rivalPlan = null;
render();
await wait(480);
await animatePlay(plan.card, plan.laneIndex, "rival");
state.rivalHand = state.rivalHand.filter((c) => c.uid !== plan.card.uid);
const result = applyPlayToLane(state.lanes[plan.laneIndex], "rival", plan.card);
if (state.playerHand.length === 0 && state.rivalHand.length === 0) {
state.phase = "resolve";
render();
announceResult(result, plan.card, plan.laneIndex, "rival");
await wait(result.clashed || result.bonded ? 1050 : 500);
await finishSkirmish();
return;
}
state.phase = "player";
refreshRivalPlan();
render();
announceResult(result, plan.card, plan.laneIndex, "rival");
}
async function finishSkirmish() {
state.phase = "resolve";
state.rivalPlan = null;
const outcome = resolveSkirmish(state.lanes);
render();
if (outcome.bannerBreak === "player") {
sounds.bannerBreak();
showToast("BANNER BREAK! Mira takes " + outcome.damageToRival + " damage");
burstSparks(window.innerWidth / 2, window.innerHeight * 0.4, ["#f2c14e", "#37e0b0", "#ffffff"], 44);
} else if (outcome.bannerBreak === "rival") {
sounds.hurt();
showToast("YOUR LINE BREAKS — " + outcome.damageToPlayer + " damage", true);
} else {
showToast("Skirmish judged — " + outcome.playerLanes + " banners to " + outcome.rivalLanes);
}
await wait(1500);
state.rivalLife -= outcome.damageToRival;
state.playerLife -= outcome.damageToPlayer;
render();
await wait(650);
if (state.rivalLife <= 0 || state.playerLife <= 0) { endMatch(); return; }
state.skirmish++;
state.playerStarts = !state.playerStarts;
dealSkirmish();
}
function dealSkirmish() {
const deck = buildDeck(random);
const dealt = dealHands(deck, HAND_SIZE);
state.lanes = emptyLanes();
state.playerHand = dealt.playerHand;
state.rivalHand = dealt.rivalHand;
state.selectedUid = null;
state.aimedLane = 1;
state.justDealt = true;
state.phase = state.playerStarts ? "player" : "rival";
refreshRivalPlan();
render();
sounds.deal();
setTimeout(() => { state.justDealt = false; }, 900);
if (!state.playerStarts) {
busy = true;
wait(950).then(async () => { await playRivalTurn(); busy = false; });
}
}
function endMatch() {
state.phase = "over";
const won = state.rivalLife <= 0;
render();
const screen = document.getElementById("end-screen");
screen.className = "overlay-screen " + (won ? "win" : "loss");
document.getElementById("end-emblem").textContent = won ? "★" : "▲";
document.getElementById("end-title").textContent = won ? "BANNERS RAISED!" : "BANNERS FALLEN";
document.getElementById("end-copy").textContent = won
? "Mira lowers her standard. The three banners fly for you, keeper."
: "Mira plants her standard in the felt. Raise them again, keeper.";
document.getElementById("end-score").textContent =
"YOU " + Math.max(0, state.playerLife) + "  —  " + Math.max(0, state.rivalLife) + " MIRA";
if (won) {
sounds.win();
for (let i = 0; i < 4; i++) {
setTimeout(() => burstSparks(window.innerWidth * (0.2 + i * 0.2), window.innerHeight * 0.32, ["#f2c14e", "#ff4fd8", "#22c7e8", "#58d977"], 34), i * 220);
}
} else {
sounds.loss();
}
}
function startMatch() {
random = makeSeededRandom(MATCH_SEED + Math.floor(Math.random() * 100000));
state = freshMatchState();
document.getElementById("title-screen").classList.add("hidden");
document.getElementById("end-screen").className = "overlay-screen hidden";
busy = false;
dealSkirmish();
}
function wait(milliseconds) {
return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
function onKeyDown(event) {
if (state.phase === "title" && (event.key === "Enter" || event.key === " ")) { startMatch(); return; }
if (state.phase === "over" && event.key === "Enter") { startMatch(); return; }
if (busy || state.phase !== "player") return;
const number = Number(event.key);
if (number >= 1 && number <= state.playerHand.length) {
handlers.onCardChosen(state.playerHand[number - 1].uid);
return;
}
if (event.key === "ArrowLeft") { state.aimedLane = Math.max(0, state.aimedLane - 1); render(); }
if (event.key === "ArrowRight") { state.aimedLane = Math.min(2, state.aimedLane + 1); render(); }
if (event.key === "Enter" && state.selectedUid !== null) playPlayerCard(state.selectedUid, state.aimedLane);
}
function showScreenshotState(kind) {
document.getElementById("title-screen").classList.add("hidden");
if (kind === "cover") {
state = coverState();
state.rivalPlan = planRivalMove(state);
const planned = state.rivalPlan.card;
state.selectedUid = state.playerHand[0].uid;
render();
setTimeout(() => {
showToast("✦ BOND ×2 · EMBER ✦", false, 60000);
const center = laneCenter(0, "player");
const toast = document.getElementById("toast");
toast.style.left = center.x + "px";
toast.style.top = (center.y - 252) + "px";
toast.style.fontSize = "28px";
toast.style.transition = "none";
toast.style.opacity = "1";
burstSparks(center.x, center.y, ["#f2c14e", "#ffe29a", "#ffffff"], 30);
}, 60);
return planned;
}
if (kind === "title") {
state = coverState();
state.phase = "title";
render();
document.getElementById("title-screen").classList.remove("hidden");
return null;
}
if (kind === "win" || kind === "loss") {
state = endState(kind === "win");
render();
const screen = document.getElementById("end-screen");
screen.className = "overlay-screen " + kind;
document.getElementById("end-emblem").textContent = kind === "win" ? "★" : "▲";
document.getElementById("end-title").textContent = kind === "win" ? "BANNERS RAISED!" : "BANNERS FALLEN";
document.getElementById("end-copy").textContent = kind === "win"
? "Mira lowers her standard. The three banners fly for you, keeper."
: "Mira plants her standard in the felt. Raise them again, keeper.";
document.getElementById("end-score").textContent = kind === "win" ? "YOU 8  —  0 MIRA" : "YOU 0  —  6 MIRA";
if (kind === "win") {
setTimeout(() => {
burstSparks(window.innerWidth * 0.28, window.innerHeight * 0.3, ["#f2c14e", "#ff4fd8", "#22c7e8"], 34);
burstSparks(window.innerWidth * 0.72, window.innerHeight * 0.3, ["#f2c14e", "#58d977", "#ffffff"], 34);
}, 60);
}
return null;
}
return null;
}
document.getElementById("play-button").addEventListener("click", startMatch);
document.getElementById("again-button").addEventListener("click", startMatch);
document.addEventListener("keydown", onKeyDown);
const shotKind = requestedScreenshotState();
if (shotKind) {
showScreenshotState(shotKind);
} else {
state = coverState();
state.phase = "title";
state.selectedUid = null;
render();
}
