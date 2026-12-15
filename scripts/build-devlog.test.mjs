import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCommit, repoSlug, buildDevlog } from "./build-devlog.mjs";

test("parseCommit: Präfix mit Bereich", () => {
  assert.deepEqual(parseCommit("feat(galaxie): Neue Sterne\n\nLangtext"), {
    tag: "feat",
    scope: "galaxie",
    text: "Neue Sterne",
  });
});

test("parseCommit: Präfix ohne Bereich, Großschreibung egal", () => {
  assert.deepEqual(parseCommit("Fix: Prestige-Bug"), {
    tag: "fix",
    scope: null,
    text: "Prestige-Bug",
  });
});

test("parseCommit: ohne Präfix gibt null", () => {
  assert.equal(parseCommit("Merge branch 'main'"), null);
});

test("repoSlug: mit und ohne https", () => {
  assert.equal(repoSlug("github.com/SmileO7/Smiley-HQ"), "SmileO7/Smiley-HQ");
  assert.equal(
    repoSlug("https://github.com/SmileO7/Smiley-Assistent"),
    "SmileO7/Smiley-Assistent"
  );
  assert.equal(repoSlug(""), null);
});

test("buildDevlog: filtert chore, sortiert neueste oben, überspringt fehlende Repos", async () => {
  const planets = [
    { id: "hq", repo: "github.com/o/hq" },
    { id: "game", repo: "https://github.com/o/game" },
    { id: "os", repo: "github.com/o/gibtsnicht" },
    { id: "ohne", repo: "" },
  ];
  const data = {
    "o/hq": [
      { message: "feat(x): A", date: "2026-01-02T00:00:00Z" },
      { message: "chore: Aufräumen", date: "2026-01-03T00:00:00Z" },
      { message: "irgendwas", date: "2026-01-04T00:00:00Z" },
    ],
    "o/game": [{ message: "fix: B", date: "2026-01-05T00:00:00Z" }],
  };
  const fetchCommits = async (slug) => data[slug] ?? null; // null = Repo fehlt
  const out = await buildDevlog(planets, fetchCommits);
  assert.deepEqual(out, [
    { planet: "game", tag: "fix", scope: null, text: "B", date: "2026-01-05T00:00:00Z" },
    { planet: "hq", tag: "feat", scope: "x", text: "A", date: "2026-01-02T00:00:00Z" },
  ]);
});
