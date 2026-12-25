import { useEffect, useMemo, useState } from 'react'
import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'
import { fmtDateTime } from '../lib/utils.js'

export function AdminModal({ t, lang, onClose, reports, users, usersById, onSetStatus, onDeleteUser, onSaveNote, currentUser }) {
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
                <button className={`btn small ${filter==='all'?'primary':'secondary'}`} onClick={()=>setFilter('all')}>{lang==='en'?'All':'Vše'} ({counts.all})</button>
                <button className={`btn small ${filter==='open'?'primary':'secondary'}`} onClick={()=>setFilter('open')}>{t('reportOpen')} ({counts.open})</button>
                <button className={`btn small ${filter==='resolved'?'primary':'secondary'}`} onClick={()=>setFilter('resolved')}>{t('reportResolved')} ({counts.resolved})</button>
              </div>
              <div className="muted small">{lang==='en' ? 'Review incoming reports and mark them handled.' : 'Kontrola nahlášení a označení jako vyřešené.'}</div>
            </div>

            {filtered.length === 0 ? <div className="muted small" style={{padding:'8px 0'}}>{t('adminNoReports')}</div> : (
              <div className="admin-reports-layout">
                <div className="admin-report-list">
                  {filtered.slice().reverse().map(r => (
                    <button key={r.id} className={`admin-report-item ${(selected?.id===r.id)?'active':''}`} onClick={() => setSelectedId(r.id)}>
                      <div className="admin-report-item-top">
                        <span className="admin-report-name">{usersById[r.targetId]?.name || (lang==='en'?'Unknown user':'Neznámý uživatel')}</span>
                        <span className={`pill ${r.status === 'resolved' ? 'ok' : 'warn'}`}>{r.status === 'resolved' ? t('reportResolved') : t('reportOpen')}</span>
                      </div>
                      <div className="muted small">{(r.reasons||[]).join(', ') || (lang==='en'?'No reason':'Bez důvodu')}</div>
                      <div className="muted small">{fmtTime(r.createdAt)}</div>
                    </button>
                  ))}
                </div>

                {selected && (
                  <div className="admin-report-detail">
                    <div className="admin-detail-grid">
                      <div><div className="muted small">{t('reportStatus')}</div><div><span className={`pill ${selected.status === 'resolved' ? 'ok' : 'warn'}`}>{selected.status === 'resolved' ? t('reportResolved') : t('reportOpen')}</span></div></div>
                      <div><div className="muted small">{t('time')}</div><div>{fmtTime(selected.createdAt)}</div></div>
                      <div><div className="muted small">{t('reporter')}</div><div>{usersById[selected.reporterId]?.name || (lang==='en'?'Unknown':'Neznámý')} <span className="muted small">({usersById[selected.reporterId]?.email || '-'})</span></div></div>
                      <div><div className="muted small">{t('reported')}</div><div>{usersById[selected.targetId]?.name || (lang==='en'?'Unknown':'Neznámý')} <span className="muted small">({usersById[selected.targetId]?.email || '-'})</span></div></div>
                    </div>
                    <div style={{marginTop:12}}>
                      <div className="muted small" style={{marginBottom:6}}>{t('reason')}</div>
                      <div className="reason-chips">{(selected.reasons||[]).map((reason, i) => <span key={i} className="pill">{reason}</span>)}</div>
                      {selected.otherText ? <div className="report-other-box">{selected.otherText}</div> : <div className="muted small" style={{marginTop:8}}>{lang==='en'?'No additional details.':'Bez doplňujícího popisu.'}</div>}
                    </div>
                    <div style={{marginTop:14}}>
                      <label>{lang==='en'?'Admin note':'Poznámka administrátora'}
                        <textarea className="input" rows={3} value={noteDraft} onChange={e=>setNoteDraft(e.target.value)} placeholder={lang==='en'?'Internal note...':'Interní poznámka...'} />
                      </label>
                      <div className="admin-detail-actions">
                        <button className="btn secondary small" onClick={() => onSaveNote(selected.id, noteDraft)}>{lang==='en'?'Save note':'Uložit poznámku'}</button>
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
