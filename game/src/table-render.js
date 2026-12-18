// Rendering the felt table: cards, banner lanes, life pips, ghost intent,
// flying-card animation, spark bursts, and toast announcements.
import { LANE_COLORS, LANE_NAMES, bondedCardUids, lanePower } from "./banner-rules.js";
import { suitById } from "./suits-and-deck.js";
export function cardElement(card, options) {
const opts = options || {};
const suit = suitById(card.suit);
const el = document.createElement("div");
el.className = "card suit-" + card.suit + (opts.bonded ? " bonded" : "") + (opts.selected ? " selected" : "") + (opts.planned ? " planned" : "") + (opts.dealt ? " dealt" : "");
el.dataset.uid = String(card.uid);
el.setAttribute("role", "button");
el.setAttribute("aria-label", suit.name + " " + card.value);
const corner = document.createElement("span");
corner.className = "card-corner";
corner.textContent = card.value + suit.glyph;
const flipCorner = document.createElement("span");
flipCorner.className = "card-corner flip";
flipCorner.textContent = card.value + suit.glyph;
const glyph = document.createElement("span");
glyph.className = "card-suit";
glyph.textContent = suit.glyph;
const value = document.createElement("span");
value.className = "card-value";
value.textContent = String(card.value);
const name = document.createElement("span");
name.className = "card-name";
name.textContent = suit.name;
el.append(corner, flipCorner, glyph, value, name);
if (opts.keyBadge) {
const badge = document.createElement("span");
badge.className = "key-badge";
badge.textContent = String(opts.keyBadge);
el.append(badge);
}
if (opts.dealt) el.style.animationDelay = (opts.dealIndex * 90) + "ms";
return el;
}
function ghostElement(plan) {
const suit = suitById(plan.card.suit);
const el = document.createElement("div");
el.className = "ghost-card";
const label = document.createElement("small");
label.textContent = "MIRA NEXT";
const glyph = document.createElement("span");
glyph.textContent = suit.glyph;
const value = document.createElement("b");
value.textContent = String(plan.card.value);
el.append(label, glyph, value);
return el;
}
function emptySlot() {
const el = document.createElement("div");
el.className = "empty-slot";
el.textContent = "✧";
return el;
}
export function renderLanes(state, handlers) {
const host = document.getElementById("banner-lanes");
host.replaceChildren();
state.lanes.forEach((lane, laneIndex) => {
const section = document.createElement("section");
section.className = "lane" + (state.aimedLane === laneIndex && state.phase === "player" ? " aimed" : "");
section.style.setProperty("--lane-color", LANE_COLORS[laneIndex]);
section.dataset.lane = String(laneIndex);
section.setAttribute("aria-label", LANE_NAMES[laneIndex]);
const playerPower = lanePower(lane.player);
const rivalPower = lanePower(lane.rival);
const head = document.createElement("div");
head.className = "lane-head";
const title = document.createElement("div");
title.className = "lane-title";
title.textContent = LANE_NAMES[laneIndex];
const power = document.createElement("div");
power.className = "lane-power";
const rivalChip = document.createElement("span");
rivalChip.className = "power-chip power-rival" + (rivalPower > playerPower ? " leading" : "");
rivalChip.textContent = "MIRA " + rivalPower;
const vs = document.createElement("span");
vs.className = "lane-vs";
vs.textContent = "VS";
const playerChip = document.createElement("span");
playerChip.className = "power-chip power-player" + (playerPower > rivalPower ? " leading" : "");
playerChip.textContent = "YOU " + playerPower;
power.append(rivalChip, vs, playerChip);
head.append(title, power);
const rivalSide = document.createElement("div");
rivalSide.className = "lane-side rival-side";
const rivalBonded = bondedCardUids(lane.rival);
if (lane.rival.length === 0) rivalSide.append(emptySlot());
for (const card of lane.rival) rivalSide.append(cardElement(card, { bonded: rivalBonded.has(card.uid) }));
if (state.rivalPlan && state.rivalPlan.laneIndex === laneIndex && state.phase === "player") {
rivalSide.append(ghostElement(state.rivalPlan));
}
const divider = document.createElement("div");
divider.className = "lane-divider";
const playerSide = document.createElement("div");
playerSide.className = "lane-side player-side";
const playerBonded = bondedCardUids(lane.player);
if (lane.player.length === 0) playerSide.append(emptySlot());
for (const card of lane.player) playerSide.append(cardElement(card, { bonded: playerBonded.has(card.uid) }));
section.append(head, rivalSide, divider, playerSide);
section.addEventListener("click", () => handlers.onLaneChosen(laneIndex));
section.addEventListener("mouseenter", () => handlers.onLaneAimed(laneIndex));
host.append(section);
});
}
export function renderHands(state, handlers) {
const rivalHost = document.getElementById("rival-hand");
rivalHost.replaceChildren();
state.rivalHand.forEach((card, index) => {
rivalHost.append(cardElement(card, {
planned: Boolean(state.rivalPlan && state.rivalPlan.card.uid === card.uid),
dealt: state.justDealt,
dealIndex: index,
}));
});
const playerHost = document.getElementById("player-hand");
playerHost.replaceChildren();
state.playerHand.forEach((card, index) => {
const el = cardElement(card, {
selected: state.selectedUid === card.uid,
keyBadge: index + 1,
dealt: state.justDealt,
dealIndex: index,
});
el.addEventListener("click", () => handlers.onCardChosen(card.uid));
playerHost.append(el);
});
}
function renderPips(hostId, life, maxLife) {
const host = document.getElementById(hostId);
host.replaceChildren();
for (let i = 0; i < maxLife; i++) {
const pip = document.createElement("i");
if (i >= life) pip.className = "lost";
host.append(pip);
}
}
export function renderScorebar(state, turnText, intentText) {
document.getElementById("player-life").textContent = String(Math.max(0, state.playerLife));
document.getElementById("rival-life").textContent = String(Math.max(0, state.rivalLife));
document.getElementById("skirmish-label").textContent = "SKIRMISH " + state.skirmish;
document.getElementById("turn-banner").textContent = turnText;
document.getElementById("intent-ribbon").textContent = intentText;
renderPips("player-life-pips", state.playerLife, state.maxLife);
renderPips("rival-life-pips", state.rivalLife, state.maxLife);
}
let toastTimer = null;
export function showToast(text, isClash, holdMilliseconds) {
const toast = document.getElementById("toast");
toast.textContent = text;
toast.className = "show" + (isClash ? " clash-toast" : "");
clearTimeout(toastTimer);
toastTimer = setTimeout(() => { toast.className = ""; }, holdMilliseconds || 1250);
}
export function burstSparks(x, y, colors, count) {
const layer = document.getElementById("effect-layer");
for (let i = 0; i < count; i++) {
const spark = document.createElement("span");
spark.className = "spark";
const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
const distance = 70 + Math.random() * 130;
spark.style.left = x + "px";
spark.style.top = y + "px";
spark.style.background = colors[i % colors.length];
spark.style.setProperty("--dx", Math.cos(angle) * distance + "px");
spark.style.setProperty("--dy", Math.sin(angle) * distance - 40 + "px");
layer.append(spark);
setTimeout(() => spark.remove(), 1000);
}
}
export function laneCenter(laneIndex, side) {
const lane = document.querySelectorAll(".lane")[laneIndex];
if (!lane) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
const rect = lane.getBoundingClientRect();
return { x: rect.left + rect.width / 2, y: rect.top + rect.height * (side === "rival" ? 0.36 : 0.72) };
}
// Slides a copy of the played card from its hand position into the lane,
// then resolves so the real render can snap it into place.
export function flyCardToLane(card, fromElement, laneIndex, side) {
return new Promise((resolve) => {
if (!fromElement) { resolve(); return; }
const from = fromElement.getBoundingClientRect();
const target = laneCenter(laneIndex, side);
const clone = cardElement(card, {});
clone.classList.add("flying-card");
clone.style.left = from.left + "px";
clone.style.top = from.top + "px";
clone.style.width = from.width + "px";
clone.style.height = from.height + "px";
document.body.append(clone);
fromElement.style.visibility = "hidden";
const dx = target.x - (from.left + from.width / 2);
const dy = target.y - (from.top + from.height / 2);
const animation = clone.animate([
{ transform: "translate(0,0) rotate(0deg) scale(1)" },
{ transform: "translate(" + dx * 0.55 + "px," + (dy * 0.55 - 46) + "px) rotate(" + (side === "player" ? -7 : 7) + "deg) scale(1.12)", offset: 0.55 },
{ transform: "translate(" + dx + "px," + dy + "px) rotate(0deg) scale(0.74)" },
], { duration: 430, easing: "cubic-bezier(.25,.9,.3,1)" });
animation.onfinish = () => { clone.remove(); resolve(); };
});
}
export function pulseLane(laneIndex) {
const lane = document.querySelectorAll(".lane")[laneIndex];
if (!lane) return;
const center = laneCenter(laneIndex, "player");
burstSparks(center.x, center.y, ["#f2c14e", "#37e0b0", "#ffffff"], 18);
}
export function shakeLane(laneIndex) {
const lane = document.querySelectorAll(".lane")[laneIndex];
if (!lane) return;
lane.classList.remove("shake");
void lane.offsetWidth;
lane.classList.add("shake");
}
