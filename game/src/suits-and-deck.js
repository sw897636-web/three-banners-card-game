// Suits, seeded randomness, and deck building for Three Banners.
// Every suit is told apart by colour AND shape, never by text alone.
export const SUITS = [
{ id: "ember", name: "EMBER", glyph: "▲", color: "#ff5a3c", opposite: "tide" },
{ id: "tide", name: "TIDE", glyph: "●", color: "#22c7e8", opposite: "ember" },
{ id: "grove", name: "GROVE", glyph: "■", color: "#58d977", opposite: "star" },
{ id: "star", name: "STAR", glyph: "★", color: "#ff4fd8", opposite: "grove" },
];
export function suitById(suitId) {
return SUITS.find((suit) => suit.id === suitId);
}
export function suitsClash(firstSuitId, secondSuitId) {
return suitById(firstSuitId).opposite === secondSuitId;
}
// Deterministic seedable random source: the same seed deals the same match.
export function makeSeededRandom(seed) {
let state = seed >>> 0;
return function nextRandom() {
state = (state * 1664525 + 1013904223) >>> 0;
return state / 4294967296;
};
}
let nextCardUid = 1;
export function makeCard(suitId, value) {
return { uid: nextCardUid++, suit: suitId, value };
}
export function buildDeck(random) {
const deck = [];
for (const suit of SUITS) {
for (let value = 1; value <= 9; value++) deck.push(makeCard(suit.id, value));
}
for (let i = deck.length - 1; i > 0; i--) {
const j = Math.floor(random() * (i + 1));
[deck[i], deck[j]] = [deck[j], deck[i]];
}
return deck;
}
export function dealHands(deck, handSize) {
return {
playerHand: deck.slice(0, handSize),
rivalHand: deck.slice(handSize, handSize * 2),
};
}
export function clashPairText() {
return "▲ EMBER clashes ● TIDE · ■ GROVE clashes ★ STAR";
}
export function describeCard(card) {
const suit = suitById(card.suit);
return suit.glyph + " " + card.value + " " + suit.name;
}
