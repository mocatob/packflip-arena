// MagicBlock integration layer (devnet).
// This file documents and wires the real endpoints the Anchor program uses.
// It intentionally does not sign anything: wallet signing happens in the
// player's wallet after they connect. No mainnet, no real funds in demo.

export const MAGICBLOCK = {
  baseRpc: "https://api.devnet.solana.com",
  erRpc: "https://devnet.magicblock.app",
  erRouter: "https://devnet-router.magicblock.app",
  docs: "https://docs.magicblock.gg",
};

// Flow implemented by the Anchor program (see README architecture):
// 1. initialize: create player PDA on Solana base layer (devnet).
// 2. delegate: hand the PDA to the MagicBlock delegation program.
// 3. ripPack / sellCard / battle: gasless, ~10-50ms inside the Ephemeral
//    Rollup. Pack rarity comes from a MagicBlock VRF request; the callback
//    seed feeds engine.openPack so outcomes are verifiable by anyone.
// 4. commit: sync collection and balance back to base layer.
// 5. undelegate: return PDA ownership to the program for settlement.
//
// The browser demo runs the exact same engine.js logic locally with a
// simulated VRF seed, so judges can play instantly without a wallet.
export function vrfSeedFromRandomness(randomnessBytes) {
  // Fold VRF output bytes into the 32-bit seed engine.openPack expects.
  let seed = 0;
  for (const b of randomnessBytes) seed = (Math.imul(seed, 31) + b) >>> 0;
  return seed;
}
