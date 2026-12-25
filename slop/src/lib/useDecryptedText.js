import { useEffect, useState } from 'react'
import { decryptText } from '../crypto.js'

const cache = new Map()
const keyFor = (chatId, text) => `${chatId}::${text}`

export function primeDecryptCache(chatId, text, value) {
  if (typeof text === 'string' && text.startsWith('e2e:')) cache.set(keyFor(chatId, text), value)
}

export function useDecryptedText(chatId, text) {
  const [out, setOut] = useState(text || '')
  useEffect(() => {
    let alive = true
    if (!text) { setOut(''); return }
    if (typeof text === 'string' && text.startsWith('e2e:')) {
      decryptText(chatId, text).then(v => { if (alive) setOut(v) }).catch(() => { if (alive) setOut('[Encrypted message]') })
    } else {
      setOut(text)
    }
    return () => { alive = false }
  }, [chatId, text])
  return out
}
