import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createGame, buyPack, sellCard, advanceTick, portfolioValue, battle,
  openPack, rollRarity, rngFromSeed, PACK_PRICE, START_BALANCE, CARDS_PER_PACK,
} from "../engine.js";

test("pack opening is deterministic for a given VRF seed", () => {
  const market = {};
  assert.deepEqual(openPack(42, market), openPack(42, market));
  assert.notDeepEqual(openPack(42, market), openPack(43, market));
});

test("pack contains expected card count with valid fields", () => {
  const cards = openPack(7, {});
  assert.equal(cards.length, CARDS_PER_PACK);
  for (const c of cards) {
    assert.ok(c.asset && c.rarity && c.value >= 1);
  }
});

test("rarity distribution roughly matches weights", () => {
  const rand = rngFromSeed(1234);
  const counts = {};
  for (let i = 0; i < 20000; i++) {
    const r = rollRarity(rand).name;
    counts[r] = (counts[r] ?? 0) + 1;
  }
  assert.ok(counts.Common > counts.Rare);
  assert.ok(counts.Rare > counts.Epic);
  assert.ok(counts.Mythic > 0 && counts.Mythic < 600);
});

test("buy pack deducts price and adds cards", () => {
  const g = createGame();
  const res = buyPack(g, 99);
  assert.equal(res.ok, true);
  assert.equal(g.balance, START_BALANCE - PACK_PRICE);
  assert.equal(g.collection.length, CARDS_PER_PACK);
});

test("buy pack fails when balance too low", () => {
  const g = createGame();
  g.balance = PACK_PRICE - 1;
  assert.equal(buyPack(g, 1).ok, false);
  assert.equal(g.collection.length, 0);
});

test("sell card returns live value and removes card", () => {
  const g = createGame();
  buyPack(g, 5);
  const before = g.balance;
  const res = sellCard(g, g.collection[0].id);
  assert.equal(res.ok, true);
  assert.equal(g.balance, before + res.price);
  assert.equal(g.collection.length, CARDS_PER_PACK - 1);
  assert.equal(sellCard(g, "nope").ok, false);
});

test("market ticks stay clamped and portfolio is sane", () => {
  const g = createGame();
  buyPack(g, 11);
  for (let i = 0; i < 50; i++) advanceTick(g, 1000 + i);
  for (const v of Object.values(g.market)) assert.ok(v >= -1 && v <= 1);
  assert.ok(portfolioValue(g) > 0);
});

test("battle picks higher best card", () => {
  const market = {};
  const mine = [{ id: "a", asset: "SOL", rarity: "Mythic", value: 600 }];
  const rival = [{ id: "b", asset: "SOL", rarity: "Common", value: 2 }];
  assert.equal(battle(mine, rival, market).winner, "player");
  assert.equal(battle(rival, mine, market).winner, "rival");
  assert.equal(battle(mine, mine, market).winner, "draw");
});
