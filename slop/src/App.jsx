import { useEffect, useMemo, useRef, useState } from 'react'
import { encryptText, decryptText } from './crypto.js'
import { db } from './lib/db.js'
import { loadState, saveState, loadSession, saveSession, loadPrefs, savePrefs, normalizeState } from './lib/storage.js'
import { I18N } from './lib/constants.js'
import { uid, now, fmtDateTime } from './lib/utils.js'
import { useDecryptedText, primeDecryptCache } from './lib/useDecryptedText.js'
import { startFallbackPublisher, startFallbackListener, ensureAudioContext } from './lib/callFallback.js'
import { Icon } from './components/Icon.jsx'
import { Avatar } from './components/Avatar.jsx'
import { StatusTicks } from './components/StatusTicks.jsx'
import { Modal } from './components/Modal.jsx'
import { SettingsModal } from './components/SettingsModal.jsx'
import { NewGroupModal } from './components/NewGroupModal.jsx'
import { ProfileModal } from './components/ProfileModal.jsx'
import { UserProfileModal } from './components/UserProfileModal.jsx'
import { ReportModal } from './components/ReportModal.jsx'
import { GroupInfoModal } from './components/GroupInfoModal.jsx'
import { CallModal } from './components/CallModal.jsx'
import { VoiceRecorderModal } from './components/VoiceRecorderModal.jsx'
import { AdminModal } from './components/AdminModal.jsx'

