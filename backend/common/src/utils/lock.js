const { getDb } = require('../database');

async function decrementSlotWithOptimisticLock(slotId) {
  const db = await getDb();

  const slot = db.prepare('SELECT id, remaining, version FROM slots WHERE id = ?').get(slotId);

  if (!slot) {
    throw new Error('号源不存在');
  }

  if (slot.remaining <= 0) {
    throw new Error('号源已满');
  }

  const result = db.prepare(
    'UPDATE slots SET remaining = remaining - 1, version = version + 1 WHERE id = ? AND version = ? AND remaining > 0'
  ).run(slotId, slot.version);

  if (result.changes === 0) {
    throw new Error('号源更新失败，请重试');
  }

  return db.prepare('SELECT * FROM slots WHERE id = ?').get(slotId);
}

async function incrementSlotWithOptimisticLock(slotId) {
  const db = await getDb();

  const slot = db.prepare('SELECT id, remaining, total, version FROM slots WHERE id = ?').get(slotId);

  if (!slot) {
    throw new Error('号源不存在');
  }

  if (slot.remaining >= slot.total) {
    return slot;
  }

  const result = db.prepare(
    'UPDATE slots SET remaining = remaining + 1, version = version + 1 WHERE id = ? AND version = ?'
  ).run(slotId, slot.version);

  if (result.changes === 0) {
    throw new Error('号源更新失败，请重试');
  }

  return db.prepare('SELECT * FROM slots WHERE id = ?').get(slotId);
}

module.exports = {
  decrementSlotWithOptimisticLock,
  incrementSlotWithOptimisticLock,
};
