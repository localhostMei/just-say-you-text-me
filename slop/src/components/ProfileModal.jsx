import { useRef, useState } from 'react'
import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'

export function ProfileModal({ user, onClose, onSave, t }) {
  const [name, setName] = useState(user.name || '')
  const [status, setStatus] = useState(user.status || '')
  const [avatar, setAvatar] = useState(user.avatar || '')
  const fileRef = useRef(null)
  function onAvatar(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setAvatar(String(reader.result || ''))
    reader.readAsDataURL(file)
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
