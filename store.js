// Everything kept, all inside your browser.
import { MEMORY } from "./settings.js";

export function today(now = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

const get = async (key, fallback) => (await chrome.storage.local.get(key))[key] ?? fallback;
const set = (key, value) => chrome.storage.local.set({ [key]: value });

export async function loadDay() {
  const day = await get("day2");
  if (day?.date === today()) return day;
  return { date: today(), picks: [], read: [], opened: [], passes: {}, swaps: 0, notGames: 0 };
}
export const saveDay = (day) => set("day2", day);

// Links of every article ever shown, newest last.
export const loadSeen = () => get("seen", []);
export const saveSeen = (seen) => set("seen", [...new Set(seen)].slice(-MEMORY));

// Sites the detector found (or you added), and sites you said are not games.
export const loadSites = () => get("sites", { learned: {}, allowed: [] });
export const saveSites = (sites) => set("sites", sites);

export const loadStreak = () => get("streak", { count: 0, last: "" });
export async function bumpStreak() {
  const streak = await loadStreak();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (streak.last === today()) return;
  await set("streak", { count: streak.last === today(yesterday) ? streak.count + 1 : 1, last: today() });
}
