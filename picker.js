// How articles are chosen: fetch today's subjects -> drop repeats, junk, wrong length
// and off-topic posts -> score -> newest useful one per topic.
import { TOPICS, TIERS, SKIP_TITLE, WORDS_PER_MINUTE, MIN_REACTIONS } from "./settings.js";

const DAY = 86_400_000;

export function subjectFor(topic, date = new Date()) {
  const key = topic.week[date.getDay() % topic.week.length];
  return { key, ...topic.subjects[key] };
}

function plainText(html) {
  return new DOMParser().parseFromString(html, "text/html").body.textContent || "";
}

export function parseFeed(xml) {
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  if (doc.querySelector("parsererror")) throw new Error("unreadable feed");
  return [...doc.querySelectorAll("item, entry")].map((item) => {
    const kids = [...item.children];
    const get = (name) => kids.find((c) => c.localName === name);
    const link = kids.find((c) => c.localName === "link" && (!c.getAttribute("rel") || c.getAttribute("rel") === "alternate"));
    // The longest body field is the closest thing to the full article.
    const words = Math.max(0, ...["encoded", "content", "summary", "description"]
      .map((n) => (get(n) ? plainText(get(n).textContent).split(/\s+/).filter(Boolean).length : 0)));
    return {
      title: get("title")?.textContent.replace(/\s+/g, " ").trim() || "",
      url: link?.getAttribute("href") || link?.textContent.trim() || "",
      date: Date.parse((get("pubDate") || get("published") || get("updated"))?.textContent),
      minutes: Math.round(words / WORDS_PER_MINUTE),
      tags: kids.filter((c) => c.localName === "category").map((c) => c.getAttribute("term") || c.textContent),
    };
  });
}

export function parseDevto(json) {
  return JSON.parse(json)
    .filter((a) => (!a.language || a.language === "en") && a.positive_reactions_count >= MIN_REACTIONS)
    .map((a) => ({
      title: a.title,
      url: a.url,
      date: Date.parse(a.published_at),
      minutes: a.reading_time_minutes,
      tags: a.tag_list || [],
      reactions: a.positive_reactions_count,
    }));
}

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Whole words only, so "ai" does not match "said". "load balanc" may continue.
const has = (text, word) => new RegExp(`(^|[^a-z0-9])${escape(word)}${word.endsWith("balanc") ? "" : "($|[^a-z0-9])"}`, "i").test(text);

export function relevance(article, keywords) {
  const tags = article.tags.join(" , ");
  const matched = keywords.filter((k) => has(article.title, k) || has(tags, k));
  const points = matched.reduce((sum, k) => sum + (has(article.title, k) ? 15 : 8), 0);
  return { matched, points: Math.min(40, points) };
}

// Out of 100: relevance 40, freshness 25, quality 20, length fit 15.
export function score(a, now = Date.now()) {
  const ageDays = Math.max(0, (now - a.date) / DAY);
  const fresh = 25 * Math.max(0, 1 - ageDays / 90);
  const quality = Math.min(20, a.reactions ? a.trust + a.reactions / 10 : a.trust);
  const fit = Math.max(0, 15 - 4 * Math.abs(a.minutes - 7));
  return a.points + fresh + quality + fit;
}

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000), credentials: "omit" });
    if (res.ok) return res.text();
    if (res.status !== 429 || attempt >= 2) throw new Error(`HTTP ${res.status}`);
    await new Promise((done) => setTimeout(done, 1500 * (attempt + 1)));
  }
}

export async function fetchPool(date = new Date()) {
  const jobs = TOPICS.flatMap((topic) => {
    const subject = subjectFor(topic, date);
    return subject.sources.map((source) => ({ topic, subject, source }));
  });
  const downloads = new Map();
  const failed = new Set();
  const pool = [];
  // A few at a time, so no site is hammered.
  const queue = [...jobs];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let job; (job = queue.shift());) {
      const { topic, subject, source } = job;
      try {
        if (!downloads.has(source.url)) downloads.set(source.url, download(source.url));
        const body = await downloads.get(source.url);
        const parse = source.type === "devto" ? parseDevto : parseFeed;
        for (const a of parse(body)) {
          const { matched, points } = relevance(a, subject.keywords);
          if (!matched.length) continue; // the relevance filter
          pool.push({ ...a, matched: matched.slice(0, 3), points, source: source.name, trust: source.trust,
            topic: topic.id, topicName: topic.name, subject: subject.label, color: topic.color });
        }
      } catch (err) {
        console.warn("Could not load", source.url, err);
        failed.add(source.name);
      }
    }
  }));
  return { pool, failed: [...failed] };
}

// Best unseen article for one topic (or any topic), newest tier first.
export function best(pool, seen, topicId = null, now = Date.now()) {
  for (const tier of TIERS) {
    const found = pool
      .filter((a) => (!topicId || a.topic === topicId) && !seen.has(a.url)
        && a.title && a.url.startsWith("https://") && !SKIP_TITLE.test(a.title)
        && a.minutes >= tier.minMinutes && a.minutes <= tier.maxMinutes
        && now - a.date <= tier.maxAgeDays * DAY)
      .sort((x, y) => score(y, now) - score(x, now))[0];
    if (found) return { ...found, fresh: now - found.date <= 14 * DAY };
  }
  return null;
}

// One per topic; if a topic has nothing, another fills its place. `history` is never repeated.
export function choose(pool, history, count, now = Date.now()) {
  const seen = new Set(history);
  const picks = [];
  const add = (a) => {
    if (a && picks.length < count) { picks.push(a); seen.add(a.url); }
  };
  TOPICS.forEach((topic) => add(best(pool, seen, topic.id, now)));
  while (picks.length < count) {
    const extra = best(pool, seen, null, now);
    if (!extra) break;
    add(extra);
  }
  return picks;
}
