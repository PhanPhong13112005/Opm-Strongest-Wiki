# OpmWiki repository instructions

Start with [README](README.md), [handover](docs/HANDOVER.md) and [deployment](docs/DEPLOYMENT.md). Work from the current reviewed Git branch. Keep QA data, credentials, obsolete candidate changes and unrelated dirty files out of commits. Stage explicit paths.

## Character data

Before adding, editing or importing any character, read the complete [canonical rules](src/data/README.md) and [character guide](docs/CHARACTER_GUIDE.md). Reuse the existing schema and generic renderer. Preserve stable VI/EN IDs and check both detail payloads, list summary, assets, effects and CN/SEA history. Keep source provenance and unresolved values. Report `CHARACTER_HISTORY_SYNC=PASS/FAIL` for character updates and report test outcomes based on actual runs.

## Tests and production safety

Use the Node/npm versions in `package.json` and the .NET SDK in `global.json`. The CI workflow provides commands and fetches historical Git fixture commits. Prefer checks on a clean checkout with a local API or bundled fallback. Run writable tests only on explicitly isolated databases and fixtures. Consult [known issues](docs/KNOWN_ISSUES.md) before asserting a quality gate passed. Production writes, migration, seeding, deployment, rollback, secret rotation and access transfers require separate scope to do that action.
