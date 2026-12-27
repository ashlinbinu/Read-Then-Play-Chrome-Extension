// Layer 1 of game blocking: known games. Edit freely, then reload the extension.

// Your three fixed games: one chance each.
export const GAMES = [
  { id: "wordle", name: "Wordle", host: "nytimes.com", path: "/games/wordle", url: "https://www.nytimes.com/games/wordle/index.html" },
  { id: "krillion", name: "Krillion", host: "krillion.io", path: "/", url: "https://krillion.io/" },
  { id: "jinxed", name: "Jinxed", host: "jinxed.party", path: "/", url: "https://jinxed.party/" },
];

// Every other game shares the fourth chance.
// "Name | address" ; a name starting with * is an everyday word, so a search
// for it only counts when it also says "game", "nyt" or "play".
export const OTHER_GAMES = `
*Connections|nytimes.com/games/connections
*Strands|nytimes.com/games/strands
*Sudoku|nytimes.com/puzzles/sudoku
Spelling Bee|nytimes.com/puzzles/spelling-bee
Letter Boxed|nytimes.com/puzzles/letter-boxed
*Tiles|nytimes.com/puzzles/tiles
NYT Crossword|nytimes.com/crosswords/game
Pips|nytimes.com/games/pips
Quordle|merriam-webster.com/games/quordle
Quordle|quordle.com
Octordle|octordle.com
Dordle|dordle.io
Sedecordle|sedecordle.com
Nerdle|nerdlegame.com
Worldle|worldle.teuteuf.fr
Globle|globle-game.com
Travle|travle.earth
Tradle|oec.world/en/games/tradle
Flagle|flagle.io
*Framed|framed.wtf
Actorle|actorle.com
Heardle|heardle.app
Bandle|bandle.app
Contexto|contexto.me
Semantle|semantle.com
Redactle|redactle.net
Poeltl|poeltl.nbpa.com
*Waffle|wafflegame.net
Squareword|squareword.org
Absurdle|qntm.org/files/absurdle
Hurdle|hurdle.gg
Hello Wordl|hellowordl.net
Wordle Unlimited|wordleunlimited.org
Wordle Unlimited|wordly.org
Minecraftle|minecraftle.zachmanson.com
Pokedle|pokedle.net
LoLdle|loldle.net
Gamedle|gamedle.wtf
Costcodle|costcodle.com
TimeGuessr|timeguessr.com
GeoGuessr|geoguessr.com
Metazooa|metazooa.com
Cine2Nerdle|cinenerdle2.app
LinkedIn games|linkedin.com/games
Puzzmo|puzzmo.com
Puzzgrid|puzzgrid.com
Sporcle|sporcle.com
JetPunk|jetpunk.com
2048|play2048.co
Set|setwithfriends.com
Skribbl|skribbl.io
Gartic Phone|garticphone.com
*Gartic|gartic.io
Codenames|codenames.game
Kahoot|kahoot.it
Chess.com|chess.com
Lichess|lichess.org
Slither.io|slither.io
Agar.io|agar.io
Krunker|krunker.io
Shell Shockers|shellshock.io
Paper.io|paper-io.com
Little Alchemy|littlealchemy2.com
Infinite Craft|neal.fun/infinite-craft
TypeRacer|play.typeracer.com
Monkeytype|monkeytype.com
TETR.IO|tetr.io
Poki|poki.com
CrazyGames|crazygames.com
CrazyGames|crazygames.co.in
Cool Math Games|coolmathgames.com
Miniclip|miniclip.com
Y8|y8.com
Friv|friv.com
Kongregate|kongregate.com
Newgrounds|newgrounds.com
Armor Games|armorgames.com
Addicting Games|addictinggames.com
Pogo|pogo.com
Arkadium|arkadium.com
Solitaire|solitaired.com
Solitaire|cardgames.io
Now.gg|now.gg
Roblox|roblox.com/games
itch.io|itch.io
Steam store|store.steampowered.com
`.trim().split("\n").map((line) => {
  const [label, address] = line.split("|");
  const slash = address.indexOf("/");
  return {
    name: label.replace("*", ""),
    plainWord: label.startsWith("*"),
    host: slash < 0 ? address : address.slice(0, slash),
    path: slash < 0 ? "/" : address.slice(slash),
  };
});

// Never treated as games by the automatic detector.
export const NEVER_GAMES = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|brave\.com|yahoo\.com|youtube\.com|github\.com|gitlab\.com|stackoverflow\.com|wikipedia\.org|reddit\.com|x\.com|linkedin\.com|dev\.to|medium\.com|substack\.com|freecodecamp\.org|bytebytego\.com|cloudflare\.com|technologyreview\.com|simonwillison\.net|codeforces\.com|codechef\.com|leetcode\.com|hackerrank\.com|geeksforgeeks\.org|interviewbit\.com|figma\.com|canva\.com|chatgpt\.com|claude\.ai|nytimes\.com|amazon\.[a-z.]+|localhost|edu|ac\.in|gov|gov\.in)$/i;
