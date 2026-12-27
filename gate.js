import { GAMES, OTHER_GAMES } from "./games.js";
import { DAILY_CHANCES, PLAY_MINUTES } from "./settings.js";

const bare = (hostname) => hostname.toLowerCase().replace(/^www\./, "");
const under = (host, root) => host === root || host.endsWith("." + root);
const onPath = (pathname, path) => path === "/" || pathname === path || pathname.startsWith(path + "/");

// All "other" games share one slot; the key says which one took it.
const other = (name, key, url) => ({ id: "other", name, key, url });

// Layer 2: a search for a game by name counts as opening it.
export function searchedGame(url) {
  const host = bare(url.hostname);
  if (!/^(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.brave\.com|(in\.)?search\.yahoo\.com|ecosia\.org)$/.test(host)) return null;
  const query = (url.searchParams.get("q") || url.searchParams.get("p") || "").toLowerCase();
  const filler = /\b(play|game|games|nyt|new york times|today|todays|today's|daily|online|free|unlimited|the)\b/g;
  const clean = (s) => s.replace(/\.(com|io|org|net|party|app)\b/g, "").replace(/[^a-z0-9]+/g, "");
  const wanted = clean(query.replace(filler, " "));
  if (!wanted) return null;
  const saysGame = /\b(play|game|games|nyt)\b/.test(query);
  const fixed = GAMES.find((g) => clean(g.name.toLowerCase()) === wanted);
  if (fixed) return fixed;
  const found = OTHER_GAMES.find((g) => clean(g.name.toLowerCase()) === wanted && (!g.plainWord || saysGame));
  return found ? other(found.name, found.host + found.path, `https://${found.host}${found.path}`) : null;
}

// sites = { learned: {host: name}, allowed: [host] }
export function matchGame(address, sites = { learned: {}, allowed: [] }) {
  let url;
  try { url = new URL(address); } catch { return null; }
  if (!/^https?:$/.test(url.protocol)) return null;
  const host = bare(url.hostname);
  const fixed = GAMES.find((g) => under(host, g.host) && onPath(url.pathname, g.path));
  if (fixed) return fixed;
  const known = OTHER_GAMES.find((g) => under(host, g.host) && onPath(url.pathname, g.path));
  if (known) return other(known.name, known.host + known.path, url.href);
  if (Object.hasOwn(sites.learned, host)) return { ...other(sites.learned[host], host, url.href), learned: true };
  const searched = searchedGame(url);
  return searched && { ...searched, fromSearch: true };
}

export const chancesUsed = (day) => Object.keys(day.passes).length;

// "play" = let them in, "read" = an article first, "closed" = nothing left for this game today.
export function gameStatus(day, game, now = Date.now()) {
  const alias = game.id === "other" ? day.aliases?.[game.key] : undefined;
  const pass = day.passes[alias || game.id];
  if (!pass) return chancesUsed(day) < DAILY_CHANCES ? "read" : "closed";
  if (game.id === "other" && !alias && day.wild?.key !== game.key) return "closed";
  return now - pass < PLAY_MINUTES * 60_000 ? "play" : "closed";
}
