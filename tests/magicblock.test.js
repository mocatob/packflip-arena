import { test } from "node:test";
import assert from "node:assert/strict";
import { MAGICBLOCK, vrfSeedFromRandomness } from "../magicblock.js";
import { openPack } from "../engine.js";

test("VRF seed folding is deterministic and uint32", () => {
  const bytes = new Uint8Array([1, 2, 3, 250, 0, 99, 42, 7]);
  const a = vrfSeedFromRandomness(bytes);
  assert.equal(a, vrfSeedFromRandomness(bytes));
  assert.ok(Number.isInteger(a) && a >= 0 && a <= 0xffffffff);
});

test("empty VRF bytes fold to seed 0, different bytes differ", () => {
  assert.equal(vrfSeedFromRandomness(new Uint8Array([])), 0);
  assert.notEqual(
    vrfSeedFromRandomness(new Uint8Array([1, 2, 3])),
    vrfSeedFromRandomness(new Uint8Array([1, 2, 4])),
  );
});

test("VRF seed feeds openPack reproducibly (provably fair path)", () => {
  const seed = vrfSeedFromRandomness(new Uint8Array([9, 8, 7, 6, 5]));
  assert.deepEqual(openPack(seed, {}), openPack(seed, {}));
  assert.equal(openPack(seed, {}).length, 3);
});

test("endpoints are devnet only, no mainnet", () => {
  for (const url of [MAGICBLOCK.baseRpc, MAGICBLOCK.erRpc, MAGICBLOCK.erRouter]) {
    assert.ok(url.startsWith("https://"), url);
    assert.ok(url.includes("devnet"), url);
  }
});
