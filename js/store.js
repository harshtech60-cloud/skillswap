// localStorage persistence for the single SkillSwap state object.

import { buildSeed } from './seed.js';

const STORAGE_KEY = 'skillswap_v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.offers)) return parsed;
    }
  } catch (error) {
    console.warn('SkillSwap: could not read saved data, starting fresh.', error);
  }
  const fresh = buildSeed();
  saveState(fresh);
  return fresh;
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('SkillSwap: could not save data.', error);
  }
}

export function resetState() {
  const fresh = buildSeed();
  saveState(fresh);
  return fresh;
}