export default function App() {
  const [state, setState] = useState(loadState)
  const [session, setSession] = useState(loadSession)
  const [prefs, setPrefs] = useState(loadPrefs)
  const [decryptedPreviews, setDecryptedPreviews] = useState({})

  useEffect(() => {
    // Never clobber the other tab's activeCall signaling (offer/answer/ICE)
    // when this tab writes unrelated state changes (messages, read receipts, etc).
    const cur = state.activeCall
    const latest = loadState().activeCall
    const toSave = (cur && latest && cur.chatId === latest.chatId)
      ? { ...state, activeCall: mergeActiveCallState({ activeCall: cur }, cur.chatId) }
      : state
    saveState(toSave)
  }, [state])
  useEffect(() => { saveSession(session) }, [session])
  useEffect(() => { savePrefs(prefs) }, [prefs])
  useEffect(() => { document.documentElement.dataset.theme = prefs.theme || 'light' }, [prefs.theme])
  useEffect(() => { document.documentElement.lang = prefs.lang || 'cs' }, [prefs.lang])

  // Sync across tabs (simple "database" sync)
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'jsytm_state_v1' && e.newValue) {
        try { setState(normalizeState(JSON.parse(e.newValue))) } catch {}
      }
      if (e.key === 'jsytm_prefs_v1' && e.newValue) {
        try { setPrefs(JSON.parse(e.newValue)) } catch {}
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const lang = prefs.lang === 'en' ? 'en' : 'cs'
  const theme = (prefs && prefs.theme === 'dark') ? 'dark' : 'light'
  const t = (k) => {
    const dict = I18N[lang] || I18N.cs
    if (dict && dict[k] !== undefined) return dict[k]
    if (I18N.cs && I18N.cs[k] !== undefined) return I18N.cs[k]
    return k
  }

  const [authMode, setAuthMode] = useState('login')
  const [auth, setAuth] = useState({ name: '', email: '', password: '', code: '' })
  const [authError, setAuthError] = useState('')
  const [pending2fa, setPending2fa] = useState(null)

  const [selectedChatId, setSelectedChatId] = useState(null)
  const [sidebarQuery, setSidebarQuery] = useState('')
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(null)
  const [showNewChat, setShowNewChat] = useState(false)
  const [showNewGroup, setShowNewGroup] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)
  const [showVoice, setShowVoice] = useState(false)
  const [profileUserId, setProfileUserId] = useState(null)
  const [reportTargetId, setReportTargetId] = useState(null)
  const [contextMenu, setContextMenu] = useState(null)
  const [groupInfoChatId, setGroupInfoChatId] = useState(null)
  const [call, setCall] = useState(null) // {chatId,type,startedAt,incoming,from}
  const [callStream, setCallStream] = useState(null)
  const [screenStream, setScreenStream] = useState(null)
  const [remoteStream, setRemoteStream] = useState(null)
  const [remoteStreamVersion, setRemoteStreamVersion] = useState(0)
  const [rtcConnected, setRtcConnected] = useState(false)
  const [fallbackFrame, setFallbackFrame] = useState(null)
  const [fallbackActive, setFallbackActive] = useState(false)
  const [micMuted, setMicMuted] = useState(false)
  const [camOff, setCamOff] = useState(false)
  const [toast, setToast] = useState('')
  const mediaRef = useRef(null)
  const remoteMediaRef = useRef(null)
  const remoteAudioRef = useRef(null)
  const scrollRef = useRef(null)
  const fileRef = useRef(null)
  const pcRef = useRef(null)
  const makingOfferRef = useRef(false)
  const pendingIceRef = useRef([])
  const appliedRemoteDescRef = useRef(false)
  const localStreamRef = useRef(null)
  const screenStreamRef = useRef(null)
  const remoteStreamRef = useRef(null)
  const seenIceRef = useRef(new Set())
  const fallbackStopRef = useRef(null)
  const fallbackAudioCtxRef = useRef(null)

  const currentUser = useMemo(() => state.users.find(u => u.id === session?.userId) || null, [state.users, session])
  const usersById = useMemo(() => Object.fromEntries(state.users.map(u => [u.id, u])), [state.users])

  useEffect(() => {
    if (!toast) return
    const tmr = setTimeout(() => setToast(''), 2600)
    return () => clearTimeout(tmr)
  }, [toast])

  // Keep always-mounted remote audio element in sync (reliable receiver playback path).
  useEffect(() => {
    const el = remoteAudioRef.current
    if (!el) return
    if (remoteStream) {
      if (el.srcObject !== remoteStream) el.srcObject = remoteStream
      el.muted = false
      el.volume = 1
      const p = el.play?.()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    } else {
      el.srcObject = null
    }
  }, [remoteStream, remoteStreamVersion])

  useEffect(() => {
    if (!currentUser) return
    if (selectedChatId) return
    const first = state.chats
      .filter(c => (c.members || []).includes(currentUser.id))
      .sort((a, b) => new Date(lastMessageAt(state, b.id)) - new Date(lastMessageAt(state, a.id)))[0]
    if (first) setSelectedChatId(first.id)
  }, [currentUser, selectedChatId, state])

  function notify(msg) { setToast(msg) }
  function lastMessageAt(st, chatId) {
    const m = [...st.messages].filter(x => x.chatId === chatId).sort((a,b)=> new Date(a.createdAt)-new Date(b.createdAt)).pop()
    return m?.createdAt || st.chats.find(c=>c.id===chatId)?.createdAt || now()
  }
  function lastMessageFor(chatId) {
    return [...state.messages].filter(x => x.chatId === chatId).sort((a,b)=> new Date(a.createdAt)-new Date(b.createdAt)).pop()
  }
  function unreadCount(chatId) {
    if (!currentUser) return 0
    return state.messages.filter(m => m.chatId === chatId && m.from !== currentUser.id && !(m.readBy || []).includes(currentUser.id) && !m.deleted).length
  }
  function chatTitle(chat) {
    if (!chat) return ''
    if (chat.type === 'group') return chat.name || t('group')
    const otherId = chat.members.find(id => id !== currentUser?.id)
    return usersById[otherId]?.name || t('directChat')
  }
  function chatAvatar(chat) {
    if (!chat) return { name: '?', src: '' }
    if (chat.type === 'group') return { name: chat.name || t('group'), src: '' }
    const otherId = chat.members.find(id => id !== currentUser?.id)
    const u = usersById[otherId]
    return { name: u?.name || '?', src: u?.avatar || '' }
  }
  function isChatMuted(chatId) {
    return ((currentUser?.mutedChats) || []).includes(chatId)
  }

  const visibleChats = useMemo(() => {
    if (!currentUser) return []
    const q = sidebarQuery.trim().toLowerCase()
    return state.chats
      .filter(c => (c.members || []).includes(currentUser.id))
      .map(c => ({ chat: c, last: lastMessageAt(state, c.id) }))
      .sort((a,b)=> new Date(b.last)-new Date(a.last))
      .map(x => x.chat)
      .filter(c => {
        if (!q) return true
        const title = chatTitle(c).toLowerCase()
        const last = lastMessageFor(c.id)
        const plain = last ? (decryptedPreviews[last.id] || (typeof last.text === 'string' && !last.text.startsWith('e2e:') ? last.text : '')) : ''
        return title.includes(q) || plain.toLowerCase().includes(q)
      })
  }, [state, currentUser, sidebarQuery, decryptedPreviews, lang])

  const activeChat = useMemo(() => state.chats.find(c => c.id === selectedChatId) || null, [state.chats, selectedChatId])
  const activeMessages = useMemo(() => {
    if (!activeChat) return []
    return state.messages.filter(m => m.chatId === activeChat.id).sort((a,b)=> new Date(a.createdAt)-new Date(b.createdAt))
  }, [state.messages, activeChat])

  useEffect(() => {
    if (!activeChat || !currentUser) return
    setState(s => ({
      ...s,
      messages: s.messages.map(m => {
        if (m.chatId !== activeChat.id || m.from === currentUser.id) return m
        const deliveredTo = Array.from(new Set([...(m.deliveredTo || []), currentUser.id]))
        const readBy = Array.from(new Set([...(m.readBy || []), currentUser.id]))
        return { ...m, deliveredTo, readBy }
      })
    }))
  }, [selectedChatId, activeChat?.id, currentUser?.id, state.messages.length])

  useEffect(() => {
    if (!activeChat) return
    setDraft('')
    setEditing(null)
  }, [activeChat?.id])

  const otherDirect = activeChat?.type === 'direct' ? usersById[activeChat.members.find(id => id !== currentUser?.id)] : null
  const headerAvatar = activeChat ? chatAvatar(activeChat) : { name: '?', src: '' }
  const headerName = activeChat ? chatTitle(activeChat) : ''
  const headerSub = activeChat
    ? (activeChat.type === 'group'
      ? `${(activeChat.members||[]).length} ${t('members')}`
      : (otherDirect?.status || t('directChat')))
    : ''

  useEffect(() => {
    let alive = true
    ;(async () => {
      const entries = {}
      for (const chat of chatsForUser(state, currentUser?.id)) {
        const last = [...state.messages].filter(m => m.chatId === chat.id).sort((a,b)=> new Date(a.createdAt)-new Date(b.createdAt)).pop()
        if (last && typeof last.text === 'string' && last.text.startsWith('e2e:')) {
          const plain = await decryptText(chat.id, last.text).catch(()=> '')
          if (plain) {
            entries[last.id] = plain
            primeDecryptCache(chat.id, last.text, plain)
          }
        }
      }
      if (alive) setDecryptedPreviews(entries)
    })()
    return () => { alive = false }
  }, [state.messages, state.chats, currentUser?.id])

  useEffect(() => { scrollRef.current?.scrollTo?.({ top: scrollRef.current.scrollHeight, behavior: 'smooth' }) }, [selectedChatId, activeMessages.length])

  function chatsForUser(st, userId) {
    if (!userId) return []
    return st.chats.filter(c => (c.members || []).includes(userId))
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
    setShowProfile(false); setShowSettings(false); setShowAdmin(false)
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
    const sysPlain = `${currentUser.name} ${t('createdGroup')}`
    const sysText = await encryptText(chat.id, sysPlain)
    primeDecryptCache(chat.id, sysText, sysPlain)
    setState(s => ({ ...s, chats: [...s.chats, chat], messages: [...s.messages, { id: uid(), chatId: chat.id, from: currentUser.id, type: 'system', text: sysText, fileName:'', fileData:'', createdAt: now(), editedAt:null, deleted:false, deliveredTo: members.filter(id=>id!==currentUser.id), readBy:[] }] }))
    setSelectedChatId(chat.id)
    setShowNewGroup(false)
    notify(t('groupCreated'))
  }

  function canSend(chat) {
    if (!chat || !currentUser) return false
    if (chat.type === 'direct') {
      const otherId = chat.members.find(id => id !== currentUser.id)
      if (!otherId || !usersById[otherId]) return false
      if ((currentUser.blocked || []).includes(otherId)) return false
      const otherUser = usersById[otherId]
      if ((otherUser.blocked || []).includes(currentUser.id)) return false
      return true
    }
    if (!(chat.members || []).includes(currentUser.id)) return false
    return (chat.permissions?.canSend || chat.members || []).includes(currentUser.id)
  }

  async function sendMessage(payload) {
    if (!activeChat || !currentUser) return
    if (!canSend(activeChat)) return notify(t('cannotSend'))
    const plainText = payload.text || ''
    const plainFileName = payload.fileName || ''
    const text = plainText ? await encryptText(activeChat.id, plainText) : ''
    const fileName = plainFileName ? await encryptText(activeChat.id, plainFileName) : ''
    if (text) primeDecryptCache(activeChat.id, text, plainText)
    if (fileName) primeDecryptCache(activeChat.id, fileName, plainFileName)
    const msg = { id: uid(), chatId: activeChat.id, from: currentUser.id, type: payload.type || 'text', text, fileName, fileData: payload.fileData || '', createdAt: now(), editedAt: null, deleted: false, deliveredTo: [], readBy: [] }
    setState(s => ({ ...s, messages: [...s.messages, msg] }))
    setDraft('')
    setEditing(null)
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

  function deleteMessage(msgId) {
    setState(s => ({ ...s, messages: s.messages.map(m => m.id === msgId ? { ...m, deleted: true, text: '', fileData:'', fileName:'' } : m) }))
  }

  function toggleBlock(userId) {
    const blocked = currentUser.blocked || []
    const next = blocked.includes(userId) ? blocked.filter(id => id !== userId) : [...blocked, userId]
    updateMe({ blocked: next })
    notify(next.includes(userId) ? t('blockedMsg') : t('unblockedMsg'))
  }

  async function leaveGroup(chatId) {
    const chat = state.chats.find(c => c.id === chatId)
    if (!chat) return
    const plain = `${currentUser.name} ${t('leftGroup')}`
    const text = await encryptText(chatId, plain)
    primeDecryptCache(chatId, text, plain)
    setState(s => ({
      ...s,
      chats: s.chats.map(c => c.id === chatId ? { ...c, members: c.members.filter(id => id !== currentUser.id), admins: (c.admins||[]).filter(id => id !== currentUser.id), permissions: { ...c.permissions, canSend: (c.permissions?.canSend||[]).filter(id=>id!==currentUser.id), canAdd: (c.permissions?.canAdd||[]).filter(id=>id!==currentUser.id) } } : c),
      messages: [...s.messages, { id: uid(), chatId, from: currentUser.id, type: 'system', text, fileName:'', fileData:'', createdAt: now(), editedAt:null, deleted:false, deliveredTo:[], readBy:[] }]
    }))
    setSelectedChatId(null)
  }

  function setGroupPerm(chatId, userId, perm, value) {
    setState(s => ({ ...s, chats: s.chats.map(c => {
      if (c.id !== chatId) return c
      const list = new Set((c.permissions && c.permissions[perm]) || [])
      if (value) list.add(userId); else list.delete(userId)
      return { ...c, permissions: { ...c.permissions, [perm]: Array.from(list) } }
    }) }))
  }

  async function handleFilePick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !activeChat) return
    const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'voice' : 'file'
    const reader = new FileReader()
    reader.onload = async () => {
      const data = String(reader.result || '')
      await sendMessage({ type: kind, text: file.name, fileName: file.name, fileData: data })
    }
    reader.readAsDataURL(file)
  }

  async function addGroupMember(chatId, memberId) {
    if (currentUser?.role !== 'admin' && !(state.chats.find(c => c.id === chatId)?.admins || []).includes(currentUser?.id)) return notify(t('noAccess'))
    if (!memberId || memberId === currentUser?.id) return
    const chat = state.chats.find(c => c.id === chatId)
    if (!chat || (chat.members || []).includes(memberId)) return
    const member = state.users.find(u => u.id === memberId)
    const plain = `${member?.name || (lang==='en'?'User':'Uživatel')}`
    const text = await encryptText(chatId, plain)
    primeDecryptCache(chatId, text, plain)
    setState(s => ({
      ...s,
      chats: s.chats.map(c => c.id === chatId ? {
        ...c,
        members: [...(c.members||[]), memberId],
        permissions: { ...(c.permissions||{}), canSend: [...new Set([...((c.permissions||{}).canSend || c.members || []), memberId])], canAdd: [...new Set([...((c.permissions||{}).canAdd || []), memberId])] },
      } : c),
      messages: [...s.messages, { id: uid(), chatId, from: currentUser.id, type: 'system', text, fileName: '', fileData: '', createdAt: now(), editedAt: null, deleted: false, deliveredTo: [memberId], readBy: [] }],
    }))
    notify(lang === 'en' ? 'Member added.' : 'Člen přidán.')
  }

  async function removeGroupMember(chatId, memberId) {
    const chat = state.chats.find(c => c.id === chatId)
    if (!chat) return
    const isAdmin = (chat.admins || []).includes(currentUser?.id) || currentUser?.role === 'admin'
    if (!isAdmin && memberId !== currentUser?.id) return notify(t('noAccess'))
    if (memberId === chat.createdBy) return notify(t('noAccess'))
    const member = state.users.find(u => u.id === memberId)
    const plain = `${member?.name || (lang==='en'?'User':'Uživatel')}`
    const text = await encryptText(chatId, plain)
    primeDecryptCache(chatId, text, plain)
    setState(s => ({
      ...s,
      chats: s.chats.map(c => c.id === chatId ? {
        ...c,
        members: (c.members||[]).filter(id => id !== memberId),
        admins: (c.admins||[]).filter(id => id !== memberId),
        permissions: { ...(c.permissions||{}), canSend: ((c.permissions||{}).canSend || []).filter(id => id !== memberId), canAdd: ((c.permissions||{}).canAdd || []).filter(id => id !== memberId) },
      } : c),
      messages: [...s.messages, { id: uid(), chatId, from: currentUser.id, type: 'system', text, fileName: '', fileData: '', createdAt: now(), editedAt: null, deleted: false, deliveredTo: [], readBy: [] }],
    }))
    if (memberId === currentUser?.id) setSelectedChatId(null)
    notify(lang === 'en' ? 'Member removed.' : 'Člen odebrán.')
  }

  function toggleMuteChat(chatId) {
    if (!currentUser) return
    const muted = ((currentUser.mutedChats) || []).includes(chatId)
    updateMe({ mutedChats: muted ? currentUser.mutedChats.filter(id => id !== chatId) : [...(currentUser.mutedChats||[]), chatId] })
    notify(muted ? t('chatUnmuted') : t('chatMuted'))
  }

  function submitReport(targetId, payload) {
    if (!currentUser || !targetId) return
    const report = {
      id: uid(),
      reporterId: currentUser.id,
      targetId,
      reasons: payload?.reasons || [],
      otherText: payload?.otherText || '',
      createdAt: now(),
      status: 'open',
      adminNote: '',
    }
    setState(s => ({ ...s, reports: [report, ...(s.reports||[])] }))
    setReportTargetId(null)
    notify(t('reportThanks'))
  }

  async function saveEdit() {
    if (!editing || !activeChat) return
    const text = draft.trim()
    if (!text) return
    const chatId = activeChat.id
    const encrypted = await encryptText(chatId, text)
    primeDecryptCache(chatId, encrypted, text)
    setState(s => ({ ...s, messages: s.messages.map(m => m.id === editing.id ? { ...m, text: encrypted, editedAt: now() } : m) }))
    setEditing(null)
    setDraft('')
    notify(t('msgEdited'))
  }

  function unlockMediaElements() {
    ;[mediaRef.current, remoteMediaRef.current, remoteAudioRef.current].forEach(el => {
      if (!el) return
      try { const p = el.play?.(); if (p && typeof p.catch === 'function') p.catch(() => {}) } catch {}
    })
  }

  function mergeActiveCallState(st, chatId) {
    const latest = loadState().activeCall
    const ac0 = st.activeCall
    if (!latest || !ac0 || latest.chatId !== chatId || ac0.chatId !== chatId) return ac0
    // Different call started: never resurrect an old call's signaling.
    if (ac0.startedAt !== latest.startedAt) return ac0
    const iceA = Array.isArray(ac0.ice) ? ac0.ice : []
    const iceB = Array.isArray(latest.ice) ? latest.ice : []
    const seen = new Set()
    const mergedIce = []
    for (const item of [...iceA, ...iceB]) {
      const k = item?.key
      if (!k || seen.has(k)) continue
      seen.add(k)
      mergedIce.push(item)
    }
    // Merge signaling fields by timestamp so an unrelated state write in one tab
    // can never clobber a fresh offer/answer/ICE written by the other tab.
    const merged = { ...latest, ...ac0, ice: mergedIce }
    const offer = (ac0.offer?.at || 0) >= (latest.offer?.at || 0) ? ac0.offer : latest.offer
    const answerCand = (ac0.answer?.at || 0) >= (latest.answer?.at || 0) ? ac0.answer : latest.answer
    merged.offer = offer || null
    merged.answer = (offer && answerCand && (answerCand.at || 0) < (offer.at || 0)) ? null : (answerCand || null)
    // `offer.type` is the SDP type ("offer"), not the call type ("voice"/"video").
    merged.type = (ac0.type === 'voice' || ac0.type === 'video') ? ac0.type : latest.type
    const ended = [ac0, latest].filter(x => x.status === 'ended' || x.status === 'declined')
    merged.status = ended.length
      ? ended.sort((a, b) => (b.endedAt || 0) - (a.endedAt || 0))[0].status
      : 'active'
    merged.acceptedBy = ac0.acceptedBy || latest.acceptedBy || null
    const share = (ac0.screenShareAt || 0) >= (latest.screenShareAt || 0) ? ac0 : latest
    merged.screenSharingBy = share.screenSharingBy ?? null
    merged.screenShareAt = share.screenShareAt || 0
    return merged
  }

  function stopCallStreams() {
    try { fallbackStopRef.current?.() } catch {}
    fallbackStopRef.current = null
    const local = localStreamRef.current
    const screen = screenStreamRef.current
    const remote = remoteStreamRef.current
    try { (local?.getTracks?.() || []).forEach(tr => tr.stop()) } catch {}
    try { (screen?.getTracks?.() || []).forEach(tr => tr.stop()) } catch {}
    try { (remote?.getTracks?.() || []).forEach(tr => tr.stop()) } catch {}
    try { pcRef.current?.close?.() } catch {}
    pcRef.current = null
    makingOfferRef.current = false
    pendingIceRef.current = []
    appliedRemoteDescRef.current = false
    seenIceRef.current = new Set()
    localStreamRef.current = null
    screenStreamRef.current = null
    remoteStreamRef.current = null
    if (mediaRef.current) mediaRef.current.srcObject = null
    if (remoteMediaRef.current) remoteMediaRef.current.srcObject = null
    setCallStream(null)
    setScreenStream(null)
    setRemoteStream(null)
    setRemoteStreamVersion(v => v + 1)
    setRtcConnected(false)
    setFallbackFrame(null)
    setFallbackActive(false)
    setMicMuted(false)
    setCamOff(false)
  }

  function createPeerConnection(chatId) {
    try { pcRef.current?.close?.() } catch {}
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:global.stun.twilio.com:3478'] },
      ],
      iceCandidatePoolSize: 4,
    })
    pcRef.current = pc
    const remote = new MediaStream()
    remoteStreamRef.current = remote
    setRemoteStream(remote)
    setRtcConnected(false)
    setFallbackFrame(null)
    setFallbackActive(false)

    const markConnected = () => {
      setRtcConnected(true)
      setFallbackActive(false)
      setFallbackFrame(null)
    }
    pc.ontrack = (ev) => {
      const target = remoteStreamRef.current || remote
      // Add tracks to the stable stream object so already-attached audio/video elements
      // start receiving media without needing a srcObject swap (important for autoplay).
      if (ev.streams && ev.streams[0]) {
        ev.streams[0].getTracks().forEach(track => {
          if (!target.getTracks().some(t => t.id === track.id)) target.addTrack(track)
          try { track.onunmute = () => { markConnected(); try { unlockMediaElements() } catch {} } } catch {}
        })
      } else if (ev.track) {
        if (!target.getTracks().some(t => t.id === ev.track.id)) target.addTrack(ev.track)
        try { ev.track.onunmute = () => { markConnected(); try { unlockMediaElements() } catch {} } } catch {}
      }
      // Keep stable stream as playback ref. Bump a version so CallModal re-checks
      // track counts (MediaStream identity doesn't change when tracks are added).
      remoteStreamRef.current = target
      setRemoteStream(target)
      setRemoteStreamVersion(v => v + 1)
      if (target.getTracks().some(tr => tr.readyState === 'live' && !tr.muted)) markConnected()
      try { unlockMediaElements() } catch {}
      // Also nudge playback after a tick in case elements mounted later.
      setTimeout(() => { try { unlockMediaElements() } catch {} }, 0)
      setTimeout(() => { try { unlockMediaElements() } catch {} }, 250)
      setTimeout(() => { try { unlockMediaElements() } catch {} }, 1000)
    }

    pc.onicecandidate = (ev) => {
      if (!ev.candidate) return
      const cand = ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate
      setState(st => {
        const ac = mergeActiveCallState(st, chatId) || st.activeCall
        if (!ac || ac.chatId !== chatId || ac.status !== 'active') return st
        const list = Array.isArray(ac.ice) ? ac.ice : []
        const key = JSON.stringify({ from: currentUser.id, candidate: cand.candidate, sdpMid: cand.sdpMid, sdpMLineIndex: cand.sdpMLineIndex })
        if (list.some(x => x.key === key)) return st
        return { ...st, activeCall: { ...ac, ice: [...list, { key, from: currentUser.id, candidate: cand, at: Date.now() }] } }
      })
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' || pc.connectionState === 'completed') markConnected()
      if (pc.connectionState === 'failed') {
        console.warn('Peer connection failed, restarting ICE')
        try { pc.restartIce?.() } catch {}
      }
    }
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') markConnected()
    }
    return pc
  }

  async function attachLocalTracks(pc, stream) {
    if (!pc || !stream) return
    const existing = pc.getSenders?.() || []
    stream.getTracks().forEach(track => {
      const already = existing.find(s => s.track && s.track.kind === track.kind)
      if (already) {
        try { already.replaceTrack(track) } catch { pc.addTrack(track, stream) }
      } else {
        pc.addTrack(track, stream)
      }
    })
  }

  async function ensureLocalMedia(type) {
    const existing = localStreamRef.current
    if (existing) {
      const hasAudio = existing.getAudioTracks().length > 0
      const hasVideo = existing.getVideoTracks().length > 0
      if (hasAudio && (type !== 'video' || hasVideo)) {
        setCallStream(existing)
        return existing
      }
      // Need to upgrade (e.g. have audio-only but video requested)
      if (type === 'video' && hasAudio && !hasVideo) {
        try {
          const vs = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } })
          vs.getVideoTracks().forEach(tr => existing.addTrack(tr))
          localStreamRef.current = existing
          setCallStream(new MediaStream(existing.getTracks()))
          return existing
        } catch (e) {
          if (e?.message !== 'media-timeout') notify(t('mediaDenied'))
          setCallStream(existing)
          return existing
        }
      }
    }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no media')
    const constraints = type === 'video'
      ? { audio: true, video: { width: { ideal: 1280 }, height: { ideal: 720 } } }
      : { audio: true, video: false }
    try {
      const mediaPromise = navigator.mediaDevices.getUserMedia(constraints)
      const timeoutPromise = new Promise((_, rej) => setTimeout(() => rej(new Error('media-timeout')), 5000))
      const s = await Promise.race([mediaPromise, timeoutPromise])
      localStreamRef.current = s
      setCallStream(s)
      return s
    } catch (e) {
      // keep call alive without local stream
      if (e?.message !== 'media-timeout') notify(t('mediaDenied'))
      return localStreamRef.current || null
    }
  }

  async function startCall(type) {
    if (!activeChat) return
    unlockMediaElements() // user gesture (best effort)
    fallbackAudioCtxRef.current = ensureAudioContext(fallbackAudioCtxRef.current)
    stopCallStreams()
    appliedRemoteDescRef.current = false
    pendingIceRef.current = []
    seenIceRef.current = new Set()
    setCall({ chatId: activeChat.id, type, from: currentUser.id, incoming: false })
    setMicMuted(false); setCamOff(false)

    // Create PC + remote stream synchronously during the user gesture so we can
    // prime audio/video playback before any await breaks the gesture context.
    const pc = createPeerConnection(activeChat.id)
    const remote = remoteStreamRef.current
    if (remoteAudioRef.current) {
      try { remoteAudioRef.current.srcObject = remote; remoteAudioRef.current.muted = false; const p = remoteAudioRef.current.play?.(); if (p && typeof p.catch === 'function') p.catch(()=>{}) } catch {}
    }
    if (mediaRef.current && remote) {
      try { if (mediaRef.current.srcObject !== remote) mediaRef.current.srcObject = remote; const p = mediaRef.current.play?.(); if (p && typeof p.catch === 'function') p.catch(()=>{}) } catch {}
    }

    const payload = {
      chatId: activeChat.id,
      type,
      from: currentUser.id,
      to: (activeChat.members || []).find(id => id !== currentUser.id) || null,
      startedAt: now(),
      status: 'active',
      acceptedBy: null,
      offer: null,
      answer: null,
      ice: [],
      screenSharingBy: null,
      screenShareAt: 0,
    }
    setState(st => ({ ...st, activeCall: payload, callLog: [{ id: uid(), chatId: activeChat.id, from: currentUser.id, type, at: now() }, ...(st.callLog||[])] }))

    const stream = await ensureLocalMedia(type)
    if (stream) {
      // make sure tracks are enabled according to UI state
      stream.getAudioTracks().forEach(tr => { tr.enabled = true })
      stream.getVideoTracks().forEach(tr => { tr.enabled = type === 'video' })
    }
    if (stream) await attachLocalTracks(pc, stream)
    // Guarantee audio/video m-lines even when local media is unavailable or denied.
    const senders = pc.getSenders?.() || []
    if (!senders.some(s => s.track?.kind === 'audio')) pc.addTransceiver('audio', { direction: 'recvonly' })
    if (type === 'video' && !senders.some(s => s.track?.kind === 'video')) pc.addTransceiver('video', { direction: 'recvonly' })
    // Re-prime after await (some browsers need the element to exist after modal mount)
    try { unlockMediaElements() } catch {}
    try {
      makingOfferRef.current = true
      const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: type === 'video' })
      await pc.setLocalDescription(offer)
      const offerPayload = { type: pc.localDescription.type, sdp: pc.localDescription.sdp, from: currentUser.id, at: Date.now() }
      setState(st => {
        const ac = mergeActiveCallState(st, activeChat.id) || st.activeCall
        if (!ac || ac.chatId !== activeChat.id || ac.status !== 'active') return st
        return { ...st, activeCall: { ...ac, offer: offerPayload, from: currentUser.id, type } }
      })
    } catch (e) {
      console.error('startCall offer failed', e)
      notify(t('mediaDenied'))
    } finally {
      makingOfferRef.current = false
    }
  }

  function endCall() {
    const endedChatId = call?.chatId
    stopCallStreams()
    setCall(null)
    setState(st => {
      if (!st.activeCall) return st
      if (endedChatId && st.activeCall.chatId !== endedChatId) return st
      return { ...st, activeCall: null }
    })
  }

  function toggleMic() {
    const stream = localStreamRef.current || callStream
    if (!stream) return
    const next = !micMuted
    stream.getAudioTracks().forEach(tr => { tr.enabled = !next })
    setMicMuted(next)
  }
  async function toggleCam() {
    const stream = localStreamRef.current || callStream
    if (!stream) return
    let videoTracks = stream.getVideoTracks()
    // If no video track exists (e.g. audio call upgraded) try to obtain one
    if (videoTracks.length === 0 && call?.type === 'video') {
      try {
        const vs = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } } })
        const vTrack = vs.getVideoTracks()[0]
        if (vTrack) {
          stream.addTrack(vTrack)
          localStreamRef.current = stream
          setCallStream(new MediaStream(stream.getTracks()))
          const sender = pcRef.current?.getSenders?.().find(s => s.track?.kind === 'video')
          if (sender) await sender.replaceTrack(vTrack)
          else pcRef.current?.addTrack?.(vTrack, stream)
          setCamOff(false)
          return
        }
      } catch {
        notify(t('mediaDenied'))
        return
      }
    }
    const next = !camOff
    videoTracks = (localStreamRef.current || callStream || stream).getVideoTracks()
    videoTracks.forEach(tr => { tr.enabled = !next })
    setCamOff(next)
  }
  async function startScreenShare() {
    if (!call || call.type !== 'video') return
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      const track = s.getVideoTracks()[0]
      if (!track) { try { s.getTracks().forEach(t=>t.stop()) } catch {} ; return }
      screenStreamRef.current = s
      setScreenStream(s)
      track.onended = () => { stopScreenShare().catch(()=>{}) }

      const pc = pcRef.current
      let sender = pc?.getSenders?.().find(sn => sn.track?.kind === 'video')
      if (sender) {
        await sender.replaceTrack(track)
      } else if (pc) {
        pc.addTrack(track, s)
        sender = pc.getSenders?.().find(sn => sn.track === track) || null
      }
      // renegotiate so the remote side sees the new/replaced track reliably
      if (pc && call?.chatId) {
        try {
          makingOfferRef.current = true
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          const offerAt = Date.now()
          const offerPayload = { type: pc.localDescription.type, sdp: pc.localDescription.sdp, from: currentUser.id, at: offerAt }
          setState(st => {
            const ac = mergeActiveCallState(st, call.chatId) || st.activeCall
            if (!ac || ac.chatId !== call.chatId || ac.status !== 'active') return st
            return { ...st, activeCall: { ...ac, offer: offerPayload, answer: null, screenSharingBy: currentUser?.id || null, screenShareAt: offerAt } }
          })
        } finally {
          makingOfferRef.current = false
        }
      } else {
        setState(st => {
          const ac = mergeActiveCallState(st, call.chatId) || st.activeCall
          if (!ac || ac.chatId !== call.chatId) return st
          return { ...st, activeCall: { ...ac, screenSharingBy: currentUser?.id || null, screenShareAt: Date.now() } }
        })
      }
    } catch (e) {
      if (e?.name !== 'NotAllowedError') console.error(e)
      notify(t('screenShareDenied'))
    }
  }

  async function stopScreenShare() {
    const currentScreen = screenStreamRef.current || screenStream
    try { (currentScreen?.getTracks?.() || []).forEach(tr => tr.stop()) } catch {}
    screenStreamRef.current = null
    setScreenStream(null)

    const local = localStreamRef.current || callStream
    const camTrack = local?.getVideoTracks?.()[0] || null
    const sender = pcRef.current?.getSenders?.().find(sn => sn.track?.kind === 'video')
    if (sender) {
      try { await sender.replaceTrack(camTrack || null) } catch {}
    }
    if (camTrack) camTrack.enabled = !camOff

    // renegotiate after restoring camera
    const pc = pcRef.current
    if (pc && call?.chatId) {
      try {
        makingOfferRef.current = true
        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)
        const offerAt = Date.now()
        const offerPayload = { type: pc.localDescription.type, sdp: pc.localDescription.sdp, from: currentUser.id, at: offerAt }
        setState(st => {
          const ac = mergeActiveCallState(st, call.chatId) || st.activeCall
          if (!ac || ac.chatId !== call.chatId || ac.status !== 'active') return st
          return { ...st, activeCall: { ...ac, offer: offerPayload, answer: null, screenSharingBy: ac.screenSharingBy === currentUser?.id ? null : ac.screenSharingBy, screenShareAt: offerAt } }
        })
      } catch (e) {
        console.error('screen share stop renegotiation failed', e)
        setState(st => {
          const ac = mergeActiveCallState(st, call.chatId) || st.activeCall
          if (!ac || ac.chatId !== call.chatId) return st
          return { ...st, activeCall: { ...ac, screenSharingBy: ac.screenSharingBy === currentUser?.id ? null : ac.screenSharingBy, screenShareAt: Date.now() } }
        })
      } finally {
        makingOfferRef.current = false
      }
    } else {
      setState(st => {
        const ac = st.activeCall
        if (!ac || !call || ac.chatId !== call.chatId) return st
        if (ac.screenSharingBy !== currentUser?.id) return st
        return { ...st, activeCall: { ...ac, screenSharingBy: null, screenShareAt: Date.now() } }
      })
    }
  }

  function openDirectChat(userId) {
    if (!userId || !currentUser || userId === currentUser.id) return
    const existing = state.chats.find(c => c.type === 'direct' && c.members.includes(currentUser.id) && c.members.includes(userId))
    if (existing) { setSelectedChatId(existing.id); return }
    ensureDirectChat(userId)
  }

  function onAvatarContext(e, userId) {
    e.preventDefault()
    if (!userId || userId === currentUser?.id) return
    setContextMenu({ x: e.clientX, y: e.clientY, userId })
  }

  function toggleGlobalNotifs() {
    const next = !currentUser.notificationsOff
    updateMe({ notificationsOff: next })
    notify(next ? t('notifOff') : t('notifOn'))
  }
  function toggle2fa() {
    const next = !currentUser.twoFactor
    updateMe({ twoFactor: next })
    notify(next ? t('twofaOn') : t('twofaOff'))
  }

  function adminSetReportStatus(reportId, status) {
    if (currentUser?.role !== 'admin') return notify(t('noAccess'))
    setState(s => ({ ...s, reports: (s.reports || []).map(r => r.id === reportId ? { ...r, status } : r) }))
  }
  function adminSaveReportNote(reportId, note) {
    if (currentUser?.role !== 'admin') return notify(t('noAccess'))
    setState(s => ({ ...s, reports: (s.reports || []).map(r => r.id === reportId ? { ...r, adminNote: note } : r) }))
    notify(t('noteSaved'))
  }
  function adminDeleteUser(userId) {
    if (currentUser?.role !== 'admin') return notify(t('noAccess'))
    if (userId === currentUser.id) return notify(t('cannotDeleteSelf'))
    const target = state.users.find(u => u.id === userId)
    if (!target) return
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
      })).filter(c => (c.members || []).length > 0)
      return { ...s, users, chats }
    })
    notify(t('userDeleted'))
  }

  // ---------- CROSS-TAB CALL SIGNALING (local demo) ----------
  useEffect(() => {
    if (!currentUser) return
    const active = state.activeCall
    if (!active) return
    if (active.status !== 'active') return
    if (active.from === currentUser.id) return
    const started = new Date(active.startedAt || 0).getTime()
    if (!started || Date.now() - started > 5 * 60 * 1000) return
    const chat = (state.chats || []).find(c => c.id === active.chatId)
    if (!chat || !(chat.members || []).includes(currentUser.id)) return
    if (call && call.chatId === active.chatId) return
    // Only show incoming prompt when there is an offer but no answer yet (ringing)
    if (!active.offer || active.answer) return
    setCall({ chatId: active.chatId, type: active.type, incoming: true, from: active.from, startedAt: active.startedAt })
  }, [state.activeCall, currentUser?.id, state.chats, call])

  useEffect(() => {
    if (!call) return
    const active = state.activeCall
    if (!active) {
      stopCallStreams()
      setCall(null)
      notify(t('callEnded'))
      return
    }
    if (active.chatId === call.chatId && active.status === 'declined') {
      stopCallStreams()
      setCall(null)
      notify(t('callDeclined'))
    }
  }, [state.activeCall])

  // WebRTC signaling sync via shared localStorage state (cross-tab demo)
  useEffect(() => {
    if (!call || call.incoming) return
    const active = state.activeCall
    if (!active || active.chatId !== call.chatId || active.status !== 'active') return
    const pc = pcRef.current
    if (!pc) return

    ;(async () => {
      // If we are the caller and an answer arrived, apply it.
      if (active.answer && active.answer.from && active.answer.from !== currentUser.id) {
        const isNewAnswer = !appliedRemoteDescRef.current || (pc.currentRemoteDescription?.sdp !== active.answer.sdp)
        if (isNewAnswer && pc.signalingState === 'have-local-offer') {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription({ type: active.answer.type, sdp: active.answer.sdp }))
            appliedRemoteDescRef.current = true
            for (const item of pendingIceRef.current) {
              try { await pc.addIceCandidate(new RTCIceCandidate(item)) } catch {}
            }
            pendingIceRef.current = []
          } catch (e) {
            console.error('apply answer failed', e)
          }
        }
      }

      // If we are the callee and a new offer arrives (renegotiation like screen share), answer it.
      if (active.offer && active.offer.from && active.offer.from !== currentUser.id) {
        const currentRemoteSdp = pc.currentRemoteDescription?.sdp
        const offerSdp = active.offer.sdp
        const isNewOffer = offerSdp && offerSdp !== currentRemoteSdp
        const canAcceptOffer = !makingOfferRef.current && (pc.signalingState === 'stable' || pc.signalingState === 'have-remote-offer')
        if (isNewOffer && canAcceptOffer) {
          try {
            await pc.setRemoteDescription(new RTCSessionDescription({ type: active.offer.type, sdp: active.offer.sdp }))
            // flush any pending ICE now that remote desc is set
            for (const item of pendingIceRef.current) {
              try { await pc.addIceCandidate(new RTCIceCandidate(item)) } catch {}
            }
            pendingIceRef.current = []
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            const answerPayload = { type: pc.localDescription.type, sdp: pc.localDescription.sdp, from: currentUser.id, at: Date.now() }
            setState(st => {
              const ac = mergeActiveCallState(st, call.chatId) || st.activeCall
              if (!ac || ac.chatId !== call.chatId || ac.status !== 'active') return st
              // only publish if this answers the current offer
              if (ac.offer?.sdp !== offerSdp) return st
              return { ...st, activeCall: { ...ac, answer: answerPayload } }
            })
          } catch (e) {
            console.error('renegotiation answer failed', e)
          }
        }
      }

      // Apply remote ICE candidates
      const list = Array.isArray(active.ice) ? active.ice : []
      for (const item of list) {
        if (!item || item.from === currentUser.id) continue
        if (seenIceRef.current.has(item.key)) continue
        seenIceRef.current.add(item.key)
        try {
          if (pc.remoteDescription && pc.remoteDescription.type) {
            await pc.addIceCandidate(new RTCIceCandidate(item.candidate))
          } else {
            pendingIceRef.current.push(item.candidate)
          }
        } catch (e) {
          // ignore stale candidates
        }
      }
    })()
  }, [state.activeCall, call, currentUser?.id])

  // Fallback media transport (cross-tab) when WebRTC ICE cannot establish a connection.
  const activeCallInfo = state.activeCall
  const remoteCallUserId = activeCallInfo
    ? (activeCallInfo.from === currentUser?.id ? activeCallInfo.to : activeCallInfo.from)
    : null

  useEffect(() => {
    if (!call || call.incoming || rtcConnected || (!callStream && !screenStream) || !currentUser?.id) return
    let cancelled = false
    // WebRTC gets a short head start; fallback keeps audio/video alive when ICE fails.
    const tmr = setTimeout(() => {
      if (cancelled) return
      try { fallbackStopRef.current?.() } catch {}
      fallbackStopRef.current = startFallbackPublisher({
        localStream: callStream || new MediaStream(),
        screenStream,
        userId: currentUser.id,
        chatId: call.chatId,
        audioCtx: fallbackAudioCtxRef.current,
      })
    }, 350)
    return () => { cancelled = true; clearTimeout(tmr) }
  }, [call?.chatId, call?.incoming, rtcConnected, callStream, screenStream, currentUser?.id])

  // Stop fallback publisher as soon as the call ends or WebRTC takes over.
  useEffect(() => {
    if (call && !call.incoming && !rtcConnected) return
    try { fallbackStopRef.current?.() } catch {}
    fallbackStopRef.current = null
  }, [call?.chatId, call?.incoming, rtcConnected])

  useEffect(() => {
    if (!call || call.incoming || !remoteCallUserId || rtcConnected) return
    return startFallbackListener({
      remoteUserId: remoteCallUserId,
      chatId: call.chatId,
      audioCtx: fallbackAudioCtxRef.current,
      onAudio: () => setFallbackActive(true),
      onFrame: (dataUrl) => { setFallbackFrame(dataUrl); setFallbackActive(true) },
    })
  }, [call?.chatId, call?.incoming, remoteCallUserId, rtcConnected])

  async function acceptIncomingCall() {
    if (!call || !call.incoming) return
    unlockMediaElements() // user gesture: allow playback when remote tracks arrive
    fallbackAudioCtxRef.current = ensureAudioContext(fallbackAudioCtxRef.current)
    const active = (loadState().activeCall) || state.activeCall
    if (!active || active.chatId !== call.chatId || !active.offer) {
      notify(t('callEnded'))
      setCall(null)
      return
    }
    setMicMuted(false); setCamOff(false)
    appliedRemoteDescRef.current = false
    pendingIceRef.current = []
    seenIceRef.current = new Set()
    const pc = createPeerConnection(call.chatId)
    // Prime remote playback during the Accept user gesture (critical for receiver audio/video).
    const remote = remoteStreamRef.current
    if (remote) {
      if (remoteAudioRef.current) {
        try { if (remoteAudioRef.current.srcObject !== remote) remoteAudioRef.current.srcObject = remote; remoteAudioRef.current.muted = false; remoteAudioRef.current.volume = 1; const p = remoteAudioRef.current.play?.(); if (p && typeof p.catch === 'function') p.catch(()=>{}) } catch {}
      }
      if (mediaRef.current) {
        try { if (mediaRef.current.srcObject !== remote) mediaRef.current.srcObject = remote; const p = mediaRef.current.play?.(); if (p && typeof p.catch === 'function') p.catch(()=>{}) } catch {}
      }
    }
    const stream = await ensureLocalMedia(call.type)
    if (stream) {
      stream.getAudioTracks().forEach(tr => { tr.enabled = true })
      stream.getVideoTracks().forEach(tr => { tr.enabled = call.type === 'video' })
      await attachLocalTracks(pc, stream)
    }
    try {
      await pc.setRemoteDescription(new RTCSessionDescription({ type: active.offer.type, sdp: active.offer.sdp }))
      appliedRemoteDescRef.current = true
      // add any ICE already received
      const latest = (loadState().activeCall) || active
      const existingIce = Array.isArray(latest.ice) ? latest.ice : (Array.isArray(active.ice) ? active.ice : [])
      for (const item of existingIce) {
        if (!item || item.from === currentUser.id) continue
        if (seenIceRef.current.has(item.key)) continue
        seenIceRef.current.add(item.key)
        try { await pc.addIceCandidate(new RTCIceCandidate(item.candidate)) } catch {}
      }
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      const answerPayload = { type: pc.localDescription.type, sdp: pc.localDescription.sdp, from: currentUser.id, at: Date.now() }
      setState(st => {
        const ac = mergeActiveCallState(st, call.chatId) || st.activeCall
        if (!ac || ac.chatId !== call.chatId) return st
        return { ...st, activeCall: { ...ac, answer: answerPayload, acceptedBy: currentUser.id } }
      })
      setCall(c => c ? { ...c, incoming: false } : c)
      // nudge playback (remote track may arrive slightly later; ontrack also plays)
      setTimeout(unlockMediaElements, 0)
      setTimeout(unlockMediaElements, 300)
      setTimeout(unlockMediaElements, 1000)
    } catch (e) {
      console.error('acceptIncomingCall failed', e)
      notify(t('mediaDenied'))
      stopCallStreams()
      setCall(null)
    }
  }

  function declineIncomingCall() {
    if (!call || !call.incoming) return
    setState(st => ({ ...st, activeCall: st.activeCall && st.activeCall.chatId === call.chatId ? { ...st.activeCall, status: 'declined', declinedBy: currentUser?.id, endedAt: now() } : st.activeCall }))
    stopCallStreams()
    setCall(null)
  }

  function handleSendSubmit(e) {
    e.preventDefault()
    if (editing) { saveEdit(); return }
    const text = draft.trim()
    if (!text) return
    sendMessage({ type: 'text', text })
  }

  function beginEdit(msg) {
    if (!msg || msg.deleted) return
    setEditing(msg)
    const raw = msg.text || ''
    if (typeof raw === 'string' && raw.startsWith('e2e:')) {
      decryptText(activeChat.id, raw).then(v => setDraft(v)).catch(() => setDraft(''))
    } else {
      setDraft(raw)
    }
  }

  function MessageBubble({ msg, mine, sender, showName }) {
    const text = useDecryptedText(activeChat?.id || msg.chatId, msg.text)
    const caption = useDecryptedText(activeChat?.id || msg.chatId, msg.fileName || '')
    const [menuOpen, setMenuOpen] = useState(false)
    if (msg.type === 'system') {
      return <div className="system-msg"><span>{text}</span></div>
    }
    const canEdit = mine && !msg.deleted && (msg.type === 'text')
    const canDelete = mine && !msg.deleted
    return (
      <div className={`msg-row ${mine ? 'mine' : ''}`}>
        {!mine && (
          <div className="avatar-click" onClick={(e) => { e.stopPropagation(); if (sender) setProfileUserId(sender.id) }} onContextMenu={(e) => { if (sender) onAvatarContext(e, sender.id) }}>
            <Avatar name={sender?.name || '?'} src={sender?.avatar} size={30} />
          </div>
        )}
        <div className={`bubble ${mine ? 'mine' : 'theirs'} ${msg.deleted ? 'deleted' : ''}`}>
          {!mine && showName && sender && (
            <div className="bubble-sender clickable" onClick={(e) => { e.stopPropagation(); setProfileUserId(sender.id) }} onContextMenu={(e) => onAvatarContext(e, sender.id)}>{sender.name}</div>
          )}
          {msg.deleted ? (
            <div className="bubble-text muted">{t('messageDeleted')}</div>
          ) : (
            <>
              {msg.type === 'text' && <div className="bubble-text">{text}</div>}
              {msg.type === 'image' && msg.fileData && <div className="bubble-media"><img src={msg.fileData} alt={caption || t('imageLabel')} /></div>}
              {msg.type === 'video' && msg.fileData && <div className="bubble-media"><video src={msg.fileData} controls /></div>}
              {msg.type === 'voice' && msg.fileData && <div className="bubble-media voice-media"><audio src={msg.fileData} controls preload="metadata" /></div>}
              {msg.type === 'voice' && !msg.fileData && text && <div className="bubble-text">{text}</div>}
              {msg.type === 'file' && msg.fileData && <div className="bubble-file"><a href={msg.fileData} download={caption || 'file'}>{caption || t('fileLabel')}</a></div>}
              {caption && msg.type !== 'file' && msg.type !== 'text' && msg.type !== 'voice' && <div className="bubble-caption">{caption}</div>}
            </>
          )}
          <div className="bubble-meta">
            {msg.editedAt && !msg.deleted && <span className="edited">{t('edited')}</span>}
            <span title={fmtDateTime(msg.createdAt)}>{fmtDateTime(msg.createdAt)}</span>
            {mine && !msg.deleted && <StatusTicks msg={msg} t={t} />}
            {(canEdit || canDelete) && (
              <span className="bubble-actions">
                <button className="bubble-action-btn" onClick={() => setMenuOpen(v=>!v)} title={t('options')}><Icon name="more" /></button>
                {menuOpen && (
                  <span className="bubble-menu">
                    {canEdit && <button onClick={() => { setMenuOpen(false); beginEdit(msg) }}>{t('editMsg')}</button>}
                    {canDelete && <button className="danger" onClick={() => { setMenuOpen(false); deleteMessage(msg.id) }}>{t('deleteMsg')}</button>}
                  </span>
                )}
              </span>
            )}
          </div>
        </div>
      </div>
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
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>
    )
  }

  return (
    <div className="app" onClick={() => setContextMenu(null)}>
      <aside className="sidebar">
        <div className="sidebar-top">
          <div className="brand">
            <img src="/icon.svg" alt="" className="brand-icon" />
            <span>JSYTM</span>
          </div>
          <div className="sidebar-top-actions">
            <button className="icon-btn" title={t('newChat')} onClick={() => setShowNewChat(true)}><Icon name="plus" /></button>
            <button className="icon-btn" title={t('newGroup')} onClick={() => setShowNewGroup(true)}><Icon name="users" /></button>
            <button className="icon-btn" title={t('settings')} onClick={() => setShowSettings(true)}><Icon name="settings" /></button>
          </div>
        </div>

        <div className="sidebar-search">
          <div className="search-wrap">
            <span className="search-icon"><Icon name="search" /></span>
            <input className="search-input" placeholder={t('searchChats')} value={sidebarQuery} onChange={e => setSidebarQuery(e.target.value)} />
          </div>
        </div>

        <div className="chat-list">
          {visibleChats.length === 0 && <div className="empty-list">{t('noChats')}</div>}
          {visibleChats.map(chat => {
            const last = lastMessageFor(chat.id)
            const preview = last ? (last.deleted ? t('messageDeleted') : ((last.type === 'text' || (last.type === 'voice' && !last.fileData)) ? (decryptedPreviews[last.id] || (typeof last.text === 'string' && last.text.startsWith('e2e:') ? t('encryptedPlaceholder') : last.text)) : (last.type === 'image' ? '[' + t('imageLabel') + ']' : last.type === 'video' ? '[' + t('videoLabel') + ']' : last.type === 'voice' ? '[' + t('voiceMsg') + ']' : '[' + t('fileLabel') + ']'))) : ''
            const active = chat.id === selectedChatId
            const muted = ((currentUser?.mutedChats) || []).includes(chat.id)
            const unread = unreadCount(chat.id)
            const av = chatAvatar(chat)
            return (
              <button key={chat.id} className={`chat-item ${active ? 'active' : ''}`} onClick={() => setSelectedChatId(chat.id)}>
                <Avatar name={av.name} src={av.src} size={44} />
                <div className="chat-item-main">
                  <div className="chat-item-top">
                    <span className="chat-item-name">{chatTitle(chat)}</span>
                    <span className="chat-item-time">{last ? fmtDateTime(last.createdAt) : ''}</span>
                  </div>
                  <div className="chat-item-bottom">
                    <span className="chat-item-preview">{preview}</span>
                    <span className="chat-item-meta">
                      {muted && <span className="muted-dot" title={t('mute')}> <Icon name="bell" /></span>}
                      {unread > 0 && <span className="unread-badge">{unread}</span>}
                    </span>
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        <div className="sidebar-me" onClick={() => setShowProfile(true)} role="button" tabIndex={0}>
          <Avatar name={currentUser.name} src={currentUser.avatar} size={40} />
          <div className="sidebar-me-meta">
            <div className="sidebar-me-name">{currentUser.name}</div>
            <div className="sidebar-me-status">{currentUser.status || t('setStatus')}</div>
          </div>
          <button className="icon-btn ghost" title={t('logout')} onClick={(e) => { e.stopPropagation(); logout() }}><Icon name="logout" /></button>
        </div>
      </aside>

      <main className="main">
        {!activeChat ? (
          <div className="empty-main">
            <img src="/icon.svg" alt="" className="empty-logo" />
            <h2>{t('welcome')}</h2>
            <p className="muted">{t('welcomeText')}</p>
            <div className="empty-main-actions">
              <button className="btn primary" onClick={() => setShowNewChat(true)}><Icon name="plus" /> {t('startChat')}</button>
              <button className="btn secondary" onClick={() => setShowNewGroup(true)}><Icon name="users" /> {t('newGroup')}</button>
            </div>
          </div>
        ) : (
          <>
            <header className="chat-header">
              <div className="chat-header-left">
                <button className="chat-header-peer" onClick={() => { if (activeChat.type === 'group') setGroupInfoChatId(activeChat.id); else if (otherDirect) setProfileUserId(otherDirect.id) }}>
                  <Avatar name={headerAvatar.name} src={headerAvatar.src} size={42} />
                  <div>
                    <div className="chat-header-name">{headerName}</div>
                    <div className="chat-header-sub">{headerSub}</div>
                  </div>
                </button>
              </div>
              <div className="chat-header-actions">
                <button className={`icon-btn ${isChatMuted(activeChat.id) ? 'muted-active' : ''}`} title={isChatMuted(activeChat.id) ? t('unmute') : t('mute')} onClick={() => toggleMuteChat(activeChat.id)}><Icon name="bell" /></button>
                <button className="icon-btn" title={t('call')} onClick={() => startCall('voice')}><Icon name="phone" /></button>
                <button className="icon-btn" title={t('videoCall')} onClick={() => startCall('video')}><Icon name="video" /></button>
                {activeChat.type === 'group' && <button className="icon-btn" title={t('groupInfo')} onClick={() => setGroupInfoChatId(activeChat.id)}><Icon name="users" /></button>}
              </div>
            </header>

            <div className="messages" ref={scrollRef}>
              {activeMessages.length === 0 && <div className="empty-chat">{t('noMessages')}</div>}
              {activeMessages.map(m => (
                <MessageBubble
                  key={m.id}
                  msg={m}
                  mine={m.from === currentUser.id}
                  sender={usersById[m.from]}
                  showName={activeChat.type === 'group'}
                />
              ))}
            </div>

            {editing && (
              <div className="editing-bar">
                <span>{t('editMsg')}</span>
                <button className="link-btn" onClick={() => { setEditing(null); setDraft('') }}>{t('cancel')}</button>
              </div>
            )}

            <form className="composer" onSubmit={handleSendSubmit}>
              <input ref={fileRef} type="file" style={{ display: 'none' }} accept="image/*,video/*,audio/*,.pdf,.txt,.zip,.doc,.docx" onChange={handleFilePick} />
              <button type="button" className="icon-btn" title={t('attachFile')} onClick={() => fileRef.current?.click()} disabled={!canSend(activeChat)}><Icon name="image" /></button>
              <button type="button" className="icon-btn" title={t('recordVoice')} onClick={() => setShowVoice(true)} disabled={!canSend(activeChat)}><Icon name="mic" /></button>
              <input
                className="composer-input"
                placeholder={canSend(activeChat) ? t('typeMessage') : t('cannotSend')}
                value={draft}
                onChange={e => setDraft(e.target.value)}
                disabled={!canSend(activeChat)}
              />
              <button className="send-btn" type="submit" disabled={!canSend(activeChat) || !draft.trim()} title={t('send')}>
                <Icon name="send" />
              </button>
            </form>
          </>
        )}
      </main>

      {contextMenu && (
        <div className="context-menu" style={{ top: contextMenu.y, left: contextMenu.x }} onClick={() => setContextMenu(null)}>
          <button onClick={() => { openDirectChat(contextMenu.userId); setContextMenu(null) }}>{t('openChat')}</button>
          <button onClick={() => { setProfileUserId(contextMenu.userId); setContextMenu(null) }}>{t('userProfile')}</button>
          <button onClick={() => { setReportTargetId(contextMenu.userId); setContextMenu(null) }}>{t('reportAction')}</button>
        </div>
      )}

      {showNewChat && (
        <Modal title={t('newChat')} onClose={() => setShowNewChat(false)}>
          <div className="modal-list">
            {state.users.filter(u => u.id !== currentUser.id).map(u => (
              <button key={u.id} className="modal-list-item" onClick={() => ensureDirectChat(u.id)}>
                <Avatar name={u.name} src={u.avatar} size={36} />
                <div className="modal-list-meta">
                  <div className="modal-list-name">{u.name}</div>
                  <div className="modal-list-sub">{u.email}</div>
                </div>
              </button>
            ))}
          </div>
        </Modal>
      )}

      {showNewGroup && (
        <NewGroupModal
          users={state.users.filter(u => u.id !== currentUser.id)}
          onClose={() => setShowNewGroup(false)}
          onCreate={createGroup}
          t={t}
        />
      )}

      {groupInfoChatId && activeChat && activeChat.id === groupInfoChatId && activeChat.type === 'group' && (
        <GroupInfoModal
          chat={activeChat}
          usersById={usersById}
          currentUser={currentUser}
          allUsers={state.users}
          onClose={() => setGroupInfoChatId(null)}
          onAdd={(uid) => addGroupMember(activeChat.id, uid)}
          onRemove={(uid) => removeGroupMember(activeChat.id, uid)}
          onLeave={() => { leaveGroup(activeChat.id); setGroupInfoChatId(null) }}
          onPerm={(uid, perm, val) => setGroupPerm(activeChat.id, uid, perm, val)}
          t={t}
          lang={lang}
        />
      )}

      {showSettings && (
        <SettingsModal
          currentUser={currentUser}
          usersById={usersById}
          onClose={() => setShowSettings(false)}
          onToggleNotifs={toggleGlobalNotifs}
          onToggle2fa={toggle2fa}
          onUnblock={toggleBlock}
          onOpenAdmin={() => { setShowSettings(false); setShowAdmin(true) }}
          t={t}
          lang={lang}
          theme={theme}
          setPrefs={setPrefs}
        />
      )}

      {showProfile && (
        <ProfileModal
          user={currentUser}
          onClose={() => setShowProfile(false)}
          onSave={(patch) => { updateMe(patch); setShowProfile(false); notify(t('profileSaved')) }}
          t={t}
        />
      )}

      {profileUserId && usersById[profileUserId] && (
        <UserProfileModal
          user={usersById[profileUserId]}
          me={currentUser}
          onClose={() => setProfileUserId(null)}
          onMessage={() => { openDirectChat(profileUserId); setProfileUserId(null) }}
          onBlock={() => { toggleBlock(profileUserId); setProfileUserId(null) }}
          onReport={() => { setReportTargetId(profileUserId); setProfileUserId(null) }}
          onEdit={() => { setProfileUserId(null); setShowProfile(true) }}
          t={t}
        />
      )}

      {reportTargetId && usersById[reportTargetId] && (
        <ReportModal
          user={usersById[reportTargetId]}
          t={t}
          lang={lang}
          onClose={() => setReportTargetId(null)}
          onSubmit={(payload) => submitReport(reportTargetId, payload)}
        />
      )}

      {showVoice && (
        <VoiceRecorderModal
          t={t}
          lang={lang}
          onClose={() => setShowVoice(false)}
          onSend={(dataUrl) => sendMessage({ type:'voice', text: t('voiceMsg'), fileName: t('voiceMsg') + '.webm', fileData: dataUrl })}
        />
      )}

      {call && (
        <CallModal
          chat={(state.chats||[]).find(c=>c.id===call.chatId)}
          type={call.type}
          usersById={usersById}
          currentUser={currentUser}
          onClose={call.incoming ? declineIncomingCall : endCall}
          callStream={callStream}
          remoteStream={remoteStream}
          remoteStreamVersion={remoteStreamVersion}
          fallbackFrame={fallbackFrame}
          fallbackActive={fallbackActive}
          rtcConnected={rtcConnected}
          screenStream={screenStream}
          micMuted={micMuted}
          camOff={camOff}
          onToggleMic={toggleMic}
          onToggleCam={toggleCam}
          onStartScreen={startScreenShare}
          onStopScreen={stopScreenShare}
          mediaRef={mediaRef}
          remoteMediaRef={remoteMediaRef}
          remoteAudioRef={remoteAudioRef}
          t={t}
          lang={lang}
          incoming={!!call.incoming}
          onAccept={acceptIncomingCall}
          onDecline={declineIncomingCall}
        />
      )}

      {showAdmin && (
        <AdminModal
          t={t}
          lang={lang}
          onClose={() => setShowAdmin(false)}
          reports={state.reports || []}
          users={state.users}
          usersById={usersById}
          onSetStatus={adminSetReportStatus}
          onDeleteUser={adminDeleteUser}
          onSaveNote={adminSaveReportNote}
          currentUser={currentUser}
        />
      )}

      {/* Always-mounted remote audio element so call-start/accept gestures can unlock playback */}
      <audio ref={remoteAudioRef} autoPlay playsInline style={{ display: 'none' }} />

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}



