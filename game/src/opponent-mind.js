// Mira, the banner rival: she plays face up, and her planned move is shown
// to the player as a ghost card, so every threat can be read and countered.
import { applyPlayToLane, cloneLanes, laneLeader, lanePower } from "./banner-rules.js";
import { describeCard } from "./suits-and-deck.js";
function scoreMoveForRival(lanes, card, laneIndex, playsLeft) {
const trial = cloneLanes(lanes);
const beforeLeader = laneLeader(trial[laneIndex]);
const result = applyPlayToLane(trial[laneIndex], "rival", card);
let score = 0;
const rivalPower = lanePower(trial[laneIndex].rival);
const playerPower = lanePower(trial[laneIndex].player);
score += (rivalPower - playerPower) * 1.6;
if (rivalPower > playerPower) score += 14;
if (beforeLeader === "player" && rivalPower > playerPower) score += 10;
if (result.bonded) score += 12;
if (result.clashed) score += result.shattered.value * 2.4 - card.value;
let rivalBanners = 0;
for (let i = 0; i < 3; i++) {
const diff = lanePower(trial[i].rival) - lanePower(trial[i].player);
score += Math.max(-12, Math.min(12, diff)) * 0.9;
if (diff > 0) { score += 9; rivalBanners++; }
if (diff < 0) score -= 5;
}
if (rivalBanners >= 2) score += 16;
// Save the biggest cards for the last plays of the skirmish.
if (playsLeft > 2) score -= Math.max(0, card.value - 6) * 1.8;
return { score, clashed: result.clashed, bonded: result.bonded, shattered: result.shattered };
}
export function planRivalMove(state) {
if (state.rivalHand.length === 0) return null;
let best = null;
for (const card of state.rivalHand) {
for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
const judged = scoreMoveForRival(state.lanes, card, laneIndex, state.rivalHand.length);
if (!best || judged.score > best.score) {
best = { card, laneIndex, score: judged.score, clashed: judged.clashed, bonded: judged.bonded, shattered: judged.shattered };
}
}
}
return best;
}
export function describeRivalIntent(plan, laneNames) {
if (!plan) return "Mira has no cards left";
const laneName = laneNames[plan.laneIndex].replace(" BANNER", "");
if (plan.clashed) return "⚠ Mira will CLASH your " + describeCard(plan.shattered) + " in " + laneName;
if (plan.bonded) return "⚠ Mira will BOND " + describeCard(plan.card) + " in " + laneName + " — doubled!";
return "Mira eyes " + laneName + " with " + describeCard(plan.card);
}
export function counterHintForPlan(plan) {
if (!plan) return "";
if (plan.clashed) return "Counter: clash her first, or concede that card and take the other two banners.";
if (plan.bonded) return "Counter: clash her bonded suit before it doubles, or outbid the doubled total.";
return "Counter: outbid that banner, bond there for double, or concede it and break her line elsewhere.";
}
export function rivalTauntForSkirmish(skirmishNumber, rivalLife, playerLife) {
if (rivalLife <= 4) return "Mira: “My banners still stand. Come and take them.”";
if (playerLife <= 4) return "Mira: “One more banner, keeper, and the field is mine.”";
if (skirmishNumber === 1) return "Mira: “Face up, keeper. No tricks — only banners.”";
return "Mira: “Again, then. Read my hand and stop me.”";
}
