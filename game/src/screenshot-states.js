// Fixed, reproducible table states used to take the entry screenshots:
// a mid-skirmish cover with a Bond glowing, plus win and loss endings.
// Each state is built from real cards through the same rules as live play.
import { emptyLanes } from "./banner-rules.js";
import { makeCard } from "./suits-and-deck.js";
export function coverState() {
const lanes = emptyLanes();
lanes[0].rival.push(makeCard("ember", 8));
lanes[0].player.push(makeCard("tide", 6), makeCard("tide", 5));
lanes[1].rival.push(makeCard("tide", 7), makeCard("grove", 4));
lanes[1].player.push(makeCard("grove", 9));
lanes[2].rival.push(makeCard("star", 6));
lanes[2].player.push(makeCard("star", 8), makeCard("ember", 3));
return {
lanes,
playerHand: [makeCard("ember", 9), makeCard("grove", 7), makeCard("star", 5)],
rivalHand: [makeCard("tide", 9), makeCard("ember", 4), makeCard("grove", 8)],
playerLife: 9,
rivalLife: 7,
maxLife: 12,
skirmish: 2,
phase: "player",
selectedUid: null,
aimedLane: 0,
justDealt: false,
rivalPlan: null,
};
}
export function endState(won) {
const state = coverState();
state.phase = "over";
state.playerLife = won ? 8 : 0;
state.rivalLife = won ? 0 : 6;
state.skirmish = 4;
return state;
}
export function titleBackdropState() {
const state = coverState();
state.phase = "title";
state.selectedUid = null;
return state;
}
export function requestedScreenshotState() {
const params = new URLSearchParams(window.location.search);
return params.get("shot");
}
