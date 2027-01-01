/** Client half of the cleaner bundle: the Settings page. */
window.__ModuleLoader__.load({
  id: '@huxy/dsh-cleaner',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const CHANNEL = '/cleaner'

    const en = {
      title: 'Session cleaner',
      subtitle: 'Clean sessions, workspaces, orphan sessions, and stale caches.',
      rescan: 'Rescan',
      scanning: 'Scanning…',
      scanFailed: 'Scan failed: {message}',
      storageFailed: 'Storage scan failed: {message}',
      rescanFailed: 'Done, but the rescan failed: {message}',
      sessionsTitle: 'Sessions',
      workspaces: 'Workspaces',
      allWorkspaces: 'All workspaces',
      sortBy: 'Sort by',
      sortTime: 'Updated',
      wsCount: '{n} sessions',
      sortSize: 'Size',
      sortTitle: 'Title',
      filterPlaceholder: 'Filter by title or path',
      noMatch: 'No matching sessions.',
      noSessions: 'No sessions.',
      selectedBar: '{n} selected · {bytes}',
      deleteSelected: 'Delete selected',
      clearSelection: 'Clear',
      confirmAgain: 'Click again to confirm',
      selectedQueueHint: '{n} held — queued for the next start',
      deleteWorkspace: 'Delete workspace',
      wsConfirmTitle: 'Delete workspace "{name}"?',
      wsWithFilesPrefix: 'also delete local files in',
      wsConfirm: 'Confirm',
      wsCancel: 'Cancel',
      resultWorkspaces: 'Deleted {n} workspaces.',
      wsQueuedNote: '{n} workspace(s) had held sessions — queued to the next DSH start.',
      filesRemovedNote: ' Local files deleted.',
      filesSkippedNote: ' Files kept: {reason}',
      orphans: 'Orphan sessions',
      junkTitle: 'Orphans & junk',
      junkHint: 'Sessions no workspace accounts for, logless stray directories, and regeneratable caches — everything here is safe to clean.',
      strayDirs: 'Stray session directories (no stored log)',
      projcacheOrphans: 'Orphan projection-cache records',
      projcacheTmp: 'Stale cache tmp / backup files',
      requestImages: 'Request-image cache (older than 30 days)',
      attachmentTmp: 'Attachment temp files (older than 1 day)',
      searchIndex: 'Search index',
      attachmentsStore: 'Attachment object store',
      readonly: 'read-only',
      clean: 'Clean',
      cleanAllJunk: 'Clean all',
      cleanNothing: 'nothing to clean',
      working: 'Working…',
      resultFiles: 'Removed {files} items, freed {bytes}.',
      resultSessions: 'Deleted {n} sessions.',
      resultJunk: 'Cleaned {files} items and {orphans} orphan sessions, freed {bytes}.',
      failedItems: '{n} failed.',
      errOwned: 'this DSH process still holds the session (it was opened in a page; the write lock lasts until DSH restarts) — restart DSH, then delete it here',
      errReleaseTimeout: 'timed out waiting for the session to stop — retry shortly',
      errUnknown: 'the session no longer exists (already deleted?)',
      errSubagent: 'a subagent session is deleted together with its parent',
      errUnsupported: 'the storage backend does not support deleting sessions',
      unsupportedNote: 'The storage backend in use cannot delete sessions — delete actions report this reason instead of removing data.',
      totalSessions: '{n} sessions · {bytes}',
      orphansChip: '{n} orphans',
      cleanable: 'reclaimable about {bytes}',
      storageRoot: 'data root',
      missing: 'missing',
      archived: 'archived',
      pinned: 'pinned',
      subagent: 'subagent',
      heldHint: 'This DSH process keeps the session write lock until it exits, even after the agent stops. Selecting it still works: the delete queues it and removes it automatically at the next DSH start.',
      queuedBadge: 'queued',
      queuedNote: '{n} were held by this DSH process — queued and deleted automatically at the next DSH start.',
      cancelQueue: 'Cancel queue',
      unknownSize: 'size unknown',
      today: 'Today',
      yesterday: 'Yesterday',
      daysAgo: '{n} days ago',
      filesCount: '{n} files',
    }
    const zh = {
      title: '会话清理',
      subtitle: '清理会话与工作区、孤儿会话与缓存垃圾。',
      rescan: '重新扫描',
      scanning: '扫描中…',
      scanFailed: '扫描失败：{message}',
      storageFailed: '存储空间扫描失败：{message}',
      rescanFailed: '操作已完成，但重新扫描失败：{message}',
      sessionsTitle: '会话',
      workspaces: '工作区',
      allWorkspaces: '全部工作区',
      sortBy: '排序',
      sortTime: '更新时间',
      wsCount: '{n} 个会话',
      sortSize: '大小',
      sortTitle: '标题',
      filterPlaceholder: '按标题或路径过滤',
      noMatch: '没有匹配的会话。',
      noSessions: '没有会话。',
      selectedBar: '已选 {n} 个 · {bytes}',
      deleteSelected: '删除所选',
      clearSelection: '清除',
      confirmAgain: '再次点击确认',
      selectedQueueHint: '{n} 个被占用，将排队到下次启动删除',
      deleteWorkspace: '删除工作区',
      wsConfirmTitle: '删除工作区「{name}」？',
      wsWithFilesPrefix: '同时删除本地文件',
      wsConfirm: '确定',
      wsCancel: '取消',
      resultWorkspaces: '已删除 {n} 个工作区。',
      wsQueuedNote: '{n} 个工作区内有被占用的会话——已排队，下次 DSH 启动时自动删除。',
      filesRemovedNote: '已删除本地文件。',
      filesSkippedNote: '文件未删除：{reason}',
      orphans: '孤儿会话',
      junkTitle: '孤儿与垃圾',
      junkHint: '不属于任何工作区的孤儿会话、无日志的游离目录与可再生缓存——这里的内容都可以安全清理。',
      strayDirs: '游离会话目录（无存储日志）',
      projcacheOrphans: '孤儿投影缓存记录',
      projcacheTmp: '过期缓存临时文件与备份',
      requestImages: '请求图片缓存（超过 30 天）',
      attachmentTmp: '附件临时文件（超过 1 天）',
      searchIndex: '搜索索引',
      attachmentsStore: '附件对象库',
      readonly: '只读',
      clean: '清理',
      cleanAllJunk: '一键清理',
      cleanNothing: '无垃圾可清理',
      working: '处理中…',
      resultFiles: '已删除 {files} 项，释放 {bytes}。',
      resultSessions: '已删除 {n} 个会话。',
      resultJunk: '已清理 {files} 项与 {orphans} 个孤儿会话，释放 {bytes}。',
      failedItems: '{n} 项失败：',
      errOwned: '该会话被当前 DSH 进程持有（曾在页面中打开；写锁保留到 DSH 重启）——请重启 DSH 后再删除',
      errReleaseTimeout: '等待会话停止超时——请稍后重试',
      errUnknown: '会话已不存在（可能已被删除）',
      errSubagent: '子代理会话需随父会话一起删除',
      errUnsupported: '当前存储后端不支持删除会话',
      unsupportedNote: '当前存储后端不支持删除会话，删除操作会返回该原因而不会移除数据。',
      totalSessions: '{n} 个会话 · {bytes}',
      orphansChip: '孤儿 {n} 个',
      cleanable: '可回收约 {bytes}',
      storageRoot: '数据目录',
      missing: '目录不存在',
      archived: '已归档',
      pinned: '置顶',
      subagent: '子代理',
      heldHint: '该会话在本 DSH 进程中打开过，写锁保留到进程退出（即使代理已停止）。仍可直接勾选删除：会被排队，在下次 DSH 启动时自动删除。',
      queuedBadge: '已排队',
      queuedNote: '另有 {n} 个被当前 DSH 进程持有——已排队，下次 DSH 启动时自动删除。',
      cancelQueue: '取消排队',
      unknownSize: '大小未知',
      today: '今天',
      yesterday: '昨天',
      daysAgo: '{n} 天前',
      filesCount: '{n} 个文件',
    }
    const dictionaries = { en, zh }

    function formatBytes(n) {
      if (typeof n !== 'number' || !Number.isFinite(n) || n < 0) return '—'
      const units = ['B', 'KB', 'MB', 'GB', 'TB']
      let value = n
      let i = 0
      // Carry on what the display would round to, not the raw value: the
      // thresholds stop '1024 B' (1023.6 bytes) and '1024.0 KB' (rounding
      // up at the unit boundary) from ever rendering.
      while (i < units.length - 1 && value >= (i === 0 ? 1023.5 : 1023.95)) {
        value /= 1024
        i += 1
      }
      return (i === 0 ? String(Math.round(value)) : value.toFixed(1)) + ' ' + units[i]
    }

    function shortId(id) {
      return typeof id === 'string' && id.length > 8 ? id.slice(0, 8) : String(id ?? '')
    }

    function BroomGlyph({ size, stroke }) {
      return h('svg', {
        viewBox: '0 0 36 36', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block' },
      },
        h('path', { d: 'M26.2 5.2 18.4 16.6', stroke: stroke, 'stroke-width': 2.6, 'stroke-linecap': 'round', fill: 'none' }),
        h('path', {
          d: 'M13.6 15.6h9l4.6 9.2c.5 1-.2 2.2-1.3 2.2H9.9c-1.1 0-1.8-1.2-1.3-2.2l5-9.2z',
          fill: stroke, opacity: 0.85,
        }),
        h('path', {
          d: 'M12.5 20.5v6M18 20v6.5M23.5 20.5v6',
          stroke: 'var(--dsw-alias-bg-layer-1)', 'stroke-width': 1.4, 'stroke-linecap': 'round', fill: 'none', opacity: 0.9,
        }),
      )
    }

    /** Small warning triangle marking the workspace-deletion prompt. */
    function WarnGlyph({ size }) {
      const stroke = 'var(--dsw-alias-state-warn-primary)'
      return h('svg', {
        viewBox: '0 0 16 16', width: size, height: size, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' },
      },
        h('path', { d: 'M8 2.2 14.8 14H1.2L8 2.2z', fill: 'none', stroke, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }),
        h('path', { d: 'M8 6.4v3.1', stroke, 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
        h('circle', { cx: 8, cy: 11.8, r: 0.75, fill: stroke }),
      )
    }

    /** Dropdown caret drawn by the page: the native arrow sits flush against
     *  the border on some platforms, so selects reserve a right-side gutter. */
    function ChevronGlyph() {
      return h('svg', { className: 'scz-select-icon', viewBox: '0 0 12 12', width: 11, height: 11, 'aria-hidden': true },
        h('path', {
          d: 'M2.75 4.5 6 7.75 9.25 4.5',
          fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }))
    }

    /** Collapse chevron: an SVG triangle-like glyph keeps a crisp, uniform
     *  shape across fonts (the text ▾/▸ drifted in size and baseline). */
    function CaretGlyph() {
      return h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true },
        h('path', {
          d: 'M2.75 4.5 6 7.75 9.25 4.5',
          fill: 'none', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }))
    }

    /** Trash outline marking the workspace-deletion affordance. */
    function TrashGlyph() {
      return h('svg', { viewBox: '0 0 12 12', width: 12, height: 12, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' } },
        h('path', {
          d: 'M2.4 3.2h7.2M4.8 3.2V2.1h2.4v1.1M3.4 3.2l.45 6.1a.9.9 0 0 0 .9.8h2.6a.9.9 0 0 0 .9-.8l.45-6.1',
          fill: 'none', stroke: 'currentColor', 'stroke-width': 1.05, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
        }),
        h('path', { d: 'M5.1 5.1v3.2M6.9 5.1v3.2', stroke: 'currentColor', 'stroke-width': 1.05, 'stroke-linecap': 'round' }),
      )
    }

    /** Archive box marking the archived chip — identity by shape, not hue. */
    function ArchiveGlyph() {
      return h('svg', { viewBox: '0 0 12 12', width: 10, height: 10, 'aria-hidden': true,
        style: { display: 'block', flex: 'none' } },
        h('path', { d: 'M1.8 2.3h8.4v2.1H1.8z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.1, 'stroke-linejoin': 'round' }),
        h('path', { d: 'M2.7 4.4v5.1h6.6V4.4M5.1 6.3h1.8', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.1,
          'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
      )
    }

    function Styles() {
      return h('style', null, `
        /* Typography follows the Web shell: page heading 16/600 primary, card titles 13.5/600,
           body 13, secondary meta 12, tertiary micro-text 11.5 — with the shell's radius tokens. */
        .scz-page { display: flex; flex-direction: column; gap: 12px; }
        .scz-page-head { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 2px 2px 0; }
        /* Fixed width: the label swaps between Rescan and Scanning…
           without nudging the header around. */
        .scz-page-head .scz-btn { min-width: 96px; text-align: center; }
        .scz-page-title { margin: 0; font-size: 16px; font-weight: 600; line-height: 24px; letter-spacing: -0.01em;
          color: var(--dsw-alias-label-primary); }
        .scz-page-sub { margin-top: 2px; font-size: 12.5px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
        .scz-card { background: var(--dsw-alias-bg-layer-1); border: 0.5px solid var(--dsw-alias-border-l2);
          border-radius: var(--dsw-radius-md, 8px); padding: 12px 14px; display: flex; flex-direction: column; gap: 8px; }
        .scz-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
        .scz-card-title { font-size: 13.5px; font-weight: 600; line-height: 20px; color: var(--dsw-alias-label-primary); }
        .scz-card-title .scz-count { color: var(--dsw-alias-label-secondary); font-weight: 500; font-variant-numeric: tabular-nums; }
        .scz-card-hint { font-size: 12px; line-height: 17px; color: var(--dsw-alias-label-secondary); }
        .scz-controls { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
        /* The session list keeps its own scroll area so the card height stays
           bounded no matter how many workspaces or sessions the scan finds. */
        .scz-list { max-height: 40vh; overflow-y: auto; scrollbar-gutter: stable; overscroll-behavior: contain;
          --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2); --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2); }
        .scz-chips { display: flex; gap: 6px; flex-wrap: wrap; }
        .scz-chip { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-2);
          border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 6px); padding: 1px 9px; }
        .scz-chip strong { color: var(--dsw-alias-label-primary); font-weight: 600; }
        .scz-btn { appearance: none; border: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2);
          color: var(--dsw-alias-label-primary); border-radius: var(--dsw-radius-sm, 6px); padding: 5px 11px; font-size: 12px; cursor: pointer; }
        .scz-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
        .scz-btn:disabled { opacity: 0.45; cursor: default; }
        .scz-btn.armed, .scz-btn-danger { border-color: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-state-error-primary); }
        .scz-btn.armed { background: var(--dsw-alias-state-error-primary); color: var(--dsw-alias-bg-overlay); }
        .scz-ctl { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary);
          border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm, 6px);
          padding: 5px 8px; font-size: 12.5px; }
        .scz-input { min-width: 180px; }
        .scz-input::placeholder { color: var(--dsw-alias-label-tertiary); }
        /* Custom dropdown arrow with a comfortable gutter from the border. */
        .scz-select { position: relative; display: inline-flex; }
        .scz-select .scz-ctl { appearance: none; -webkit-appearance: none; padding-right: 26px; }
        .scz-select-icon { position: absolute; right: 9px; top: 50%; transform: translateY(-50%);
          pointer-events: none; color: var(--dsw-alias-label-tertiary); display: block; }
        .scz-btn:focus-visible, .scz-ctl:focus-visible, .scz-caret:focus-visible, .scz-check:focus-visible {
          outline: 2px solid color-mix(in srgb, var(--dsw-alias-brand-primary) 60%, transparent); outline-offset: 1px; }
        .scz-group + .scz-group { margin-top: 4px; }
        .scz-group-head { display: flex; align-items: center; gap: 8px; padding: 4px 6px; cursor: pointer;
          position: sticky; top: 0; z-index: 1; background: var(--dsw-alias-bg-layer-1); }
        .scz-group-head:hover { background: var(--dsw-alias-bg-layer-2); }
        .scz-caret { appearance: none; border: 0; background: none; padding: 0; width: 16px; height: 16px; flex: none;
          display: inline-flex; align-items: center; justify-content: center; border-radius: 3px; margin-right: -5px;
          color: var(--dsw-alias-label-secondary); cursor: pointer; }
        .scz-caret svg { display: block; transition: transform 0.12s ease; }
        .scz-caret.closed svg { transform: rotate(-90deg); }
        .scz-caret:hover { color: var(--dsw-alias-label-primary); }
        .scz-group-head:hover .scz-caret { color: var(--dsw-alias-label-secondary); }
        .scz-group-head .scz-path { margin-left: auto; }
        .scz-group-actions { margin-left: auto; display: flex; align-items: center; gap: 4px; flex: none; }
        .scz-group-head .scz-path + .scz-group-actions { margin-left: 8px; }
        /* The deletion prompt is a warn-tinted callout between the group head
           and the tree — unmistakably not a session row. Question and options
           share the left column (truncating, never wrapping); the actions
           column stays pinned right however narrow the card gets. */
        .scz-ws-confirm { display: flex; align-items: center; gap: 10px; margin: 3px 6px 5px; padding: 8px 12px;
          background: var(--dsw-alias-state-warn-tertiary); border-radius: var(--dsw-radius-sm, 6px);
          font-size: 12px; color: var(--dsw-alias-label-primary); }
        .scz-ws-msg { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
        .scz-ws-actions { flex: none; margin-left: auto; display: flex; align-items: center; gap: 6px; }
        .scz-ws-files { display: flex; align-items: center; gap: 5px; min-width: 0; color: var(--dsw-alias-label-secondary); }
        .scz-ws-files .scz-path { max-width: 300px; }
        .scz-group-name { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary);
          min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .scz-group-meta { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-tertiary);
          white-space: nowrap; flex: none; font-variant-numeric: tabular-nums; }
        /* The guide rail sits under the caret centre (head padding 6px + half
           the 16px caret box = 14px); rows then read ~10px deeper than the
           workspace checkbox on both desktop and mobile. */
        .scz-group-tree { margin-left: 14px; padding-left: 6px; border-left: 0.5px solid var(--dsw-alias-border-l2);
          display: flex; flex-direction: column; gap: 1px; }
        .scz-row { display: flex; align-items: center; gap: 6px; padding: 3px 6px; border-radius: var(--dsw-radius-sm, 6px); cursor: pointer; }
        .scz-row:hover { background: var(--dsw-alias-bg-layer-2); }
        .scz-row:has(.scz-check:checked) { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent); }
        .scz-row:has(.scz-check:checked):hover { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent); }
        .scz-tree-arm { width: 8px; flex: none; text-align: center; font-size: 11px;
          color: var(--dsw-alias-label-tertiary); user-select: none; }
        .scz-row-name { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
        .scz-row-title { display: flex; align-items: center; min-width: 0; }
        .scz-row-text { font-size: 12.5px; line-height: 18px; color: var(--dsw-alias-label-primary); min-width: 0;
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .scz-row-meta { font-size: 11.5px; line-height: 16px; color: var(--dsw-alias-label-secondary);
          font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        /* Right-aligned tabular columns make the list read as a table, not prose. */
        .scz-row-side { flex: none; display: flex; align-items: baseline; gap: 8px;
          font-size: 12px; font-variant-numeric: tabular-nums; }
        .scz-row-size { min-width: 48px; text-align: right; color: var(--dsw-alias-label-secondary); }
        .scz-row-time { min-width: 96px; text-align: right; color: var(--dsw-alias-label-tertiary); }
        /* Soft chips with transparent fills (they sit on row hover and
           selection tints). Archived uses label tones mixed toward the card:
           the idle token is a status-dot grey, illegible as small text. */
        .scz-badge { flex: none; display: inline-flex; align-items: center; gap: 3px;
          font-size: 10.5px; line-height: 14px; font-weight: 600; border-radius: var(--dsw-radius-sm, 6px);
          padding: 2px 4px; margin-left: 4px; border: 0.5px solid transparent; }
        .scz-badge-archived { color: color-mix(in srgb, var(--dsw-alias-label-tertiary) 72%, #fff);
          background: color-mix(in srgb, var(--dsw-alias-label-secondary) 8%, transparent);
          border-color: color-mix(in srgb, var(--dsw-alias-label-secondary) 24%, transparent); }
        .scz-badge-pinned { color: var(--dsw-alias-brand-primary);
          background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
          border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 40%, transparent); }
        .scz-badge-sub { color: var(--dsw-alias-label-tertiary);
          background: color-mix(in srgb, var(--dsw-alias-label-secondary) 10%, transparent); }
        /* Queued means "a deletion is pending": warn hue carries that promise. */
        .scz-badge-queued { color: var(--dsw-alias-state-warn-primary);
          background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 13%, transparent);
          border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 40%, transparent); }
        .scz-btn-mini { flex: none; padding: 2px 8px; font-size: 11px; border-radius: 4px; }
        /* Ghost buttons: always outlined and secondary-toned — clearly present,
           hover carries the intent (brand by default, red for destructive). */
        .scz-btn-ghost { display: inline-flex; align-items: center; gap: 4px; background: transparent;
          border-color: var(--dsw-alias-border-l2); color: var(--dsw-alias-label-secondary); }
        .scz-btn-ghost:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-label-primary); }
        .scz-btn-danger-ghost:hover:not(:disabled) { border-color: var(--dsw-alias-state-error-primary);
          color: var(--dsw-alias-state-error-primary);
          background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }
        .scz-check { accent-color: var(--dsw-alias-brand-primary); width: 13px; height: 13px; flex: none; }
        .scz-cache-row { display: flex; align-items: center; gap: 8px; padding: 4px 6px; font-size: 13px;
          color: var(--dsw-alias-label-primary); border-radius: 6px; }
        .scz-cache-row:hover { background: var(--dsw-alias-bg-layer-2); }
        .scz-cache-name { flex: 1; min-width: 0; }
        .scz-cache-size { font-size: 12px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
        .scz-cache-readonly { font-size: 12px; color: var(--dsw-alias-label-tertiary); }
        .scz-banner { border-radius: var(--dsw-radius-sm, 6px); padding: 7px 10px; font-size: 12.5px; line-height: 18px;
          border: 0.5px solid var(--dsw-alias-border-l1); }
        .scz-banner-ok { color: var(--dsw-alias-state-success-primary); border-color: var(--dsw-alias-state-success-primary); }
        .scz-banner-warn { color: var(--dsw-alias-state-warn-primary); border-color: var(--dsw-alias-state-warn-primary); }
        .scz-banner-err { color: var(--dsw-alias-state-error-primary); border-color: var(--dsw-alias-state-error-primary); }
        .scz-empty { font-size: 12.5px; color: var(--dsw-alias-label-tertiary); padding: 6px; }
        /* First-load placeholders sized like the real rows and chips: the
           skeleton holds roughly the height the data will need, so the
           arrival of data settles instead of collapsing-then-popping. */
        .scz-sk { position: relative; overflow: hidden; background: var(--dsw-alias-bg-layer-2);
          border-radius: var(--dsw-radius-sm, 6px); flex: none; }
        .scz-sk::after { content: ''; position: absolute; inset: 0; transform: translateX(-100%);
          background: linear-gradient(90deg, transparent,
            color-mix(in srgb, var(--dsw-alias-label-secondary) 16%, transparent), transparent);
          animation: scz-shimmer 1.25s ease-in-out infinite; }
        @keyframes scz-shimmer { 60%, 100% { transform: translateX(100%); } }
        @media (prefers-reduced-motion: reduce) { .scz-sk::after { animation: none; } }
        .scz-sk-row { display: flex; align-items: center; gap: 6px; padding: 3px 6px; min-height: 41px; }
        .scz-sk-cache { display: flex; align-items: center; gap: 8px; padding: 4px 6px; min-height: 27px; }
        .scz-path { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px;
          color: var(--dsw-alias-label-tertiary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .scz-bar { display: flex; align-items: center; gap: 8px; border-top: 0.5px solid var(--dsw-alias-border-l2);
          padding-top: 8px; margin-top: 2px; }
        .scz-bar-text { font-size: 12.5px; font-weight: 500; color: var(--dsw-alias-label-primary); font-variant-numeric: tabular-nums; }
        .scz-bar-hint { font-size: 12.5px; color: var(--dsw-alias-label-secondary); }
        .scz-spacer { flex: 1; }
        /* Narrow screens: stack controls, hide the secondary path, keep rows scannable. */
        @media (max-width: 680px) {
          .scz-page { gap: 8px; }
          .scz-page-title { font-size: 15px; }
          .scz-card { padding: 10px 12px; }
          .scz-list { max-height: 46vh; }
          /* Touch targets: rows and buttons become comfortably tappable. */
          .scz-row, .scz-cache-row { padding: 8px 6px; }
          /* Rows toggle on tap: keep the OS from selecting text across
             double-taps and from flashing tap highlights. */
          .scz-row, .scz-group-head, .scz-cache-row, .scz-btn { user-select: none; }
          .scz-page { -webkit-tap-highlight-color: transparent; }
          .scz-sk-row { min-height: 51px; }
          .scz-btn { padding: 7px 12px; }
          .scz-btn-mini { padding: 5px 10px; }
          .scz-check { width: 16px; height: 16px; }
          .scz-head { gap: 6px; }
          .scz-input { min-width: 0; width: 100%; }
          .scz-group-head .scz-path { display: none; }
          /* display:none still matches "+", so the desktop 8px rule would keep
             pinning actions next to the name — restore the auto push instead. */
          .scz-group-head .scz-path + .scz-group-actions { margin-left: auto; }
          .scz-ws-files .scz-path { max-width: 40vw; }
          .scz-group-tree { padding-left: 12px; }
          .scz-tree-arm { display: none; }
          .scz-row { gap: 5px; }
          .scz-row-side { gap: 6px; }
          .scz-row-size { min-width: 0; }
          .scz-row-time { min-width: 0; }
          .scz-bar { flex-wrap: wrap; }
          .scz-chip { padding: 1px 7px; }
        }
      `)
    }

    // Stale-while-revalidate across page mounts: returning to the cleaner
    // paints the last snapshot immediately instead of a blank frame, then
    // revalidates in the background. Acting on a momentarily stale id stays
    // safe - the Host re-checks and answers unknown / not-an-orphan.
    let lastSnapshot = { report: null, storage: null }

    function createPage(deps) {
      const { t, rpc } = deps
      const fmt = (key, params) => t(key, params)
      const DAY_MS = 24 * 60 * 60 * 1000

      function friendlyTime(ts) {
        if (typeof ts !== 'number' || !Number.isFinite(ts)) return '—'
        const now = Date.now()
        const d = new Date(ts)
        const p = x => String(x).padStart(2, '0')
        const clock = p(d.getHours()) + ':' + p(d.getMinutes())
        const calendar = dayDiffCalendar(ts, now)
        if (calendar === 0) return t('today') + ' ' + clock
        if (calendar === 1) return t('yesterday') + ' ' + clock
        if (calendar < 7) return fmt('daysAgo', { n: calendar })
        return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + clock
      }
      function dayDiffCalendar(ts, now) {
        const a = new Date(ts)
        const b = new Date(now)
        return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS)
      }

      // Host failures carry a machine code (routed from SessionAlreadyOwnedError
      // and SESSION_DELETE_UNSUPPORTED); codes map straight to labels, and the
      // message regexes stay only as a fallback for codeless failures.
      const CODE_LABELS = {
        owned: 'errOwned',
        unsupported: 'errUnsupported',
        unknown: 'errUnknown',
      }
      function friendlyReason(failure) {
        const label = CODE_LABELS[String(failure?.code ?? '')]
        if (label !== undefined) return t(label)
        const s = String(failure?.reason ?? failure ?? '')
        if (/already owned by an active write handle/i.test(s)) return t('errOwned')
        if (/release/i.test(s) && /timeout/i.test(s)) return t('errReleaseTimeout')
        if (/unknown session|does not exist/i.test(s)) return t('errUnknown')
        if (/subagent/i.test(s)) return t('errSubagent')
        if (/cannot delete|DELETE_UNSUPPORTED/i.test(s)) return t('errUnsupported')
        return s
      }
      function failureText(failures) {
        if (failures.length === 0) return ''
        const more = failures.length > 1 ? ' +' + String(failures.length - 1) : ''
        return ' ' + fmt('failedItems', { n: failures.length }) + ' ' + friendlyReason(failures[0]) + more
      }

      function sessionSummary(value) {
        const results = value?.results ?? []
        const okCount = results.filter(r => r.ok).length
        const queued = results.filter(r => r.queued).length
        const failures = results.filter(r => !r.ok && !r.queued)
        const text = fmt('resultSessions', { n: okCount })
          + (queued > 0 ? ' ' + fmt('queuedNote', { n: queued }) : '')
          + failureText(failures)
        const kind = failures.length === 0 ? 'ok' : (okCount + queued) === 0 ? 'err' : 'warn'
        return { kind, text, raw: failures.map(r => r.reason).join('; ') }
      }
      function fileSummary(value) {
        const errors = value?.errors ?? []
        const text = fmt('resultFiles', { files: value?.deletedFiles ?? 0, bytes: formatBytes(value?.freedBytes ?? 0) })
          + (errors.length > 0 ? ' ' + fmt('failedItems', { n: errors.length }) + ' ' + friendlyReason(errors[0]) : '')
        const kind = errors.length === 0 ? 'ok' : (value?.deletedFiles ?? 0) === 0 ? 'err' : 'warn'
        return { kind, text, raw: errors.join('; ') }
      }
      function junkSummary(value) {
        const caches = value?.caches ?? {}
        const errors = caches.errors ?? []
        const results = value?.orphanResults ?? []
        const orphanOk = results.filter(r => r.ok).length
        const orphanFail = results.filter(r => !r.ok)
        // Orphan session bytes are captured from the pre-delete report:
        // the file-level cleanCaches total cannot know what the persisted
        // sessions it just deleted were worth.
        const orphanBytes = value?.orphanBytes ?? {}
        const freedBytes = (caches.freedBytes ?? 0)
          + results.reduce((total, r) => total + (r.ok ? Number(orphanBytes[r.id] ?? 0) : 0), 0)
        const text = fmt('resultJunk', {
          files: caches.deletedFiles ?? 0,
          orphans: orphanOk,
          bytes: formatBytes(freedBytes),
        })
          + (orphanFail.length > 0 ? ' ' + fmt('failedItems', { n: orphanFail.length }) + ' ' + friendlyReason(orphanFail[0]) : '')
          + (errors.length > 0 ? ' ' + fmt('failedItems', { n: errors.length }) + ' ' + friendlyReason(errors[0]) : '')
        const kind = errors.length === 0 && orphanFail.length === 0 ? 'ok'
          : (caches.deletedFiles ?? 0) + orphanOk === 0 ? 'err' : 'warn'
        return { kind, text, raw: [...orphanFail.map(r => r.reason), ...errors].join('; ') }
      }
      function wsSummary(value) {
        const results = value?.results ?? []
        const done = results.filter(r => r.ok)
        const queued = results.filter(r => r.queued).length
        const failures = results.filter(r => !r.ok && !r.queued)
        const skipped = done.filter(r => typeof r.filesSkipped === 'string')
        let text = fmt('resultWorkspaces', { n: done.length })
          + (done.some(r => r.filesRemoved === true) ? ' ' + t('filesRemovedNote') : '')
          + (skipped.length > 0 ? ' ' + fmt('filesSkippedNote', { reason: skipped[0].filesSkipped }) : '')
          + (queued > 0 ? ' ' + fmt('wsQueuedNote', { n: queued }) : '')
          + failureText(failures)
        const kind = failures.length === 0 && skipped.length === 0 ? 'ok'
          : done.length === 0 && queued === 0 ? 'err' : 'warn'
        return { kind, text, raw: [...failures.map(r => r.reason), ...skipped.map(r => r.filesSkipped)].join('; ') }
      }

      function CleanerPage() {
        const [report, setReport] = React.useState(lastSnapshot.report)
        // Byte-level storage measurements land behind the session list:
        // null means still loading, and only the junk card waits for them.
        const [storage, setStorage] = React.useState(lastSnapshot.storage)
        const [storageError, setStorageError] = React.useState(null)
        const [loading, setLoading] = React.useState(false)
        const [busy, setBusy] = React.useState(null)
        const [error, setError] = React.useState(null)
        const [notice, setNotice] = React.useState(null)
        const [workspaceFilter, setWorkspaceFilter] = React.useState('all')
        const [sortMode, setSortMode] = React.useState('time')
        const [titleFilter, setTitleFilter] = React.useState('')
        const [selected, setSelected] = React.useState(() => new Set())
        const [armed, setArmed] = React.useState(null)
        const [wsConfirm, setWsConfirm] = React.useState(null)
        const [collapsed, setCollapsed] = React.useState(() => new Set())
        const armTimer = React.useRef(null)
        const noticeTimer = React.useRef(null)
        const controllers = React.useRef(new Set())

        const call = React.useCallback((method, payload) => {
          const controller = new AbortController()
          controllers.current.add(controller)
          return rpc(method, payload, controller.signal).finally(() => controllers.current.delete(controller))
        }, [rpc])

        const applyReport = React.useCallback(fresh => {
          lastSnapshot = { ...lastSnapshot, report: fresh }
          setReport(fresh)
          setWorkspaceFilter(prev =>
            prev !== 'all' && !fresh.workspaces.some(ws => ws.id === prev) ? 'all' : prev)
        }, [])

        const loadStorage = React.useCallback(async (force) => {
          try {
            const value = await call('scanStorage', force === true ? { force: true } : null)
            lastSnapshot = { ...lastSnapshot, storage: value }
            setStorage(value)
            setStorageError(null)
          } catch (err) {
            setStorageError(String(err?.message ?? err))
          }
        }, [call])
        const run = React.useCallback(async (label, work, summarize) => {
          setBusy(label)
          setError(null)
          setNotice(null)
          setArmed(null)
          setWsConfirm(null)
          if (armTimer.current) clearTimeout(armTimer.current)
          try {
            const value = await work()
            setSelected(new Set())
            if (summarize) setNotice(summarize(value))
            try {
              applyReport(await call('scanQuick', null))
              // Any mutation dropped the Host's storage cache; re-measure
              // in the background so the list and banner settle immediately.
              void loadStorage(false)
            } catch (err) {
              setNotice({ kind: 'warn', text: fmt('rescanFailed', { message: String(err?.message ?? err) }) })
            }
          } catch (err) {
            setError(String(err?.message ?? err))
          } finally {
            setBusy(null)
          }
        }, [call, applyReport, loadStorage])

        const scan = React.useCallback(async (force) => {
          setLoading(true)
          setError(null)
          setNotice(null)
          try {
            applyReport(await call('scanQuick', null))
          } catch (err) {
            setError(fmt('scanFailed', { message: String(err?.message ?? err) }))
          } finally {
            setLoading(false)
          }
          // The byte measurements finish a beat behind the list.
          void loadStorage(force)
        }, [call, applyReport, loadStorage])

        React.useEffect(() => {
          void scan()
          return () => {
            if (armTimer.current) clearTimeout(armTimer.current)
            if (noticeTimer.current) clearTimeout(noticeTimer.current)
            for (const controller of controllers.current) controller.abort()
            controllers.current.clear()
          }
        }, [scan])

        // Success notices fade away; failures stay until the next action.
        React.useEffect(() => {
          if (noticeTimer.current) clearTimeout(noticeTimer.current)
          if (notice?.kind === 'ok') noticeTimer.current = setTimeout(() => setNotice(null), 8000)
          return () => {
            if (noticeTimer.current) clearTimeout(noticeTimer.current)
          }
        }, [notice])

        const disarm = React.useCallback(() => {
          if (armTimer.current) clearTimeout(armTimer.current)
          setArmed(null)
        }, [])

        const armOnce = React.useCallback((key, action) => {
          if (armed === key) {
            disarm()
            action()
            return
          }
          setArmed(key)
          if (armTimer.current) clearTimeout(armTimer.current)
          armTimer.current = setTimeout(() => setArmed(null), 4000)
        }, [armed, disarm])

        const changeSelection = React.useCallback(next => {
          setArmed(null)
          setSelected(next)
        }, [])

        const toggleCollapse = React.useCallback(id => {
          setCollapsed(prev => {
            const next = new Set(prev)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
          })
        }, [])

        const query = titleFilter.trim().toLowerCase()
        const matches = s => query === ''
          || String(s.title ?? '').toLowerCase().includes(query)
          || String(s.id ?? '').toLowerCase().includes(query)
          || String(s.cwd ?? '').toLowerCase().includes(query)
        const sortSessions = list => list.slice().sort((a, b) => {
          if (sortMode === 'size') return (b.sizeBytes ?? -1) - (a.sizeBytes ?? -1)
          if (sortMode === 'title') return String(a.title ?? a.id).localeCompare(String(b.title ?? b.id))
          return (b.updatedAt ?? 0) - (a.updatedAt ?? 0)
        })

        const visibleGroups = (report === null ? []
          : workspaceFilter === 'all' ? report.workspaces
            : report.workspaces.filter(ws => ws.id === workspaceFilter))
            .map(ws => ({ ws, sessions: sortSessions(ws.sessions.filter(matches)) }))
        const hasGroups = visibleGroups.some(group => group.sessions.length > 0 || group.ws.sessionCount === 0)
        const selectedCount = selected.size
        const selectedBytes = report === null ? 0 : report.workspaces.reduce((total, ws) =>
          total + ws.sessions.reduce((sum, s) => sum + (selected.has(s.id) ? s.sizeBytes ?? 0 : 0), 0), 0)
        const heldSelected = report === null ? 0 : report.workspaces.reduce((total, ws) =>
          total + ws.sessions.filter(s => selected.has(s.id) && s.held).length, 0)
        const sessionsKey = 'sessions:' + [...selected].sort().join(',')
        // The skeleton follows the last real load when one happened, so the
        // first paint reserves close to the space the data will need.
        const lastRowCount = React.useRef(6)
        if (report !== null) {
          const seen = report.workspaces.reduce((n, ws) => n + Math.min(ws.sessions.length, 6), 0)
          const reserve = Math.max(Math.min(seen || 6, 10), 4)
          if (reserve !== lastRowCount.current) lastRowCount.current = reserve
        }

        const toggle = id => {
          const next = new Set(selected)
          if (next.has(id)) next.delete(id)
          else next.add(id)
          changeSelection(next)
        }
        const toggleGroup = sessions => {
          const ids = sessions.map(s => s.id)
          const all = ids.length > 0 && ids.every(id => selected.has(id))
          const next = new Set(selected)
          for (const id of ids) {
            if (all) next.delete(id)
            else next.add(id)
          }
          changeSelection(next)
        }

        const deleteSelected = () => armOnce(sessionsKey, () =>
          run('delete', () => call('cleanSessions', { sessionIds: [...selected] }), sessionSummary))
        const deleteOrphans = () => armOnce('orphans', () =>
          run('orphans', () => call('cleanOrphans', {}), sessionSummary))
        const cleanKinds = kinds => armOnce('cache:' + [...kinds].sort().join('+'), () =>
          run('cache', () => call('cleanCaches', { kinds }), fileSummary))
        const cleanAllJunk = () => armOnce('junk-all', () => run('junk', async () => {
          // Capture orphan sizes from the current report before deleting.
          const orphanBytes = {}
          for (const s of orphans) orphanBytes[s.id] = s.sizeBytes ?? 0
          const caches = junkStale.files > 0 || strayDirs.length > 0
            ? await call('cleanCaches', { kinds: ['all'] })
            : { deletedFiles: 0, freedBytes: 0, errors: [] }
          const orphanResults = orphans.length > 0 ? (await call('cleanOrphans', {})).results : []
          return { caches, orphanResults, orphanBytes }
        }, junkSummary))

        const badge = (key, cls) => h('span', { className: 'scz-badge ' + cls }, t(key))
        const skelRow = (key, alt) => h('div', { key, className: 'scz-sk-row', 'aria-hidden': true },
          h('span', { className: 'scz-sk', style: { width: 16, height: 16, borderRadius: 4 } }),
          h('div', { className: 'scz-row-name' },
            h('div', { className: 'scz-sk', style: { width: alt ? '46%' : '58%', height: 12 } }),
            h('div', { className: 'scz-sk', style: { width: alt ? '26%' : '34%', height: 10 } })),
          h('span', { className: 'scz-sk', style: { width: 96, height: 10 } }))
        const stopPropagation = e => e.stopPropagation()
        const deferredSet = new Set(report?.deferred ?? [])
        const deferredWsSet = new Set((report?.deferredWorkspaces ?? []).map(entry => entry.id))
        // The Host returns the fresh quick report with each unqueue.
        const unqueue = async id => {
          try {
            applyReport((await call('unqueueSessions', { sessionIds: [id] })).report)
          } catch (err) {
            setError(String(err?.message ?? err))
          }
        }
        const unqueueWorkspace = async id => {
          try {
            applyReport((await call('unqueueSessions', { workspaceIds: [id] })).report)
          } catch (err) {
            setError(String(err?.message ?? err))
          }
        }

        const sessionRow = s => {
          const heldRow = s.held === true
          const queued = deferredSet.has(s.id)
          return h('div', {
            className: 'scz-row', key: s.id, onClick: () => toggle(s.id),
            title: heldRow ? t('heldHint') : (s.title ? s.cwd : s.id) ?? undefined,
          },
            h('span', { className: 'scz-tree-arm', 'aria-hidden': true }, s.parentSession ? '└' : ''),
            h('input', {
              className: 'scz-check', type: 'checkbox', checked: selected.has(s.id),
              disabled: busy !== null, onClick: stopPropagation,
              onChange: () => toggle(s.id),
              'aria-label': s.title ?? shortId(s.id),
            }),
            h('div', { className: 'scz-row-name' },
              h('div', { className: 'scz-row-title' },
                h('span', { className: 'scz-row-text' }, s.title || shortId(s.id)),
                s.archived ? h('span', { className: 'scz-badge scz-badge-archived' }, h(ArchiveGlyph), t('archived')) : null,
                s.pinned ? badge('pinned', 'scz-badge-pinned') : null,
                s.origin === 'subagent' ? badge('subagent', 'scz-badge-sub') : null,
                queued ? badge('queuedBadge', 'scz-badge-queued') : null,
              ),
            ),
            // One scannable line per session: size and time sit in right-aligned
            // tabular columns; the working path stays available as the row tooltip.
            h('span', { className: 'scz-row-side' },
              h('span', { className: 'scz-row-size' }, s.sizeBytes === null ? t('unknownSize') : formatBytes(s.sizeBytes)),
              h('span', { className: 'scz-row-time' }, friendlyTime(s.updatedAt)),
            ),
            queued ? h('button', {
              className: 'scz-btn scz-btn-mini scz-btn-ghost', onClick: e => { e.stopPropagation(); void unqueue(s.id) },
            }, t('cancelQueue')) : null,
          )
        }

        const removeWorkspace = entry => {
          setWsConfirm(null)
          void run('workspace', () => call('deleteWorkspaces', {
            items: [{ id: entry.id, withFiles: entry.withFiles === true }],
          }), wsSummary)
        }
        const groupBlock = group => {
          const ws = group.ws
          const queuedWs = deferredWsSet.has(ws.id)
          const hasPath = typeof ws.path === 'string' && ws.path.length > 0
          const open = !collapsed.has(ws.id)
          return h('div', { className: 'scz-group', key: ws.id },
            (() => {
              const ids = group.sessions.map(s => s.id)
              const all = ids.length > 0 && ids.every(id => selected.has(id))
              const some = ids.some(id => selected.has(id))
              return h('div', { className: 'scz-group-head', onClick: () => toggleCollapse(ws.id) },
                h('button', {
                  className: 'scz-caret' + (open ? '' : ' closed'), 'aria-expanded': open, 'aria-label': ws.title,
                  onClick: e => { e.stopPropagation(); toggleCollapse(ws.id) },
                }, h(CaretGlyph)),
                h('input', {
                  className: 'scz-check', type: 'checkbox', checked: all,
                  disabled: busy !== null || ids.length === 0,
                  ref: el => { if (el) el.indeterminate = some && !all },
                  onClick: stopPropagation,
                  onChange: () => toggleGroup(group.sessions), 'aria-label': ws.title,
                }),
                h('span', { className: 'scz-group-name' }, ws.title),
                h('span', { className: 'scz-group-meta' },
                  fmt('wsCount', { n: ws.sessionCount }) + (ws.pathExists ? '' : ' · ' + t('missing')),
                  ' · ' + formatBytes(ws.sessionBytes)),
                hasPath ? h('span', { className: 'scz-path', title: ws.path }, tildePath(ws.path)) : null,
                h('span', { className: 'scz-group-actions', onClick: stopPropagation },
                  queuedWs
                    ? h('span', { style: { display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 } },
                        badge('queuedBadge', 'scz-badge-queued'),
                        h('button', {
                          className: 'scz-btn scz-btn-mini scz-btn-ghost', disabled: busy !== null,
                          onClick: () => void unqueueWorkspace(ws.id),
                        }, t('cancelQueue')))
                    : h('button', {
                        className: 'scz-btn scz-btn-mini scz-btn-ghost scz-btn-danger-ghost',
                        disabled: busy !== null,
                        onClick: () => setWsConfirm({
                          id: ws.id,
                          title: ws.title,
                          path: ws.pathExists && hasPath ? ws.path : null,
                          withFiles: false,
                        }),
                      }, h(TrashGlyph), t('deleteWorkspace')),
                ),
              )
            })(),
            open && wsConfirm !== null && wsConfirm.id === ws.id ? h('div', { className: 'scz-ws-confirm', onClick: stopPropagation },
              h(WarnGlyph, { size: 14 }),
              h('div', { className: 'scz-ws-msg' },
                h('span', null, fmt('wsConfirmTitle', { name: wsConfirm.title })),
                wsConfirm.path === null ? null : h('label', { className: 'scz-ws-files' },
                  h('input', {
                    className: 'scz-check', type: 'checkbox', checked: wsConfirm.withFiles,
                    onChange: e => setWsConfirm(prev => prev === null ? prev : { ...prev, withFiles: e.target.checked }),
                  }),
                  h('span', { style: { flex: 'none' } }, t('wsWithFilesPrefix')),
                  h('span', { className: 'scz-path', title: wsConfirm.path }, wsConfirm.path),
                ),
              ),
              h('span', { className: 'scz-ws-actions' },
                h('button', {
                  className: 'scz-btn scz-btn-mini scz-btn-danger',
                  onClick: () => removeWorkspace(wsConfirm),
                }, t('wsConfirm')),
                h('button', { className: 'scz-btn scz-btn-mini', onClick: () => setWsConfirm(null) }, t('wsCancel')),
              ),
            ) : null,
            open ? h('div', { className: 'scz-group-tree' },
              group.sessions.length > 0
                ? group.sessions.map(sessionRow)
                : h('div', { className: 'scz-empty' }, t('noSessions'))) : null,
          )
        }

        const cacheRow = (labelKey, size, stale, kinds) => {
          const label = t(labelKey)
          const key = kinds === null ? null : 'cache:' + [...kinds].sort().join('+')
          const cleanable = stale !== null
          const empty = cleanable && stale.files === 0
          return h('div', { className: 'scz-cache-row', key: labelKey },
            h('div', { className: 'scz-cache-name' }, label),
            h('span', { className: 'scz-cache-size' },
              cleanable ? fmt('filesCount', { n: stale.files }) + ' · ' + formatBytes(stale.bytes) : formatBytes(size ?? 0)),
            key === null ? h('span', { className: 'scz-cache-readonly' }, t('readonly')) : h('button', {
              className: 'scz-btn' + (armed === key ? ' armed' : ''),
              disabled: busy !== null || empty,
              title: empty ? t('cleanNothing') : undefined,
              onClick: () => cleanKinds(kinds),
            }, armed === key ? t('confirmAgain') : t('clean')),
          )
        }

        const c = storage?.caches
        const strayDirs = storage?.strayDirs ?? []
        const orphans = report?.orphanSessions ?? []
        // The Host's symbolic root label (`~/.dsh` or `$DSH_HOME`): a custom
        // DSH_HOME must never be displayed as a `~/.dsh/...` path that does
        // not exist — most critically in the with-files deletion prompt.
        const tildePath = p => report !== null && typeof p === 'string' && p.startsWith(report.home)
          ? (report.homeDisplay ?? '~/.dsh') + p.slice(report.home.length) : p
        const junkStale = c === undefined ? { files: 0 } : {
          files: c.projcache.orphanFiles + c.projcache.staleTmpFiles + c.requestImages.staleFiles + c.attachmentTmp.staleFiles,
        }
        const junkCount = orphans.length + strayDirs.length + junkStale.files
        const bannerClass = notice === null ? null
          : 'scz-banner ' + (notice.kind === 'err' ? 'scz-banner-err' : notice.kind === 'warn' ? 'scz-banner-warn' : 'scz-banner-ok')

        return h('div', { className: 'scz-page' },
          h(Styles),
          h('div', { className: 'scz-page-head' },
            h('div', null,
              h('h2', { className: 'scz-page-title' }, t('title')),
              h('div', { className: 'scz-page-sub' }, t('subtitle')),
            ),
            h('button', { className: 'scz-btn', disabled: loading || busy !== null, onClick: () => void scan(true) },
              loading ? t('scanning') : t('rescan')),
          ),
          report === null ? h('div', { className: 'scz-chips', 'aria-hidden': true },
            h('span', { className: 'scz-sk', style: { width: 132, height: 21 } }),
            h('span', { className: 'scz-sk', style: { width: 86, height: 21 } }),
            h('span', { className: 'scz-sk', style: { width: 106, height: 21 } }),
            h('span', { className: 'scz-sk', style: { width: 124, height: 21 } }))
            : h('div', { className: 'scz-chips' },
            h('span', { className: 'scz-chip' }, fmt('totalSessions', {
              n: report.workspaces.reduce((total, ws) => total + ws.sessionCount, 0),
              bytes: formatBytes(report.totals.sessionBytes),
            })),
            h('span', { className: 'scz-chip' }, fmt('orphansChip', { n: report.orphanSessions.length })),
            h('span', { className: 'scz-chip' }, fmt('cleanable', {
              bytes: storage === null ? '…' : formatBytes(storage.totals.cleanableBytes),
            })),
            h('span', { className: 'scz-chip', title: report.home }, t('storageRoot') + ' ', h('strong', null, report.homeDisplay ?? report.home)),
          ),
          report?.deleteUnsupported === true ? h('div', { className: 'scz-banner scz-banner-warn' }, t('unsupportedNote')) : null,
          (error !== null || notice !== null || busy !== null) ? h('div', { role: 'status', 'aria-live': 'polite' },
            error !== null ? h('div', { className: 'scz-banner scz-banner-err' }, error) : null,
            notice !== null ? h('div', { className: bannerClass, title: notice.raw || undefined }, notice.text) : null,
            busy !== null ? h('div', { className: 'scz-card-hint', style: { paddingTop: 4 } }, t('working')) : null,
          ) : null,

          h('div', { className: 'scz-card' },
            h('div', { className: 'scz-head' },
              h('div', { className: 'scz-card-title' }, t('sessionsTitle')),
              h('div', { className: 'scz-controls' },
                h('span', { className: 'scz-select' },
                  h('select', {
                    className: 'scz-ctl', value: workspaceFilter, 'aria-label': t('workspaces'),
                    onChange: e => { disarm(); setWorkspaceFilter(e.target.value); setSelected(new Set()) },
                  },
                    h('option', { value: 'all' }, t('allWorkspaces')),
                    ...(report?.workspaces ?? []).map(ws => h('option', { key: ws.id, value: ws.id },
                      ws.title + (ws.pathExists ? '' : ' (' + t('missing') + ')')
                      + ' · ' + ws.sessionCount + ' · ' + formatBytes(ws.sessionBytes))),
                  ),
                  h(ChevronGlyph),
                ),
                h('span', { className: 'scz-select' },
                  h('select', {
                    className: 'scz-ctl', value: sortMode, 'aria-label': t('sortBy'),
                    onChange: e => setSortMode(e.target.value),
                  },
                    h('option', { value: 'time' }, t('sortTime')),
                    h('option', { value: 'size' }, t('sortSize')),
                    h('option', { value: 'title' }, t('sortTitle')),
                  ),
                  h(ChevronGlyph),
                ),
                h('input', {
                  className: 'scz-ctl scz-input', type: 'search', value: titleFilter,
                  placeholder: t('filterPlaceholder'), 'aria-label': t('filterPlaceholder'),
                  onChange: e => setTitleFilter(e.target.value),
                }),
              ),
            ),
            h('div', { className: 'scz-list', 'aria-busy': loading && report === null },
              loading && report === null
                ? Array.from({ length: lastRowCount.current }, (_, i) => skelRow(i, i % 2 === 1))
                : !hasGroups ? h('div', { className: 'scz-empty' }, query !== '' ? t('noMatch') : t('noSessions'))
                  : visibleGroups.map(groupBlock)),
            selectedCount > 0 && busy === null ? h('div', { className: 'scz-bar' },
              h('span', { className: 'scz-bar-text' }, fmt('selectedBar', { n: selectedCount, bytes: formatBytes(selectedBytes) })),
              heldSelected > 0 ? h('span', { className: 'scz-bar-hint' }, fmt('selectedQueueHint', { n: heldSelected })) : null,
              h('span', { className: 'scz-spacer' }),
              h('button', {
                className: 'scz-btn', onClick: () => changeSelection(new Set()),
                title: t('clearSelection'), 'aria-label': t('clearSelection'),
              }, t('clearSelection')),
              h('button', {
                className: 'scz-btn scz-btn-danger' + (armed === sessionsKey ? ' armed' : ''),
                onClick: deleteSelected,
              }, armed === sessionsKey ? t('confirmAgain') : t('deleteSelected')),
            ) : null,
          ),

          h('div', { className: 'scz-card' },
            h('div', { className: 'scz-head' },
              h('div', { className: 'scz-card-title' }, t('junkTitle'),
                report === null || storage === null ? null : h('span', { className: 'scz-count' }, ' · ' + junkCount)),
              h('button', {
                className: 'scz-btn scz-btn-danger' + (armed === 'junk-all' ? ' armed' : ''),
                disabled: busy !== null || report === null || storage === null || junkCount === 0,
                title: report !== null && storage !== null && junkCount === 0 ? t('cleanNothing') : undefined,
                onClick: cleanAllJunk,
              }, armed === 'junk-all' ? t('confirmAgain') : t('cleanAllJunk')),
            ),
            h('div', { className: 'scz-card-hint' }, t('junkHint')),
            loading && report === null ? h('div', { 'aria-hidden': true },
              h('div', { className: 'scz-sk-cache' },
                h('div', { className: 'scz-sk', style: { height: 12, width: '38%', flex: 'auto' } }),
                h('span', { className: 'scz-sk', style: { width: 52, height: 22 } })),
              ...Array.from({ length: 5 }, (_, i) => h('div', { key: i, className: 'scz-sk-cache' },
                h('div', { className: 'scz-sk', style: { height: 12, width: i % 2 ? '28%' : '42%', flex: 'auto' } }),
                h('span', { className: 'scz-sk', style: { width: 44, height: 12 } }))))
              : h('div', null,
              // Orphan sessions are quick-half data and show at once; the
              // byte-level junk rows wait for their own measurement.
              orphans.length > 0 ? h('div', { className: 'scz-cache-row' },
                h('div', { className: 'scz-cache-name' }, t('orphans') + ' · ' + orphans.length),
                h('button', {
                  className: 'scz-btn' + (armed === 'orphans' ? ' armed' : ''),
                  disabled: busy !== null, onClick: deleteOrphans,
                }, armed === 'orphans' ? t('confirmAgain') : t('clean')),
              ) : null,
              ...orphans.map(s => h('div', { className: 'scz-row', key: s.id, title: s.cwd ?? undefined },
                h('span', { style: { width: 13, flex: 'none' } }),
                h('div', { className: 'scz-row-name' },
                  h('div', { className: 'scz-row-title' }, s.title || shortId(s.id)),
                  h('div', { className: 'scz-row-meta' },
                    (s.sizeBytes === null ? t('unknownSize') : formatBytes(s.sizeBytes)), ' · ', friendlyTime(s.updatedAt),
                    s.cwd ? ' · ' + s.cwd : ''),
                ),
              )),
              storage === null ? h('div', { className: 'scz-empty' },
                storageError === null ? t('working') : fmt('storageFailed', { message: storageError }))
              : h('div', null,
              strayDirs.length > 0 ? h('div', { className: 'scz-cache-row' },
                h('div', { className: 'scz-cache-name' }, t('strayDirs') + ' · ' + strayDirs.length),
                h('button', {
                  className: 'scz-btn' + (armed === 'cache:strayDirs' ? ' armed' : ''),
                  disabled: busy !== null, onClick: () => cleanKinds(['strayDirs']),
                }, armed === 'cache:strayDirs' ? t('confirmAgain') : t('clean')),
              ) : null,
              ...strayDirs.map(dir => h('div', { className: 'scz-row', key: dir.path, title: dir.path },
                h('span', { style: { width: 13, flex: 'none' } }),
                h('div', { className: 'scz-row-name' },
                  h('div', { className: 'scz-path' }, tildePath(dir.path)),
                  h('div', { className: 'scz-row-meta' }, formatBytes(dir.bytes)),
                ),
              )),
              h('div', null,
                cacheRow('projcacheOrphans', null, { files: c.projcache.orphanFiles, bytes: c.projcache.orphanBytes }, ['projcacheOrphans']),
                cacheRow('projcacheTmp', null, { files: c.projcache.staleTmpFiles, bytes: c.projcache.staleTmpBytes }, ['projcacheTmp']),
                cacheRow('requestImages', null, { files: c.requestImages.staleFiles, bytes: c.requestImages.staleBytes }, ['requestImages']),
                cacheRow('attachmentTmp', null, { files: c.attachmentTmp.staleFiles, bytes: c.attachmentTmp.staleBytes }, ['attachmentTmp']),
                cacheRow('searchIndex', c.searchIndex.bytes, null, null),
                cacheRow('attachmentsStore', c.attachmentsStore.bytes, null, null),
              )),
            ),
          ),
        )
      }
      return CleanerPage
    }

    return {
      inject: ['slots', 'locale', 'connection'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register('cleaner', dictionaries), 'cleaner: labels')
        const t = ctx.locale.bind('cleaner')
        const rpc = (method, payload, signal) =>
          ctx.connection.rpc.call(CHANNEL, method, payload, signal).then(res => {
            if (!res || res.ok !== true) throw new Error(res?.error?.message ?? 'cleaner RPC failed')
            return res.value
          })
        const Page = createPage({ t, rpc })
        ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: 'cleaner', order: 60, label: () => t('title'),
        }, Page)), 'cleaner: settings section')
        ctx.effect(() => ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon', id: 'cleaner',
        }, props => h(BroomGlyph, {
          size: props?.size ?? 16,
          stroke: props?.active ? 'var(--dsw-alias-brand-primary)' : 'var(--dsw-alias-label-secondary)',
        }))), 'cleaner: settings icon')
      },
    }
  },
})
