// The rules of a skirmish: three banner lanes, Bond pairs, Clash shatters,
// and how a finished skirmish turns lane wins into life damage.
import { suitsClash } from "./suits-and-deck.js";
export const LANE_NAMES = ["EMBER BANNER", "TIDE BANNER", "STAR BANNER"];
export const LANE_COLORS = ["#ff5a3c", "#22c7e8", "#ff4fd8"];
export const HAND_SIZE = 5;
export const STARTING_LIFE = 12;
export function emptyLanes() {
return [0, 1, 2].map(() => ({ player: [], rival: [] }));
}
// Bond: two or more of your cards share a suit in one lane, so every card
// of that suit counts double. Returns the set of bonded card uids.
export function bondedCardUids(cards) {
const bySuit = new Map();
for (const card of cards) {
if (!bySuit.has(card.suit)) bySuit.set(card.suit, []);
bySuit.get(card.suit).push(card);
}
const bonded = new Set();
for (const group of bySuit.values()) {
if (group.length >= 2) for (const card of group) bonded.add(card.uid);
}
return bonded;
}
export function lanePower(cards) {
const bonded = bondedCardUids(cards);
let total = 0;
for (const card of cards) total += bonded.has(card.uid) ? card.value * 2 : card.value;
return total;
}
export function laneLeader(lane) {
const playerPower = lanePower(lane.player);
const rivalPower = lanePower(lane.rival);
if (playerPower > rivalPower) return "player";
if (rivalPower > playerPower) return "rival";
return "tied";
}
// Playing a card whose suit opposes a card already in the lane shatters
// both: the played card and the strongest opposing card it clashes with.
export function findClashTarget(lane, side, playedCard) {
const foeSide = side === "player" ? "rival" : "player";
let target = null;
for (const foeCard of lane[foeSide]) {
if (suitsClash(playedCard.suit, foeCard.suit)) {
if (!target || foeCard.value > target.value) target = foeCard;
}
}
return target;
}
export function applyPlayToLane(lane, side, playedCard) {
const clashTarget = findClashTarget(lane, side, playedCard);
const foeSide = side === "player" ? "rival" : "player";
if (clashTarget) {
lane[foeSide] = lane[foeSide].filter((card) => card.uid !== clashTarget.uid);
return { clashed: true, shattered: clashTarget, bonded: false };
}
const before = bondedCardUids(lane[side]);
lane[side].push(playedCard);
const after = bondedCardUids(lane[side]);
return { clashed: false, shattered: null, bonded: after.has(playedCard.uid) && !before.has(playedCard.uid) };
}
// A skirmish ends when both hands are empty. Winning a lane deals damage
// equal to the power margin (capped), and winning two or more lanes
// breaks the banner line for bonus damage.
export function resolveSkirmish(lanes) {
let playerLanes = 0;
let rivalLanes = 0;
let damageToRival = 0;
let damageToPlayer = 0;
const laneResults = lanes.map((lane) => {
const playerPower = lanePower(lane.player);
const rivalPower = lanePower(lane.rival);
const margin = Math.abs(playerPower - rivalPower);
const damage = margin === 0 ? 0 : (margin >= 10 ? 2 : 1);
if (playerPower > rivalPower) { playerLanes++; damageToRival += damage; }
if (rivalPower > playerPower) { rivalLanes++; damageToPlayer += damage; }
return { playerPower, rivalPower, damage };
});
let bannerBreak = null;
if (playerLanes >= 2) { damageToRival += 2; bannerBreak = "player"; }
if (rivalLanes >= 2) { damageToPlayer += 2; bannerBreak = "rival"; }
return { laneResults, playerLanes, rivalLanes, damageToRival, damageToPlayer, bannerBreak };
}
export function laneSummary(lane) {
return "YOU " + lanePower(lane.player) + " vs MIRA " + lanePower(lane.rival);
}
export function cloneLanes(lanes) {
return lanes.map((lane) => ({ player: [...lane.player], rival: [...lane.rival] }));
}
