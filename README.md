# @huxy/dsh-cleaner

Storage cleanup for DeepSeek Harness (DSH): a **Session cleaner** page under Settings and a
**`session_cleanup`** agent tool. Delete sessions per workspace, remove workspace registrations,
clean orphan sessions and regeneratable caches, and queue write-locked sessions for removal at the
next DSH start.

English | [中文](README.zh.md)

## What it cleans

A long-running DSH installation accumulates three kinds of storage:

- **Sessions** — conversation histories scattered across workspaces;
- **Orphan sessions** — stored session logs no workspace accounts for and no surviving session
  references (interrupted imports, deleted parents);
- **Junk files** — orphan projection-cache records, stale `*.tmp` / `.json.bak` leftovers, expired
  request-image variants, abandoned attachment temp files, and stray session directories.

A session opened in a page holds its write lock until the DSH process exits, so it cannot be
deleted in that run; the plugin queues it for the next start
([how it works](#queued-deletion-write-locks)). Where an official DSH deletion path exists, the
plugin uses it.

## Features

- **Settings page** (Web and Desktop UIs): a per-workspace session tree with size and last-update,
  search, sort, and batch selection; destructive actions require a second click to confirm.
- **Workspace deletion**: removes the registration (its sidebar entry disappears with it) and, on
  opt-in, the local directory. Guarded paths — the filesystem root, the home directory or one of
  its ancestors, the DSH data root, and the directory the Host is working in — are refused with a
  stated reason.
- **Orphans & junk card**: every junk kind listed with counts and sizes; clean one kind or all.
- **Queued deletion**: write-locked sessions and workspaces are recorded in
  `~/.dsh/plugin-state/cleaner.json` and deleted automatically at the next DSH start; queued rows
  can be cancelled until then.
- **Agent tool** `session_cleanup`: the same operations from an agent conversation.
- **Read-only sizes** for the search index and the attachment object store — measured, never
  deleted.

## Requirements

- DeepSeek Harness `>=0.4.0-rc.1` (declared through `engines.dsh`).
- The Settings page appears in the Web and Desktop UIs; the agent tool works in any Host profile.

## Install

The plugin is the npm package **`@huxy/dsh-cleaner`**. It activates automatically after install
and needs no configuration.

From a terminal, with the DSH CLI (installs into the named profile — here `web`):

```bash
dsh plugin --profile web add @huxy/dsh-cleaner
```

The Desktop client keeps its own profile: open Desktop once, quit it fully, then run the same
command with `--profile desktop`. To remove the plugin, use `remove`:

```bash
dsh plugin --profile web remove @huxy/dsh-cleaner
```

Inside DSH, install `@huxy/dsh-cleaner` on **Settings → Plugins** (Plugin Manager), or ask an
agent to install the bundle. A running Host applies the change through hot reload; with hot
reload disabled it applies on the next start.

Then open **Settings → Session cleaner**.

## Usage

### Settings page

Open **Settings → Session cleaner** and press **Rescan**. A summary line reports the session
total, orphan count, reclaimable bytes, and data root; two cards follow.

**Sessions card** — view one workspace or all, sort by update time, size, or title, and filter by
title, id, or path. Tick sessions (per row or per workspace) and press **Delete selected**; a
second click confirms. Write-locked sessions (see
[Queued deletion](#queued-deletion-write-locks)) are queued instead of deleted, marked `queued`,
and can be cancelled from the row. **Delete workspace** in a group header removes the
registration; tick *also delete local files* to remove the workspace directory as well — sessions
are deleted first, and guarded directories are refused with a reason.

**Orphans & junk card** — one row per kind: orphan sessions, stray session directories, orphan
projection-cache records, stale cache tmp/backup files, expired request-image variants, and
expired attachment temp files. Each row cleans on its own; **Clean all junk** takes everything.
The search index and the attachment object store are listed read-only.

### Agent tool

`session_cleanup` exposes the same operations:

| `action` | Parameters | Effect |
|---|---|---|
| `scan` | — | Sessions per workspace, orphan sessions, cache sizes. |
| `clean_sessions` | `session_ids` | Delete via the durable registry path; held sessions are reported `queued: true`. |
| `clean_orphans` | `session_ids` (optional) | Delete stored sessions no workspace accounts for; omit the list to take all reported orphans. Ids no longer in the store are reported, not deleted. |
| `clean_caches` | `kinds` (optional) | Remove `projcacheOrphans`, `projcacheTmp`, `requestImages`, `attachmentTmp`, `strayDirs` (or `all`). |
| `clean_workspaces` | `workspace_ids`, `delete_files` (optional) | Remove workspace registrations; their sessions are deleted first; held ones queue. |

## How deletion works

- **Accounted sessions** — `workspaceRegistry.deleteSession`, the same durable path the built-in
  delete uses: it stops live agents, takes the cross-process write lock, removes the stored
  history together with the session's descendants, updates the header index / archive / pin sets,
  and announces the deletion.
- **Orphan sessions** — `sessionPersistence.reserveDeletion(id).delete()`. A session that stopped
  being an orphan between scan and delete is refused and reported.
- **Workspaces** — `workspaceRegistry.delete`, which removes the registration and its environment
  and propagates the removal to connected clients. With *also delete local files*, the directory
  is re-resolved from the registry at delete time (caller-supplied paths are never trusted) and
  checked against the guard rules. A workspace whose sessions had to queue is queued with them and
  removed right after its sessions on the next start.
- **Junk** — file-level rules, recomputed at clean time: a projection-cache record is orphan only
  when no known session carries that id (both `session-<uuid>` and bare-uuid spellings);
  `*.tmp` / `.json.bak` leftovers must be older than an hour; request-image variants older than
  30 days; attachment temp files older than a day; a stray session directory must hold no stored
  log and no recently touched lock file.
- **Search index and attachment object store** — reported only. Their owning services keep live
  handles, so their files are never deleted.

### Queued deletion (write locks)

DSH keeps a session's write handle open from the moment a page activates it until the process
exits — a stopped, idle agent still holds the lock, and the official delete path refuses such a
session. The plugin queues it instead: the id goes into `~/.dsh/plugin-state/cleaner.json`, and
every DSH start flushes the queue before pages reopen those sessions, with a few retries.
Workspaces queued behind their sessions flush after them, in order. Queued rows show a cancel
control until the next start. The queue file holds nothing else; deleting it only drops the queue.

## Safety & privacy

- Everything runs locally against the DSH data root (`$DSH_HOME`, default `~/.dsh`); no network
  calls.
- The RPC channel between the page and the Host accepts owner peers only.
- Destructive actions need an explicit selection or a confirmation click, and cleanups recompute
  their target lists from current state at execution time.
- The only file the plugin writes is the queue above; it removes only what you select or what the
  junk rules classify.

## Development

Plain JavaScript, pure ESM, no build step, no runtime dependencies.

```
host.js             Host entry: RPC channel, agent tool, boot-time queue flush
src/fs-utils.js     Filesystem helpers (walks, junk rules, delete guard)
src/ops.js          All operations, shared by the page and the tool
client.js           Settings page (React from the browser module table)
cordis.patch.yml    Bundle patch: inserts the plugin row
locale/             meta.title / meta.description / meta.detail per language
docs/               Detail-page document + preview.svg for the plugin market
```

Try a checkout against a running profile as a link:

```bash
dsh plugin --profile web add link:/absolute/path/to/dsh-cleaner
```

`node --check host.js src/*.js client.js` must stay green. After code changes, reload the linked
plugin with the plugin-manager tool (`set_plugin`) — disable and re-enable to force a re-import.

## FAQ

- **Does deleting a running session stop it?** Yes — `workspaceRegistry.deleteSession` stops the
  live agent first, like the built-in delete.
- **Why is a session size unknown?** Its stored log cannot be stat'ed; the row still reports
  everything else.
- **Which platforms are supported?** Linux, macOS, and Windows: path judgement, the delete guard,
  and the queue file use platform-native semantics.

## License

[MIT](LICENSE)
