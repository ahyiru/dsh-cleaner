# @huxy/dsh-cleaner

Storage cleanup for DeepSeek Harness (DSH): a compact
**Session cleaner** page under Settings plus the **`session_cleanup`** agent tool. Delete sessions per
workspace, sweep orphan sessions and regeneratable caches, and let write-locked sessions queue themselves
for removal at the next DSH start.

English | [中文](README.zh.md)

## Why

A long-lived DSH installation accumulates storage from three sources:

- **Sessions** you no longer need, scattered across workspaces;
- **Orphan sessions** — stored session logs no workspace accounts for and no surviving session
  references (interrupted imports, deleted parents);
- **Junk files** — orphan projection-cache records, stale `*.tmp` leftovers, expired request-image
  variants, abandoned attachment temp files, and stray session directories.

The built-in flows cover none of these as a whole, and most of them cannot be cleaned while the Host is
running. This plugin does — safely, through DSH's own deletion paths whenever one exists.

## Features

- **Settings page** (Web UI): a per-workspace tree of sessions with size and last-update, search, sort,
  batch selection, and a second-click confirmation on every destructive action. Mobile-friendly layout.
- **Orphans & junk card**: orphan sessions, stray session directories, orphan projection-cache records,
  stale tmp files, expired request-image and attachment temp files — clean each kind or everything at once.
- **Workspace deletion**: remove a workspace registration (its sidebar entry disappears with it). Its
  sessions go first through the durable session path; an opt-in **also delete local files** takes the
  workspace directory itself — refused for dangerous paths (filesystem root, home, the DSH data root,
  the directory this process is working in).
