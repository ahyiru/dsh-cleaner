/**
 * Application operations of the cleaner Host module.
 *
 * One implementation, two callers: every operation is reached both from the
 * Client settings page (RPC channel, owner peers only) and from the agent
 * tool `session_cleanup`. Cleanup never bypasses DSH-owned state paths:
 *
 * - accounted sessions are deleted through `workspaceRegistry.deleteSession`,
 *   which stops live holders, takes the cross-process write locks, removes
 *   the stored history together with the session's descendants, updates the
 *   header index / archive / pin sets, and announces `workspace/session-deleted`;
 * - orphan stored sessions (persisted but accounted nowhere and referenced by
 *   no surviving session's lineage) are removed through
 *   `sessionPersistence.reserveDeletion(id).delete()`;
 * - caches are only removed as files: orphan projection-cache records of
 *   unknown sessions, stale `*.tmp` leftovers, expired request-image cache
 *   variants, expired attachment temp files, and stray session directories
 *   that contain no stored log and no fresh write lock.
 *
 * The search index and the attachment object store are reported read-only:
 * their owning services keep live handles on them, so deleting the files
 * while the Host runs would desynchronize the running index.
 *
 * Sessions whose write handle this very DSH process holds — any session a
 * page has opened keeps it until the process exits, even after its agent
 * stops — cannot be deleted in this run. Deleting one queues it in a small
 * plugin state file; every start flushes the queue before pages reopen the
 * sessions, so a queueing click always lands on the next start.
 */

