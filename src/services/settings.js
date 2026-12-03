import Setting from '../models/Setting.js';
import { defaultSettings } from '../config/defaultSettings.js';

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
export function deepMerge(base, override) {
  if (!isObj(base) || !isObj(override)) return override === undefined ? base : override;
  const out = { ...base };
  for (const [k, v] of Object.entries(override)) out[k] = deepMerge(base[k], v);
  return out;
}

let cache = null;
export async function getSettings() {
  if (cache) return cache;
  const doc = await Setting.findOne({ key: 'site' }).lean();
  cache = deepMerge(defaultSettings, doc?.data || {});
  return cache;
}

export async function saveSettings(data) {
  const merged = deepMerge(defaultSettings, data);
  await Setting.findOneAndUpdate({ key: 'site' }, { data: merged }, { upsert: true });
  cache = merged;
  return merged;
}
