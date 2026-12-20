import React, { useEffect, useMemo, useRef, useState } from 'react'
import { encryptText, decryptText } from './crypto.js'

const STORAGE_KEY = 'jsytm_state_v1'
const SESSION_KEY = 'jsytm_session_v1'
const PREFS_KEY = 'jsytm_prefs_v1'

const I18N = {
  cs: {
    appName: 'Just Say You Text Me',
    tagline: 'Jednoduch? a bezpe?n? chatov?n?.',
    login: 'P?ihl??en?', register: 'Registrace', email: 'E-mail', password: 'Heslo', name: 'Jm?no',
    loginBtn: 'P?ihl?sit se', registerBtn: 'Vytvo?it ??et', logout: 'Odhl?sit se',
    demoAccounts: 'Demo ??ty: anna@jsytm.cz / heslo123, jan@jsytm.cz / heslo123, admin@jsytm.cz / admin123',
    namePlaceholder: 'Va?e jm?no', emailPlaceholder: 'vas@email.cz', passPlaceholder: 'Heslo', passHint: 'Alespo? 6 znak?',
    fillAll: 'Vypl?te jm?no, e-mail i heslo.', badEmail: 'Zadejte platnou e-mailovou adresu.', shortPass: 'Heslo mus? m?t alespo? 6 znak?.',
    emailExists: '??et s t?mto e-mailem u? existuje.', badCreds: 'Nespr?vn? e-mail nebo heslo.',
    accountCreated: '??et byl vytvo?en. V?tejte v JSYTM.', loggedOut: 'Byli jste odhl??eni.',
    twofaTitle: 'Dvouf?zov? ov??en?', twofaDemo: 'Demo k?d (simulace 2FA):', twofaPlaceholder: 'Zadejte 6m?stn? k?d',
    twofaConfirm: 'Ov??it a p?ihl?sit', twofaBad: 'Nespr?vn? ov??ovac? k?d.', twofaNotice: 'Dvouf?zov? ov??en?: pou?ijte demo k?d zobrazen? n??e.',
    e2e: 'End-to-end ?ifrov?n?', localOnly: 'Data jen lok?ln?',
    newChat: 'Nov? chat', settings: 'Nastaven?', searchChats: 'Hledat chaty...', noChats: '??dn? chaty. Za?n?te nov? rozhovor.',
    newGroup: 'Nov? skupina', welcome: 'V?tejte v JSYTM',
    welcomeText: 'Vyberte chat vlevo nebo za?n?te nov? rozhovor.',
    startChat: 'Za??t chat', members: '?len?', directChat: 'P??m? chat',
    call: 'Hovor', videoCall: 'Videohovor / sd?len?', mute: 'Ztlumit notifikace', unmute: 'Zapnout notifikace', groupInfo: 'Info o skupin?', options: 'Mo?nosti',
    e2eBanner: 'Zpr?vy jsou chr?n?ny end-to-end ?ifrov?n?m. Data z?st?vaj? pouze lok?ln?.',
    noMessages: 'Zat?m zde nejsou ??dn? zpr?vy.', writeMsg: 'Napi?te zpr?vu...', cantWrite: 'Do tohoto chatu nelze ps?t',
    editMsg: 'Upravujete zpr?vu', cancel: 'Zru?it', send: 'Odeslat', sendImageVideo: 'Poslat obr?zek/video/soubor', sendVoice: 'Poslat hlasovou zpr?vu (demo)',
    voicePrompt: 'Demo hlasov? zpr?vy: napi?te kr?tk? vzkaz (v re?ln? aplikaci by se nahr?val zvuk).',
    messageDeleted: 'Zpr?va byla smaz?na.', edited: 'upraveno', delivered: 'Doru?eno', read: 'P?e?teno', sent: 'Odesl?no',
    you: 'vy', admin: 'admin',
    reportUser: 'Nahl?sit u?ivatele', block: 'Zablokovat', unblock: 'Odblokovat', viewProfile: 'Zobrazit profil', sendMessage: 'Napsat zpr?vu',
    reportTitle: 'Nahl?sit u?ivatele', reportPick: 'Nahl?sit u?ivatele', reportPick2: 'Vyberte d?vod(y) nahl??en?:',
    reportOther: 'Popi?te d?vod nahl??en?...', reportDone: 'Hotovo', reportThanks: 'D?kujeme za nahl??en?. Administr?tor ho zpracuje.',
    reasons: ['Spam', 'Obt??ov?n?', 'Nevhodn? obsah', 'Fale?n? ??et', 'Jin?'],
    profile: 'M?j profil', profileSaved: 'Profil byl ulo?en.', uploadPhoto: 'Nahr?t fotku', remove: 'Odebrat', displayName: 'Zobrazovan? jm?no', status: 'Status', statusPlaceholder: 'Napi?te sv?j status...', save: 'Ulo?it',
    settingsTitle: 'Nastaven?', notifications: 'Notifikace', notificationsDesc: 'Vypnout nebo zapnout v?echna upozorn?n?.',
    twofa: 'Dvouf?zov? ov??en? (2FA)', twofaDesc: 'P?i p?ihl??en? bude vy?adov?n ov??ovac? k?d (demo).',
    twofaOn: 'Dvouf?zov? ov??en? zapnuto.', twofaOff: 'Dvouf?zov? ov??en? vypnuto.',
    security: 'Bezpe?nost', securityDesc: 'End-to-end ?ifrov?n? je zapnut?. Zpr?vy jsou ukl?d?ny pouze lok?ln? na va?em za??zen?.',
    active: 'Aktivn?', blockedUsers: 'Zablokovan? u?ivatel?', noBlocked: 'Nem?te zablokovan? u?ivatele.',
    reportsOverview: 'Nahl??en?', noReports: '??dn? nahl??en?.',
    about: 'O aplikaci', aboutText: 'Just Say You Text Me ? chatovac? aplikace. Zpr?vy jsou ?ifrovan? a ukl?dan? lok?ln?.',
    darkMode: 'Tmav? re?im', darkModeDesc: 'P?epnout vzhled aplikace na tmav?.',
    language: 'Jazyk', languageDesc: 'P?epnout jazyk rozhran? (CZ / EN).',
    createGroupTitle: 'Nov? skupina', groupName: 'N?zev skupiny', groupNamePh: 'Nap?. T?mov? projekt', pickMembers: 'Vyberte ?leny skupiny:', createGroupBtn: 'Vytvo?it skupinu',
    groupCreated: 'Skupina byla vytvo?ena.', pickOne: 'Vyberte alespo? jednoho dal??ho ?lena.',
    groupInfoTitle: 'Informace o skupin?', createdBy: 'vytvo?il(a)', membersPerms: '?lenov? a opr?vn?n?',
    canWrite: 'm??e ps?t', canAdd: 'm??e p?id?vat', addMember: 'P?idat ?lena...', add: 'P?idat', leaveGroup: 'Opustit skupinu', close: 'Zav??t',
    userProfile: 'Profil u?ivatele', noStatus: 'Bez statusu', editProfile: 'Upravit profil',
    chatWith: 'Napsat', searchUsers: 'Hledat podle jm?na nebo e-mailu...', nobodyFound: 'Nikdo nenalezen.',
    blockedLabel: 'blokov?n', youLabel: '(vy)',
    voiceMsg: 'Hlasov? zpr?va (demo): ', imageLabel: 'Obr?zek', videoLabel: 'Video', fileLabel: 'Soubor',
    encryptedMsg: '[?ifrovan? zpr?va]', encryptedPlaceholder: '[?ifrovan? zpr?va]',
    msgEdited: 'Zpr?va byla upravena.', msgDeleted: 'Zpr?va byla smaz?na.',
    notifOff: 'V?echny notifikace byly vypnuty.', notifOn: 'Notifikace byly zapnuty.',
    chatMuted: 'Notifikace z chatu byly ztlumeny.', chatUnmuted: 'Notifikace z chatu byly zapnuty.',
    blockedMsg: 'U?ivatel byl zablokov?n.', unblockedMsg: 'U?ivatel byl odblokov?n.',
    cannotSend: 'V tomto chatu nem??ete odes?lat zpr?vy.',
    newMsg: 'Nov? zpr?va',
    adminPanel: 'Administrace', adminPanelDesc: 'Spr?va nahl??en? a u?ivatel? (pouze admin).', openAdmin: 'Otev??t administraci',
    adminReports: 'Nahl??en?', adminUsers: 'U?ivatel?', adminNoReports: '??dn? nahl??en?.', adminNoUsers: '??dn? u?ivatel?.',
    reportStatus: 'Stav', reportOpen: 'Otev?en?', reportResolved: 'Vy?e?en?', markResolved: 'Vy?e?it', markOpen: 'Znovu otev??t',
    reporter: 'Nahl?sil', reported: 'Nahl??en?', reason: 'D?vod', time: '?as', actions: 'Akce',
    deleteUser: 'Smazat', confirmDeleteUser: 'Opravdu smazat tohoto u?ivatele? T?m se odstran? i jeho ?lenstv? v chatech.',
    userDeleted: 'U?ivatel byl smaz?n.', cannotDeleteSelf: 'Nem??ete smazat vlastn? ??et.', cannotDeleteAdmin: 'Nelze smazat admin ??et.',
    role: 'Role', roleAdmin: 'Administr?tor', roleUser: 'U?ivatel',
    adminBadge: 'Admin', youAreAdmin: 'P?ihl??en jako administr?tor.',
    searchUserPh: 'Hledat podle jm?na nebo e-mailu...',
    startChatAction: 'Napsat', selectAction: 'Vybrat',
    removedFromGroup: 'byl(a) odebr?n(a) ze skupiny.', addedToGroup: 'byl(a) p?id?n(a) do skupiny.', leftGroup: 'opustil(a) skupinu.', createdGroup: 'vytvo?il(a) skupinu.',
    footerE2E: 'End-to-end ?ifrov?n?', footerLocal: 'Data jen lok?ln?',
    callActive: 'prob?h?', callDemoVoice: 'Hlasov? hovor (demo rozhran?).', callDemoVideo: 'Videohovor (demo). M??ete spustit sd?len? obrazovky.',
    shareScreen: 'Sd?let obrazovku', stopShare: 'Zastavit sd?len?', endCall: 'Ukon?it', callNote: 'Prototyp rozhran? hovoru/streamu v r?mci aplikace.',
    videoCallTitle: 'Videohovor', voiceCallTitle: 'Hovor',
    noAccess: 'Nem?te opr?vn?n? k t?to akci.', reportNotFound: 'Nahl??en? nenalezeno.',
    adminAccountNote: 'Admin ??et: admin@jsytm.cz / admin123',
    screenShareDenied: 'Sd?len? obrazovky nebylo spu?t?no (vy?aduje povolen? v prohl??e?i).',
    findUser: 'Vyhledejte u?ivatele a za?n?te konverzaci.',
    verificationCode: 'Ov??ovac? k?d',
    setStatus: 'Nastavte si status',
    encryptedNotice: '[?ifrovan? zpr?va]',
  },
  en: {
    appName: 'Just Say You Text Me',
    tagline: 'Simple, secure messaging.',
    login: 'Log in', register: 'Sign up', email: 'Email', password: 'Password', name: 'Name',
    loginBtn: 'Log in', registerBtn: 'Create account', logout: 'Log out',
    demoAccounts: 'Demo accounts: anna@jsytm.cz / heslo123, jan@jsytm.cz / heslo123, admin@jsytm.cz / admin123',
    namePlaceholder: 'Your name', emailPlaceholder: 'you@email.com', passPlaceholder: 'Password', passHint: 'At least 6 characters',
    fillAll: 'Please fill in name, email and password.', badEmail: 'Enter a valid email address.', shortPass: 'Password must be at least 6 characters.',
    emailExists: 'An account with this email already exists.', badCreds: 'Incorrect email or password.',
    accountCreated: 'Account created. Welcome to JSYTM.', loggedOut: 'You have been logged out.',
    twofaTitle: 'Two-factor verification', twofaDemo: 'Demo code (2FA simulation):', twofaPlaceholder: 'Enter 6-digit code',
    twofaConfirm: 'Verify and log in', twofaBad: 'Incorrect verification code.', twofaNotice: 'Two-factor verification: use the demo code shown below.',
    e2e: 'End-to-end encryption', localOnly: 'Data stays local',
    newChat: 'New chat', settings: 'Settings', searchChats: 'Search chats...', noChats: 'No chats yet. Start a new conversation.',
    newGroup: 'New group', welcome: 'Welcome to JSYTM',
    welcomeText: 'Pick a chat on the left or start a new conversation.',
    startChat: 'Start chat', members: 'members', directChat: 'Direct chat',
    call: 'Call', videoCall: 'Video call / screen share', mute: 'Mute notifications', unmute: 'Unmute notifications', groupInfo: 'Group info', options: 'Options',
    e2eBanner: 'Messages are protected with end-to-end encryption. Data is stored locally only.',
    noMessages: 'No messages yet.', writeMsg: 'Write a message...', cantWrite: 'You cannot send messages in this chat',
    editMsg: 'Editing message', cancel: 'Cancel', send: 'Send', sendImageVideo: 'Send image/video/file', sendVoice: 'Send voice message (demo)',
    voicePrompt: 'Demo voice message: type a short note (a real app would record audio).',
    messageDeleted: 'Message was deleted.', edited: 'edited', delivered: 'Delivered', read: 'Read', sent: 'Sent',
    you: 'you', admin: 'admin',
    reportUser: 'Report user', block: 'Block', unblock: 'Unblock', viewProfile: 'View profile', sendMessage: 'Message',
    reportTitle: 'Report user', reportPick: 'Report user', reportPick2: 'Select reason(s) for the report:',
    reportOther: 'Describe the reason...', reportDone: 'Done', reportThanks: 'Thank you for the report. An admin will review it.',
    reasons: ['Spam', 'Harassment', 'Inappropriate content', 'Fake account', 'Other'],
    profile: 'My profile', profileSaved: 'Profile saved.', uploadPhoto: 'Upload photo', remove: 'Remove', displayName: 'Display name', status: 'Status', statusPlaceholder: 'Write your status...', save: 'Save',
    settingsTitle: 'Settings', notifications: 'Notifications', notificationsDesc: 'Turn all notifications on or off.',
    twofa: 'Two-factor verification (2FA)', twofaDesc: 'Require a verification code when logging in (demo).',
    twofaOn: 'Two-factor verification enabled.', twofaOff: 'Two-factor verification disabled.',
    security: 'Security', securityDesc: 'End-to-end encryption is enabled. Messages are stored only locally on your device.',
    active: 'Active', blockedUsers: 'Blocked users', noBlocked: 'You have no blocked users.',
    reportsOverview: 'Reports', noReports: 'No reports.',
    about: 'About', aboutText: 'Just Say You Text Me ? a chat application. Messages are encrypted and stored locally.',
    darkMode: 'Tmav? re?im', darkModeDesc: 'Switch the app appearance to dark.',
    language: 'Language', languageDesc: 'Switch interface language (CZ / EN).',
    createGroupTitle: 'New group', groupName: 'Group name', groupNamePh: 'e.g. Project team', pickMembers: 'Select group members:', createGroupBtn: 'Create group',
    groupCreated: 'Group created.', pickOne: 'Select at least one more member.',
    groupInfoTitle: 'Group info', createdBy: 'created by', membersPerms: 'Members & permissions',
    canWrite: 'can write', canAdd: 'can add members', addMember: 'Add member...', add: 'Add', leaveGroup: 'Leave group', close: 'Close',
    userProfile: 'User profile', noStatus: 'No status', editProfile: 'Edit profile',
    chatWith: 'Message', searchUsers: 'Search by name or email...', nobodyFound: 'No one found.',
    blockedLabel: 'blocked', youLabel: '(you)',
    voiceMsg: 'Voice message (demo): ', imageLabel: 'Image', videoLabel: 'Video', fileLabel: 'File',
    encryptedMsg: '[Encrypted message]', encryptedPlaceholder: '[Encrypted message]',
    msgEdited: 'Message was edited.', msgDeleted: 'Message was deleted.',
    notifOff: 'All notifications turned off.', notifOn: 'Notifications turned on.',
    chatMuted: 'Chat notifications muted.', chatUnmuted: 'Chat notifications unmuted.',
    blockedMsg: 'User blocked.', unblockedMsg: 'User unblocked.',
    cannotSend: 'You cannot send messages in this chat.',
    newMsg: 'New message',
    adminPanel: 'Administration', adminPanelDesc: 'Manage reports and users (admin only).', openAdmin: 'Open admin panel',
    adminReports: 'Reports', adminUsers: 'Users', adminNoReports: 'No reports.', adminNoUsers: 'No users.',
    reportStatus: 'Status', reportOpen: 'Open', reportResolved: 'Resolved', markResolved: 'Resolve', markOpen: 'Reopen',
    reporter: 'Reporter', reported: 'Reported', reason: 'Reason', time: 'Time', actions: 'Actions',
    deleteUser: 'Delete', confirmDeleteUser: 'Really delete this user? Their group memberships will also be removed.',
    userDeleted: 'User deleted.', cannotDeleteSelf: 'You cannot delete your own account.', cannotDeleteAdmin: 'Cannot delete an admin account.',
    role: 'Role', roleAdmin: 'Administrator', roleUser: 'User',
    adminBadge: 'Admin', youAreAdmin: 'Signed in as administrator.',
    searchUserPh: 'Search by name or email...',
    startChatAction: 'Message', selectAction: 'Select',
    removedFromGroup: 'was removed from the group.', addedToGroup: 'was added to the group.', leftGroup: 'left the group.', createdGroup: 'created the group.',
    footerE2E: 'End-to-end encryption', footerLocal: 'Data stays local',
    callActive: 'in progress', callDemoVoice: 'Voice call (demo UI).', callDemoVideo: 'Video call (demo). You can start screen sharing.',
    shareScreen: 'Share screen', stopShare: 'Stop sharing', endCall: 'End call', callNote: 'Prototype call/stream UI.',
    videoCallTitle: 'Video call', voiceCallTitle: 'Call',
    noAccess: 'You do not have permission for this action.', reportNotFound: 'Report not found.',
    adminAccountNote: 'Admin account: admin@jsytm.cz / admin123',
    screenShareDenied: 'Screen sharing was not started (browser permission required).',
    findUser: 'Find a user and start a conversation.',
    verificationCode: 'Verification code',
    setStatus: 'Set your status',
    encryptedNotice: '[Encrypted message]',
  }
}

