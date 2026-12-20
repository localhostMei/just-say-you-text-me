export async function getOrCreateChatKey(chatId) {
  const keyName = 'jsytm_key_' + chatId
  const existing = localStorage.getItem(keyName)
  if (existing) {
    const raw = Uint8Array.from(atob(existing), c => c.charCodeAt(0))
    return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
  }
  const raw = crypto.getRandomValues(new Uint8Array(32))
  localStorage.setItem(keyName, btoa(String.fromCharCode(...raw)))
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export async function encryptText(chatId, text) {
  try {
    const key = await getOrCreateChatKey(chatId)
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const enc = new TextEncoder().encode(text)
    const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc)
    const packed = new Uint8Array(iv.length + buf.byteLength)
    packed.set(iv, 0)
    packed.set(new Uint8Array(buf), iv.length)
    return 'e2e:' + btoa(String.fromCharCode(...packed))
  } catch {
    return text
  }
}

export async function decryptText(chatId, text) {
  if (typeof text !== 'string' || !text.startsWith('e2e:')) return text
  try {
    const key = await getOrCreateChatKey(chatId)
    const packed = Uint8Array.from(atob(text.slice(4)), c => c.charCodeAt(0))
    const iv = packed.slice(0, 12)
    const data = packed.slice(12)
    const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
    return new TextDecoder().decode(buf)
  } catch {
    return '[Nepodařilo se dešifrovat zprávu]'
  }
}
