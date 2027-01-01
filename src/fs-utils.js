/**
 * Pure filesystem helpers for the cleaner Host module.
 *
 * Everything here reads the DSH data root directly and never mutates state;
 * deletion decisions live in `ops.js`. All scans tolerate concurrent writers:
 * an entry that vanishes mid-walk was simply already gone.
 */

import { readdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join, parse, relative, resolve, sep } from 'node:path'

/** A `*.tmp` file younger than this may belong to an in-flight write. */
const TMP_STALE_MS = 60 * 60 * 1000
/** Request-image cache variants unused for this long are regenerable junk. */
export const REQUEST_IMAGE_TTL_MS = 30 * 24 * 60 * 60 * 1000
/** Attachment temp files older than this are abandoned by their writer. */
export const ATTACHMENT_TMP_TTL_MS = 24 * 60 * 60 * 1000

/** Expand supported tilde prefixes against the OS home, matching the Host's rule. */
function expandHomePath(path) {
  if (path === '~') return homedir()
  if (path.startsWith('~/') || path.startsWith('~\\')) return join(homedir(), path.slice(2))
  return path
}

/**
 * Durable data root: `$DSH_HOME`, defaulting to `~/.dsh`. Resolves exactly
 * like the Host (`@deepseek-ai/dsh-home-paths.resolveDshHome`): a blank or
 * whitespace-only override counts as unset, `~` prefixes expand, and the
 * result is a normalized absolute path. Reading `DSH_HOME` any other way
 * (raw value, no trim, no resolve) silently scans and cleans the wrong tree.
 */
export function dataHome() {
  const fromEnv = process.env.DSH_HOME
  const selected = fromEnv !== undefined && fromEnv.trim() !== ''
    ? fromEnv.trim()
    : join(homedir(), '.dsh')
  return resolve(expandHomePath(selected))
}

/**
 * Symbolic display form for the data root, matching the Host's convention:
 * `~/.dsh` for the default root, `$DSH_HOME` for any override. The Client
 * never re-derives this from the raw path, so a custom root can never be
 * displayed as a `~/.dsh/...` path that does not exist.
 */
export function homeDisplay(home) {
  return home === resolve(join(homedir(), '.dsh')) ? '~/.dsh' : '$DSH_HOME'
}

/** Whether `dir` is `target` itself or one of its ancestors (platform separators). */
function contains(dir, target) {
  const rel = relative(dir, target)
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
}

/** Trim trailing separators without eating a filesystem root (`/`, `C:\`, a UNC root). */
function trimTrailing(path) {
  let end = path.length
  while (end > 1 && /[\\/]/.test(path[end - 1]) && !/[A-Za-z]:$/.test(path.slice(0, end - 1))) end -= 1
  return path.slice(0, end)
}

/**
 * Whether a workspace main directory may be removed as part of a with-files
 * workspace deletion. Refuses anything the user cannot have meant to throw
 * away: non-absolute paths, the filesystem root, the home directory or one of
 * its ancestors, the DSH data root or a directory containing it, and the
 * directory this very process is working in (its live agents hold files here).
 * Answers in native path terms: `C:\Users\...` roots and separators are
 * judged like their POSIX counterparts, so the guard works on any platform.
 * @returns a refusal reason, or `null` when the directory is safe to delete.
 */
export function safeWorkspaceDirectory(path, home) {
  if (typeof path !== 'string' || !isAbsolute(path)) return 'not a local absolute path'
  const norm = trimTrailing(path)
  if (norm === parse(norm).root) return 'the filesystem root'
  const homeDir = homedir()
  if (norm === homeDir) return 'the home directory'
  if (contains(norm, homeDir)) return 'a directory containing the home directory'
  const dataRoot = trimTrailing(home)
  if (norm === dataRoot) return 'the DSH data root'
  if (contains(dataRoot, norm)) return 'inside the DSH data root'
  if (contains(norm, dataRoot)) return 'a directory containing the DSH data root'
  if (contains(norm, process.cwd())) return 'this DSH process is working inside it'
  return null
}

/**
 * Recursively collect files under `dir` as `{ path, bytes, mtimeMs }`.
 * Directory walking is sequential (cheap `withFileTypes` reads); the `stat`
 * calls run through `mapBounded`, which matters on the large read-only
 * trees this plugin measures (search index, attachment store).
 */