function loadPrefs() {
  try { return { lang: 'cs', theme: 'light', ...(JSON.parse(localStorage.getItem(PREFS_KEY)) || {}) } } catch { return { lang: 'cs', theme: 'light' } }
}
function savePrefs(p) { localStorage.setItem(PREFS_KEY, JSON.stringify(p)) }

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
const now = () => new Date().toISOString()
const fmtTime = (iso) => {
  const d = new Date(iso)
  return d.toLocaleString('cs-CZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}
const fmtClock = (iso) => new Date(iso).toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
const fmtDateTime = (iso) => {
  const d = new Date(iso)
  const nowD = new Date()
  const sameDay = d.toDateString() === nowD.toDateString()
  const time = d.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit' })
  if (sameDay) return time
  const date = d.toLocaleDateString('cs-CZ', { day: '2-digit', month: '2-digit', year: 'numeric' })
  return `${date} ${time}`
}
const avatarColor = (name) => {
  const colors = ['#4f8cff', '#2fbf8f', '#f28b4b', '#c06bdb', '#e05f7a', '#4fb6c9', '#8a9a4f']
  let h = 0
  for (let i = 0; i < (name || '').length; i++) h = name.charCodeAt(i) + ((h << 5) - h)
  return colors[Math.abs(h) % colors.length]
}
const initials = (name) => (name || '?').split(' ').filter(Boolean).slice(0,2).map(p => p[0].toUpperCase()).join('') || '?'

const seed = () => {
  const u1 = { id: uid(), email: 'anna@jsytm.cz', password: 'heslo123', name: 'Anna Novakova', status: 'Online', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now() }
  const u2 = { id: uid(), email: 'jan@jsytm.cz', password: 'heslo123', name: 'Jan Svoboda', status: 'Pracuji', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now() }
  const u3 = { id: uid(), email: 'tereza@jsytm.cz', password: 'heslo123', name: 'Tereza Mala', status: 'Na kafi', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now() }
  const admin = { id: uid(), email: 'admin@jsytm.cz', password: 'admin123', name: 'Admin JSYTM', status: 'System admin', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'admin', createdAt: now() }
  const chat1 = { id: uid(), type: 'direct', name: '', members: [u1.id, u2.id], admins: [], permissions: { canSend: [u1.id, u2.id], canAdd: [u1.id, u2.id] }, createdBy: u1.id, createdAt: now() }
  const chat2 = { id: uid(), type: 'group', name: 'Tymovy projekt', members: [u1.id, u2.id, u3.id], admins: [u1.id], permissions: { canSend: [u1.id, u2.id, u3.id], canAdd: [u1.id] }, createdBy: u1.id, createdAt: now() }
  const t1 = new Date(Date.now() - 1000*60*30).toISOString()
  const t2 = new Date(Date.now() - 1000*60*25).toISOString()
  const t3 = new Date(Date.now() - 1000*60*10).toISOString()
  const t4 = new Date(Date.now() - 1000*60*5).toISOString()
  return {
    users: [u1, u2, u3, admin],
    chats: [chat1, chat2],
    messages: [
      { id: uid(), chatId: chat1.id, from: u2.id, type: 'text', text: 'Ahoj! Jak to jde s projektem?', fileName:'', fileData:'', createdAt: t1, editedAt: null, deleted: false, deliveredTo: [u1.id], readBy: [u1.id] },
      { id: uid(), chatId: chat1.id, from: u1.id, type: 'text', text: 'Jde to dobre, za chvilku poslu ukazku.', fileName:'', fileData:'', createdAt: t2, editedAt: null, deleted: false, deliveredTo: [u2.id], readBy: [u2.id] },
      { id: uid(), chatId: chat2.id, from: u3.id, type: 'text', text: 'Muzeme dnes vecer zavolat?', fileName:'', fileData:'', createdAt: t3, editedAt: null, deleted: false, deliveredTo: [u1.id,u2.id], readBy: [u1.id] },
      { id: uid(), chatId: chat2.id, from: u1.id, type: 'text', text: 'Jasne, dejte vedet kdy.', fileName:'', fileData:'', createdAt: t4, editedAt: null, deleted: false, deliveredTo: [u2.id,u3.id], readBy: [] },
    ],
    reports: [],
    callLog: [],
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed()
    const parsed = JSON.parse(raw)
    if (!parsed.users || !parsed.chats) return seed()
    parsed.users = (parsed.users || []).map(u => ({ role: 'user', blocked: [], mutedChats: [], notificationsOff: false, twoFactor: false, status: '', avatar: '', ...u }))
    if (!parsed.users.some(u => u.role === 'admin')) {
      parsed.users.push({ id: uid(), email: 'admin@jsytm.cz', password: 'admin123', name: 'Admin JSYTM', status: 'System admin', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'admin', createdAt: now() })
    }
    parsed.chats = (parsed.chats || []).map(c => ({
      ...c,
      admins: c.admins || [],
      permissions: {
        canSend: (c.permissions && c.permissions.canSend) || c.members || [],
        canAdd: (c.permissions && c.permissions.canAdd) || (c.admins && c.admins.length ? c.admins : (c.createdBy ? [c.createdBy] : [])),
      }
    }))
    parsed.reports = (parsed.reports || []).map(r => ({ status: 'open', adminNote: '', ...r }))
    parsed.messages = parsed.messages || []
    parsed.callLog = parsed.callLog || []
    return parsed
  } catch { return seed() }
}

function saveState(state) { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }
function loadSession() { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY)) } catch { return null } }
function saveSession(s) { if (s) { sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)); localStorage.removeItem(SESSION_KEY); } else { sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); } }

