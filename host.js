/**
 * Host entry of the dsh-cleaner bundle.
 *
 * Wires the operations (src/ops.js) to their two callers — the Client
 * settings page over the owner-only RPC channel and the agent tool
 * `session_cleanup` — and flushes the delete-on-start queue an earlier run
 * left behind. Design details and safety rules live in `src/ops.js`.
 */

export const inject = ['workspaceRegistry', 'sessionPersistence', 'sessionQuery', 'sessions', 'tools']

/** RPC channel shared with the Client settings page. */
const CHANNEL = '/cleaner'

/** Retry delays for the boot-time queue flush: the queue must land before a
 *  page reopens a queued session, and one that slipped waits for the next start. */
const FLUSH_DELAYS_MS = [1000, 3000, 7000, 20000]

export function apply(ctx) {
  // The Cordis loader require()s this entry, and Node forbids a require(esm)
  // graph with static ESM dependencies under its cycle rules — so the
  // operations module loads lazily and every caller awaits this one promise.
  const opsReady = import('./src/ops.js').then(({ createOps }) => createOps(ctx))
  const call = (name, ...args) => opsReady.then(ops => ops[name](...args))

  // Delete what an earlier run queued, early in boot before pages reopen the
  // sessions. The chain stops when the queue drains or the attempts run out;
  // unloading this plugin tears the pending timer down, so a hot reload can
  // never leave an orphaned timer driving a dead context.
  let timer = 0
  let stopped = false
  let attempt = 0
  const scheduleFlush = () => {
    timer = setTimeout(() => {
      void call('flushDeferred').then(result => {
        if (stopped || (result.remaining.length === 0 && result.workspacesRemaining.length === 0)) return
        attempt += 1
        if (attempt < FLUSH_DELAYS_MS.length) scheduleFlush()
      }).catch(() => {
        // A failed flush retries on the next start; the queue file is durable.
      })
    }, FLUSH_DELAYS_MS[attempt] ?? FLUSH_DELAYS_MS[FLUSH_DELAYS_MS.length - 1])
  }
  ctx.effect(() => {
    void opsReady.then(() => scheduleFlush()).catch(() => {})
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, 'cleaner: delete-on-start queue flush')

  const ok = value => ({ ok: true, value })
  const fail = (code, message) => ({ ok: false, error: { code, message, details: {} } })

  async function dispatch(method, payload) {
    try {
      // `scan` is the full merged report (kept for external callers); the
      // page drives the two halves separately so the session list renders
      // first. Caching and generation guards live in ops - thin dispatch.
      if (method === 'scan') return ok(await call('scan'))
      if (method === 'scanQuick') return ok(await call('scanQuick'))
      if (method === 'scanStorage') return ok(await call('scanStorage', payload?.force === true))
      if (method === 'cleanSessions') {
        const ids = Array.isArray(payload?.sessionIds) ? payload.sessionIds : []
        if (ids.length === 0) return fail('cleaner/invalid-arguments', 'sessionIds must be a non-empty array.')
        return ok(await call('cleanSessions', ids))
      }
      if (method === 'cleanOrphans') {
        const ids = payload?.sessionIds
        if (ids !== undefined && !Array.isArray(ids)) return fail('cleaner/invalid-arguments', 'sessionIds must be an array.')
        return ok(await call('cleanOrphans', ids))
      }
      if (method === 'deleteWorkspaces') {
        const items = Array.isArray(payload?.items) ? payload.items : []
        if (items.length === 0) return fail('cleaner/invalid-arguments', 'items must be a non-empty array.')
        return ok(await call('deleteWorkspaces', items))
      }
      if (method === 'unqueueSessions') {
        const ids = Array.isArray(payload?.sessionIds) ? payload.sessionIds : []
        const workspaceIds = Array.isArray(payload?.workspaceIds) ? payload.workspaceIds : []
        const result = await call('unqueueDeferred', ids, workspaceIds)
        // The fresh quick report rides back with the result: one round trip
        // fewer, and the page can never render a pre-cancel queue.
        return ok({ ...result, report: await call('scanQuick') })
      }
      if (method === 'cleanCaches') {
        const kinds = payload?.kinds
        if (kinds !== undefined && !Array.isArray(kinds)) return fail('cleaner/invalid-arguments', 'kinds must be an array.')
        return ok(await call('cleanCaches', kinds))
      }
      return fail('cleaner/unknown-method', `Unknown cleaner method '${String(method)}'.`)
    } catch (error) {
      return fail('cleaner/request-failed', String(error?.message ?? error))
    }
  }

  // The RPC channel serves the Client settings page; owner peers only.
  ctx.inject(['connection', 'webServer'], scope => {
    scope.connection.rpc.handle(CHANNEL, async (method, payload, signal, peer) => {
      if (peer?.principal?.kind !== 'owner') return fail('cleaner/forbidden', 'Cleaner requests require owner access.')
      if (signal.aborted) return fail('cleaner/aborted', 'The request was cancelled.')
      return dispatch(method, payload)
    })
  })

  ctx.tools.register({
    name: 'session_cleanup',
    description:
      'Inspect and reclaim DSH storage. scan: report sessions per workspace, orphan sessions, and cache sizes. '
      + 'clean_sessions: delete the listed sessions through the durable registry path. Sessions whose write handle '
      + 'this DSH process still holds (a session opened in a page keeps it until DSH exits, even after its agent '
      + 'stops) are queued instead: reported with queued: true and deleted automatically at the next DSH start. '
      + 'clean_orphans: delete stored sessions that no workspace accounts for and no surviving session references '
      + '(omit session_ids to delete all reported orphans). clean_caches: remove orphan projection-cache records '
      + '(projcacheOrphans), stale projection tmp/backup files (projcacheTmp), expired request-image variants '
      + '(requestImages), expired attachment temp files (attachmentTmp), and stray session directories that hold no '
      + 'stored log and no fresh write lock (strayDirs, or omit kinds for all). clean_workspaces: remove the listed '
      + 'workspace registrations (their sessions are deleted first; a workspace with held sessions queues behind '
      + 'them); set delete_files true to also remove each local main directory, which the Host refuses for the home '
      + 'directory, the DSH data root, and any directory this process is working inside. '
      + 'The search index and attachment object store are reported but never deleted.',
    parameters: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: ['scan', 'clean_sessions', 'clean_orphans', 'clean_caches', 'clean_workspaces'],
          description: 'The operation to run.',
        },
        session_ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'Session ids for clean_sessions; optional restriction for clean_orphans.',
        },
        workspace_ids: {
          type: 'array',
          items: { type: 'string' },
          description: 'Workspace ids for clean_workspaces.',
        },
        delete_files: {
          type: 'boolean',
          description: 'For clean_workspaces: also delete each workspace local main directory. Default false.',
        },
        kinds: {
          type: 'array',
          items: { type: 'string', enum: ['all', 'projcacheOrphans', 'projcacheTmp', 'requestImages', 'attachmentTmp', 'strayDirs'] },
          description: 'Cache kinds for clean_caches.',
        },
      },
      required: ['action'],
    },
    output: {
      schema: { type: 'object' },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 1) }],
    },
    host: 'independent',
    execute(args) {
      const action = args?.action
      if (action === 'scan') return call('scan')
      if (action === 'clean_sessions') {
        const ids = Array.isArray(args.session_ids) ? args.session_ids : []
        if (ids.length === 0) return Promise.reject(new Error('clean_sessions requires a non-empty session_ids array.'))
        return call('cleanSessions', ids)
      }
      if (action === 'clean_orphans') return call('cleanOrphans', args.session_ids)
      if (action === 'clean_caches') return call('cleanCaches', args.kinds)
      if (action === 'clean_workspaces') {
        const ids = Array.isArray(args.workspace_ids) ? args.workspace_ids : []
        if (ids.length === 0) return Promise.reject(new Error('clean_workspaces requires a non-empty workspace_ids array.'))
        const withFiles = args.delete_files === true
        return call('deleteWorkspaces', ids.map(id => ({ id, withFiles })))
      }
      return Promise.reject(new Error(`Unknown action '${String(action)}'.`))
    },
  })
}