- **Queued deletion**: a session whose write lock this DSH process holds (see
  [How deletion works](#how-deletion-works)) is queued when deleted and removed automatically on the next
  DSH start. Cancel per row until then.
- **Agent tool** `session_cleanup`: the same operations from any agent conversation.
- **Read-only reporting** for the search index and the attachment object store — they are measured, never
  touched.

## Requirements

- DeepSeek Harness `>=0.4.0-rc.1` (declared through `engines.dsh`).
- The Settings page targets the Web UI; the agent tool works in any Host profile.

## Install

The plugin is the npm package **`@huxy/dsh-cleaner`**. Install it from whichever surface you use;
in every case the bundle activates automatically and needs no configuration.

**From a terminal, with the DSH CLI** (installs into the named profile — here `web`):

```bash
dsh plugin --profile web add @huxy/dsh-cleaner
```

To remove it again:

```bash
dsh plugin --profile web remove @huxy/dsh-cleaner
```

**Inside DSH** — open Settings → Plugins and install `@huxy/dsh-cleaner` from the Plugin Manager
page; or just ask your agent: *“install the bundle `@huxy/dsh-cleaner`”*. The plugin manager enables
the entry as part of the install. A running Host picks the change up through hot reload; profiles
with hot reload disabled apply it on the next start.

Then open **Settings → Session cleaner**.

## Usage

### Settings page

Open **Settings → Session cleaner** and press **Rescan**. The page shows a summary chip line (total
sessions, orphans, reclaimable bytes, data root) and two cards.

**Sessions card** — pick one workspace or all, sort rows by update time, size or title, and filter
by title, id or path. Tick sessions individually or use the group checkbox, then press
**Delete selected** (a second click confirms). A workspace whose sessions were opened in a page
during this DSH run cannot release its write lock until the process exits: those rows are queued
instead of deleted, reported in the summary line, marked `queued`, and removable with *Cancel
queue*. Press **Delete workspace** in a group header to remove the registration itself — the
sidebar entry disappears with it. Optionally tick *also delete local files* to remove the
workspace directory as well; sessions are deleted first, and the Host refuses dangerous directories
with a stated reason.

**Orphans & junk card** — one row per kind: orphan sessions, stray session directories, orphan
projection-cache records, stale cache tmp/backup files, expired request-image variants, and expired
attachment temp files. Each row shows count and size and cleans on its own; **Clean all junk**
takes everything the card lists. The search index and the attachment object store appear as
read-only rows: they are measured, never deleted.

### Agent tool

`session_cleanup` exposes the same operations to any agent conversation — ask things like
*“scan my DSH storage and tell me what is reclaimable”*, *“delete the sessions you listed”*, or
*“remove the demo workspace and its local files”* (that last one is `clean_workspaces` with
`delete_files: true`).

| `action` | Parameters | Effect |
|---|---|---|
| `scan` | — | Sessions per workspace, orphan sessions, cache sizes. |
| `clean_sessions` | `session_ids` | Delete via the durable registry path; held sessions are reported `queued: true`. |
| `clean_orphans` | `session_ids` (optional) | Delete stored sessions no workspace accounts for; omit the list to take all reported orphans. |
| `clean_caches` | `kinds` (optional) | Remove `projcacheOrphans`, `projcacheTmp`, `requestImages`, `attachmentTmp`, `strayDirs` (or `all`). |
| `clean_workspaces` | `workspace_ids`, `delete_files` (optional) | Remove workspace registrations; their sessions are deleted first; held ones queue. |

## How deletion works

The plugin never deletes DSH state on its own initiative:

- **Accounted sessions** go through `workspaceRegistry.deleteSession` — the same durable path the built-in
  delete uses. It stops live agents, takes the cross-process write locks, removes the stored history with
  the session's descendants, updates the header index / archive / pin sets, and announces the deletion.
- **Orphan sessions** go through `sessionPersistence.reserveDeletion(id).delete()`. A session that stopped
  being an orphan between scan and delete is refused, not forced.
- **Workspaces** go through `workspaceRegistry.delete` — the durable path that removes the registration
  and its environment and propagates the removal to every connected client. With the opt-in, the local
  directory is re-resolved from the registry at delete time (never trusted from the caller) and guarded
  by the rules above. A workspace whose sessions had to queue is queued with them and disappears right
  after its sessions on the next start.
- **Junk** is removed file-by-file with conservative rules: a projection-cache record is orphan only when
  its session id is known to no one; a `*.tmp`/`.json.bak` leftover must be older than an hour;
  request-image variants older than 30 days; attachment temp files older than a day; a stray directory
  must contain no stored log and no fresh write lock.
- **The search index and the attachment object store are never deleted**: their owning services keep live
  handles, and removing files under a running index would corrupt it.

### Queued deletion (write locks)

DSH keeps a **write handle** open for every session a page has activated until the process exits — a
stopped, idle agent still holds its session's write lock, and third-party code cannot close another
owner's handle. The official delete path refuses such a session. Instead of failing, the plugin appends
the id to `~/.dsh/plugin-state/cleaner.json` and, on the **next DSH start**, flushes the queue
before pages reopen those sessions (with a few retries). Queued rows show a cancel control until the next
start. Nothing else is stored in that file, and deleting it only drops the queue.

## Safety & privacy

- All operations run locally against the DSH data root (`$DSH_HOME`, default `~/.dsh`). Nothing is sent
  anywhere.
- The RPC channel between the page and the Host accepts **owner peers only**.
- Every destructive action needs an explicit selection or a second confirmation click; cleanups always
  recompute their target list from current state, so a stale scan can never delete live data.
- The only file this plugin writes is the delete-on-start queue; the only things it removes are what you
  select and what its documented junk rules classify.

## Development

Plain JavaScript, pure ESM, no build step and no runtime dependencies.

```
host.js             Host entry: wires ops to the RPC channel, the agent tool, and the boot-time queue flush
src/fs-utils.js     Pure filesystem helpers (walks, junk classification rules)
src/ops.js          All application operations (scan / clean / queue), shared by page and tool
client.js           Settings page (React from the browser module table, lazy factory)
cordis.patch.yml    Bundle patch: inserts the plugin row
locale/             meta.title / meta.description / meta.detail per language
docs/               Single-image detail document + preview.svg for the plugin market
```

Working on a checkout? Install it against a running profile as a link:

```bash
dsh plugin --profile web add link:/absolute/path/to/dsh-cleaner
```

`node --check host.js src/*.js client.js` must stay green; the agent can reload a linked plugin
with the plugin-manager tool (`set_plugin`).

## FAQ

- **Why does a session get queued instead of deleted?** It was opened in a page during this DSH run, so
  the process still owns its write lock. The queue deletes it automatically at the next start.
- **Does deleting a running session stop it?** Yes — `workspaceRegistry.deleteSession` stops the live
  agent first, exactly like the built-in delete.
- **Why is a session size unknown?** Its stored log cannot be stat'ed; the row still reports everything else.

## License

[MIT](LICENSE)