export async function walkFiles(dir) {
  const paths = []
  const stack = [dir]
  while (stack.length > 0) {
    const current = stack.pop()
    let entries
    try {
      entries = await readdir(current, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      const path = join(current, entry.name)
      if (entry.isDirectory()) {
        stack.push(path)
        continue
      }
      if (entry.isFile()) paths.push(path)
    }
  }
  const stats = await mapBounded(paths, async path => {
    try {
      const info = await stat(path)
      return { path, bytes: info.size, mtimeMs: info.mtimeMs }
    } catch {
      // A file that vanished mid-scan was already gone.
      return null
    }
  })
  return stats.filter(entry => entry !== null)
}

/** Concurrent `stat` calls kept under the open-file-descriptor ceiling. */
const MAP_CONCURRENCY = 64

/**
 * Map over `items` with at most `limit` workers in flight, preserving order.
 * Workers here are total (they catch their own I/O), so this is a throughput
 * and fd-safety limiter only: a content-addressed attachment store can hold
 * tens of thousands of files, and firing one `stat` per file at once risks
 * exhausting descriptors.
 */
async function mapBounded(items, worker, limit = MAP_CONCURRENCY) {
  const results = new Array(items.length)
  let cursor = 0
  const width = Math.max(1, Math.min(limit, items.length))
  const runners = Array.from({ length: width }, async () => {
    while (cursor < items.length) {
      const index = cursor++
      results[index] = await worker(items[index])
    }
  })
  await Promise.all(runners)
  return results
}

/** @param files {{ bytes: number }[]} @returns the total byte size. */
export function sumBytes(files) {
  let bytes = 0
  for (const file of files) bytes += file.bytes
  return bytes
}

/** @param path path to probe. @returns whether it currently exists. */
export async function pathExists(path) {
  if (typeof path !== 'string' || path.length === 0) return false
  try {
    await stat(path)
    return true
  } catch {
    return false
  }
}

/** One directory entry under the session store root. */
export async function sessionStoreDirectories(home) {
  const roots = []
  const base = join(home, 'sessions')
  let slugs
  try {
    slugs = await readdir(base, { withFileTypes: true })
  } catch {
    return { base, slugs: [] }
  }
  for (const slug of slugs) {
    if (!slug.isDirectory()) continue
    const slugDir = join(base, slug.name)
    const sessions = []
    let members
    try {
      members = await readdir(slugDir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const member of members) {
      if (member.isDirectory()) sessions.push({ slug: slug.name, path: join(slugDir, member.name), name: member.name })
    }
    roots.push({ slug: slug.name, path: slugDir, sessions })
  }
  return { base, slugs: roots }
}

/** Session store directories are named `session-<id>`; the services carry bare ids. */
export function directorySessionId(name) {
  return name.startsWith('session-') ? name.slice('session-'.length) : name
}

/** Projection-cache record file names: `session-<id>.json` or the bare `<id>.json` form. */
function projectionRecordId(name) {
  const match = /^(?:session-)?([0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12})\.json$/.exec(name)
  return match === null ? null : match[1]
}

/** A projection-cache record whose session id no one knows anymore. */
export function isOrphanProjectionRecord(name, cacheKnown) {
  const id = projectionRecordId(name)
  return id !== null && !cacheKnown.has(id)
}

/** Hidden `*.tmp` write leftovers and invalid-record `.json.bak.<stamp>` backups. */
export function isStaleProjectionTemp(name, mtimeMs, now) {
  return (name.startsWith('.') || name.includes('.json.bak.')) && now - mtimeMs > TMP_STALE_MS
}

/**
 * A stray session directory holds no stored log and no fresh write lock: it is
 * junk only when `session.*` (other than `*.lock`) is absent and the
 * `session.lock`, if present, has not been touched recently — a session a
 * process sharing `~/.dsh` just created can exist as lock-only before its
 * first log bytes publish, and stays that way while it runs.
 * @returns the reclaimable byte total, or `null` when the directory is not junk.
 */
export async function assessStrayDir(dirPath) {
  let entries
  try {
    entries = await readdir(dirPath, { withFileTypes: true })
  } catch {
    return null
  }
  let lockName = null
  for (const entry of entries) {
    if (!entry.isFile()) continue
    if (entry.name.startsWith('session.') && !entry.name.endsWith('.lock')) return null
    if (entry.name.endsWith('.lock')) lockName = entry.name
  }
  if (lockName !== null) {
    try {
      const info = await stat(join(dirPath, lockName))
      if (Date.now() - info.mtimeMs < TMP_STALE_MS) return null
    } catch {
      return null
    }
  }
  return { bytes: sumBytes(await walkFiles(dirPath)) }
}
