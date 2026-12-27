// the Content-Security-Policy of the pages can block the script, the WebSocket and the <style> with which Five Server reloads them, so allow those locally
const STYLE_HASH = "'sha256-tL4CMhZZhU+SnsE3OgFjVNP8PrYxtfxaR1SRA7a4NEo='"  // if an update of Five Server changes its <style>, Chrome's console gives the new hash

const allow = (policy, name, source) => {
  const directives = new Map(policy.split(';').map(directive => directive.trim().split(/\s+/)).filter(([key]) => key).map(([key, ...sources]) => [key, sources]))
  const sources = directives.get(name) ?? directives.get('default-src')
  if (!sources || (name === 'style-src' && sources.includes("'unsafe-inline'"))) return policy  // already allowed, and a hash would turn 'unsafe-inline' off
  directives.set(name, [...sources.filter(value => value !== "'none'"), source])
  return [...directives].map(([key, values]) => [key, ...values].join(' ')).join('; ')
}

const allowReload = (req, res, next) => {
  const send = res.send
  const host = req.headers.host
  res.send = body => send.call(res, typeof body === 'string'
    ? body.replace(/(<meta http-equiv="content-security-policy" content=")([^"]*)/i, (_, start, policy) => {
        policy = allow(policy, 'script-src', `http://${host}/fiveserver.js`)
        policy = allow(policy, 'connect-src', `http://${host}/fiveserver/status ws://${host}/fsws`)
        return start + allow(policy, 'style-src', STYLE_HASH)
      })
    : body)
  next()
}

module.exports = {
  port: 5550,
  middleware: [allowReload],
}