function Icon({ name }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }
  const icons = {
    send: <svg {...common}><path d="M22 2 11 13"/><path d="M22 2 15 22 11 13 2 9z"/></svg>,
    phone: <svg {...common}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12.81 19.79 19.79 0 0 1 1.11 4.14 2 2 0 0 1 3.09 2h3a2 2 0 0 1 2 1.72c.13 1 .37 1.98.72 2.92a2 2 0 0 1-.45 2.11L7.09 10a16 16 0 0 0 6.91 6.91l1.27-1.27a2 2 0 0 1 2.11-.45c.94.35 1.92.59 2.92.72A2 2 0 0 1 22 16.92z"/></svg>,
    video: <svg {...common}><path d="m22 8-6 4 6 4V8Z"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg>,
    search: <svg {...common}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>,
    plus: <svg {...common}><path d="M12 5v14M5 12h14"/></svg>,
    logout: <svg {...common}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
    settings: <svg {...common}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1 1 0 0 0 .2 1.8l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1 1 0 0 0-1.8.2 1 1 0 0 0-.2.6V21a2 2 0 0 1-4 0v-.1a1 1 0 0 0-1.8-.2 1 1 0 0 0-1.8-.2l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1 1 0 0 0-.2-1.8 1 1 0 0 0-.6-.2H3a2 2 0 0 1 0-4h.1a1 1 0 0 0 .2-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1 1 0 0 0 1.8-.2 1 1 0 0 0 .2-.6V3a2 2 0 0 1 4 0v.1a1 1 0 0 0 1.8.2 1 1 0 0 0 1.8.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1 1 0 0 0 .2 1.8c.2.1.4.2.6.2H21a2 2 0 0 1 0 4h-.1a1 1 0 0 0-.6.2z"/></svg>,
    users: <svg {...common}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    image: <svg {...common}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>,
    mic: <svg {...common}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>,
    shield: <svg {...common}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
    bell: <svg {...common}><path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 7H3s3 0 3-7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>,
    more: <svg {...common}><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>,
    check: <svg {...common}><path d="M20 6 9 17l-5-5"/></svg>,
    double: <svg {...common}><path d="M18 6 7 17l-5-5"/><path d="m22 6-11 11-4-4"/></svg>,
    edit: <svg {...common}><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>,
    trash: <svg {...common}><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>,
    close: <svg {...common}><path d="M18 6 6 18M6 6l12 12"/></svg>,
    lock: <svg {...common}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
    user: <svg {...common}><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    moon: <svg {...common}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
    sun: <svg {...common}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>,
  }
  return icons[name] || null
}

function Avatar({ name, src, size = 40, status }) {
  return (
    <div className="avatar" style={{ width: size, height: size, background: src ? 'transparent' : avatarColor(name || '?'), fontSize: size * 0.36 }}>
      {src ? <img src={src} alt={name} /> : <span>{initials(name || '?')}</span>}
      {status && <span className={`presence ${status}`}></span>}
    </div>
  )
}

