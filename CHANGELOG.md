# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.3] - 2027-01-01

### Fixed

- Resolve `$DSH_HOME` exactly like the Host: blank counts as unset, `~`
  expands, the result is absolute; such values no longer scan the wrong
  tree.
- Deletion refusals route by machine code (owned / gone / unsupported);
  an unsupported backend is reported as such, not as a forever-held queue.
- The page labels the data root symbolically and never invents
  `~/.dsh/...` paths under a custom root (the with-files prompt included).
- Deferred-queue mutations are serialized; a cancel racing a delete can
  no longer overwrite the other side of the queue.
- `formatBytes` no longer prints `1024 B`; clean-all counts the deleted
  orphan sessions in the freed total.

### Performance

- Two-phase scan: `scanQuick` renders the session view from the
  persistence listing alone; byte measurements (`scanStorage`) land
  behind it. `scan` keeps the merged shape for the agent tool.
- Scans are cached and single-flight, invalidated by every mutation
  through a generation guard; Rescan forces a fresh measurement.
- The held badge is derived from the live-session set - no per-session
  write-lock probe on scan.
- One attachment-store walk, `stat` fan-out bounded at 64, one
  known-state collection per `clean_caches` run.

### Changed

- First load shows skeleton rows; returning to the page paints the last
  snapshot immediately and revalidates in the background.
- Session list: tighter row spacing, max height 48vh -> 40vh (mobile
  55vh -> 46vh); narrow screens get larger touch targets.

## [1.0.2] - 2026-12-29

### Changed

- Session list and card styling: single-line rows with right-aligned size/time,
  aligned collapse chevron, sticky group heads, readable state chips, ghost action
  buttons, smaller corner radii, deeper indent on narrow screens.

### Fixed

- Workspace actions are now right-aligned on narrow screens.

## [1.0.1] - 2026-12-29

### Changed

- Page typography follows the Web shell scale: page heading, per-card titles, three-step label
  colors and theme radius tokens.
- Sessions card: fixed-height list with its own scroll area, collapsible workspace groups (caret
  or header click), slightly smaller session rows.
- Workspace-deletion prompt redesigned as a warn-tinted callout with right-aligned actions; the
  junk card's clean-all button now sits on the title row.
- README rewritten: neutral and concise, with `dsh plugin --profile <name>` install/removal
  including the Desktop profile.

### Fixed

- `clean_orphans` reports requested ids that are no longer in the store instead of silently
  dropping them.
- The workspace-directory delete guard uses platform-native paths (drive and UNC roots included),
  so with-files deletion works on Windows.

## [1.0.0] - 2026-12-28

Initial public release.

### Added

- Settings page **Session cleaner** (Web UI): per-workspace session tree with size and last-update,
  search, sort, batch selection with second-click confirmation, and a mobile-friendly compact layout.
- **Orphans & junk** card: orphan sessions, stray session directories, orphan projection-cache records,
  stale `*.tmp`/`.json.bak` leftovers, expired request-image variants, and expired attachment temp
  files — per-kind or all-at-once cleanup.
- **Queued deletion**: sessions whose write lock the running DSH process holds are queued to
  `~/.dsh/plugin-state/cleaner.json` when deleted and flushed automatically at the next DSH
  start, before pages reopen them; queued rows can be cancelled.
- **Workspace deletion**: registration removal via the durable registry path (the sidebar entry
  disappears with it), sessions first, with an opt-in "also delete local files" guarded against
  dangerous paths (filesystem root, home directory and its ancestors, the DSH data root, the process
  working directory); workspaces with held sessions queue behind their sessions.
- Agent tool `session_cleanup` (`scan`, `clean_sessions`, `clean_orphans`, `clean_caches`) sharing one
  implementation with the page.
- Owner-only RPC channel; read-only reporting of the search index and attachment object store.
- Plugin-market assets: icon, single-image detail document (en/zh), English and Chinese README.

[1.0.0]: https://github.com/ahyiru/dsh-cleaner/releases/tag/v1.0.0
[1.0.1]: https://github.com/ahyiru/dsh-cleaner/releases/tag/v1.0.1
[1.0.2]: https://github.com/ahyiru/dsh-cleaner/releases/tag/v1.0.2
