// Tiny local DB layer (localStorage-backed). Keeps app state in one place
// and gives us a simple async API that can be swapped for a real backend later.
import { DB_KEY } from './constants.js'
import { loadState, saveState, loadSession, saveSession, loadPrefs, savePrefs } from './storage.js'

function readRaw() {
  try {
    const raw = localStorage.getItem(DB_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeRaw(db) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

export const db = {
  async getState() {
    // Prefer the DB envelope; fall back to legacy state key.
    const raw = readRaw()
    if (raw && raw.state) return raw.state
    return loadState()
  },
  async setState(state) {
    const raw = readRaw() || {}
    raw.state = state
    raw.updatedAt = new Date().toISOString()
    writeRaw(raw)
    // Keep legacy key in sync for compatibility with older builds.
    saveState(state)
    return state
  },
  async getSession() { return loadSession() },
  async setSession(session) { saveSession(session); return session },
  async getPrefs() { return loadPrefs() },
  async setPrefs(prefs) { savePrefs(prefs); return prefs },
}