function Modal({ title, onClose, children, wide }) {
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className={`modal ${wide ? 'wide' : ''}`} onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn ghost" onClick={onClose}><Icon name="close"/></button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

export default function App() {
  const [state, setState] = useState(loadState)
  const [session, setSession] = useState(loadSession)
  const [prefs, setPrefs] = useState(loadPrefs)
  const lang = prefs.lang || 'cs'
  const theme = prefs.theme || 'light'
  const t = (k) => (I18N[lang] && I18N[lang][k] !== undefined) ? I18N[lang][k] : (I18N.cs[k] ?? k)

  const [authMode, setAuthMode] = useState('login')
  const [auth, setAuth] = useState({ name: '', email: '', password: '', code: '' })
  const [authError, setAuthError] = useState('')
  const [pending2fa, setPending2fa] = useState(null)

  const [selectedChatId, setSelectedChatId] = useState(null)
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [showNewChat, setShowNewChat] = useState(false)
  const [showNewGroup, setShowNewGroup] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)
  const [showReport, setShowReport] = useState(null)
  const [showGroupInfo, setShowGroupInfo] = useState(false)
  const [call, setCall] = useState(null)
  const [toast, setToast] = useState('')
  const [notif, setNotif] = useState(null)
  const [menuMsg, setMenuMsg] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [userMenu, setUserMenu] = useState(null)
  const [viewProfileId, setViewProfileId] = useState(null)
  const fileRef = useRef(null)
  const mediaRef = useRef(null)
  const msgEndRef = useRef(null)
  const [streaming, setStreaming] = useState(false)
  const [stream, setStream] = useState(null)

  useEffect(() => { saveState(state) }, [state])
  useEffect(() => { saveSession(session) }, [session])
  useEffect(() => { savePrefs(prefs) }, [prefs])
  useEffect(() => { document.documentElement.setAttribute('data-theme', theme) }, [theme])
  useEffect(() => { document.documentElement.lang = lang }, [lang])

  const currentUser = useMemo(() => state.users.find(u => u.id === session?.userId) || null, [state.users, session])
  const usersById = useMemo(() => Object.fromEntries(state.users.map(u => [u.id, u])), [state.users])

  function isBlockedBetween(s, a, b) {
    const ua = s.users.find(u => u.id === a)
    const ub = s.users.find(u => u.id === b)
    return !!(ua?.blocked?.includes(b) || ub?.blocked?.includes(a))
  }

  function chatTitle(chat) {
    if (!chat) return ''
    if (chat.type === 'group') return chat.name || t('newGroup')
    const other = chat.members.find(id => id !== currentUser?.id)
    return usersById[other]?.name || (lang === 'en' ? 'User' : 'Uživatel')
  }
  function chatAvatar(chat) {
    if (!chat) return { name: '?', src: '' }
    if (chat.type === 'group') return { name: chat.name || 'G', src: '' }
    const other = usersById[chat.members.find(id => id !== currentUser?.id)]
    return { name: other?.name || '?', src: other?.avatar || '' }
  }
  function lastMessage(chatId) {
    const msgs = state.messages.filter(m => m.chatId === chatId)
    return msgs[msgs.length - 1]
  }
  function unreadCount(chatId) {
    if (!currentUser) return 0
    return state.messages.filter(m => m.chatId === chatId && m.from !== currentUser.id && !(m.readBy || []).includes(currentUser.id) && !m.deleted).length
  }

  // Mark delivered/read for active chat
  useEffect(() => {
    if (!currentUser || !selectedChatId) return
    setState(s => {
      let changed = false
      const messages = s.messages.map(m => {
        if (m.chatId !== selectedChatId) return m
        const chat = s.chats.find(c => c.id === m.chatId)
        if (!chat || !chat.members.includes(currentUser.id)) return m
        if (m.from === currentUser.id) return m
        const deliveredTo = (m.deliveredTo || []).includes(currentUser.id) ? m.deliveredTo : [...(m.deliveredTo || []), currentUser.id]
        const readBy = (m.readBy || []).includes(currentUser.id) ? m.readBy : [...(m.readBy || []), currentUser.id]
        if (deliveredTo !== m.deliveredTo || readBy !== m.readBy) { changed = true; return { ...m, deliveredTo, readBy } }
        return m
      })
      return changed ? { ...s, messages } : s
    })
  }, [selectedChatId, currentUser?.id, state.messages.length])

  useEffect(() => { msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [selectedChatId, state.messages.length])
  useEffect(() => { if (!toast) return; const tm = setTimeout(() => setToast(''), 2600); return () => clearTimeout(tm) }, [toast])
  useEffect(() => { if (!notif) return; const tm = setTimeout(() => setNotif(null), 3200); return () => clearTimeout(tm) }, [notif])

  // Cross-tab sync / incoming notifications
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const next = JSON.parse(e.newValue)
          setState(prev => {
            if (currentUser) {
              const prevIds = new Set(prev.messages.map(m => m.id))
              const incoming = next.messages.find(m => !prevIds.has(m.id) && m.from !== currentUser.id && next.chats.find(c => c.id === m.chatId)?.members.includes(currentUser.id))
              if (incoming) {
                const sender = next.users.find(u => u.id === incoming.from)
                const muted = (currentUser.mutedChats || []).includes(incoming.chatId)
                if (!currentUser.notificationsOff && !muted && !isBlockedBetween(next, currentUser.id, incoming.from)) {
                  const body = incoming.type === 'text'
                    ? ((typeof incoming.text === 'string' && incoming.text.startsWith('e2e:')) ? t('encryptedMsg') : (incoming.text || t('newMsg')))
                    : (lang === 'en' ? `Sent ${labelForType(incoming.type)}` : `Poslal(a) ${labelForType(incoming.type)}`)
                  setNotif({ title: sender?.name || t('newMsg'), body, chatId: incoming.chatId })
                }
                next.messages = next.messages.map(m => (m.id === incoming.id && !(m.deliveredTo || []).includes(currentUser.id)) ? { ...m, deliveredTo: [...(m.deliveredTo || []), currentUser.id] } : m)
                saveState(next)
              }
            }
            return next
          })
        } catch {}
      }
      // session is per-tab (sessionStorage) to support multi-user testing
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [currentUser?.id, lang])

  const visibleChats = useMemo(() => {
    if (!currentUser) return []
    return state.chats
      .filter(c => (c.members || []).includes(currentUser.id))
      .filter(c => {
        if (c.type === 'direct') {
          const other = c.members.find(id => id !== currentUser.id)
          if ((currentUser.blocked || []).includes(other)) return false
          // also hide if other user was deleted
          if (other && !usersById[other]) return false
        }
        if (!query.trim()) return true
        const q = query.toLowerCase()
        const title = chatTitle(c).toLowerCase()
        const memberNames = (c.members || []).map(id => usersById[id]?.name || '').join(' ').toLowerCase()
        return `${title} ${memberNames}`.includes(q)
      })
      .sort((a,b) => {
        const la = lastMessage(a.id)?.createdAt || a.createdAt
        const lb = lastMessage(b.id)?.createdAt || b.createdAt
        return new Date(lb) - new Date(la)
      })
  }, [state.chats, state.messages, currentUser, query, usersById, lang])

  const selectedChat = state.chats.find(c => c.id === selectedChatId) || null
  useEffect(() => {
    if (!selectedChatId && visibleChats[0]) setSelectedChatId(visibleChats[0].id)
    if (selectedChatId && !visibleChats.find(c => c.id === selectedChatId)) setSelectedChatId(visibleChats[0]?.id || null)
  }, [visibleChats, selectedChatId])
  const activeChat = selectedChat && visibleChats.find(c => c.id === selectedChat.id) ? selectedChat : (visibleChats[0] || null)
  const activeMessages = useMemo(() => state.messages.filter(m => m.chatId === activeChat?.id), [state.messages, activeChat?.id])

  function notify(text) { setToast(text) }
  function labelForType(type) {
    const map = { image: t('imageLabel').toLowerCase(), video: t('videoLabel').toLowerCase(), voice: lang === 'en' ? 'voice message' : 'hlasovou zprávu', file: t('fileLabel').toLowerCase() }
    return map[type] || (lang === 'en' ? 'message' : 'zprávu')
  }

  function doRegister(e) {
    e.preventDefault()
    setAuthError('')
    const name = auth.name.trim()
    const email = auth.email.trim().toLowerCase()
    const password = auth.password
    if (!name || !email || !password) return setAuthError(t('fillAll'))
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setAuthError(t('badEmail'))
    if (password.length < 6) return setAuthError(t('shortPass'))
    if (state.users.some(u => u.email.toLowerCase() === email)) return setAuthError(t('emailExists'))
    const user = { id: uid(), email, password, name, status: '', avatar: '', twoFactor: false, blocked: [], mutedChats: [], notificationsOff: false, role: 'user', createdAt: now() }
    setState(s => ({ ...s, users: [...s.users, user] }))
    setSession({ userId: user.id })
    setAuth({ name:'', email:'', password:'', code:'' })
    notify(t('accountCreated'))
  }

  function doLogin(e) {
    e.preventDefault()
    setAuthError('')
    const email = auth.email.trim().toLowerCase()
    const user = state.users.find(u => u.email.toLowerCase() === email && u.password === auth.password)
    if (!user) return setAuthError(t('badCreds'))
    if (user.twoFactor) {
      setPending2fa({ userId: user.id, code: String(Math.floor(100000 + Math.random()*900000)) })
      setAuthError('')
      notify(t('twofaNotice'))
      return
    }
    setSession({ userId: user.id })
    setAuth({ name:'', email:'', password:'', code:'' })
  }

  function confirm2fa(e) {
    e.preventDefault()
    if (!pending2fa) return
    if (auth.code.trim() !== pending2fa.code) return setAuthError(t('twofaBad'))
    setSession({ userId: pending2fa.userId })
    setPending2fa(null)
    setAuth({ name:'', email:'', password:'', code:'' })
    setAuthError('')
  }

  function logout() {
    setSession(null)
    setSelectedChatId(null)
    setShowProfile(false); setShowSettings(false); setShowGroupInfo(false); setShowAdmin(false)
    notify(t('loggedOut'))
  }

  function updateMe(patch) {
    setState(s => ({ ...s, users: s.users.map(u => u.id === currentUser.id ? { ...u, ...patch } : u) }))
  }

  function ensureDirectChat(otherId) {
    if (!currentUser || !otherId || otherId === currentUser.id) return
    const existing = state.chats.find(c => c.type === 'direct' && c.members.includes(currentUser.id) && c.members.includes(otherId))
    if (existing) { setSelectedChatId(existing.id); setShowNewChat(false); return existing.id }
    const chat = { id: uid(), type: 'direct', name: '', members: [currentUser.id, otherId], admins: [], permissions: { canSend: [currentUser.id, otherId], canAdd: [currentUser.id, otherId] }, createdBy: currentUser.id, createdAt: now() }
    setState(s => ({ ...s, chats: [...s.chats, chat] }))
    setSelectedChatId(chat.id)
    setShowNewChat(false)
    return chat.id
  }

  async function createGroup(name, memberIds) {
    const members = Array.from(new Set([currentUser.id, ...memberIds]))
    if (members.length < 2) return notify(t('pickOne'))
    const chat = { id: uid(), type: 'group', name: name.trim() || t('newGroup'), members, admins: [currentUser.id], permissions: { canSend: [...members], canAdd: [currentUser.id] }, createdBy: currentUser.id, createdAt: now() }
    const sysText = await encryptText(chat.id, `${currentUser.name} ${t('createdGroup')}`)
    setState(s => ({ ...s, chats: [...s.chats, chat], messages: [...s.messages, { id: uid(), chatId: chat.id, from: currentUser.id, type: 'system', text: sysText, fileName:'', fileData:'', createdAt: now(), editedAt:null, deleted:false, deliveredTo: members.filter(id=>id!==currentUser.id), readBy:[] }] }))
    setSelectedChatId(chat.id)
    setShowNewGroup(false)
    notify(t('groupCreated'))
  }

  function canSend(chat) {
    if (!chat || !currentUser) return false
    if (chat.type === 'direct') {
      const other = chat.members.find(id => id !== currentUser.id)
      if (!other || !usersById[other]) return false
      return !isBlockedBetween(state, currentUser.id, other)
    }
    if (!(chat.members || []).includes(currentUser.id)) return false
    return (chat.permissions?.canSend || chat.members || []).includes(currentUser.id)
  }

  async function sendMessage(payload) {
    if (!activeChat || !currentUser) return
    if (!canSend(activeChat)) return notify(t('cannotSend'))
    const text = payload.text ? await encryptText(activeChat.id, payload.text) : ''
    const fileName = payload.fileName ? await encryptText(activeChat.id, payload.fileName) : ''
    const msg = { id: uid(), chatId: activeChat.id, from: currentUser.id, type: payload.type || 'text', text, fileName, fileData: payload.fileData || '', createdAt: now(), editedAt: null, deleted: false, deliveredTo: [], readBy: [] }
    setState(s => ({ ...s, messages: [...s.messages, msg] }))
    setDraft('')
    setEditingId(null)
    // Simulate delivery
    setTimeout(() => {
      setState(s => ({
        ...s,
        messages: s.messages.map(m => {
          if (m.id !== msg.id) return m
          const chat = s.chats.find(c => c.id === m.chatId)
          if (!chat) return m
          const recipients = (chat.members || []).filter(id => id !== m.from)
          const deliveredTo = Array.from(new Set([...(m.deliveredTo || []), ...recipients]))
          return { ...m, deliveredTo }
        })
      }))
    }, 500)
  }

  async function handleSend(e) {
    e?.preventDefault()
    const text = draft.trim()
    if (!text || !activeChat) return
    if (editingId) {
      const encrypted = await encryptText(activeChat.id, text)
      setState(s => ({ ...s, messages: s.messages.map(m => m.id === editingId ? { ...m, text: encrypted, editedAt: now() } : m) }))
      setDraft(''); setEditingId(null)
      return
    }
    sendMessage({ type: 'text', text })
  }

  function handleFile(file, kind) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const fallbackName = kind === 'image' ? t('imageLabel') : kind === 'video' ? t('videoLabel') : kind === 'voice' ? (lang==='en'?'Voice message':'Hlasová zpráva') : t('fileLabel')
      sendMessage({ type: kind, text: fallbackName, fileName: file.name || fallbackName, fileData: reader.result })
    }
    reader.readAsDataURL(file)
  }

  function deleteMessage(msg) {
    setState(s => ({ ...s, messages: s.messages.map(m => m.id === msg.id ? { ...m, deleted: true, text: '', fileData:'', fileName:'' } : m) }))
    setMenuMsg(null)
  }
  async function startEdit(msg) {
    setMenuMsg(null)
    const plain = await decryptText(msg.chatId, msg.text || '')
    setEditingId(msg.id)
    setDraft(plain)
  }

  function toggleMute(chatId) {
    const muted = currentUser.mutedChats || []
    const next = muted.includes(chatId) ? muted.filter(id => id !== chatId) : [...muted, chatId]
    updateMe({ mutedChats: next })
    notify(next.includes(chatId) ? t('chatMuted') : t('chatUnmuted'))
  }

  function toggleBlock(userId) {
    const blocked = currentUser.blocked || []
    const next = blocked.includes(userId) ? blocked.filter(id => id !== userId) : [...blocked, userId]
    updateMe({ blocked: next })
    setUserMenu(null)
    notify(next.includes(userId) ? t('blockedMsg') : t('unblockedMsg'))
  }

  function reportUser(targetId, reasons, otherText) {
    const report = { id: uid(), reporterId: currentUser.id, targetId, reasons, otherText: otherText || '', createdAt: now(), status: 'open' }
    setState(s => ({ ...s, reports: [...s.reports, report] }))
    setShowReport(null)
    notify(t('reportThanks'))
  }

  async function removeMember(chatId, memberId) {
    const chat = state.chats.find(c => c.id === chatId)
    if (!chat) return
    const member = usersById[memberId]
    const text = await encryptText(chatId, `${member?.name || (lang==='en'?'User':'Uživatel')} ${t('removedFromGroup')}`)
    setState(s => ({
      ...s,
      chats: s.chats.map(c => c.id === chatId ? { ...c, members: c.members.filter(id => id !== memberId), admins: (c.admins||[]).filter(id => id !== memberId), permissions: { ...c.permissions, canSend: (c.permissions?.canSend||[]).filter(id=>id!==memberId), canAdd: (c.permissions?.canAdd||[]).filter(id=>id!==memberId) } } : c),
      messages: [...s.messages, { id: uid(), chatId, from: currentUser.id, type: 'system', text, fileName:'', fileData:'', createdAt: now(), editedAt:null, deleted:false, deliveredTo:[], readBy:[] }]
    }))
  }

  async function addMember(chatId, memberId) {
    const chat = state.chats.find(c => c.id === chatId)
    if (!chat || chat.members.includes(memberId)) return
    const member = usersById[memberId]
    const text = await encryptText(chatId, `${member?.name || (lang==='en'?'User':'Uživatel')} ${t('addedToGroup')}`)
    setState(s => ({
      ...s,
      chats: s.chats.map(c => c.id === chatId ? { ...c, members: [...c.members, memberId], permissions: { ...c.permissions, canSend: Array.from(new Set([...(c.permissions?.canSend||[]), memberId])) } } : c),
      messages: [...s.messages, { id: uid(), chatId, from: currentUser.id, type: 'system', text, fileName:'', fileData:'', createdAt: now(), editedAt:null, deleted:false, deliveredTo:[], readBy:[] }]
    }))
  }

  async function leaveGroup(chatId) {
    const chat = state.chats.find(c => c.id === chatId)
    if (!chat) return
    const text = await encryptText(chatId, `${currentUser.name} ${t('leftGroup')}`)
    setState(s => ({
      ...s,
      chats: s.chats.map(c => c.id === chatId ? { ...c, members: c.members.filter(id => id !== currentUser.id), admins: (c.admins||[]).filter(id => id !== currentUser.id), permissions: { ...c.permissions, canSend: (c.permissions?.canSend||[]).filter(id=>id!==currentUser.id), canAdd: (c.permissions?.canAdd||[]).filter(id=>id!==currentUser.id) } } : c),
      messages: [...s.messages, { id: uid(), chatId, from: currentUser.id, type: 'system', text, fileName:'', fileData:'', createdAt: now(), editedAt:null, deleted:false, deliveredTo:[], readBy:[] }]
    }))
    setSelectedChatId(null)
    setShowGroupInfo(false)
  }

  function setGroupPerm(chatId, userId, perm, value) {
    setState(s => ({ ...s, chats: s.chats.map(c => {
      if (c.id !== chatId) return c
      const list = new Set((c.permissions && c.permissions[perm]) || [])
      if (value) list.add(userId); else list.delete(userId)
      return { ...c, permissions: { ...c.permissions, [perm]: Array.from(list) } }
    }) }))
  }

  function startCall(type) {
    if (!activeChat) return
    setCall({ chatId: activeChat.id, type })
    setState(s => ({ ...s, callLog: [...(s.callLog||[]), { id: uid(), chatId: activeChat.id, type, by: currentUser.id, at: now() }] }))
  }
  function endCall() { setCall(null); setStreaming(false); stopStream() }

  async function startStream() {
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true })
      setStream(s)
      setStreaming(true)
      if (mediaRef.current) { mediaRef.current.srcObject = s; mediaRef.current.play().catch(()=>{}) }
      s.getVideoTracks()[0]?.addEventListener('ended', () => { setStreaming(false); setStream(null) })
    } catch (e) {
      notify(t('screenShareDenied'))
    }
  }
  function stopStream() {
    if (stream) { stream.getTracks().forEach(tk => tk.stop()); setStream(null) }
    if (mediaRef.current) mediaRef.current.srcObject = null
    setStreaming(false)
  }
  useEffect(() => { if (stream && mediaRef.current) { mediaRef.current.srcObject = stream; mediaRef.current.play().catch(()=>{}) } }, [stream, call])

  function toggleGlobalNotifs() { updateMe({ notificationsOff: !currentUser.notificationsOff }); notify(!currentUser.notificationsOff ? t('notifOff') : t('notifOn')) }

  // Admin actions
  function adminSetReportStatus(reportId, status) {
    if (currentUser?.role !== 'admin') return notify(t('noAccess'))
    setState(s => ({ ...s, reports: s.reports.map(r => r.id === reportId ? { ...r, status, resolvedAt: status === 'resolved' ? now() : null, resolvedBy: status === 'resolved' ? currentUser.id : null } : r) }))
  }
  function adminSaveReportNote(reportId, note) {
    if (currentUser?.role !== 'admin') return notify(t('noAccess'))
    setState(s => ({ ...s, reports: s.reports.map(r => r.id === reportId ? { ...r, adminNote: note } : r) }))
    notify(lang === 'en' ? 'Note saved.' : 'Pozn?mka ulo?ena.')
  }
  function adminDeleteUser(userId) {
    if (currentUser?.role !== 'admin') return notify(t('noAccess'))
    const target = state.users.find(u => u.id === userId)
    if (!target) return
    if (target.id === currentUser.id) return notify(t('cannotDeleteSelf'))
    if (target.role === 'admin') return notify(t('cannotDeleteAdmin'))
    if (!window.confirm(t('confirmDeleteUser'))) return
    setState(s => {
      const users = s.users.filter(u => u.id !== userId)
      const chats = s.chats.map(c => ({
        ...c,
        members: (c.members || []).filter(id => id !== userId),
        admins: (c.admins || []).filter(id => id !== userId),
        permissions: {
          canSend: ((c.permissions && c.permissions.canSend) || []).filter(id => id !== userId),
          canAdd: ((c.permissions && c.permissions.canAdd) || []).filter(id => id !== userId),
        }
      })).filter(c => c.type === 'group' ? c.members.length > 0 : c.members.length > 0)
      // keep messages for history but they will show unknown sender; also remove reports by/against? keep reports for audit
      return { ...s, users, chats }
    })
    notify(t('userDeleted'))
  }

  // ---------- UI pieces ----------
  function MessageBubble({ msg, mine, sender }) {
    const text = useDecryptedText(msg.chatId, msg.text)
    const caption = useDecryptedText(msg.chatId, msg.fileName || '')
    if (msg.type === 'system') {
      return <div className="system-msg"><span>{text}</span></div>
    }
    return (
      <div className={`msg-row ${mine ? 'mine' : ''}`}>
        {!mine && (
          <div
            className="avatar-click"
            onClick={(e) => { e.stopPropagation(); if (sender && sender.id !== currentUser.id) { setViewProfileId(sender.id); } }}
            onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); if (sender && sender.id !== currentUser.id) setUserMenu({ userId: sender.id, x: e.clientX, y: e.clientY, mode: 'menu' }); }}
            title={sender?.name}
          >
            <Avatar name={sender?.name || (lang==='en'?'User':'Uživatel')} src={sender?.avatar} size={28} />
          </div>
        )}
        <div className={`bubble ${mine ? 'mine' : 'theirs'} ${msg.deleted ? 'deleted' : ''}`} onContextMenu={(e) => { e.preventDefault(); if (mine && !msg.deleted) setMenuMsg({ id: msg.id, x: e.clientX, y: e.clientY }) }}>
          {!mine && sender && (
            <div
              className="bubble-sender clickable"
              onClick={(e) => { e.stopPropagation(); if (sender.id !== currentUser.id) setViewProfileId(sender.id); }}
              onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); if (sender.id !== currentUser.id) setUserMenu({ userId: sender.id, x: e.clientX, y: e.clientY, mode: 'menu' }); }}
            >
              {sender.name}
            </div>
          )}
          {msg.deleted ? (
            <div className="bubble-text muted">{t('messageDeleted')}</div>
          ) : (
            <>
              {msg.type === 'text' && <div className="bubble-text">{text}</div>}
              {msg.type === 'image' && msg.fileData && <div className="bubble-media"><img src={msg.fileData} alt={caption || t('imageLabel')} /></div>}
              {msg.type === 'video' && msg.fileData && <div className="bubble-media"><video src={msg.fileData} controls /></div>}
              {msg.type === 'voice' && msg.fileData && <div className="bubble-media"><audio src={msg.fileData} controls /></div>}
              {msg.type === 'voice' && !msg.fileData && text && <div className="bubble-text"> {text}</div>}
              {msg.type === 'file' && msg.fileData && <div className="bubble-file"><a href={msg.fileData} download={caption || 'file'}> {caption || t('fileLabel')}</a></div>}
              {caption && msg.type !== 'file' && msg.type !== 'text' && <div className="bubble-caption">{caption}</div>}
            </>
          )}
          <div className="bubble-meta">
            {msg.editedAt && !msg.deleted && <span className="edited">{t('edited')}</span>}
            <span title={fmtDateTime(msg.createdAt)}>{fmtDateTime(msg.createdAt)}</span>
            {mine && !msg.deleted && <StatusTicks msg={msg} />}
          </div>
        </div>
      </div>
    )
  }

  function StatusTicks({ msg }) {
    const read = (msg.readBy || []).length > 0
    const delivered = (msg.deliveredTo || []).length > 0
    if (read) return <span className="ticks read" title={t('read')}>✓✓</span>
    if (delivered) return <span className="ticks delivered" title={t('delivered')}>✓✓</span>
    return <span className="ticks sent" title={t('sent')}>✓</span>
  }

  function ReportModal({ user, onClose, onSubmit }) {
    const reasonsList = t('reasons')
    const [selected, setSelected] = useState([])
    const [other, setOther] = useState('')
    const toggleReason = (r) => setSelected(s => s.includes(r) ? s.filter(x=>x!==r) : [...s, r])
    const otherLabel = reasonsList[reasonsList.length - 1]
    const submit = () => {
      if (selected.length === 0) return
      if (selected.includes(otherLabel) && !other.trim()) return
      onSubmit(selected, other.trim())
    }
    return (
      <Modal title={t('reportTitle')} onClose={onClose}>
        <div className="report-modal">
          <p className="muted">{lang==='en' ? <>Report user <strong>{user.name}</strong>. Select reason(s):</> : <>Nahlásit uživatele <strong>{user.name}</strong>. Vyberte důvod(y) nahlášení:</>}</p>
          <div className="reason-list">
            {reasonsList.map(r => (
              <label key={r} className="check-row">
                <input type="checkbox" checked={selected.includes(r)} onChange={() => toggleReason(r)} />
                <span>{r}</span>
              </label>
            ))}
          </div>
          {selected.includes(otherLabel) && (
            <textarea className="input" placeholder={t('reportOther')} value={other} onChange={e=>setOther(e.target.value)} rows={4} />
          )}
          <div className="modal-actions">
            <button className="btn secondary" onClick={onClose}>{t('cancel')}</button>
            <button className="btn primary" onClick={submit} disabled={selected.length===0 || (selected.includes(otherLabel) && !other.trim())}>{t('reportDone')}</button>
          </div>
        </div>
      </Modal>
    )
  }

  // ---------- AUTH SCREEN ----------
  if (!currentUser) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-topbar">
            <div className="auth-brand">
              <img src="/icon.svg" alt="JSYTM" className="auth-logo" />
              <div>
                <h1>{t('appName')}</h1>
                <p className="muted">{t('tagline')}</p>
              </div>
            </div>
            <div className="auth-prefs">
              <button className="icon-btn ghost" title={theme==='dark' ? 'Light' : 'Dark'} onClick={() => setPrefs(p => ({...p, theme: p.theme==='dark'?'light':'dark'}))}>
                <Icon name={theme==='dark' ? 'sun' : 'moon'} />
              </button>
              <button className="lang-pill" onClick={() => setPrefs(p => ({...p, lang: p.lang==='cs'?'en':'cs'}))}>{lang.toUpperCase()}</button>
            </div>
          </div>

          <div className="auth-tabs">
            <button className={authMode==='login'?'active':''} onClick={() => {setAuthMode('login'); setAuthError(''); setPending2fa(null)}}>{t('login')}</button>
            <button className={authMode==='register'?'active':''} onClick={() => {setAuthMode('register'); setAuthError(''); setPending2fa(null)}}>{t('register')}</button>
          </div>

          {pending2fa ? (
            <form className="auth-form" onSubmit={confirm2fa}>
              <div className="notice">
                <Icon name="shield" />
                <div>
                  <strong>{t('twofaTitle')}</strong>
                  <div className="muted small">{t('twofaDemo')} <span className="code-pill">{pending2fa.code}</span></div>
                </div>
              </div>
              <label>{t('verificationCode')}
                <input className="input" value={auth.code} onChange={e=>setAuth(a=>({...a, code:e.target.value}))} placeholder={t('twofaPlaceholder')} />
              </label>
              {authError && <div className="error">{authError}</div>}
              <button className="btn primary full" type="submit">{t('twofaConfirm')}</button>
            </form>
          ) : authMode === 'login' ? (
            <form className="auth-form" onSubmit={doLogin}>
              <label>{t('email')}
                <input className="input" type="email" value={auth.email} onChange={e=>setAuth(a=>({...a,email:e.target.value}))} placeholder={t('emailPlaceholder')} />
              </label>
              <label>{t('password')}
                <input className="input" type="password" value={auth.password} onChange={e=>setAuth(a=>({...a,password:e.target.value}))} placeholder={t('passPlaceholder')} />
              </label>
              {authError && <div className="error">{authError}</div>}
              <button className="btn primary full" type="submit">{t('loginBtn')}</button>
              <div className="auth-hint muted small">{t('demoAccounts')}</div>
              <div className="demo-login-row">
                <span className="muted small">{lang==='en' ? 'Quick fill:' : 'Rychl? vypln?n?:'}</span>
                <div className="demo-login-buttons">
                  <button type="button" className="btn secondary small" onClick={() => setAuth(a=>({...a, email:'anna@jsytm.cz', password:'heslo123'}))}>Anna</button>
                  <button type="button" className="btn secondary small" onClick={() => setAuth(a=>({...a, email:'jan@jsytm.cz', password:'heslo123'}))}>Jan</button>
                  <button type="button" className="btn secondary small" onClick={() => setAuth(a=>({...a, email:'tereza@jsytm.cz', password:'heslo123'}))}>Tereza</button>
                  <button type="button" className="btn secondary small" onClick={() => setAuth(a=>({...a, email:'admin@jsytm.cz', password:'admin123'}))}>Admin</button>
                </div>
              </div>
            </form>
          ) : (
            <form className="auth-form" onSubmit={doRegister}>
              <label>{t('name')}
                <input className="input" value={auth.name} onChange={e=>setAuth(a=>({...a,name:e.target.value}))} placeholder={t('namePlaceholder')} />
              </label>
              <label>{t('email')}
                <input className="input" type="email" value={auth.email} onChange={e=>setAuth(a=>({...a,email:e.target.value}))} placeholder={t('emailPlaceholder')} />
              </label>
              <label>{t('password')}
                <input className="input" type="password" value={auth.password} onChange={e=>setAuth(a=>({...a,password:e.target.value}))} placeholder={t('passHint')} />
              </label>
              {authError && <div className="error">{authError}</div>}
              <button className="btn primary full" type="submit">{t('registerBtn')}</button>
            </form>
          )}

          <div className="auth-footer">
            <span><Icon name="lock" /> {t('footerE2E')}</span>
            <span><Icon name="shield" /> {t('footerLocal')}</span>
          </div>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>
    )
  }

  // ---------- MAIN APP ----------
  const otherDirect = activeChat?.type === 'direct' ? usersById[activeChat.members.find(id => id !== currentUser.id)] : null
  const headerName = activeChat ? chatTitle(activeChat) : t('appName')
  const headerAvatar = activeChat ? chatAvatar(activeChat) : { name: 'J', src: '' }
  const headerSub = activeChat?.type === 'group'
    ? `${(activeChat.members || []).length} ${t('members')}`
    : (otherDirect?.status || t('directChat'))

  return (
    <div className="app" onClick={() => { setMenuMsg(null); setUserMenu(null) }}>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand">
            <img src="/icon.svg" alt="" className="brand-icon" />
            <span>JSYTM</span>
          </div>
          <div className="sidebar-top-actions">
            <button className="icon-btn ghost" title={theme==='dark' ? (lang==='en'?'Light mode':'Světlý režim') : t('darkMode')} onClick={() => setPrefs(p => ({...p, theme: p.theme==='dark'?'light':'dark'}))}>
              <Icon name={theme==='dark' ? 'sun' : 'moon'} />
            </button>
            <button className="icon-btn ghost" title={t('newChat')} onClick={() => setShowNewChat(true)}><Icon name="plus" /></button>
            <button className="icon-btn ghost" title={t('settings')} onClick={() => setShowSettings(true)}><Icon name="settings" /></button>
          </div>
        </div>

        <div className="me-card" onClick={() => setShowProfile(true)} role="button" tabIndex={0}>
          <Avatar name={currentUser.name} src={currentUser.avatar} size={42} status="online" />
          <div className="me-meta">
            <div className="me-name">{currentUser.name} {currentUser.role === 'admin' && <span className="admin-badge">{t('adminBadge')}</span>}</div>
            <div className="me-status muted">{currentUser.status || t('setStatus')}</div>
          </div>
          <button className="icon-btn ghost" title={t('logout')} onClick={(e)=>{e.stopPropagation(); logout()}}><Icon name="logout" /></button>
        </div>

        <div className="search-wrap">
          <span className="search-icon"><Icon name="search" /></span>
          <input className="search-input" placeholder={t('searchChats')} value={query} onChange={e=>setQuery(e.target.value)} />
        </div>

        <div className="chat-list">
          {visibleChats.length === 0 && <div className="empty-list muted">{t('noChats')}</div>}
          {visibleChats.map(c => {
            const last = lastMessage(c.id)
            const av = chatAvatar(c)
            const unread = unreadCount(c.id)
            const muted = (currentUser.mutedChats || []).includes(c.id)
            const previewText = (val) => (typeof val === 'string' && val.startsWith('e2e:')) ? t('encryptedMsg') : val
            const preview = last
              ? (last.deleted
                  ? t('messageDeleted')
                  : (last.type === 'text'
                      ? previewText(last.text)
                      : (last.type === 'system' ? previewText(last.text) : `[${labelForType(last.type)}]`)))
              : (lang==='en' ? 'No messages yet' : 'Zatím žádné zprávy')
            return (
              <div key={c.id} className={`chat-item ${activeChat?.id===c.id ? 'active':''}`} onClick={() => setSelectedChatId(c.id)}>
                <Avatar name={av.name} src={av.src} size={44} />
                <div className="chat-item-body">
                  <div className="chat-item-top">
                    <span className="chat-item-name">{chatTitle(c)}</span>
                    <span className="chat-item-time">{last ? fmtClock(last.createdAt) : ''}</span>
                  </div>
                  <div className="chat-item-bottom">
                    <span className="chat-item-preview">{preview}</span>
                    <span className="chat-item-badges">
                      {muted && <span className="muted-badge" title={t('mute')}></span>}
                      {unread > 0 && <span className="unread">{unread}</span>}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="sidebar-foot">
          <button className="btn secondary small" onClick={() => setShowNewGroup(true)}><Icon name="users" /> {t('newGroup')}</button>
        </div>
      </aside>

      <main className="main">
        {!activeChat ? (
          <div className="empty-main">
            <img src="/icon.svg" alt="" className="empty-logo" />
            <h2>{t('welcome')}</h2>
            <p className="muted">{t('welcomeText')}</p>
            <button className="btn primary" onClick={() => setShowNewChat(true)}><Icon name="plus" /> {t('startChat')}</button>
          </div>
        ) : (
          <>
            <header className="chat-header">
              <div className="chat-header-left">
                <Avatar name={headerAvatar.name} src={headerAvatar.src} size={42} />
                <div>
                  <div className="chat-header-name">{headerName}</div>
                  <div className="chat-header-sub muted">{headerSub}</div>
                </div>
              </div>
              <div className="chat-header-actions">
                <button className="icon-btn" title={t('call')} onClick={() => startCall('voice')}><Icon name="phone" /></button>
                <button className="icon-btn" title={t('videoCall')} onClick={() => startCall('video')}><Icon name="video" /></button>
                <button className="icon-btn" title={(currentUser.mutedChats || []).includes(activeChat.id) ? t('unmute') : t('mute')} onClick={() => toggleMute(activeChat.id)}><Icon name="bell" /></button>
                {activeChat.type === 'group' && <button className="icon-btn" title={t('groupInfo')} onClick={() => setShowGroupInfo(true)}><Icon name="users" /></button>}
                {activeChat.type === 'direct' && otherDirect && (
                  <div className="header-menu-wrap">
                    <button className="icon-btn" title={t('options')} onClick={(e) => { e.stopPropagation(); setUserMenu(userMenu?.userId===otherDirect.id && userMenu.anchor==='header' ? null : { userId: otherDirect.id, anchor: 'header' }) }}><Icon name="more" /></button>
                    {userMenu?.userId === otherDirect.id && userMenu.anchor === 'header' && (
                      <div className="dropdown" onClick={e=>e.stopPropagation()}>
                        <button onClick={() => { setViewProfileId(otherDirect.id); setUserMenu(null) }}>{t('viewProfile')}</button>
                        <button onClick={() => { setShowReport(otherDirect.id); setUserMenu(null) }}>{t('reportUser')}</button>
                        <button onClick={() => toggleBlock(otherDirect.id)}>{(currentUser.blocked||[]).includes(otherDirect.id) ? t('unblock') : t('block')}</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </header>

            <div className="security-banner">
              <Icon name="lock" />
              <span>{t('e2eBanner')}</span>
            </div>

            <div className="messages" onClick={() => setMenuMsg(null)}>
              {activeMessages.length === 0 && <div className="empty-chat muted">{t('noMessages')}</div>}
              {activeMessages.map(m => {
                const mine = m.from === currentUser.id
                const sender = usersById[m.from]
                return (
                  <div key={m.id} className="msg-wrap" style={{position:'relative'}}>
                    <MessageBubble msg={m} mine={mine} sender={sender} />
                    {menuMsg?.id === m.id && mine && !m.deleted && (
                      <div className="dropdown msg-menu" style={{ position:'fixed', top: menuMsg.y, left: menuMsg.x }} onClick={e=>e.stopPropagation()}>
                        {m.type === 'text' && <button onClick={() => startEdit(m)}><Icon name="edit" /> {lang==='en'?'Edit':'Upravit'}</button>}
                        <button className="danger" onClick={() => deleteMessage(m)}><Icon name="trash" /> {lang==='en'?'Delete':'Smazat'}</button>
                      </div>
                    )}
                  </div>
                )
              })}
              <div ref={msgEndRef} />
            </div>

            <div className="composer">
              {editingId && <div className="editing-bar">{t('editMsg')} <button className="link-btn" onClick={() => {setEditingId(null); setDraft('')}}>{t('cancel')}</button></div>}
              <div className="composer-row">
                <div className="composer-actions">
                  <button className="icon-btn ghost" title={t('sendImageVideo')} onClick={() => fileRef.current?.click()}><Icon name="image" /></button>
                  <button className="icon-btn ghost" title={t('sendVoice')} onClick={() => {
                    const text = prompt(t('voicePrompt'))
                    if (text) sendMessage({ type:'voice', text, fileName:'voice-message.txt', fileData:'data:text/plain;charset=utf-8,' + encodeURIComponent(t('voiceMsg') + text) })
                  }}><Icon name="mic" /></button>
                  <input ref={fileRef} type="file" accept="image/*,video/*,audio/*,.pdf,.txt,.zip,.doc,.docx" style={{display:'none'}} onChange={(e) => {
                    const f = e.target.files?.[0]; if (!f) return;
                    const kind = f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'video' : f.type.startsWith('audio/') ? 'voice' : 'file'
                    handleFile(f, kind); e.target.value=''
                  }} />
                </div>
                <form className="composer-form" onSubmit={handleSend}>
                  <input className="composer-input" placeholder={canSend(activeChat) ? t('writeMsg') : t('cantWrite')} value={draft} onChange={e=>setDraft(e.target.value)} disabled={!canSend(activeChat)} />
                  <button className="send-btn" type="submit" disabled={!canSend(activeChat) || !draft.trim()} title={t('send')}><Icon name="send" /></button>
                </form>
              </div>
            </div>
          </>
        )}
      </main>

      {showNewChat && (
        <Modal title={t('newChat')} onClose={() => setShowNewChat(false)}>
          <p className="muted">{t('findUser')}</p>
          <UserPicker users={state.users.filter(u => u.id !== currentUser.id)} blocked={currentUser.blocked||[]} onPick={(u)=>ensureDirectChat(u.id)} actionLabel={t('startChatAction')} t={t} />
        </Modal>
      )}

      {showNewGroup && (
        <NewGroupModal users={state.users.filter(u => u.id !== currentUser.id)} onClose={() => setShowNewGroup(false)} onCreate={createGroup} t={t} />
      )}

      {showProfile && (
        <ProfileModal user={currentUser} onClose={() => setShowProfile(false)} onSave={(patch)=>{ updateMe(patch); setShowProfile(false); notify(t('profileSaved')); }} t={t} />
      )}

      {showSettings && (
        <Modal title={t('settingsTitle')} onClose={() => setShowSettings(false)}>
          <div className="settings">
            <div className="setting-row">
              <div>
                <div className="setting-label"><Icon name="bell" /> {t('notifications')}</div>
                <div className="muted small">{t('notificationsDesc')}</div>
              </div>
              <label className="switch">
                <input type="checkbox" checked={!currentUser.notificationsOff} onChange={toggleGlobalNotifs} />
                <span className="slider"></span>
              </label>
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label"><Icon name="shield" /> {t('twofa')}</div>
                <div className="muted small">{t('twofaDesc')}</div>
              </div>
              <label className="switch">
                <input type="checkbox" checked={!!currentUser.twoFactor} onChange={(e)=>{ updateMe({ twoFactor: e.target.checked }); notify(e.target.checked ? t('twofaOn') : t('twofaOff')); }} />
                <span className="slider"></span>
              </label>
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label"><Icon name="moon" /> {t('darkMode')}</div>
                <div className="muted small">{t('darkModeDesc')}</div>
              </div>
              <label className="switch">
                <input type="checkbox" checked={theme === 'dark'} onChange={(e)=> setPrefs(p => ({...p, theme: e.target.checked ? 'dark' : 'light'}))} />
                <span className="slider"></span>
              </label>
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label"><Icon name="search" /> {t('language')}</div>
                <div className="muted small">{t('languageDesc')}</div>
              </div>
              <div className="lang-toggle">
                <button className={`btn small ${lang==='cs'?'primary':'secondary'}`} onClick={()=>setPrefs(p=>({...p, lang:'cs'}))}>CZ</button>
                <button className={`btn small ${lang==='en'?'primary':'secondary'}`} onClick={()=>setPrefs(p=>({...p, lang:'en'}))}>EN</button>
              </div>
            </div>
            <div className="setting-row">
              <div>
                <div className="setting-label"><Icon name="lock" /> {t('security')}</div>
                <div className="muted small">{t('securityDesc')}</div>
              </div>
              <span className="pill ok">{t('active')}</span>
            </div>
            <div className="setting-block">
              <div className="setting-label">{t('blockedUsers')}</div>
              {(currentUser.blocked||[]).length === 0 ? <div className="muted small">{t('noBlocked')}</div> : (
                <div className="blocked-list">
                  {(currentUser.blocked||[]).map(id => usersById[id]).filter(Boolean).map(u => (
                    <div key={u.id} className="blocked-row">
                      <div className="blocked-user"><Avatar name={u.name} src={u.avatar} size={28}/> <span>{u.name}</span></div>
                      <button className="btn secondary small" onClick={() => toggleBlock(u.id)}>{t('unblock')}</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {currentUser.role === 'admin' && (
              <div className="setting-block admin-block">
                <div className="setting-label"><Icon name="shield" /> {t('adminPanel')}</div>
                <p className="muted small" style={{marginTop:0}}>{t('adminPanelDesc')}</p>
                <div className="admin-actions">
                  <button className="btn secondary" onClick={() => { setShowSettings(false); setShowAdmin(true); }}>{t('openAdmin')}</button>
                </div>
              </div>
            )}

            <div className="setting-block about">
              <div className="setting-label">{t('about')}</div>
              <p className="muted small">{t('aboutText')}</p>
              <p className="muted small" style={{marginTop:8}}>{t('adminAccountNote')}</p>
            </div>
          </div>
        </Modal>
      )}

      {showAdmin && currentUser.role === 'admin' && (
        <AdminModal
          t={t}
          lang={lang}
          onClose={() => setShowAdmin(false)}
          reports={state.reports}
          users={state.users}
          usersById={usersById}
          onSetStatus={adminSetReportStatus}
          onDeleteUser={adminDeleteUser}
          onSaveNote={adminSaveReportNote}
          currentUser={currentUser}
        />
      )}

      {showGroupInfo && activeChat?.type === 'group' && (
        <GroupInfoModal
          chat={activeChat}
          usersById={usersById}
          currentUser={currentUser}
          allUsers={state.users}
          onClose={() => setShowGroupInfo(false)}
          onAdd={(uid)=>addMember(activeChat.id, uid)}
          onRemove={(uid)=>removeMember(activeChat.id, uid)}
          onLeave={()=>leaveGroup(activeChat.id)}
          onPerm={(uid, perm, val)=>setGroupPerm(activeChat.id, uid, perm, val)}
          t={t}
          lang={lang}
        />
      )}

      {showReport && usersById[showReport] && (
        <ReportModal user={usersById[showReport]} onClose={() => setShowReport(null)} onSubmit={(reasons, other) => reportUser(showReport, reasons, other)} />
      )}

      {userMenu?.mode === 'menu' && usersById[userMenu.userId] && (
        <div className="dropdown" style={{ position:'fixed', top: userMenu.y, left: userMenu.x, zIndex: 60 }} onClick={e=>e.stopPropagation()}>
          <button onClick={() => { const uid2 = userMenu.userId; setUserMenu(null); setViewProfileId(uid2); }}>{t('viewProfile')}</button>
          <button onClick={() => { const uid2 = userMenu.userId; setUserMenu(null); ensureDirectChat(uid2); }}>{t('sendMessage')}</button>
          <button onClick={() => { const uid2 = userMenu.userId; setUserMenu(null); setShowReport(uid2); }}>{t('reportUser')}</button>
          <button className={(currentUser.blocked||[]).includes(userMenu.userId) ? '' : 'danger'} onClick={() => toggleBlock(userMenu.userId)}>
            {(currentUser.blocked||[]).includes(userMenu.userId) ? t('unblock') : t('block')}
          </button>
        </div>
      )}

      {viewProfileId && usersById[viewProfileId] && (
        <Modal title={t('userProfile')} onClose={() => setViewProfileId(null)}>
          <div className="profile-view">
            <div className="profile-avatar-row">
              <Avatar name={usersById[viewProfileId].name} src={usersById[viewProfileId].avatar} size={72} />
              <div>
                <div className="group-name">{usersById[viewProfileId].name}</div>
                <div className="muted">{usersById[viewProfileId].email}</div>
                <div style={{marginTop:8}}><span className="pill">{usersById[viewProfileId].status || t('noStatus')}</span></div>
              </div>
            </div>
            <div className="modal-actions">
              {viewProfileId !== currentUser.id && <button className="btn secondary" onClick={() => { const uid2 = viewProfileId; setViewProfileId(null); setShowReport(uid2); }}>{t('reportUser')}</button>}
              {viewProfileId !== currentUser.id && <button className="btn primary" onClick={() => { const uid2 = viewProfileId; setViewProfileId(null); ensureDirectChat(uid2); }}>{t('sendMessage')}</button>}
              {viewProfileId === currentUser.id && <button className="btn primary" onClick={() => { setViewProfileId(null); setShowProfile(true); }}>{t('editProfile')}</button>}
            </div>
          </div>
        </Modal>
      )}

      {call && activeChat && (
        <CallModal
          chat={state.chats.find(c=>c.id===call.chatId) || activeChat}
          type={call.type}
          usersById={usersById}
          currentUser={currentUser}
          onClose={endCall}
          streaming={streaming}
          onStartStream={startStream}
          onStopStream={stopStream}
          mediaRef={mediaRef}
          t={t}
          lang={lang}
        />
      )}

      {notif && (
        <div className="notif" onClick={() => { setSelectedChatId(notif.chatId); setNotif(null) }}>
          <div className="notif-title">{notif.title}</div>
          <div className="notif-body">{notif.body}</div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function UserPicker({ users, onPick, actionLabel, blocked=[], t }) {
  const [q, setQ] = useState('')
  const filtered = users.filter(u => (u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase())))
  return (
    <div>
      <div className="search-wrap inline">
        <span className="search-icon"><Icon name="search" /></span>
        <input className="search-input" placeholder={t('searchUsers')} value={q} onChange={e=>setQ(e.target.value)} />
      </div>
      <div className="pick-list">
        {filtered.map(u => (
          <div key={u.id} className="pick-row">
            <Avatar name={u.name} src={u.avatar} size={36} />
            <div className="pick-meta">
              <div className="pick-name">{u.name} {blocked.includes(u.id) && <span className="pill muted-pill">{t('blockedLabel')}</span>}</div>
              <div className="muted small">{u.email}</div>
            </div>
            <button className="btn secondary small" onClick={() => onPick(u)}>{actionLabel || t('selectAction')}</button>
          </div>
        ))}
        {filtered.length === 0 && <div className="muted small" style={{padding:'10px 4px'}}>{t('nobodyFound')}</div>}
      </div>
    </div>
  )
}

function NewGroupModal({ users, onClose, onCreate, t }) {
  const [name, setName] = useState('')
  const [selected, setSelected] = useState([])
  const toggle = (id) => setSelected(s => s.includes(id) ? s.filter(x=>x!==id) : [...s, id])
  return (
    <Modal title={t('createGroupTitle')} onClose={onClose} wide>
      <div className="group-create">
        <label>{t('groupName')}
          <input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder={t('groupNamePh')} />
        </label>
        <div className="muted small" style={{margin:'8px 0 6px'}}>{t('pickMembers')}</div>
        <div className="pick-list scroll">
          {users.map(u => (
            <label key={u.id} className="pick-row selectable">
              <input type="checkbox" checked={selected.includes(u.id)} onChange={()=>toggle(u.id)} />
              <Avatar name={u.name} src={u.avatar} size={34} />
              <div className="pick-meta">
                <div className="pick-name">{u.name}</div>
                <div className="muted small">{u.email}</div>
              </div>
            </label>
          ))}
        </div>
        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose}>{t('cancel')}</button>
          <button className="btn primary" onClick={() => onCreate(name, selected)} disabled={selected.length===0}>{t('createGroupBtn')}</button>
        </div>
      </div>
    </Modal>
  )
}

function ProfileModal({ user, onClose, onSave, t }) {
  const [name, setName] = useState(user.name)
  const [status, setStatus] = useState(user.status || '')
  const [avatar, setAvatar] = useState(user.avatar || '')
  const fileRef = useRef(null)

  function onAvatar(e) {
    const f = e.target.files?.[0]; if (!f) return
    const r = new FileReader()
    r.onload = () => setAvatar(r.result)
    r.readAsDataURL(f)
  }

  return (
    <Modal title={t('profile')} onClose={onClose}>
      <div className="profile-edit">
        <div className="profile-avatar-row">
          <Avatar name={name || user.name} src={avatar} size={72} />
          <div>
            <div className="profile-name">{user.email}</div>
            <div className="profile-actions">
              <button className="btn secondary small" onClick={() => fileRef.current?.click()}>{t('uploadPhoto')}</button>
              {avatar && <button className="btn secondary small" onClick={() => setAvatar('')}>{t('remove')}</button>}
            </div>
            <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={onAvatar} />
          </div>
        </div>
        <label>{t('displayName')}
          <input className="input" value={name} onChange={e=>setName(e.target.value)} />
        </label>
        <label>{t('status')}
          <input className="input" value={status} onChange={e=>setStatus(e.target.value)} placeholder={t('statusPlaceholder')} />
        </label>
        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose}>{t('cancel')}</button>
          <button className="btn primary" onClick={() => onSave({ name: name.trim() || user.name, status: status.trim(), avatar })}>{t('save')}</button>
        </div>
      </div>
    </Modal>
  )
}

function GroupInfoModal({ chat, usersById, currentUser, allUsers, onClose, onAdd, onRemove, onLeave, onPerm, t, lang }) {
  const [addId, setAddId] = useState('')
  const isAdmin = (chat.admins || []).includes(currentUser.id)
  const canAdd = (chat.permissions?.canAdd || []).includes(currentUser.id) || isAdmin
  const available = allUsers.filter(u => !(chat.members || []).includes(u.id))
  return (
    <Modal title={t('groupInfoTitle')} onClose={onClose} wide>
      <div className="group-info">
        <div className="group-info-head">
          <Avatar name={chat.name} size={56} />
          <div>
            <div className="group-name">{chat.name}</div>
            <div className="muted small">{(chat.members || []).length} {t('members')} • {t('createdBy')} {usersById[chat.createdBy]?.name || (lang==='en'?'user':'uživatel')}</div>
          </div>
        </div>

        <div className="setting-label" style={{marginTop:10}}>{t('membersPerms')}</div>
        <div className="member-list">
          {(chat.members || []).map(id => {
            const u = usersById[id]; if (!u) return null
            const admin = (chat.admins || []).includes(id)
            const canSend = (chat.permissions?.canSend || []).includes(id)
            const canAddP = (chat.permissions?.canAdd || []).includes(id)
            return (
              <div key={id} className="member-row">
                <Avatar name={u.name} src={u.avatar} size={36} />
                <div className="member-meta">
                  <div className="pick-name">{u.name} {id===currentUser.id && <span className="muted small">{t('youLabel')}</span>} {admin && <span className="pill">{t('adminBadge')}</span>}</div>
                  <div className="muted small">{u.status || u.email}</div>
                  {isAdmin && id !== currentUser.id && (
                    <div className="perm-row">
                      <label className="mini-check"><input type="checkbox" checked={!!canSend} onChange={e=>onPerm(id,'canSend',e.target.checked)} /> {t('canWrite')}</label>
                      <label className="mini-check"><input type="checkbox" checked={!!canAddP} onChange={e=>onPerm(id,'canAdd',e.target.checked)} /> {t('canAdd')}</label>
                    </div>
                  )}
                </div>
                {isAdmin && id !== currentUser.id && (
                  <button className="btn secondary small" onClick={() => onRemove(id)}>{t('remove')}</button>
                )}
              </div>
            )
          })}
        </div>

        {canAdd && available.length > 0 && (
          <div className="add-member-row">
            <select className="input" value={addId} onChange={e=>setAddId(e.target.value)}>
              <option value="">{t('addMember')}</option>
              {available.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
            </select>
            <button className="btn secondary" disabled={!addId} onClick={() => { onAdd(addId); setAddId('') }}>{t('add')}</button>
          </div>
        )}

        <div className="modal-actions spread">
          <button className="btn danger-btn" onClick={onLeave}>{t('leaveGroup')}</button>
          <button className="btn primary" onClick={onClose}>{t('close')}</button>
        </div>
      </div>
    </Modal>
  )
}

function CallModal({ chat, type, usersById, currentUser, onClose, streaming, onStartStream, onStopStream, mediaRef, t, lang }) {
  const title = type === 'video' ? t('videoCallTitle') : t('voiceCallTitle')
  const name = chat.type === 'group' ? chat.name : (usersById[chat.members.find(id=>id!==currentUser.id)]?.name || (lang==='en'?'User':'Uživatel'))
  return (
    <Modal title={title} onClose={onClose} wide>
      <div className="call-modal">
        <div className="call-stage">
          {type === 'video' ? (
            streaming ? (
              <video ref={mediaRef} className="call-video" autoPlay playsInline muted />
            ) : (
              <div className="call-placeholder">
                <div className="call-avatar-big"><Avatar name={currentUser.name} src={currentUser.avatar} size={96} /></div>
                <div className="call-name">{name}</div>
                <div className="muted">{t('callDemoVideo')}</div>
              </div>
            )
          ) : (
            <div className="call-placeholder">
              <div className="call-pulse"><Icon name="phone" /></div>
              <div className="call-name">{name}</div>
              <div className="muted">{t('callDemoVoice')}</div>
            </div>
          )}
        </div>
        <div className="call-controls">
          {type === 'video' && !streaming && <button className="btn secondary" onClick={onStartStream}>{t('shareScreen')}</button>}
          {type === 'video' && streaming && <button className="btn secondary" onClick={onStopStream}>{t('stopShare')}</button>}
          <button className="btn danger-btn" onClick={onClose}>{t('endCall')}</button>
        </div>
        <div className="muted small" style={{textAlign:'center'}}>{t('callNote')}</div>
      </div>
    </Modal>
  )
}

function AdminModal({ t, lang, onClose, reports, users, usersById, onSetStatus, onDeleteUser, onSaveNote, currentUser }) {
  const [tab, setTab] = useState('reports')
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [noteDraft, setNoteDraft] = useState('')
  const filtered = reports.filter(r => filter === 'all' ? true : (r.status || 'open') === filter)
  const selected = reports.find(r => r.id === selectedId) || filtered[0] || null
  useEffect(() => { if (selected) setNoteDraft(selected.adminNote || '') }, [selected?.id])
  const counts = {
    all: reports.length,
    open: reports.filter(r => (r.status || 'open') === 'open').length,
    resolved: reports.filter(r => r.status === 'resolved').length,
  }
  return (
    <Modal title={t('adminPanel')} onClose={onClose} wide>
      <div className="admin-panel">
        <div className="admin-tabs">
          <button className={`btn small ${tab==='reports'?'primary':'secondary'}`} onClick={()=>setTab('reports')}>{t('adminReports')} ({reports.length})</button>
          <button className={`btn small ${tab==='users'?'primary':'secondary'}`} onClick={()=>setTab('users')}>{t('adminUsers')} ({users.length})</button>
        </div>

        {tab === 'reports' && (
          <div className="admin-section">
            <div className="admin-report-toolbar">
              <div className="admin-filters">
                <button className={`btn small ${filter==='all'?'primary':'secondary'}`} onClick={()=>setFilter('all')}>{lang==='en'?'All':'V?e'} ({counts.all})</button>
                <button className={`btn small ${filter==='open'?'primary':'secondary'}`} onClick={()=>setFilter('open')}>{t('reportOpen')} ({counts.open})</button>
                <button className={`btn small ${filter==='resolved'?'primary':'secondary'}`} onClick={()=>setFilter('resolved')}>{t('reportResolved')} ({counts.resolved})</button>
              </div>
              <div className="muted small">{lang==='en' ? 'Review incoming reports and mark them handled.' : 'Kontrola nahl??en? a oznaceni jako vy?e?en?.'}</div>
            </div>

            {filtered.length === 0 ? <div className="muted small" style={{padding:'8px 0'}}>{t('adminNoReports')}</div> : (
              <div className="admin-reports-layout">
                <div className="admin-report-list">
                  {filtered.slice().reverse().map(r => (
                    <button key={r.id} className={`admin-report-item ${(selected?.id===r.id)?'active':''}`} onClick={() => setSelectedId(r.id)}>
                      <div className="admin-report-item-top">
                        <span className="admin-report-name">{usersById[r.targetId]?.name || (lang==='en'?'Unknown user':'Nezn?m? u?ivatel')}</span>
                        <span className={`pill ${r.status === 'resolved' ? 'ok' : 'warn'}`}>{r.status === 'resolved' ? t('reportResolved') : t('reportOpen')}</span>
                      </div>
                      <div className="muted small">{(r.reasons||[]).join(', ') || (lang==='en'?'No reason':'Bez d?vodu')}</div>
                      <div className="muted small">{fmtTime(r.createdAt)}</div>
                    </button>
                  ))}
                </div>

                {selected && (
                  <div className="admin-report-detail">
                    <div className="admin-detail-grid">
                      <div><div className="muted small">{t('reportStatus')}</div><div><span className={`pill ${selected.status === 'resolved' ? 'ok' : 'warn'}`}>{selected.status === 'resolved' ? t('reportResolved') : t('reportOpen')}</span></div></div>
                      <div><div className="muted small">{t('time')}</div><div>{fmtTime(selected.createdAt)}</div></div>
                      <div><div className="muted small">{t('reporter')}</div><div>{usersById[selected.reporterId]?.name || (lang==='en'?'Unknown':'Nezn?m?')} <span className="muted small">({usersById[selected.reporterId]?.email || '-'})</span></div></div>
                      <div><div className="muted small">{t('reported')}</div><div>{usersById[selected.targetId]?.name || (lang==='en'?'Unknown':'Nezn?m?')} <span className="muted small">({usersById[selected.targetId]?.email || '-'})</span></div></div>
                    </div>
                    <div style={{marginTop:12}}>
                      <div className="muted small" style={{marginBottom:6}}>{t('reason')}</div>
                      <div className="reason-chips">{(selected.reasons||[]).map((reason, i) => <span key={i} className="pill">{reason}</span>)}</div>
                      {selected.otherText ? <div className="report-other-box">{selected.otherText}</div> : <div className="muted small" style={{marginTop:8}}>{lang==='en'?'No additional details.':'Bez dopl?uj?c?ho popisu.'}</div>}
                    </div>
                    <div style={{marginTop:14}}>
                      <label>{lang==='en'?'Admin note':'Pozn?mka admina'}
                        <textarea className="input" rows={3} value={noteDraft} onChange={e=>setNoteDraft(e.target.value)} placeholder={lang==='en'?'Internal note...':'Intern? pozn?mka...'} />
                      </label>
                      <div className="admin-detail-actions">
                        <button className="btn secondary small" onClick={() => onSaveNote(selected.id, noteDraft)}>{lang==='en'?'Save note':'Ulo?it pozn?mku'}</button>
                        {selected.status === 'resolved'
                          ? <button className="btn secondary small" onClick={() => onSetStatus(selected.id, 'open')}>{t('markOpen')}</button>
                          : <button className="btn primary small" onClick={() => onSetStatus(selected.id, 'resolved')}>{t('markResolved')}</button>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'users' && (
          <div className="admin-section">
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{t('name')}</th>
                    <th>{t('email')}</th>
                    <th>{t('role')}</th>
                    <th>{lang==='en'?'Status':'Stav'}</th>
                    <th>{t('actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>
                        <div className="admin-user-cell">
                          <Avatar name={u.name} src={u.avatar} size={28} />
                          <span>{u.name} {u.id === currentUser.id ? <span className="muted small">{t('youLabel')}</span> : null}</span>
                        </div>
                      </td>
                      <td className="muted small">{u.email}</td>
                      <td><span className={`pill ${u.role==='admin'?'ok':''}`}>{u.role === 'admin' ? t('roleAdmin') : t('roleUser')}</span></td>
                      <td className="muted small">{u.status || '-'}</td>
                      <td>
                        {u.id !== currentUser.id && u.role !== 'admin'
                          ? <button className="btn danger-btn small" onClick={() => onDeleteUser(u.id)}>{t('deleteUser')}</button>
                          : <span className="muted small">-</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

function useDecryptedText(chatId, text) {
  const [out, setOut] = useState(text || '')
  useEffect(() => {
    let alive = true
    if (!text) { setOut(''); return }
    if (typeof text === 'string' && text.startsWith('e2e:')) {
      decryptText(chatId, text).then(v => { if (alive) setOut(v) }).catch(() => { if (alive) setOut('[Encrypted message]') })
    } else {
      setOut(text)
    }
    return () => { alive = false }
  }, [chatId, text])
  return out
}
