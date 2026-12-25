import { avatarColor, initials } from '../lib/utils.js'

export function Avatar({ name, src, size = 40, status }) {
  return (
    <div className="avatar" style={{ width: size, height: size, background: src ? 'transparent' : avatarColor(name || '?'), fontSize: size * 0.36 }}>
      {src ? <img src={src} alt={name || ''} /> : <span>{initials(name || '?')}</span>}
      {status && <span className={`presence ${status}`}></span>}
    </div>
  )
}
