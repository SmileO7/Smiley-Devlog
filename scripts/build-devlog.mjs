// Liest planets.json, holt die letzten Commits jedes Repos und schreibt devlog.json.
// Aufruf: node scripts/build-devlog.mjs <pfad-zur-planets.json> [ausgabe.json]
// Token (nur für private Repos) kommt aus der Umgebungsvariable GITHUB_TOKEN.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const HIDDEN_TAGS = new Set(["chore"]); // diese Tags werden nicht angezeigt
const COMMITS_PER_REPO = 30;

// "feat(galaxie): Text" -> { tag, scope, text }; ohne Präfix -> null
export function parseCommit(message) {
  const firstLine = message.split("\n")[0].trim();
  const m = firstLine.match(/^(\w+)(?:\(([^)]+)\))?!?:\s*(.+)$/);
  if (!m) return null;
  return { tag: m[1].toLowerCase(), scope: m[2] ?? null, text: m[3] };
}

// "https://github.com/o/r" oder "github.com/o/r" -> "o/r"
export function repoSlug(repo) {
  const m = (repo ?? "").match(/github\.com\/([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/);
  return m ? m[1] : null;
}

// fetchCommits(slug) liefert [{message, date}] oder null, wenn das Repo fehlt/leer ist.
export async function buildDevlog(planets, fetchCommits) {
  const entries = [];
  for (const planet of planets) {
    const slug = repoSlug(planet.repo);
    if (!slug) continue;
    const commits = await fetchCommits(slug);
    if (!commits) {
      console.warn(`Übersprungen (Repo nicht erreichbar oder leer): ${slug}`);
      continue;
    }
    for (const c of commits) {
      const parsed = parseCommit(c.message);
      if (!parsed || HIDDEN_TAGS.has(parsed.tag)) continue;
      entries.push({ planet: planet.id, ...parsed, date: c.date });
    }
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}

async function fetchFromGitHub(slug) {
  const headers = { Accept: "application/vnd.github+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(
    `https://api.github.com/repos/${slug}/commits?per_page=${COMMITS_PER_REPO}`,
    { headers }
  );
  if (res.status === 404 || res.status === 409) return null; // fehlt bzw. leeres Repo
  if (!res.ok) throw new Error(`GitHub-API ${res.status} bei ${slug}`);
  const json = await res.json();
  return json.map((c) => ({ message: c.commit.message, date: c.commit.author.date }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [planetsPath, outPath = "devlog.json"] = process.argv.slice(2);
  if (!planetsPath) {
    console.error("Aufruf: node scripts/build-devlog.mjs <planets.json> [devlog.json]");
    process.exit(1);
  }
  const planets = JSON.parse(await readFile(planetsPath, "utf8"));
  const entries = await buildDevlog(planets, fetchFromGitHub);
  await writeFile(outPath, JSON.stringify({ entries }, null, 2) + "\n");
  console.log(`${entries.length} Einträge nach ${outPath} geschrieben.`);
}
