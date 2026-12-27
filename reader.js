import { GAMES } from "./games.js";
import { DAILY_CHANCES, MIN_WORDS, SWAPS_PER_DAY, NOT_A_GAME_PER_DAY } from "./settings.js";
import { loadDay, saveDay, loadSeen, saveSeen, loadSites, saveSites, loadStreak, bumpStreak } from "./store.js";
import { gameStatus, chancesUsed, matchGame } from "./gate.js";
import { fetchPool, choose, best } from "./picker.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let sites = await loadSites();
let day = await loadDay();
// Only an address recognised as a game is ever opened from here.
const arrived = matchGame(params.get("to"), sites);
let target = arrived;
let closed = false;
let busy = false;

// The exact page that was asked for (a room link, say), else the game's front page.
const destination = () => (arrived && target.id === arrived.id && !arrived.fromSearch ? params.get("to") : target.url);

// Text from the web only ever goes in as text, never as HTML.
function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

async function start() {
  $("version").textContent = `v${chrome.runtime.getManifest().version}`;
  tick();
  setInterval(tick, 1000);
  $("date").textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  const status = target && gameStatus(day, target);
  if (status === "play") return location.replace(destination());
  closed = params.has("preview") || status === "closed" || (!target && chancesUsed(day) >= DAILY_CHANCES);
  if (closed) renderClosed();
  await renderAll();
  if (!closed && !day.picks.length) await loadPicks();
}

function tick() {
  const now = new Date();
  const s = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 1000);
  $("countdown").textContent = [s / 3600, (s / 60) % 60, s % 60]
    .map((n) => String(Math.floor(n)).padStart(2, "0")).join(":");
}

async function renderAll() {
  const streak = await loadStreak();
  const read = day.picks.filter((a) => day.read.includes(a.url));
  $("stat-chances").textContent = DAILY_CHANCES - chancesUsed(day);
  $("stat-read").textContent = read.reduce((sum, a) => sum + a.minutes, 0);
  $("stat-streak").textContent = streak.count;
  renderLineup();
  if (!closed) {
    $("sub").textContent = target
      ? `${target.name} is one short read away.`
      : "Pick a game below, or just open one. Each costs one read.";
  }
  renderPicks();
}

function renderLineup() {
  const wildName = day.wild?.name || (arrived?.id === "other" ? arrived.name : "Wildcard");
  const slots = [...GAMES, { ...(arrived?.id === "other" ? arrived : {}), id: "other", name: wildName }];
  $("slots").replaceChildren(...slots.map((g) => {
    const passed = Boolean(day.passes[g.id]);
    const live = passed && g.url && gameStatus(day, g) === "play";
    const wildIdle = g.id === "other" && !passed && arrived?.id !== "other";
    const selected = !closed && !passed && target?.id === g.id;
    const state = live ? "Open now" : passed ? "Played" : wildIdle ? "Any other game" : selected ? "Reading for this" : closed ? "Locked" : "Choose";
    const button = el("button", { className: `slot${live ? " live" : passed ? " done" : ""}`, disabled: !live && (closed || passed || wildIdle) },
      el("b", { textContent: g.name }), el("span", { textContent: state }));
    button.setAttribute("aria-pressed", String(selected));
    button.onclick = () => {
      if (live) return location.assign(g.url);
      target = g.id === "other" ? arrived : g;
      renderAll();
    };
    return el("li", {}, button);
  }));

  // An escape hatch for when the automatic detector guesses wrong.
  const wrong = arrived?.learned && !day.passes.other && day.notGames < NOT_A_GAME_PER_DAY;
  $("not-game").hidden = !wrong;
  if (wrong) {
    $("not-game").textContent = `${arrived.name} isn't a game? Unlock this site (${NOT_A_GAME_PER_DAY - day.notGames} left today)`;
    $("not-game").onclick = async () => {
      delete sites.learned[arrived.key];
      sites.allowed.push(arrived.key);
      await saveSites(sites);
      day = await loadDay();
      day.notGames++;
      await saveDay(day);
      location.assign(arrived.url);
    };
  }
}

async function loadPicks() {
  busy = true;
  $("notice").textContent = "Finding today's reads…";
  const seen = await loadSeen();
  const { pool, failed } = await fetchPool();
  const picks = choose(pool, seen, DAILY_CHANCES);
  // A few spares per topic for "Not for me", so nothing has to be downloaded again.
  const used = new Set([...seen, ...picks.map((a) => a.url)]);
  const spares = [];
  for (const topic of new Set(pool.map((a) => a.topic))) {
    for (let i = 0; i < SWAPS_PER_DAY; i++) {
      const spare = best(pool, used, topic);
      if (!spare) break;
      spares.push(spare);
      used.add(spare.url);
    }
  }
  day = await loadDay();
  Object.assign(day, { picks, spares });
  await saveDay(day);
  await saveSeen([...seen, ...picks.map((a) => a.url)]);
  busy = false;
  $("notice").textContent = "";
  await renderAll();
  if (failed.length) $("notice").append(el("span", { textContent: `Couldn't reach: ${failed.join(", ")}.` }));
}

