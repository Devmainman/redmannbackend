import Setting from '../models/Setting.js';
import { defaultSettings } from '../config/defaultSettings.js';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
export function deepMerge(base, override) {
  if (!isObj(base) || !isObj(override)) return override === undefined ? base : override;
  const out = { ...base };
  for (const [k, v] of Object.entries(override)) out[k] = deepMerge(base[k], v);
  return out;
}

// Short-lived cache: on serverless several instances run at once, so a save on
// one instance must reach the others quickly.
const TTL_MS = 30 * 1000;
let cache = null;
let cachedAt = 0;

export async function getSettings() {
  if (cache && Date.now() - cachedAt < TTL_MS) return cache;
  const doc = await Setting.findOne({ key: 'site' }).lean();
  cache = deepMerge(defaultSettings, doc?.data || {});
  cachedAt = Date.now();
  return cache;
}

export async function saveSettings(data) {
  const merged = deepMerge(defaultSettings, data);
  await Setting.findOneAndUpdate({ key: 'site' }, { data: merged }, { upsert: true });
  cache = merged;
  cachedAt = Date.now();
  return merged;
}
