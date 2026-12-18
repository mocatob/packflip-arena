import { createGame, buyPack, sellCard, advanceTick, portfolioValue, battle, openPack } from "./engine.js";

const game = createGame();
console.log("PackFlip Arena demo, start balance", game.balance);
for (let i = 0; i < 4; i++) {
  const res = buyPack(game, 1000 + i * 77);
  console.log("rip:", res.cards.map((c) => `${c.rarity} ${c.asset} (${c.value})`).join(", "));
  advanceTick(game, 5000 + i);
}
console.log("portfolio after 4 packs + market ticks:", portfolioValue(game));
const rival = openPack(4242, game.market);
console.log("battle vs rival:", battle(game.collection, rival, game.market));
const sold = sellCard(game, game.collection[0].id);
console.log("sold first card for", sold.price, "balance now", game.balance);
console.log("final portfolio:", portfolioValue(game));
