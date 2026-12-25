import { useState } from 'react'
import { Icon } from './Icon.jsx'
import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'

export function SettingsModal({ currentUser, usersById, onClose, onToggleNotifs, onToggle2fa, onUnblock, onOpenAdmin, t, lang, theme, setPrefs }) {
  return (
    <Modal title={t('settingsTitle')} onClose={onClose}>
      <div className="settings">
        <div className="setting-row">
          <div className="setting-label"><Icon name="lock" /> {t('security')}</div>
          <p className="muted small">{t('securityDesc')}</p>
          <div className="pill-row"><span className="pill ok">{t('active')}</span></div>
        </div>

        <div className="setting-block">
          <div className="setting-label">{t('blockedUsers')}</div>
          {(currentUser.blocked||[]).length === 0 ? <div className="muted small">{t('noBlocked')}</div> : (
            <div className="blocked-list">
              {(currentUser.blocked||[]).map(id => usersById[id]).filter(Boolean).map(u => (
                <div key={u.id} className="blocked-row">
                  <div className="blocked-user"><Avatar name={u.name} src={u.avatar} size={28}/> <span>{u.name}</span></div>
                  <button className="btn secondary small" onClick={() => onUnblock(u.id)}>{t('unblock')}</button>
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
              <button className="btn secondary" onClick={onOpenAdmin}>{t('openAdmin')}</button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}

