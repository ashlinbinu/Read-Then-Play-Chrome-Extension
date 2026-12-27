// Layer 3: looks at a page's own description of itself and decides if it is a game.
// Runs entirely in your browser. Only the verdict and a name leave this script.
(() => {
  const meta = (key) => document.querySelector(`meta[name="${key}"], meta[property="${key}"]`)?.content || "";
  const STRONG = /\b(daily (puzzle|game|trivia|challenge|word game)|wordle|word (puzzle )?game|puzzle game|trivia game|quiz game|guessing game|party game|browser game|online games?|free games?|play (now )?(online|for free)|multiplayer game|arcade game)\b/i;

  function look() {
    let points = 0;
    const title = `${document.title} ${meta("og:title")} ${meta("og:site_name")} ${meta("application-name")}`;
    const about = `${meta("description")} ${meta("og:description")} ${meta("keywords")}`;
    const data = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent).join(" ");
    if (/"@type"\s*:\s*\[?\s*"(VideoGame|Game)"/.test(data)) points += 6;
    if (STRONG.test(title)) points += 5;
    if (STRONG.test(about)) points += 4;
    if (/(games?|wordle|[a-z]dle\.|puzzle|sudoku|arcade|solitaire|trivia)/i.test(location.hostname)) points += 2;
    if (/\/(games?|play)(\/|$)/i.test(location.pathname)) points += 2;
    const letters = [...document.querySelectorAll("button, [role=button]")].filter((b) => /^[a-z]$/i.test(b.textContent.trim()));
    if (letters.length >= 20) points += 4; // an on-screen keyboard
    const canvas = [...document.querySelectorAll("canvas")].some((c) => c.clientWidth * c.clientHeight > innerWidth * innerHeight * 0.4);
    if (canvas && /\b(game|play)\b/i.test(`${title} ${about}`)) points += 3;
    // Articles ABOUT games must stay readable.
    if (meta("og:type") === "article" || (document.querySelector("article")?.innerText.split(/\s+/).length || 0) > 400) points -= 8;
    return points >= 5;
  }

  let reported = false;
  const check = () => {
    if (reported || !look()) return;
    reported = true;
    const name = (meta("og:site_name") || document.title.split(/[|·•:–—-]/)[0] || location.hostname).trim().slice(0, 40);
    chrome.runtime.sendMessage({ type: "looks-like-game", name: name || location.hostname });
  };
  check();
  setTimeout(check, 2000); // pages that build themselves late
})();
