export const DAILY_CHANCES = 4;    // games you can unlock per day
export const PLAY_MINUTES = 30;    // how long an unlocked game stays open
export const MIN_WORDS = 8;        // shortest accepted takeaway (0 = anything)
export const SWAPS_PER_DAY = 3;    // "Not for me" presses
export const NOT_A_GAME_PER_DAY = 2;
export const WORDS_PER_MINUTE = 230;
export const MIN_REACTIONS = 10;   // DEV posts below this are ignored
export const MEMORY = 1500;        // article links remembered so nothing repeats

// Tried in order: newest first, the archive only when nothing newer is left.
export const TIERS = [
  { minMinutes: 5, maxMinutes: 10, maxAgeDays: 14 },
  { minMinutes: 5, maxMinutes: 10, maxAgeDays: 90 },
  { minMinutes: 4, maxMinutes: 12, maxAgeDays: 366 },
];

const feed = (name, url, trust, onTopic = false) => ({ name, url, trust, onTopic });
const dev = (...tags) => tags.flatMap((tag) => [14, 365].map((days) =>
  ({ name: "DEV", type: "devto", trust: 10, url: `https://dev.to/api/articles?tag=${tag}&top=${days}&per_page=60` })));

const BYTEBYTEGO = feed("ByteByteGo", "https://blog.bytebytego.com/feed", 20);
const FREECODECAMP = feed("freeCodeCamp", "https://www.freecodecamp.org/news/rss/", 16);

// Each topic has one "subject of the day". Keywords are the relevance filter:
// an article must mention at least one in its title or tags.
export const TOPICS = [
  {
    id: "interview", name: "Interview", color: "violet",
    // Sunday first.
    week: ["career", "dsa", "design", "data", "dsa", "design", "cs"],
    subjects: {
      dsa: { label: "DSA", sources: dev("algorithms", "interview"),
        keywords: ["algorithm", "algorithms", "data structure", "datastructures", "array", "tree", "graph", "dynamic programming", "complexity", "big o", "leetcode", "binary search", "hash", "recursion", "heap", "sorting", "linked list", "coding interview"] },
      design: { label: "System design", sources: [BYTEBYTEGO, ...dev("systemdesign")],
        keywords: ["system design", "systemdesign", "scaling", "scale", "scalable", "cache", "caching", "load balanc", "distributed", "queue", "microservice", "latency", "shard", "replica", "architecture", "consistency", "rate limit", "database", "fanout", "api"] },
      data: { label: "SQL & databases", sources: [BYTEBYTEGO, ...dev("sql", "database")],
        keywords: ["sql", "database", "databases", "postgres", "postgresql", "mysql", "index", "indexes", "query", "queries", "transaction", "schema", "acid", "normalization", "join"] },
      cs: { label: "OS, networks & OOP", sources: [BYTEBYTEGO, ...dev("networking", "linux", "oop")],
        keywords: ["operating system", "kernel", "process", "thread", "concurrency", "memory", "tcp", "http", "dns", "network", "networking", "object oriented", "oop", "design pattern", "solid principles", "linux"] },
      career: { label: "Getting hired", sources: dev("career", "interview"),
        keywords: ["interview", "interviews", "resume", "intern", "internship", "placement", "hiring", "hired", "portfolio", "career", "junior", "recruiter"] },
    },
  },
  {
    id: "stack", name: "Your stack", color: "lime",
    week: ["testing", "web", "python", "java", "web", "python", "java"],
    subjects: {
      web: { label: "React & JavaScript", sources: [FREECODECAMP, ...dev("react", "javascript")],
        keywords: ["react", "javascript", "reactjs", "hooks", "frontend", "css", "html", "browser"] },
      python: { label: "Python & FastAPI", sources: [FREECODECAMP, ...dev("python", "fastapi", "flask")],
        keywords: ["python", "fastapi", "flask", "sqlalchemy", "pandas", "numpy", "asyncio", "pydantic"] },
      java: { label: "Java", sources: [FREECODECAMP, ...dev("java", "springboot")],
        keywords: ["java", "jvm", "spring", "springboot", "spring boot", "jdk", "virtual threads"] },
      testing: { label: "Testing & Git", sources: [FREECODECAMP, ...dev("testing", "git")],
        keywords: ["test", "testing", "pytest", "git", "github", "unit test", "debugging", "ci/cd"] },
    },
  },
  {
    id: "rising", name: "Rising tech", color: "tangerine",
    week: ["ai"],
    subjects: {
      ai: { label: "AI agents & LLMs",
        sources: [
          feed("Simon Willison", "https://simonwillison.net/atom/entries/", 24),
          feed("MIT Tech Review", "https://www.technologyreview.com/topic/artificial-intelligence/feed/", 18),
          ...dev("agents", "llm", "rag", "machinelearning"),
        ],
        keywords: ["ai", "llm", "llms", "agent", "agents", "agentic", "rag", "langgraph", "langchain", "gemini", "claude", "gpt", "mcp", "model", "models", "prompt", "embedding", "embeddings", "machine learning"] },
    },
  },
  {
    id: "pulse", name: "Tech pulse", color: "sky",
    week: ["news"],
    subjects: {
      news: { label: "New tools & industry",
        sources: [
          feed("GitHub Blog", "https://blog.github.com/feed/", 26),
          feed("Cloudflare Blog", "https://blog.cloudflare.com/rss/", 24),
          feed("MIT Tech Review", "https://www.technologyreview.com/feed/", 18),
          BYTEBYTEGO,
        ],
        keywords: ["developer", "developers", "software", "open source", "api", "cloud", "security", "database", "git", "github", "copilot", "code", "ai", "agent", "agents", "internet", "computing", "chip", "quantum", "data", "server", "web"] },
    },
  },
];

// Titles like these are never shown.
export const SKIP_TITLE = /\b(sponsored|webinar|giveaway|we['’]?re hiring|podcast|roundup|weekly|the download|parental leave|stars in|privacy policy|terms of (service|use)|subscription agreements?|year in review|popular stories|christmas|crypto|casino|betting|airdrop|challenge submission|highlights from)\b|^show dev/i;
