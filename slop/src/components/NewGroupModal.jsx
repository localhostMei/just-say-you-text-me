import { useState } from 'react'
import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'

export function NewGroupModal({ users, onClose, onCreate, t }) {
  const [name, setName] = useState('')
  const [selected, setSelected] = useState([])
  const toggle = (id) => setSelected(s => s.includes(id) ? s.filter(x=>x!==id) : [...s, id])
  return (
    <Modal title={t('createGroupTitle')} onClose={onClose}>
      <div className="new-group">
        <label>{t('groupName')}
          <input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder={t('groupNamePh')} />
        </label>
        <div className="setting-label" style={{marginTop:10}}>{t('pickMembers')}</div>
        <div className="pick-list">
          {users.map(u => (
            <label key={u.id} className="pick-row selectable">
              <input type="checkbox" checked={selected.includes(u.id)} onChange={() => toggle(u.id)} />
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
          <button className="btn primary" disabled={!name.trim() || selected.length === 0} onClick={() => onCreate(name.trim(), selected)}>{t('createGroupBtn')}</button>
        </div>
      </div>
    </Modal>
  )
}
