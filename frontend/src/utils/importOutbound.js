// Parses a ready-made outbound config into {tag, protocol, settings, streamSettings}.
// Accepts either a raw Xray outbound JSON object, or a share link
// (vless://, vmess://, trojan://, ss://) pointing at a remote server to use
// as the egress point.

function buildStreamFromParams(params) {
  const network = params.get('type') || 'tcp'
  const security = params.get('security') || 'none'
  const stream = { network }

  if (network === 'ws') {
    const host = params.get('host')
    stream.wsSettings = { path: params.get('path') || '/', headers: host ? { Host: host } : {} }
  } else if (network === 'grpc') {
    stream.grpcSettings = { serviceName: params.get('serviceName') || '' }
  }

  if (security === 'tls') {
    stream.security = 'tls'
    stream.tlsSettings = { serverName: params.get('sni') || '', fingerprint: params.get('fp') || '' }
  } else if (security === 'reality') {
    stream.security = 'reality'
    stream.realitySettings = {
      serverName: params.get('sni') || '',
      publicKey: params.get('pbk') || '',
      shortId: params.get('sid') || '',
      fingerprint: params.get('fp') || 'chrome',
    }
  }
  return stream
}

function base64Decode(text) {
  // supports both standard and urlsafe base64, with or without padding
  const normalized = text.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  return decodeURIComponent(
    atob(padded)
      .split('')
      .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
      .join(''),
  )
}

export function parseOutboundImport(raw) {
  const text = raw.trim()
  if (!text) throw new Error('متن خالی است')

  if (text.startsWith('{')) {
    const obj = JSON.parse(text)
    if (!obj.protocol) throw new Error('فیلد protocol در JSON یافت نشد')
    return {
      tag: obj.tag || '',
      protocol: obj.protocol,
      settings: obj.settings || {},
      streamSettings: obj.streamSettings || {},
    }
  }

  if (text.startsWith('vless://') || text.startsWith('trojan://')) {
    const isTrojan = text.startsWith('trojan://')
    const url = new URL(text)
    const idOrPassword = decodeURIComponent(url.username)
    const host = url.hostname
    const port = Number(url.port)
    if (!host || !port) throw new Error('آدرس یا پورت در لینک یافت نشد')
    const stream = buildStreamFromParams(url.searchParams)
    const tag = url.hash ? decodeURIComponent(url.hash.slice(1)) : ''

    if (isTrojan) {
      return {
        tag,
        protocol: 'trojan',
        settings: { servers: [{ address: host, port, password: idOrPassword }] },
        streamSettings: stream,
      }
    }
    return {
      tag,
      protocol: 'vless',
      settings: {
        vnext: [{ address: host, port, users: [{ id: idOrPassword, encryption: 'none', flow: url.searchParams.get('flow') || '' }] }],
      },
      streamSettings: stream,
    }
  }

  if (text.startsWith('vmess://')) {
    const obj = JSON.parse(base64Decode(text.slice('vmess://'.length)))
    const network = obj.net || 'tcp'
    const stream = { network }
    if (network === 'ws') {
      stream.wsSettings = { path: obj.path || '/', headers: obj.host ? { Host: obj.host } : {} }
    } else if (network === 'grpc') {
      stream.grpcSettings = { serviceName: obj.path || '' }
    }
    if (obj.tls === 'tls') {
      stream.security = 'tls'
      stream.tlsSettings = { serverName: obj.sni || obj.host || '' }
    }
    return {
      tag: obj.ps || '',
      protocol: 'vmess',
      settings: {
        vnext: [{ address: obj.add, port: Number(obj.port), users: [{ id: obj.id, alterId: Number(obj.aid || 0), security: 'auto' }] }],
      },
      streamSettings: stream,
    }
  }

  if (text.startsWith('ss://')) {
    const hashIdx = text.indexOf('#')
    const tag = hashIdx >= 0 ? decodeURIComponent(text.slice(hashIdx + 1)) : ''
    const body = hashIdx >= 0 ? text.slice('ss://'.length, hashIdx) : text.slice('ss://'.length)

    let method, password, host, port
    if (body.includes('@')) {
      const [userinfo, hostport] = body.split('@')
      const decoded = base64Decode(userinfo)
      ;[method, password] = decoded.split(':')
      ;[host, port] = hostport.split(':')
    } else {
      const decoded = base64Decode(body)
      const match = decoded.match(/^(.*):(.*)@(.*):(\d+)$/)
      if (!match) throw new Error('فرمت لینک ss نامعتبر است')
      method = match[1]
      password = match[2]
      host = match[3]
      port = match[4]
    }
    if (!host || !port) throw new Error('آدرس یا پورت در لینک ss یافت نشد')

    return {
      tag,
      protocol: 'shadowsocks',
      settings: { servers: [{ address: host, port: Number(port), method, password }] },
      streamSettings: {},
    }
  }

  throw new Error('فرمت شناخته‌شده نیست — یک JSON اوت‌باند یا لینک vless/vmess/trojan/ss بدهید')
}
