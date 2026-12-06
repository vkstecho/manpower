// The retired queue has no authenticated owner or company. Its entries cannot
// safely be adopted by the next session. Keep them apart from replayable data.
(() => {
  const legacyKey = 'mp_sched_offline_queue_v1';
  try {
    const pending = localStorage.getItem(legacyKey);
    if (pending === null) return;
    const archiveKey = 'mp_sched_offline_quarantine_' + crypto.randomUUID();
    localStorage.setItem(archiveKey, pending);
    if (localStorage.getItem(legacyKey) === pending) localStorage.removeItem(legacyKey);
  } catch {
    // Storage may be disabled or full. Leave the original recoverable.
    console.warn('[schedule] Could not archive retired offline edits.');
  }
})();
