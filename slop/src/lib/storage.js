import { STORAGE_KEY, SESSION_KEY, PREFS_KEY } from './constants.js'
import { uid, now } from './utils.js'

export const LEGACY_TEXT_FIXES = {
  'Ahoj! Jak to jde s projektem?': 'Ahoj! Jak to jde s projektem?',
  'Jde to dob?Te, za chvA-li po??lu ukA?zku.': 'Jde to dob\u0159e, za chv\u00edli po\u0161lu uk\u00e1zku.',
  'Super, dA-ky!': 'Super, d\u00edky!',
  'M????eme dnes ve??er projA-t novA? nA?vrh?': 'M\u016f\u017eeme dnes ve\u010der proj\u00edt nov\u00fd n\u00e1vrh?',
  'Jasn??, po 18:00 mi to vyhovuje.': 'Jasn\u011b, po 18:00 mi to vyhovuje.',
  'PosA-lA?m podklady do skupiny.': 'Pos\u00edl\u00e1m podklady do skupiny.',
  'Skv??lA?, dA-k.': 'Skv\u011bl\u00e9, d\u00edk.',
}

export function fixLegacyText(value) {
  if (typeof value !== 'string') return value
  return LEGACY_TEXT_FIXES[value] || value
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return { lang: 'cs', theme: 'light' }
    const p = JSON.parse(raw)
    return { lang: p.lang === 'en' ? 'en' : 'cs', theme: p.theme === 'dark' ? 'dark' : 'light' }
  } catch {
    return { lang: 'cs', theme: 'light' }
  }
}

export function savePrefs(p) { localStorage.setItem(PREFS_KEY, JSON.stringify(p)) }

export const seed = () => {
  const u1 = { id: uid(), email: 'anna@jsytm.cz', password: 'heslo123', name: 'Anna Nov\u00e1kov\u00e1', status: 'Online', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now() }
  const u2 = { id: uid(), email: 'jan@jsytm.cz', password: 'heslo123', name: 'Jan Svoboda', status: 'Pracuji', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now() }
  const u3 = { id: uid(), email: 'tereza@jsytm.cz', password: 'heslo123', name: 'Tereza Mal\u00e1', status: 'Na kafi', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now() }
  const admin = { id: uid(), email: 'admin@jsytm.cz', password: 'admin123', name: 'Admin JSYTM', status: 'Spr\u00e1vce', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'admin', createdAt: now() }
  const chat1 = { id: uid(), type: 'direct', name: '', members: [u1.id, u2.id], admins: [], permissions: { canSend: [u1.id, u2.id], canAdd: [u1.id, u2.id] }, createdBy: u1.id, createdAt: now() }
  const chat2 = { id: uid(), type: 'direct', name: '', members: [u1.id, u3.id], admins: [], permissions: { canSend: [u1.id, u3.id], canAdd: [u1.id, u3.id] }, createdBy: u1.id, createdAt: now() }
  const group = { id: uid(), type: 'group', name: 'T\u00fdmov\u00fd projekt', members: [u1.id, u2.id, u3.id], admins: [u1.id], permissions: { canSend: [u1.id, u2.id, u3.id], canAdd: [u1.id] }, createdBy: u1.id, createdAt: now() }
  const t1 = new Date(Date.now() - 1000 * 60 * 40).toISOString()
  const t2 = new Date(Date.now() - 1000 * 60 * 35).toISOString()
  const t3 = new Date(Date.now() - 1000 * 60 * 20).toISOString()
  const t4 = new Date(Date.now() - 1000 * 60 * 10).toISOString()
  return {
    users: [u1, u2, u3, admin],
    chats: [chat1, chat2, group],
    messages: [
      { id: uid(), chatId: chat1.id, from: u2.id, type: 'text', text: 'Ahoj! Jak to jde s projektem?', fileName: '', fileData: '', createdAt: t1, editedAt: null, deleted: false, deliveredTo: [u1.id], readBy: [u1.id] },
      { id: uid(), chatId: chat1.id, from: u1.id, type: 'text', text: 'Jde to dob\u0159e, za chv\u00edli po\u0161lu uk\u00e1zku.', fileName: '', fileData: '', createdAt: t2, editedAt: null, deleted: false, deliveredTo: [u2.id], readBy: [u2.id] },
      { id: uid(), chatId: chat2.id, from: u3.id, type: 'text', text: 'M\u016f\u017eeme dnes ve\u010der proj\u00edt nov\u00fd n\u00e1vrh?', fileName: '', fileData: '', createdAt: t3, editedAt: null, deleted: false, deliveredTo: [u1.id], readBy: [u1.id] },
      { id: uid(), chatId: group.id, from: u1.id, type: 'text', text: 'Pos\u00edl\u00e1m podklady do skupiny.', fileName: '', fileData: '', createdAt: t4, editedAt: null, deleted: false, deliveredTo: [u2.id, u3.id], readBy: [u2.id] },
    ],
    reports: [],
    callLog: [],
    activeCall: null,
  }
}

export function normalizeState(parsed) {
  if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.chats) || !Array.isArray(parsed.messages)) return seed()
  parsed.users = parsed.users.map(u => ({
    status: '', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now(),
    ...u,
    blocked: Array.isArray(u.blocked) ? u.blocked : [],
    mutedChats: Array.isArray(u.mutedChats) ? u.mutedChats : [],
  }))
  parsed.chats = parsed.chats.map(c => ({
    name: '', admins: [], permissions: { canSend: c.members || [], canAdd: c.admins || [] }, createdBy: (c.members || [])[0] || '', createdAt: now(),
    ...c,
    permissions: {
      canSend: Array.isArray(c.permissions?.canSend) ? c.permissions.canSend : (c.members || []),
      canAdd: Array.isArray(c.permissions?.canAdd) ? c.permissions.canAdd : (c.admins || []),
    }
  }))
  parsed.reports = (parsed.reports || []).filter(Boolean).map(r => ({ status: 'open', adminNote: '', reasons: [], ...r }))
  parsed.messages = (parsed.messages || []).filter(Boolean).map(m => ({ ...m, text: fixLegacyText(m.text), readBy: Array.isArray(m.readBy) ? m.readBy : [], deliveredTo: Array.isArray(m.deliveredTo) ? m.deliveredTo : [] }))
  parsed.callLog = Array.isArray(parsed.callLog) ? parsed.callLog : []
  parsed.activeCall = (parsed.activeCall && typeof parsed.activeCall === 'object' && parsed.activeCall.chatId) ? parsed.activeCall : null
  return parsed
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed()
    return normalizeState(JSON.parse(raw))
  } catch {
    return seed()
  }
}

export function saveState(state) { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }
export function loadSession() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || 'null') } catch { return null } }
export function saveSession(s) {
  if (s) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); localStorage.removeItem(SESSION_KEY) }
  else { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY) }
}