import { mkdir, readFile, readdir, rename, rm, unlink, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import {
  ATTACHMENT_TMP_TTL_MS,
  REQUEST_IMAGE_TTL_MS,
  assessStrayDir,
  dataHome,
  directorySessionId,
  isOrphanProjectionRecord,
  isStaleProjectionTemp,
  pathExists,
  safeWorkspaceDirectory,
  sessionStoreDirectories,
  sumBytes,
  walkFiles,
} from './fs-utils.js'

/** Matches the refusal `workspaceRegistry.deleteSession` throws while a write handle is open. */
const OWNED_RE = /already owned by an active write handle/i
/** Matches a registry refusal for a session that no longer exists (a queued delete that landed). */
const GONE_RE = /hold no such session|unknown session/i

/**
 * Puts session ids into a set in both spellings: the `session-`-prefixed form
 * the services carry (`header.id`, registry session ids) and the bare-UUID form
 * on-disk entries use (projection-cache file names, session directory names
 * after `directorySessionId`). Without this, a registry id could never match
 * its own cache record, and every live session's cache would read as orphan.
 */
function knownIdSet(...groups) {
  const ids = new Set()
  for (const group of groups) {
    for (const id of group) {
      ids.add(id)
      ids.add(directorySessionId(id))
    }
  }
  return ids
}

/** The persisted and live session-id sets of a collected state. */
function idSets(state) {
  return {
    persistedIds: new Set(state.persisted.map(snapshot => snapshot.header.id)),
    liveIds: new Set(state.live.map(session => session.id)),
  }
}

/** The shared scan + clean operations bound to one plugin context. */
export function createOps(ctx) {
  const home = dataHome()

  /** All session ids the durable registry or the live set still knows. */
  async function collectKnown() {
    const persisted = await ctx.sessionPersistence.list()
    const live = ctx.sessions.list()
    const workspaces = ctx.workspaceRegistry.list()
    const archived = new Set(ctx.workspaceRegistry.archivedSessionIds ?? [])
    const pinned = new Set(ctx.workspaceRegistry.pinnedSessionIds ?? [])
    const accounted = new Set()
    for (const workspace of workspaces) for (const id of workspace.sessionIds) accounted.add(id)
    const headers = [...persisted.map(item => item.header), ...live.map(session => session.header)]
    const referenced = new Set(headers.map(header => header.parentSession).filter(Boolean))
    const known = new Set([...accounted, ...archived, ...pinned, ...live.map(session => session.id)])
    return { persisted, live, workspaces, archived, pinned, accounted, referenced, known }
  }

  /** Titles and last-update instants, failing soft per session. */
  async function readTitles(ids) {
    const titles = new Map()
    if (ids.length === 0) return titles
    let results
    try {
      results = await ctx.sessionQuery.readTitleSnapshots(ids)
    } catch {
      return titles
    }
    if (!Array.isArray(results)) return titles
    for (const result of results) {
      if (result?.status !== 'fulfilled' || !result.sessionId) continue
      const snapshot = result.value?.title
      if (snapshot && typeof snapshot.title === 'string') {
        titles.set(result.sessionId, { title: snapshot.title, updatedAt: snapshot.updatedAt })
      }
    }
    return titles
  }

  function sessionEntry(id, snapshot, liveIds, state, titles, heldIds) {
    const header = snapshot?.header
    const title = titles.get(id)
    return {
      id,
      title: title?.title ?? null,
      createdAt: header?.createdAt ?? null,
      updatedAt: title?.updatedAt ?? header?.createdAt ?? null,
      sizeBytes: snapshot?.sizeBytes ?? null,
      eventCount: snapshot?.eventCount ?? null,
      live: liveIds.has(id),
      held: heldIds?.has(id) ?? false,
      archived: state.archived.has(id),
      pinned: state.pinned.has(id),
      origin: header?.origin ?? null,
      parentSession: header?.parentSession ?? null,
      cwd: typeof header?.cwd === 'string' ? header.cwd : null,
    }
  }

  /**
   * Whether a session's write lock is taken right now. The official delete
   * path refuses while any process owns the session's write handle, and DSH
   * keeps that handle open for every session a page has activated until the
   * process exits — a stopped (idle) agent still holds it. Probing through
   * `reserveDeletion` and releasing immediately answers this with the exact
   * predicate the deletion itself will apply, without changing anything.
   */
  async function probeHeld(id) {
    try {
      const reservation = await ctx.sessionPersistence.reserveDeletion(id)
      await reservation.release()
      return false
    } catch {
      return true
    }
  }

  // Queue of work deferred to the next DSH start: sessions whose write handle
  // this process holds, and workspaces still holding such sessions (with an
  // optional request to delete the workspace's local directory). Workspaces
  // flush after their sessions so both land in the right order.
  const deferFile = join(home, 'plugin-state', 'cleaner.json')
  // Pre-rename spelling of the same queue: read while the new file is absent,
  // removed after the next write.
  const legacyDeferFile = join(home, 'plugin-state', 'session-cleaner.json')

  /** Read the delete-on-start queue; a missing or damaged file is an empty queue. */
  async function readDeferred() {
    for (const file of [deferFile, legacyDeferFile]) {
      try {
        const raw = JSON.parse(await readFile(file, 'utf8'))
        const sessions = Array.isArray(raw?.deleteOnStart)
          ? raw.deleteOnStart.filter(id => typeof id === 'string')
          : []
        const workspaces = (Array.isArray(raw?.workspacesOnStart) ? raw.workspacesOnStart : [])
          .filter(entry => typeof entry?.id === 'string')
          .map(entry => ({ id: entry.id, withFiles: entry.withFiles === true }))
        return { sessions, workspaces }
      } catch {
        // Missing or damaged spelling: try the next one.
      }
    }
    return { sessions: [], workspaces: [] }
  }

  /** Persist the queue atomically through a sibling temp file. */
  async function writeDeferred(queue) {
    await mkdir(dirname(deferFile), { recursive: true })
    const tmp = deferFile + '.tmp'
    const seen = new Set()
    const workspaces = []
    for (const entry of queue.workspaces) {
      if (seen.has(entry.id)) continue
      seen.add(entry.id)
      workspaces.push(entry)
    }
    await writeFile(tmp, JSON.stringify(
      { deleteOnStart: [...new Set(queue.sessions)], workspacesOnStart: workspaces },
      null,
      2,
    ))
    await rename(tmp, deferFile)
    await unlink(legacyDeferFile).catch(() => {})
  }

  /** Delete what an earlier run queued; still-held sessions, and workspaces
   *  whose sessions are not all gone yet, wait for the next start. */
  async function flushDeferred() {
    const queue = await readDeferred()
    const deleted = []
    const remaining = []
    for (const id of queue.sessions) {
      try {
        await ctx.workspaceRegistry.deleteSession(id)
        deleted.push(id)
      } catch (error) {
        // A session that is already gone counts as done; one still held (a
        // page reopened it before this flush) waits for the next start.
        if (GONE_RE.test(String(error?.message ?? error))) deleted.push(id)
        else remaining.push(id)
      }
    }
    const workspacesDeleted = []
    const workspacesRemaining = []
    for (const entry of queue.workspaces) {
      try {
        const outcome = await settleWorkspace(entry.id, entry.withFiles)
        if (outcome.done) workspacesDeleted.push(entry.id)
        else workspacesRemaining.push(entry)
      } catch {
        workspacesRemaining.push(entry)
      }
    }
    if (deleted.length > 0 || workspacesDeleted.length > 0) {
      await writeDeferred({ sessions: remaining, workspaces: workspacesRemaining })
    }
    return {
      attempted: queue.sessions.length,
      deleted,
      remaining,
      workspacesAttempted: queue.workspaces.length,
      workspacesDeleted,
      workspacesRemaining,
    }
  }

  /** Drop ids from either queue at the user's request. */
  async function unqueueDeferred(sessionIds, workspaceIds) {
    const dropSessions = new Set((Array.isArray(sessionIds) ? sessionIds : []).filter(id => typeof id === 'string'))
    const dropWorkspaces = new Set((Array.isArray(workspaceIds) ? workspaceIds : []).filter(id => typeof id === 'string'))
    const queue = await readDeferred()
    const sessions = queue.sessions.filter(id => !dropSessions.has(id))
    const workspaces = queue.workspaces.filter(entry => !dropWorkspaces.has(entry.id))
    if (sessions.length !== queue.sessions.length || workspaces.length !== queue.workspaces.length) {
      await writeDeferred({ sessions, workspaces })
    }
    return {
      removed: queue.sessions.length - sessions.length,
      workspacesRemoved: queue.workspaces.length - workspaces.length,
    }
  }

  /**
   * Carry out one workspace removal — queued or live. Every session must be
   * gone first; then the registration goes through the durable registry, and
   * finally the local directory when asked. The directory is re-resolved
   * from the registry at delete time — never trusted from the caller — and
   * guarded by `safeWorkspaceDirectory`.
   * @returns `{ done, reason? }`; not-done entries stay queued, and a done
   *  entry may report `filesRemoved` or why the files were skipped.
   */
  async function settleWorkspace(id, withFiles) {
    const workspace = ctx.workspaceRegistry.list().find(candidate => candidate.id === id)
    if (workspace === undefined) return { done: true }
    if (workspace.sessionIds.length > 0) return { done: false, reason: 'its sessions are not all deleted yet' }
    let dir = null
    try {
      dir = ctx.workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId)
    } catch {
      // A remote or removed environment simply has no local directory.
    }
    await ctx.workspaceRegistry.delete(id)
    if (!withFiles || dir === null) return { done: true }
    const refusal = safeWorkspaceDirectory(dir, home)
    if (refusal !== null) return { done: true, filesSkipped: `${dir}: ${refusal}` }
    try {
      await rm(dir, { recursive: true, force: true })
      return { done: true, filesRemoved: true }
    } catch (error) {
      return { done: true, filesSkipped: `${dir}: ${String(error?.message ?? error)}` }
    }
  }

  /** Remove workspace registrations, optionally with their local directories.
   *  Sessions go first through the durable session path; a workspace whose
   *  sessions had to queue is queued itself, so both land next start. */
  async function deleteWorkspaces(items) {
    const results = []
    for (const item of Array.isArray(items) ? items : []) {
      const id = item?.id
      if (typeof id !== 'string' || id.length === 0) continue
      const withFiles = item.withFiles === true
      const workspace = ctx.workspaceRegistry.list().find(candidate => candidate.id === id)
      if (workspace === undefined) {
        results.push({ id, ok: true })
        continue
      }
      if (workspace.sessionIds.length > 0) {
        const sessions = await cleanSessions([...workspace.sessionIds])
        const queuedCount = sessions.results.filter(result => result.queued).length
        const failures = sessions.results.filter(result => !result.ok && !result.queued)
        if (failures.length > 0) {
          results.push({ id, ok: false, reason: String(failures[0].reason), sessions: sessions.results })
          continue
        }
        if (queuedCount > 0) {
          await queueWorkspace(id, withFiles)
          results.push({ id, ok: false, queued: true, reason: 'held sessions keep the workspace until the next start', sessions: sessions.results })
          continue
        }
      }
      try {
        const outcome = await settleWorkspace(id, withFiles)
        results.push(outcome.done
          ? { id, ok: true, filesRemoved: outcome.filesRemoved === true, filesSkipped: outcome.filesSkipped ?? null }
          : { id, ok: false, reason: String(outcome.reason) })
      } catch (error) {
        results.push({ id, ok: false, reason: String(error?.message ?? error) })
      }
    }
    return { results }
  }

  /** Add a workspace removal (with its optional with-files request) to the queue. */
  async function queueWorkspace(id, withFiles) {
    const queue = await readDeferred()
    await writeDeferred({
      sessions: queue.sessions,
      workspaces: [...queue.workspaces.filter(entry => entry.id !== id), { id, withFiles }],
    })
  }

  /** Full storage report: sessions per workspace, orphans, junk and read-only sizes. */
  async function scan() {
    const state = await collectKnown()
    const { liveIds, persistedIds } = idSets(state)
    const byId = new Map()
    for (const snapshot of state.persisted) byId.set(snapshot.header.id, snapshot)
    for (const session of state.live) if (!byId.has(session.id)) byId.set(session.id, { header: session.header })
    const ids = [...byId.keys()]

    // A held write handle is reported up front so the page can explain a
    // queued delete instead of letting the user hit an opaque refusal.
    // Reservations for different sessions are independent, so probe in parallel.
    const heldIds = new Set()
    await Promise.all(ids.map(async id => {
      if (await probeHeld(id)) heldIds.add(id)
    }))

    const now = Date.now()
    const projcacheDir = join(home, 'storages', 'session_projcache', 'sessions')
    const attachmentsTmpDir = join(home, 'attachments', 'v1', 'tmp')
    // The independent measurements run concurrently: session titles, the
    // session store layout, and every cache tree walk each block on I/O only.
    const [titles, store, projcacheFiles, requestImages, attachmentTmp, searchIndex, attachmentsAll] =
      await Promise.all([
        readTitles(ids),
        sessionStoreDirectories(home),
        walkFiles(projcacheDir),
        walkFiles(join(home, 'cache', 'attachments', 'request-images')),
        walkFiles(attachmentsTmpDir),
        walkFiles(join(home, 'cache', 'session-search')),
        walkFiles(join(home, 'attachments', 'v1')),
      ])

    const workspaces = await Promise.all(state.workspaces.map(async workspace => {
      let path = null
      let pathExistsFlag = false
      try {
        path = ctx.workspaceRegistry.environments.mainDirectory(workspace.defaultEnvironmentId)
        pathExistsFlag = await pathExists(path)
      } catch {
        // A remote or removed environment simply shows no local path.
      }
      let sessionBytes = 0
      const sessions = workspace.sessionIds.map(id => {
        const entry = sessionEntry(id, byId.get(id), liveIds, state, titles, heldIds)
        if (typeof entry.sizeBytes === 'number') sessionBytes += entry.sizeBytes
        return entry
      })
      return {
        id: workspace.id,
        title: workspace.title,
        path,
        pathExists: pathExistsFlag,
        sessionCount: sessions.length,
        sessionBytes,
        sessions,
      }
    }))

    // Orphan stored sessions: nothing accounts for them and no surviving
    // session's lineage still references them.
    const orphanSessions = state.persisted
      .filter(snapshot => !state.known.has(snapshot.header.id) && !state.referenced.has(snapshot.header.id))
      .map(snapshot => sessionEntry(snapshot.header.id, snapshot, liveIds, state, titles))

    // Stray session directories the persistence backend no longer lists.
    const storeKnown = knownIdSet(persistedIds, liveIds)
    const strayDirs = (await Promise.all(store.slugs.map(async slug => {
      return Promise.all(slug.sessions.map(async session => {
        const strayId = directorySessionId(session.name)
        if (storeKnown.has(strayId)) return null
        const assessed = await assessStrayDir(session.path)
        if (assessed === null) return null
        return { path: session.path, slug: slug.slug, bytes: assessed.bytes }
      }))
    }))).flat().filter(entry => entry !== null)

    // Projection-cache records of sessions no one knows anymore are dead
    // weight: a cold read rebuilds them from the log, and these ids have no
    // log to rebuild from.
    const cacheKnown = knownIdSet(state.known, persistedIds, liveIds, state.referenced)
    const projcacheOrphans = projcacheFiles.filter(file => isOrphanProjectionRecord(basename(file.path), cacheKnown))
    const projcacheTmp = projcacheFiles.filter(file => isStaleProjectionTemp(basename(file.path), file.mtimeMs, now))

    const requestImageStale = requestImages.filter(file => now - file.mtimeMs > REQUEST_IMAGE_TTL_MS)
    const attachmentTmpStale = attachmentTmp.filter(file => now - file.mtimeMs > ATTACHMENT_TMP_TTL_MS)
    // The content-addressed store, excluding the tmp directory measured above
    // so its bytes are not counted twice.
    const attachmentsStore = attachmentsAll.filter(file => !file.path.startsWith(attachmentsTmpDir + '/'))

    const cleanableBytes =
      sumBytes(projcacheOrphans) + sumBytes(projcacheTmp) + sumBytes(requestImageStale)
      + sumBytes(attachmentTmpStale) + strayDirs.reduce((total, dir) => total + dir.bytes, 0)
      + orphanSessions.reduce((total, entry) => total + (entry.sizeBytes ?? 0), 0)
    const sessionBytes = workspaces.reduce((total, workspace) => total + workspace.sessionBytes, 0)

    const deferred = await readDeferred()
    return {
      home,
      scannedAt: now,
      workspaces,
      orphanSessions,
      deferred: deferred.sessions,
      deferredWorkspaces: deferred.workspaces,
      strayDirs,
      caches: {
        projcache: {
          files: projcacheFiles.length,
          bytes: sumBytes(projcacheFiles),
          orphanFiles: projcacheOrphans.length,
          orphanBytes: sumBytes(projcacheOrphans),
          staleTmpFiles: projcacheTmp.length,
          staleTmpBytes: sumBytes(projcacheTmp),
        },
        requestImages: {
          files: requestImages.length,
          bytes: sumBytes(requestImages),
          staleFiles: requestImageStale.length,
          staleBytes: sumBytes(requestImageStale),
        },
        attachmentTmp: {
          files: attachmentTmp.length,
          bytes: sumBytes(attachmentTmp),
          staleFiles: attachmentTmpStale.length,
          staleBytes: sumBytes(attachmentTmpStale),
        },
        searchIndex: { files: searchIndex.length, bytes: sumBytes(searchIndex) },
        attachmentsStore: { files: attachmentsStore.length, bytes: sumBytes(attachmentsStore) },
      },
      totals: {
        sessionBytes,
        orphanSessionBytes: orphanSessions.reduce((total, entry) => total + (entry.sizeBytes ?? 0), 0),
        cleanableBytes,
      },
    }
  }

  /** Delete accounted sessions through the durable registry path. */
  async function cleanSessions(sessionIds) {
    const results = []
    const liveIds = new Set(ctx.sessions.list().map(session => session.id))
    for (const id of sessionIds) {
      if (typeof id !== 'string' || id.length === 0) continue
      const attempt = () => ctx.workspaceRegistry.deleteSession(id).then(deleted => ({ id, ok: true, deleted: [...deleted] }))
      try {
        results.push(await attempt())
      } catch (error) {
        const reason = String(error?.message ?? error)
        const owned = OWNED_RE.test(reason)
        // The registry's stop request may still be settling when the write
        // lock is taken: an owned refusal right after a stop attempt gets one
        // short-delayed retry. A session live in this process keeps its write
        // handle until DSH exits, so it is queued for the next start at once;
        // a retry that still lands owned is queued the same way.
        if (!owned || liveIds.has(id)) {
          if (owned) await queueForNextStart(id, reason, results)
          else results.push({ id, ok: false, reason })
          continue
        }
        await new Promise(resolve => setTimeout(resolve, 1500))
        try {
          results.push(await attempt())
        } catch (retryError) {
          const retryReason = String(retryError?.message ?? retryError)
          if (OWNED_RE.test(retryReason)) await queueForNextStart(id, retryReason, results)
          else results.push({ id, ok: false, reason: retryReason })
        }
      }
    }
    return { results }
  }

  /** An owned refusal becomes a queued deletion for the next DSH start. */
  async function queueForNextStart(id, reason, results) {
    try {
      const queue = await readDeferred()
      await writeDeferred({ sessions: [...queue.sessions, id], workspaces: queue.workspaces })
      results.push({ id, ok: false, queued: true, reason })
    } catch (queueError) {
      results.push({ id, ok: false, reason: `${reason}; queueing failed: ${String(queueError?.message ?? queueError)}` })
    }
  }

  /** Remove orphan stored sessions; a request for a session that is no longer
   *  an orphan is refused and reported instead of forced. */
  async function cleanOrphans(requested) {
    const state = await collectKnown()
    const { persistedIds } = idSets(state)
    const orphans = state.persisted
      .filter(snapshot => !state.known.has(snapshot.header.id) && !state.referenced.has(snapshot.header.id))
      .map(snapshot => snapshot.header.id)
    const orphanSet = new Set(orphans)
    const targets = requested === undefined || (Array.isArray(requested) && requested.length === 0)
      ? orphans
      : requested.filter(id => persistedIds.has(id))
    const results = []
    for (const id of targets) {
      if (!orphanSet.has(id)) {
        results.push({ id, ok: false, reason: 'not an orphan session anymore' })
        continue
      }
      try {
        const reservation = await ctx.sessionPersistence.reserveDeletion(id)
        try {
          await reservation.delete()
          results.push({ id, ok: true })
        } catch (error) {
          try {
            await reservation.release()
          } catch {
            // Releasing a reservation whose delete failed may already be gone.
          }
          results.push({ id, ok: false, reason: String(error?.message ?? error) })
        }
      } catch (error) {
        results.push({ id, ok: false, reason: String(error?.message ?? error) })
      }
    }
    return { results }
  }

  /** File-level junk removal. Every kind recomputes its target list from the
   *  current state, so a stale scan can never delete live data. */
  async function cleanCaches(kinds) {
    const all = kinds === undefined || kinds.length === 0 || kinds.includes('all')
    const want = kind => all || kinds.includes(kind)
    const errors = []
    let deletedFiles = 0
    let freedBytes = 0

    async function removeFiles(files) {
      for (const file of files) {
        try {
          await unlink(file.path)
          deletedFiles += 1
          freedBytes += file.bytes
        } catch (error) {
          errors.push(`${file.path}: ${String(error?.message ?? error)}`)
        }
      }
    }

    const now = Date.now()
    if (want('projcacheOrphans') || want('projcacheTmp')) {
      const state = await collectKnown()
      const { persistedIds, liveIds } = idSets(state)
      const cacheKnown = knownIdSet(state.known, persistedIds, liveIds, state.referenced)
      const projcacheFiles = await walkFiles(join(home, 'storages', 'session_projcache', 'sessions'))
      if (want('projcacheOrphans')) {
        await removeFiles(projcacheFiles.filter(file => isOrphanProjectionRecord(basename(file.path), cacheKnown)))
      }
      if (want('projcacheTmp')) {
        await removeFiles(projcacheFiles.filter(file => isStaleProjectionTemp(basename(file.path), file.mtimeMs, now)))
      }
    }
    if (want('requestImages')) {
      const files = await walkFiles(join(home, 'cache', 'attachments', 'request-images'))
      await removeFiles(files.filter(file => now - file.mtimeMs > REQUEST_IMAGE_TTL_MS))
    }
    if (want('attachmentTmp')) {
      const files = await walkFiles(join(home, 'attachments', 'v1', 'tmp'))
      await removeFiles(files.filter(file => now - file.mtimeMs > ATTACHMENT_TMP_TTL_MS))
    }
    if (want('strayDirs')) {
      const state = await collectKnown()
      const { persistedIds, liveIds } = idSets(state)
      const storeKnown = knownIdSet(persistedIds, liveIds)
      const store = await sessionStoreDirectories(home)
      for (const slug of store.slugs) {
        for (const session of slug.sessions) {
          const strayId = directorySessionId(session.name)
          if (storeKnown.has(strayId)) continue
          const assessed = await assessStrayDir(session.path)
          if (assessed === null) continue
          try {
            await rm(session.path, { recursive: true, force: true })
            deletedFiles += 1
            freedBytes += assessed.bytes
          } catch (error) {
            errors.push(`${session.path}: ${String(error?.message ?? error)}`)
          }
        }
        try {
          const remaining = await readdir(slug.path)
          if (remaining.length === 0) await rm(slug.path, { recursive: true, force: true })
        } catch {
          // The slug may already have gone.
        }
      }
    }
    return { deletedFiles, freedBytes, errors }
  }

  return { scan, cleanSessions, cleanOrphans, cleanCaches, deleteWorkspaces, flushDeferred, unqueueDeferred }
}
