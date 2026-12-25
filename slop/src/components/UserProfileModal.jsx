import { Modal } from './Modal.jsx'
import { Avatar } from './Avatar.jsx'

export function UserProfileModal({ user, me, onClose, onMessage, onBlock, onReport, onEdit, t }) {
  const isMe = user.id === me.id
  const blocked = (me.blocked || []).includes(user.id)
  return (
    <Modal title={t('userProfile')} onClose={onClose}>
      <div className="user-profile">
        <Avatar name={user.name} src={user.avatar} size={72} />
        <div className="user-profile-name">{user.name}</div>
        <div className="muted">{user.email}</div>
        <div className="user-profile-status">{user.status || t('noStatus')}</div>
        <div className="user-profile-actions">
          {isMe ? (
            <button className="btn primary" onClick={onEdit}>{t('editProfile')}</button>
          ) : (
            <>
              <button className="btn primary" onClick={onMessage}>{t('chatWith')}</button>
              <button className="btn secondary" onClick={onBlock}>{blocked ? t('unblock') : t('block')}</button>
              <button className="btn danger-btn" onClick={onReport}>{t('reportUser')}</button>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
