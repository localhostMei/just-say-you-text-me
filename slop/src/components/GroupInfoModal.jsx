import { useState } from 'react'
import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'

export function GroupInfoModal({ chat, usersById, currentUser, allUsers, onClose, onAdd, onRemove, onLeave, onPerm, t, lang }) {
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
