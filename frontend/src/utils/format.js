export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${units[i]}`
}

export function formatUptime(seconds) {
  if (!seconds) return '۰'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return `${h}h ${m}m`
}

export function statusLabel(status) {
  const map = {
    active: 'فعال',
    disabled: 'غیرفعال',
    limited: 'اتمام حجم',
    expired: 'منقضی',
  }
  return map[status] || status
}

export function statusColor(status) {
  const map = {
    active: 'bg-eris-success/15 text-eris-success border-eris-success/30',
    disabled: 'bg-eris-muted/15 text-eris-muted border-eris-muted/30',
    limited: 'bg-eris-warning/15 text-eris-warning border-eris-warning/30',
    expired: 'bg-eris-danger/15 text-eris-danger border-eris-danger/30',
  }
  return map[status] || map.disabled
}
