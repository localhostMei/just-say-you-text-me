// Cross-tab fallback media transport for the local demo (no signaling server).
// Used when WebRTC ICE cannot connect (restricted networks / browsers without candidates).
// Each participant publishes only to its own localStorage key, so there are no
// read/write races between tabs. Audio is 8 kHz PCM, video is JPEG frames.

const KEY_PREFIX = 'jsytm_call_media_v1_'
const TICK_MS = 250
const MAX_STALENESS_MS = 1800

export function fallbackKey(userId) {
  return KEY_PREFIX + userId
}

function encodePcmToBase64(samples) {
  const bytes = new Uint8Array(samples.length * 2)
  const view = new DataView(bytes.buffer)
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(i * 2, v < 0 ? v * 0x8000 : v * 0x7FFF, true)
  }
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}

function decodePcmFromBase64(b64) {
  const bin = atob(b64 || '')
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  const view = new DataView(bytes.buffer)
  const out = new Float32Array(Math.floor(bytes.length / 2))
  for (let i = 0; i < out.length; i++) out[i] = view.getInt16(i * 2, true) / 0x8000
  return out
}

// Create (or resume) an AudioContext inside a user gesture so playback is allowed.
export function ensureAudioContext(existing) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    const ctx = existing || new AC()
    if (ctx.state === 'suspended') ctx.resume?.().catch?.(() => {})
    return ctx
  } catch {
    return null
  }
}

export function startFallbackPublisher({ localStream, screenStream = null, userId, chatId, audioCtx = null }) {
  if (!localStream || !userId || !chatId) return () => {}
  let stopped = false
  // Wall-clock-based sequence keeps increasing even if the publisher restarts
  // (screen share / camera toggle), so the receiver never dedupes fresh media.
  let seq = Date.now()
  const key = fallbackKey(userId)

  const pubCtx = ensureAudioContext(audioCtx)
  let processor = null
  let source = null
  let silentGain = null
  let acc = []
  const audioTrack = localStream.getAudioTracks()[0] || null
  if (audioTrack && pubCtx) {
    try {
      source = pubCtx.createMediaStreamSource(new MediaStream([audioTrack]))
      processor = pubCtx.createScriptProcessor(2048, 1, 1)
      // A silent gain keeps onaudioprocess running without local echo.
      silentGain = pubCtx.createGain()
      silentGain.gain.value = 0
      processor.onaudioprocess = (e) => {
        if (stopped) return
        const input = e.inputBuffer.getChannelData(0)
        const step = Math.max(1, Math.floor(pubCtx.sampleRate / 8000))
        for (let i = 0; i < input.length; i += step) acc.push(input[i])
        if (acc.length > 8000) acc = acc.slice(-4000)
      }
      source.connect(processor)
      processor.connect(silentGain)
      silentGain.connect(pubCtx.destination)
    } catch (e) {
      console.warn('fallback audio publisher failed', e)
    }
  }

  // Hidden video element used to convert the active outgoing video track into frames.
  let vidEl = null
  let currentVideoTrack = null
  let canvas = null
  let ctx2d = null
  function ensureVideoSource(track) {
    if (track === currentVideoTrack && vidEl) return
    currentVideoTrack = track || null
    try { if (vidEl) vidEl.srcObject = null } catch {}
    vidEl = null
    if (!track) return
    try {
      vidEl = document.createElement('video')
      vidEl.srcObject = new MediaStream([track])
      vidEl.muted = true
      vidEl.playsInline = true
      vidEl.autoplay = true
      const p = vidEl.play?.()
      if (p && typeof p.catch === 'function') p.catch(() => {})
      if (!canvas) {
        canvas = document.createElement('canvas')
        canvas.width = 240
        canvas.height = 180
        ctx2d = canvas.getContext('2d')
      }
    } catch (e) {
      console.warn('fallback video publisher failed', e)
      vidEl = null
    }
  }

  const tick = () => {
    if (stopped) return
    try {
      const now = Date.now()
      const patch = { chatId, from: userId, at: now }
      if (processor && acc.length >= 1000) {
        const n = Math.min(acc.length, 2200) // 275 ms at 8 kHz
        const chunk = acc.slice(0, n)
        acc = acc.slice(n)
        patch.audioChunk = { seq: seq++, rate: 8000, at: now, pcm: encodePcmToBase64(chunk) }
      }
      const activeVideoTrack = (screenStream?.getVideoTracks?.()[0]?.readyState === 'live' && screenStream.getVideoTracks()[0])
        || (localStream.getVideoTracks().find(t => t.readyState === 'live' && t.enabled))
        || null
      ensureVideoSource(activeVideoTrack)
      if (vidEl && ctx2d && vidEl.readyState >= 2 && vidEl.videoWidth > 0) {
        ctx2d.drawImage(vidEl, 0, 0, canvas.width, canvas.height)
        patch.frame = canvas.toDataURL('image/jpeg', 0.5)
        patch.frameSeq = seq++
      }
      if (!patch.audioChunk && !patch.frame) return

      let cur = {}
      try { cur = JSON.parse(localStorage.getItem(key) || '{}') } catch {}
      if (cur.chatId !== chatId) cur = { chatId }
      const audio = patch.audioChunk
        ? [...(Array.isArray(cur.audio) ? cur.audio : []), patch.audioChunk].slice(-4)
        : (Array.isArray(cur.audio) ? cur.audio : [])
      const next = {
        chatId,
        from: userId,
        at: now,
        audio,
        frame: patch.frame || cur.frame || null,
        frameSeq: patch.frameSeq !== undefined ? patch.frameSeq : (cur.frameSeq ?? -1),
        frameAt: patch.frame ? now : (cur.frameAt || 0),
      }
      localStorage.setItem(key, JSON.stringify(next))
    } catch {}
  }
  const timer = setInterval(tick, TICK_MS)
  tick()

  return () => {
    if (stopped) return
    stopped = true
    clearInterval(timer)
    processor?.disconnect?.()
    source?.disconnect?.()
    silentGain?.disconnect?.()
    try { if (vidEl) vidEl.srcObject = null } catch {}
    // Only remove our own key if it still belongs to this call and this publisher.
    try {
      const cur = JSON.parse(localStorage.getItem(key) || '{}')
      if (cur.chatId === chatId && cur.from === userId) localStorage.removeItem(key)
    } catch {}
  }
}

