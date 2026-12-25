import { useEffect } from 'react'
import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'
import { Icon } from './Icon.jsx'

export function CallModal({ chat, type, usersById, currentUser, onClose, callStream, remoteStream, remoteStreamVersion = 0, fallbackFrame = null, fallbackActive = false, rtcConnected = false, screenStream, micMuted, camOff, onToggleMic, onToggleCam, onStartScreen, onStopScreen, mediaRef, remoteMediaRef, remoteAudioRef, t, lang, incoming, onAccept, onDecline }) {

  function unlockAll() {
    ;[mediaRef?.current, remoteMediaRef?.current, remoteAudioRef?.current].forEach(el => {
      if (!el) return
      try { const p = el.play?.(); if (p && typeof p.catch === 'function') p.catch(() => {}) } catch {}
    })
  }

  function handleAccept() {
    unlockAll()
    onAccept?.()
    setTimeout(unlockAll, 0)
    setTimeout(unlockAll, 300)
    setTimeout(unlockAll, 1200)
  }
  const title = type === 'video' ? t('videoCallTitle') : t('voiceCallTitle')
  const other = chat?.type === 'group' ? null : usersById[chat?.members?.find(id=>id!==currentUser.id)]
  const name = chat?.type === 'group' ? chat?.name : (other?.name || (lang==='en'?'User':'Uživatel'))
  const hasScreen = !!screenStream
  const hasVideo = type === 'video'
  // remoteStreamVersion: force recompute when tracks are added to the stable MediaStream.
  const _v = remoteStreamVersion
  const localVideoActive = hasVideo && !!callStream && callStream.getVideoTracks().some(tr => tr.readyState === 'live')
  const showFallbackVideo = hasVideo && !rtcConnected && !hasScreen && !!fallbackFrame
  const rtcVideoFlowing = !!remoteStream && _v >= 0 && remoteStream.getVideoTracks().some(tr => tr.readyState === 'live' && !tr.muted)
  const remoteVideoActive = hasVideo && !showFallbackVideo && (rtcConnected || rtcVideoFlowing) && !!remoteStream && _v >= 0 && remoteStream.getVideoTracks().some(tr => tr.readyState === 'live')
  const remoteFlowing = ((rtcConnected || (!!remoteStream && _v >= 0 && remoteStream.getTracks().some(tr => tr.readyState === 'live' && !tr.muted))) && !!remoteStream) || fallbackActive
  const showMainVideo = hasVideo && (remoteVideoActive || hasScreen || showFallbackVideo || (localVideoActive && !camOff))
  const showLocalPreview = hasVideo && !incoming && (remoteVideoActive || hasScreen) && localVideoActive

  // Main media element: show remote video when available, otherwise local/screen preview.
  // IMPORTANT: keep video element muted; remote audio is handled by a dedicated audio element
  // so playback is not blocked by autoplay policies (muted video can autoplay).
  useEffect(() => {
    const el = mediaRef?.current
    if (!el) return
    let src = null
    if (hasVideo) {
      if (remoteVideoActive) src = remoteStream
      else if (hasScreen) src = screenStream
      else if (localVideoActive) src = callStream
      else src = remoteStream // keep attached so video can start when track arrives
    } else {
      // audio call: no visible media needed, but keep ref usable
      src = remoteStream || callStream || null
    }
    if (src) {
      if (el.srcObject !== src) el.srcObject = src
      // Always mute the main element. Audio comes from dedicated remote audio element.
      el.muted = true
      const p = el.play?.()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    } else {
      el.srcObject = null
    }
  }, [mediaRef, remoteStream, remoteStreamVersion, callStream, screenStream, hasVideo, remoteVideoActive, localVideoActive, hasScreen, camOff])

  // Local preview PiP when remote is main
  useEffect(() => {
    const el = remoteMediaRef?.current
    if (!el) return
    const src = (showLocalPreview && callStream) ? (hasScreen ? callStream : callStream) : null
    if (src) {
      if (el.srcObject !== src) el.srcObject = src
      el.muted = true
      const p = el.play?.()
      if (p && typeof p.catch === 'function') p.catch(() => {})
    } else {
      el.srcObject = null
    }
  }, [remoteMediaRef, showLocalPreview, callStream, hasScreen])

  const statusText = incoming
    ? (type === 'video' ? t('incomingVideoCall') : t('incomingCall'))
    : remoteFlowing
      ? (hasScreen && !remoteVideoActive ? t('screenShare') : (type === 'video' ? t('callVideoInfo') : t('callVoiceInfo')))
      : (type === 'video' ? (camOff ? t('camOff') : t('callVideoInfo')) : t('callVoiceInfo'))

  return (
    <Modal title={title} onClose={onClose} wide>
      <div className="call-modal">
        <div className="call-stage">
          {hasVideo ? (
            <div className="call-video-wrap">
              {/* Keep main video mounted so Accept-click unlock works before remote video arrives */}
              <video ref={mediaRef} className="call-video" autoPlay playsInline style={{ display: showMainVideo && !showFallbackVideo ? 'block' : 'none' }} />
              {showFallbackVideo && (
                <img src={fallbackFrame} alt={name} className="call-video" />
              )}
              {!showMainVideo && (
                <div className="call-placeholder">
                  <div className="call-avatar-big"><Avatar name={name} src={other?.avatar || ''} size={96} /></div>
                  <div className="call-name">{name}</div>
                  <div className="muted">{statusText}</div>
                </div>
              )}
              {showLocalPreview && (
                <div className="call-local-pip">
                  <video ref={remoteMediaRef} className="call-local-video" autoPlay playsInline muted />
                </div>
              )}
              {!incoming && (
                <div className="call-self-pill">
                  <Avatar name={currentUser.name} src={currentUser.avatar} size={28} />
                  <span>{currentUser.name}</span>
                </div>
              )}
              {!incoming && !remoteFlowing && (
                <div className="call-connecting">{lang === 'en' ? 'Connecting…' : 'Připojování…'}</div>
              )}
            </div>
          ) : (
            <div className="call-placeholder">
              <div className="call-pulse"><Icon name="phone" /></div>
              <div className="call-name">{name}</div>
              <div className="muted">{statusText}</div>
              {/* Hidden/inline audio element for remote voice */}
              <audio ref={mediaRef} autoPlay playsInline style={{ display: 'none' }} />
              {!incoming && <div className="call-audio-indicator">{micMuted ? t('micMuted') : t('micOn')}{remoteFlowing ? (lang==='en' ? ' • Connected' : ' • Připojeno') : (lang==='en' ? ' • Connecting…' : ' • Připojování…')}</div>}
            </div>
          )}
        </div>
        <div className="call-controls">
          {incoming ? (
            <>
              <button className="btn primary call-btn" onClick={handleAccept}><Icon name="phone" /><span>{t('accept')}</span></button>
              <button className="btn danger-btn call-btn" onClick={onDecline || onClose}><Icon name="phoneOff" /><span>{t('decline')}</span></button>
            </>
          ) : (
            <>
              <button className={`btn secondary call-btn ${micMuted ? 'is-off' : ''}`} onClick={onToggleMic} title={micMuted ? t('micMuted') : t('micOn')}>
                <Icon name={micMuted ? 'micOff' : 'mic'} />
                <span>{micMuted ? t('micMuted') : t('micOn')}</span>
              </button>
              {hasVideo && (
                <button className={`btn secondary call-btn ${camOff ? 'is-off' : ''}`} onClick={onToggleCam} title={camOff ? t('camOn') : t('camOff')}>
                  <Icon name={camOff ? 'camOff' : 'video'} />
                  <span>{camOff ? t('camOn') : t('camOff')}</span>
                </button>
              )}
              {hasVideo && !hasScreen && (
                <button className="btn secondary call-btn" onClick={onStartScreen} title={t('shareScreen')}>
                  <Icon name="screen" />
                  <span>{t('shareScreen')}</span>
                </button>
              )}
              {hasVideo && hasScreen && (
                <button className="btn secondary call-btn" onClick={onStopScreen} title={t('stopShare')}>
                  <Icon name="screenOff" />
                  <span>{t('stopShare')}</span>
                </button>
              )}
              <button className="btn danger-btn call-btn" onClick={onClose} title={t('endCall')}>
                <Icon name="phoneOff" />
                <span>{t('endCall')}</span>
              </button>
            </>
          )}
        </div>
        <div className="muted small" style={{textAlign:'center'}}>{t('callNote')}</div>
      </div>
    </Modal>
  )
}
