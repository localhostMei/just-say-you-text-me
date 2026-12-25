export function StatusTicks({ msg, t }) {
  const read = (msg.readBy || []).length > 0
  const delivered = (msg.deliveredTo || []).length > 0
  if (read) return <span className="ticks read" title={t('read')}>{t('read')}</span>
  if (delivered) return <span className="ticks delivered" title={t('delivered')}>{t('delivered')}</span>
  return <span className="ticks sent" title={t('sent')}>{t('sent')}</span>
}
