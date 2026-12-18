// PackFlip Arena engine. Pure logic, no network, no wallet.
// On Solana this state lives in a delegated PDA on a MagicBlock Ephemeral
// Rollup: pack rips and trades run gasless in the ER, rarity rolls come from
// MagicBlock VRF, and the final collection value commits back to base layer.
// Here the VRF callback is simulated with a seeded PRNG so the game is fully
// playable and testable offline. The seed interface mirrors a VRF result:
// request -> randomness bytes -> deterministic outcome anyone can verify.

export const RARITIES = [
  { name: "Common", weight: 600, base: 2 },
  { name: "Rare", weight: 250, base: 9 },
  { name: "Epic", weight: 100, base: 35 },
  { name: "Legendary", weight: 40, base: 140 },
  { name: "Mythic", weight: 10, base: 600 },
];

export const ASSETS = [
  "SOL", "BONK", "JUP", "PYTH", "WIF", "RENDER", "HNT", "DRIFT",
  "TENSOR", "KMNO", "ORCA", "RAY", "POPCAT", "MEW", "BOME", "SLERF",
];

export const PACK_PRICE = 25; // play credits, never real funds in demo
export const START_BALANCE = 200;
export const CARDS_PER_PACK = 3;

// mulberry32: small deterministic PRNG standing in for VRF randomness bytes.
export function rngFromSeed(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollRarity(rand) {
  const total = RARITIES.reduce((s, r) => s + r.weight, 0);
  let x = rand() * total;
  for (const r of RARITIES) {
    x -= r.weight;
    if (x < 0) return r;
  }
  return RARITIES[0];
}

export function openPack(seed, market) {
  const rand = rngFromSeed(seed);
  const cards = [];
  for (let i = 0; i < CARDS_PER_PACK; i++) {
    const rarity = rollRarity(rand);
    const asset = ASSETS[Math.floor(rand() * ASSETS.length)];
    const momentum = market[asset] ?? 0; // -1..1 live price momentum
    const value = Math.max(1, Math.round(rarity.base * (1 + momentum * 0.8) * (0.8 + rand() * 0.5)));
    cards.push({ id: `${seed}-${i}`, asset, rarity: rarity.name, value });
  }
  return cards;
}

// One market tick: every asset momentum random-walks, clamped to [-1, 1].
export function tickMarket(market, seed) {
  const rand = rngFromSeed(seed);
  const next = {};
  for (const asset of ASSETS) {
    const drift = (rand() - 0.5) * 0.5;
    next[asset] = Math.max(-1, Math.min(1, (market[asset] ?? 0) + drift));
  }
  return next;
}

export function cardLiveValue(card, market) {
  const rarity = RARITIES.find((r) => r.name === card.rarity);
  const momentum = market[card.asset] ?? 0;
  return Math.max(1, Math.round(rarity.base * (1 + momentum * 0.8)));
}

export function createGame() {
  return {
    balance: START_BALANCE,
    collection: [],
    market: Object.fromEntries(ASSETS.map((a) => [a, 0])),
    packsOpened: 0,
    tick: 0,
    log: [],
  };
}

export function buyPack(game, seed) {
  if (game.balance < PACK_PRICE) return { ok: false, error: "insufficient balance" };
  const cards = openPack(seed, game.market);
  game.balance -= PACK_PRICE;
  game.collection.push(...cards);
  game.packsOpened += 1;
  game.log.push(`pack #${game.packsOpened}: ${cards.map((c) => `${c.rarity} ${c.asset} (${c.value})`).join(", ")}`);
  return { ok: true, cards };
}

export function sellCard(game, cardId) {
  const idx = game.collection.findIndex((c) => c.id === cardId);
  if (idx < 0) return { ok: false, error: "card not found" };
  const [card] = game.collection.splice(idx, 1);
  const price = cardLiveValue(card, game.market);
  game.balance += price;
  game.log.push(`sold ${card.rarity} ${card.asset} for ${price}`);
  return { ok: true, price };
}

export function advanceTick(game, seed) {
  game.market = tickMarket(game.market, seed);
  game.tick += 1;
  return game.market;
}

export function portfolioValue(game) {
  return game.balance + game.collection.reduce((s, c) => s + cardLiveValue(c, game.market), 0);
}

// Battle: best card of each side, momentum breaks ties. Winner takes pot share.
export function battle(myCards, rivalCards, market) {
  const best = (cards) => cards.reduce((m, c) => Math.max(m, cardLiveValue(c, market)), 0);
  const mine = best(myCards);
  const rival = best(rivalCards);
  if (mine === rival) return { winner: "draw", mine, rival };
  return { winner: mine > rival ? "player" : "rival", mine, rival };
}
