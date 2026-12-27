import { matchGame, gameStatus } from "./gate.js";
import { loadDay, saveDay, loadSites, saveSites } from "./store.js";
import { NEVER_GAMES } from "./games.js";

const reader = (url) => chrome.runtime.getURL(`reader.html?to=${encodeURIComponent(url)}`);

async function gate(tabId, address) {
  const game = matchGame(address, await loadSites());
  if (!game) return;
  const day = await loadDay();
  if (gameStatus(day, game) === "play") return;
  // Just unlocked in this tab, and the game forwarded elsewhere: same game, same pass.
  const { grant } = day;
  if (game.id === "other" && grant?.tabId === tabId && Date.now() < grant.until) {
    day.aliases = { ...day.aliases, [game.key]: grant.gameId };
    await saveDay(day);
    return;
  }
  await chrome.tabs.update(tabId, { url: reader(address) });
}

const check = ({ tabId, frameId, url }) => { if (frameId === 0) gate(tabId, url); };
chrome.webNavigation.onBeforeNavigate.addListener(check);
chrome.webNavigation.onHistoryStateUpdated.addListener(check); // in-page navigation
chrome.webNavigation.onCommitted.addListener(check); // where a server forward ended up

// Forwarding happens while a page loads. Three seconds later the allowance is over.
chrome.webNavigation.onCompleted.addListener(async ({ tabId, frameId }) => {
  if (frameId !== 0) return;
  const day = await loadDay();
  if (day.grant?.tabId !== tabId) return;
  const until = Math.min(day.grant.until, Date.now() + 3000);
  if (until === day.grant.until) return;
  day.grant.until = until;
  await saveDay(day);
});

// Remember a site as a game, then gate it like any other.
async function learn(tabId, address, name) {
  const host = new URL(address).hostname.toLowerCase().replace(/^www\./, "");
  const sites = await loadSites();
  if (!matchGame(address, sites)) {
    sites.learned[host] = name;
    await saveSites(sites);
  }
  await gate(tabId, address);
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== "looks-like-game" || !sender.tab || sender.frameId !== 0) return;
  let url;
  try { url = new URL(sender.url); } catch { return; }
  if (!/^https?:$/.test(url.protocol) || NEVER_GAMES.test(url.hostname)) return;
  loadSites().then((sites) => {
    if (!sites.allowed.includes(url.hostname.replace(/^www\./, ""))) return learn(sender.tab.id, url.href, String(message.name).slice(0, 40));
  });
});

// Layer 4: right-click any page to add it yourself.
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({ id: "add-game", title: "This site is a game: lock it", contexts: ["page"] }));
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "add-game" || !/^https?:/.test(info.pageUrl)) return;
  const host = new URL(info.pageUrl).hostname.replace(/^www\./, "");
  const sites = await loadSites();
  sites.allowed = sites.allowed.filter((h) => h !== host);
  await saveSites(sites);
  await learn(tab.id, info.pageUrl, host);
});

chrome.action.onClicked.addListener(() => chrome.tabs.create({ url: chrome.runtime.getURL("reader.html") }));