export function startFallbackListener({ remoteUserId, chatId, audioCtx = null, onAudio = null, onFrame = null, onActive = null }) {
  if (!remoteUserId || !chatId) return () => {}
  const key = fallbackKey(remoteUserId)
  let lastAudioSeq = -1
  let lastFrameSeq = -1
  let playCursor = 0
  const listenCtx = audioCtx

  function handle(e) {
    if (e.key !== key || !e.newValue) return
    let data
    try { data = JSON.parse(e.newValue) } catch { return }
    if (!data || data.chatId !== chatId || data.from !== remoteUserId) return
    const now = Date.now()

    if (Array.isArray(data.audio)) {
      for (const chunk of data.audio) {
        if (!chunk || typeof chunk.seq !== 'number' || chunk.seq <= lastAudioSeq) continue
        lastAudioSeq = chunk.seq
        if (typeof chunk.at === 'number' && now - chunk.at > MAX_STALENESS_MS) continue
        if (!onAudio) continue
        try {
          const ctx = ensureAudioContext(listenCtx)
          if (!ctx) continue
          const samples = decodePcmFromBase64(chunk.pcm)
          const buffer = ctx.createBuffer(1, samples.length, chunk.rate || 8000)
          buffer.copyToChannel(samples, 0)
          const node = ctx.createBufferSource()
          node.buffer = buffer
          node.connect(ctx.destination)
          if (playCursor < ctx.currentTime - 0.4) playCursor = ctx.currentTime
          node.start(Math.max(ctx.currentTime, playCursor))
          playCursor = Math.max(ctx.currentTime, playCursor) + buffer.duration
          onAudio(chunk)
          onActive?.()
        } catch {}
      }
    }

    if (typeof data.frameSeq === 'number' && data.frameSeq > lastFrameSeq && data.frame
        && typeof (data.frameAt ?? data.at) === 'number'
        && now - (data.frameAt ?? data.at) <= MAX_STALENESS_MS) {
      lastFrameSeq = data.frameSeq
      onFrame?.(data.frame)
      onActive?.()
    }
  }

  // Pick up any fresh data already present when listener starts.
  try {
    const existing = localStorage.getItem(key)
    if (existing) handle({ key, newValue: existing })
  } catch {}

  window.addEventListener('storage', handle)
  return () => {
    window.removeEventListener('storage', handle)
  }
}
