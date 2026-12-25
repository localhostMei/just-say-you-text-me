import { useState } from 'react'
import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'
import { Icon } from './Icon.jsx'

export function ReportModal({ user, t, lang, onClose, onSubmit }) {
  const reasons = t('reasons')
  const [selected, setSelected] = useState([])
  const [other, setOther] = useState('')
  const [done, setDone] = useState(false)
  const otherLabel = reasons[reasons.length - 1]
  const toggle = (r) => setSelected(s => s.includes(r) ? s.filter(x=>x!==r) : [...s, r])
  if (done) {
    return (
      <Modal title={t('reportTitle')} onClose={onClose}>
        <div className="report-done">
          <div className="report-done-icon"><Icon name="shield" /></div>
          <p>{t('reportThanks')}</p>
          <button className="btn primary" onClick={onClose}>{t('close')}</button>
        </div>
      </Modal>
    )
  }
  return (
    <Modal title={t('reportTitle')} onClose={onClose}>
      <div className="report-modal">
        <div className="report-target"><Avatar name={user?.name} src={user?.avatar} size={40} /><div><div className="pick-name">{user?.name}</div><div className="muted small">{user?.email}</div></div></div>
        <div className="setting-label">{t('reportPick2')}</div>
        <div className="reason-list">
          {reasons.map(r => (
            <label key={r} className="reason-row">
              <input type="checkbox" checked={selected.includes(r)} onChange={() => toggle(r)} />
              <span>{r}</span>
            </label>
          ))}
        </div>
        {selected.includes(otherLabel) && (
          <textarea className="input" rows={3} placeholder={t('reportOther')} value={other} onChange={e=>setOther(e.target.value)} />
        )}
        <div className="modal-actions">
          <button className="btn secondary" onClick={onClose}>{t('cancel')}</button>
          <button className="btn primary" disabled={selected.length === 0} onClick={() => { onSubmit({ reasons: selected, otherText: other.trim() }); setDone(true); }}>{t('reportDone')}</button>
        </div>
      </div>
    </Modal>
  )
}
