# DP Declaration Editor

## Current Entry Point

The active frontend entry point is:

```text
index_v2_original.html
```

Open or serve the repository root and load that file. The app is still a static
frontend; no build step is required for normal use.

## Runtime Layout

- `app/scripts/` contains the JavaScript files used by the active entry point.
- `app/scripts/tooltips/` contains the tooltip scripts used by the active entry point.
- `app/config/` contains runtime JSON configuration files.
- `app/assets/icons/` contains UI icons referenced by the active entry point.
- `app/assets/report-state/` contains report state images used by runtime scripts.
- `app/data/dt_data/` contains decision tree JSON data loaded by `dp-echarts.js`.

## Archive Layout

- `archive/backups/` keeps older HTML entries and backup files.
- `archive/research/` keeps survey spreadsheets and research notes.
- `archive/examples/` keeps example-generation assets.
- `archive/dist/` keeps the previous distribution output.
- `archive/modular-src/` keeps the earlier modular refactor source files.

No files were intentionally deleted during the cleanup; files were moved into
runtime or archive directories according to their current role.
