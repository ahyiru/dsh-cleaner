/**
 * Pure filesystem helpers for the cleaner Host module.
 *
 * Everything here reads the DSH data root directly and never mutates state;
 * deletion decisions live in `ops.js`. All scans tolerate concurrent writers:
 * an entry that vanishes mid-walk was simply already gone.
 */

import { readdir, stat } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'

/** A `*.tmp` file younger than this may belong to an in-flight write. */
export const TMP_STALE_MS = 60 * 60 * 1000
/** Request-image cache variants unused for this long are regenerable junk. */
export const REQUEST_IMAGE_TTL_MS = 30 * 24 * 60 * 60 * 1000
/** Attachment temp files older than this are abandoned by their writer. */
export const ATTACHMENT_TMP_TTL_MS = 24 * 60 * 60 * 1000

/** Durable data root: `$DSH_HOME`, defaulting to `~/.dsh` like the Host itself. */
export function dataHome() {
  const value = process.env.DSH_HOME
  return value && value.length > 0 ? value : join(homedir(), '.dsh')
}

/**
 * Whether a workspace main directory may be removed as part of a with-files
 * workspace deletion. Refuses anything the user cannot have meant to throw
 * away: non-absolute paths, the filesystem root, the home directory or one of
 * its ancestors, the DSH data root or a directory containing it, and the
 * directory this very process is working in (its live agents hold files here).
 * @returns a refusal reason, or `null` when the directory is safe to delete.
 */
export function safeWorkspaceDirectory(path, home) {
  if (typeof path !== 'string' || !path.startsWith('/')) return 'not a local absolute path'
  const norm = path.length > 1 ? path.replace(/\/+$/, '') : path
  if (norm === '/') return 'the filesystem root'
  const homeDir = homedir()
  if (norm === homeDir) return 'the home directory'
  if (homeDir.startsWith(norm + '/')) return 'a directory containing the home directory'
  const dataRoot = home.length > 1 ? home.replace(/\/+$/, '') : home
  if (norm === dataRoot || norm.startsWith(dataRoot + '/') || dataRoot.startsWith(norm + '/')) {
    return 'inside the DSH data root'
  }
  const cwd = process.cwd()
  if (cwd === norm || cwd.startsWith(norm + '/')) return 'this DSH process is working inside it'
  return null
}

/**
 * Recursively collect files under `dir` as `{ path, bytes, mtimeMs }`.
 * Directory walking is sequential (cheap `withFileTypes` reads); the `stat`
 * calls are issued in parallel, which matters on the large read-only trees
 * this plugin measures (search index, attachment store).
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
  const stats = await Promise.all(paths.map(async path => {
    try {
      const info = await stat(path)
      return { path, bytes: info.size, mtimeMs: info.mtimeMs }
    } catch {
      // A file that vanished mid-scan was already gone.
      return null
    }
  }))
  return stats.filter(entry => entry !== null)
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
export function projectionRecordId(name) {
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
