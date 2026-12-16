# Smiley-Devlog

Automatisch erzeugtes Entwicklungs-Tagebuch (Devlog) für das Smileyvers. Das Repo sammelt die letzten Commits aller "Planeten" (= Projekte/Repos) und speichert sie in einer einzigen Datei: [`devlog.json`](devlog.json).

## Wie es funktioniert

1. Eine GitHub Action ([`devlog.yml`](.github/workflows/devlog.yml)) läuft täglich um 06:00 UTC (oder per Knopfdruck im Actions-Tab).
2. Sie holt `planets.json` aus dem Repo [SmileO7/Smileyvers](https://github.com/SmileO7/Smileyvers) – das ist die Liste aller Planeten samt Repo-Link.
3. Das Skript [`scripts/build-devlog.mjs`](scripts/build-devlog.mjs) liest die letzten 30 Commits jedes Repos und wertet die Commit-Nachrichten im Stil von [Conventional Commits](https://www.conventionalcommits.org/) aus (`feat(scope): Text`). Commits ohne Präfix und mit `chore` werden ignoriert.
4. Das Ergebnis, nach Datum sortiert, wird als `devlog.json` ins Repo committed – aber nur, wenn sich etwas geändert hat.

## Format von `devlog.json`

```json
{ "entries": [
  { "planet": "assistent", "tag": "fix", "scope": null, "text": "…", "date": "2026-12-13T21:14:55Z" }
] }
```

## Lokal ausprobieren

```powershell
node scripts/build-devlog.mjs <pfad-zur-planets.json> devlog.json
```

Für private Repos muss die Umgebungsvariable `GITHUB_TOKEN` gesetzt sein (in der Action kommt sie aus dem Secret `DEVLOG_TOKEN`). Tests: `node --test scripts/build-devlog.test.mjs`.