function renderPicks() {
  const list = closed ? day.picks.filter((a) => day.read.includes(a.url)) : day.picks;
  $("list-title").replaceChildren(closed ? "What you " : "Today's ", el("em", { textContent: closed ? "read" : "reads" }));
  $("list-title").hidden = closed && !list.length;
  $("picks").replaceChildren(...list.map(card));
  if (closed || busy) return;
  // Never lock someone out because the articles failed to load.
  if (!list.some((a) => !day.read.includes(a.url))) {
    $("notice").replaceChildren(el("span", { textContent: "No unread articles right now." }),
      el("button", { className: "link", textContent: "Try again", onclick: loadPicks }),
      el("button", { className: "link", textContent: "Open my game anyway", onclick: () => unlock(null) }));
  }
}

async function swap(article) {
  if (busy) return;
  busy = true;
  day = await loadDay();
  const at = day.picks.findIndex((a) => a.url === article.url);
  const spare = day.spares?.find((a) => a.topic === article.topic) || day.spares?.[0];
  if (at >= 0 && spare && day.swaps < SWAPS_PER_DAY) {
    day.picks[at] = spare;
    day.spares = day.spares.filter((a) => a.url !== spare.url);
    day.swaps++;
    await saveDay(day);
    await saveSeen([...(await loadSeen()), spare.url]);
  }
  busy = false;
  renderPicks();
}

function card(article) {
  const done = day.read.includes(article.url);
  const badge = done ? "Read ✓" : article.fresh ? "New" : "From the archive";
  const item = el("li", { className: `card ${article.color}${done ? " done" : ""}` },
    el("div", { className: "card-top" },
      el("h3", { className: "subject", textContent: article.subject }),
      el("span", { className: "badge", textContent: badge })),
    el("h3", { textContent: article.title }),
    el("p", { className: "meta", textContent: `${article.topicName} · ${article.source} · ${article.minutes} min` }),
    el("div", { className: "tags" }, ...article.matched.map((t) => el("span", { textContent: t }))));
  if (done || closed) return item;

  const link = el("a", { className: "btn dark", href: article.url, target: "_blank", rel: "noreferrer", textContent: "Read it" });
  const claim = el("button", { className: "btn", textContent: "I read", disabled: !day.opened.includes(article.url) });
  const box = el("textarea", { rows: 2, placeholder: "In one line, what did you understand?" });
  box.setAttribute("aria-label", "What did you understand?");
  const count = el("span", { className: "meta" });
  const send = el("button", { className: "btn dark", textContent: "Unlock my game" });
  const form = el("div", { hidden: true }, box, el("div", { className: "row" }, send, count));
  const words = () => box.value.trim().split(/\s+/).filter(Boolean).length;
  const update = () => {
    send.disabled = words() < MIN_WORDS;
    count.textContent = words() < MIN_WORDS ? `${MIN_WORDS - words()} more words` : "Nice.";
  };
  const opened = async () => {
    claim.disabled = false;
    day = await loadDay();
    if (!day.opened.includes(article.url)) day.opened.push(article.url);
    await saveDay(day);
  };
  link.addEventListener("click", opened);
  link.addEventListener("auxclick", opened);
  claim.addEventListener("click", () => { form.hidden = false; box.focus(); update(); });
  box.addEventListener("input", update);
  send.addEventListener("click", () => unlock(article));
  const row = el("div", { className: "row" }, link, claim);
  if (day.swaps < SWAPS_PER_DAY && day.spares?.length) {
    row.append(el("button", { className: "link", textContent: `Not for me (${SWAPS_PER_DAY - day.swaps})`, onclick: () => swap(article) }));
  }
  item.append(row, form);
  return item;
}

// The line you type is deliberately not saved anywhere.
async function unlock(article) {
  if (busy) return;
  if (!target) {
    $("notice").textContent = "Choose a game in the lineup first.";
    $("slots").scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  busy = true;
  day = await loadDay(); // another tab may have moved things on
  if (gameStatus(day, target) === "read") {
    day.passes[target.id] = Date.now();
    if (target.id === "other") day.wild = { key: target.key, name: target.name };
    if (article && !day.read.includes(article.url)) {
      day.read.push(article.url);
      await bumpStreak();
    }
  }
  const tab = await chrome.tabs.getCurrent();
  day.grant = { tabId: tab?.id, gameId: target.id, until: Date.now() + 15_000 };
  await saveDay(day);
  location.assign(destination());
}

function renderClosed() {
  document.body.classList.add("closed");
  document.title = "No More Games For You !!";
  $("kicker").textContent = "Shutter's down";
  $("headline").replaceChildren("No more games", el("br"), el("span", { textContent: "for you !!" }));
  $("sub").textContent = chancesUsed(day) >= DAILY_CHANCES || !target
    ? "All your chances are used. Go be proud of what you read."
    : target.id === "other" && day.wild && day.wild.key !== target.key
      ? `Your wildcard today was ${day.wild.name}. The others are still waiting.`
      : `You've had your ${target.name} for today. The others are still waiting.`;
  const replies = ["…zzz… who's there?", "We're closed. The jars are asleep.", "Knocking harder won't change the date.",
    "Go solve a real problem. Codeforces never closes.", "Fine. Free game: close the tab. You win."];
  let knocks = 0;
  $("knock").hidden = false;
  $("knock").onclick = () => {
    $("reply").textContent = replies[Math.min(knocks++, replies.length - 1)];
    document.body.classList.remove("shake");
    void document.body.offsetWidth; // restart the animation
    document.body.classList.add("shake");
  };
}

start();
