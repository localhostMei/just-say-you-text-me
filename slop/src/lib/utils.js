export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const now = () => new Date().toISOString()

export const fmtTime = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export const fmtDateTime = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  const day = d.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' })
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return `${day} ${time}`
}

export const avatarColor = (name) => {
  const colors = ['#4f7cff','#7c5cff','#2da87a','#d97706','#dc5c7a','#0ea5a5','#6476d9','#9a6bda']
  let h = 0
  for (let i = 0; i < (name || '').length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0
  return colors[h % colors.length]
}

export const initials = (name) => (name || '?').split(' ').filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || '?'
