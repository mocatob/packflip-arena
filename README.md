# PackFlip Arena

Rip packs. Own the cards. Flip them when the market moves.

Built for **Solana Blitz v11, Play the Market: Entertainment Finance** (MagicBlock).
Theme fit: trading-card packs of real Solana assets, live market momentum moves
card values, players collect, flip, and battle with assets they own. Game
mechanics on top of finance, exactly the brief.

## Play the demo

Serve the folder over HTTP (ES modules are blocked on `file://`), then open
the page. Add `?demo=1` for a pre-ripped collection:

```bash
python3 -m http.server 8000   # then http://localhost:8000/?demo=1
node demo.js
npm test   # 12 tests: engine + MagicBlock VRF seed path
```

No wallet, no funds, no install. Start with 200 play credits, rip packs at 25,
watch the ticker move card values, sell into strength, battle a rival pack.

## How it works

- Each pack holds 3 cards. A card is a Solana asset (SOL, BONK, JUP, ...) with a
  rarity: Common, Rare, Epic, Legendary, Mythic (weights 600/250/100/40/10).
- Card value = rarity base x live market momentum of that asset. Momentum
  random-walks every tick, so timing your flips is the skill.
- Battle mode pits your best card against a rival pack. Winner takes the pot.

## MagicBlock stack

The game engine (`engine.js`) is pure and deterministic: a pack outcome is a
function of one seed. On Solana that seed is MagicBlock VRF output, so every
rip is provably fair and anyone can recompute it.

Production flow with Ephemeral Rollups:

1. `initialize` player PDA on Solana base layer.
2. `delegate` the PDA to the MagicBlock delegation program.
3. `ripPack`, `sellCard`, `battle` run gasless inside the Ephemeral Rollup at
   roughly 10 to 50 ms, which is what makes rapid pack ripping feel like a game
   instead of a transaction queue. Rarity rolls request MagicBlock VRF; the
   callback seed feeds `openPack` (`magicblock.js` folds VRF bytes to the seed).
4. `commit` syncs collection and balance back to base layer.
5. `undelegate` returns ownership for settlement and real ownership of cards.

Endpoints wired in `magicblock.js`: devnet base RPC, MagicBlock devnet ER RPC
and router. The browser demo runs the identical engine locally with a simulated
VRF seed so judges can play instantly; it never signs or touches real funds.

## Roadmap after Blitz

- Anchor program with delegate, VRF rip, commit, undelegate on devnet, then mainnet.
- Cards as compressed NFTs so collections are tradable outside the game.
- Live price feeds replacing simulated momentum.
- Seasonal leaderboards and sponsored prize packs.

## Team

Solo builder, mocatob. Contact: mocatobaco@gmail.com, X @mtobkkp.
