const TTL_MS = 30 * 60 * 1000;
const store = new Map();

setInterval(() => {
  const cutoff = Date.now() - TTL_MS;
  for (const [k, v] of store) if (v.createdAt < cutoff) store.delete(k);
}, 60 * 1000).unref();

function set(id, png) {
  store.set(id, { png, createdAt: Date.now() });
}

function get(id) {
  return store.get(id);
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

module.exports = { set, get, newId };
