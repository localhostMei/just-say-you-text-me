import { useState, useRef, useEffect } from 'react'
import { Modal } from './Modal.jsx'
import { Icon } from './Icon.jsx'

export function VoiceRecorderModal({ onClose, onSend, t, lang }) {
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState('')
  const [audioData, setAudioData] = useState('')
  const [error, setError] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const mediaRecorderRef = useRef(null)
  const chunksRef = useRef([])
  const streamRef = useRef(null)
  const timerRef = useRef(null)

  useEffect(() => () => {
    try { clearInterval(timerRef.current) } catch {}
    try { mediaRecorderRef.current?.state === 'recording' && mediaRecorderRef.current.stop() } catch {}
    try { (streamRef.current?.getTracks?.() || []).forEach(t => t.stop()) } catch {}
    if (audioUrl) try { URL.revokeObjectURL(audioUrl) } catch {}
  }, [])

  async function startRecording() {
    setError(''); setAudioData(''); if (audioUrl) { try { URL.revokeObjectURL(audioUrl) } catch {} ; setAudioUrl('') }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '')
      const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream)
      chunksRef.current = []
      mr.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunksRef.current.push(e.data) }
      mr.onstop = async () => {
        try { clearInterval(timerRef.current) } catch {}
        const blob = new Blob(chunksRef.current, { type: mr.mimeType || 'audio/webm' })
        const url = URL.createObjectURL(blob)
        setAudioUrl(url)
        const reader = new FileReader()
        reader.onload = () => setAudioData(String(reader.result || ''))
        reader.readAsDataURL(blob)
        try { (streamRef.current?.getTracks?.() || []).forEach(t => t.stop()) } catch {}
        streamRef.current = null
      }
      mediaRecorderRef.current = mr
      mr.start()
      setElapsed(0)
      timerRef.current = setInterval(() => setElapsed(v => v + 1), 1000)
      setRecording(true)
    } catch (e) {
      setError(t('mediaDenied'))
    }
  }

  function stopRecording() {
    try { mediaRecorderRef.current?.stop() } catch {}
    setRecording(false)
  }

  function send() {
    if (!audioData) return
    onSend(audioData)
    onClose()
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2,'0')
  const ss = String(elapsed % 60).padStart(2,'0')

  return (
    <Modal title={t('sendVoice')} onClose={() => { if (recording) stopRecording(); onClose(); }}>
      <div className="voice-modal">
        <p className="muted small">{t('recordHint')}</p>
        <div className="voice-recorder">
          <div className={`voice-indicator ${recording ? 'recording' : ''}`}>{recording ? t('recording') : (audioData ? t('voiceMsg') : t('voicePrompt'))}</div>
          <div className="voice-timer">{mm}:{ss}</div>
          <div className="voice-controls">
            {!recording
              ? <button className="btn secondary" onClick={startRecording}>{audioData ? (lang==='en' ? 'Record again' : 'Nahrát znovu') : t('startRecording')}</button>
              : <button className="btn danger-btn" onClick={stopRecording}>{t('stopRecording')}</button>}
          </div>
          {audioUrl && <audio className="voice-preview" controls src={audioUrl} />}
          {error && <div className="form-error">{error}</div>}
        </div>
        <div className="modal-actions">
          <button className="btn secondary" onClick={() => { if (recording) stopRecording(); onClose(); }}>{t('cancel')}</button>
          <button className="btn primary" onClick={send} disabled={!audioData || recording}>{t('send')}</button>
        </div>
      </div>
    </Modal>
  )
}
