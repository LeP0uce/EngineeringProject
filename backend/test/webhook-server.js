import http from 'node:http'

/**
 * Simule l'outil qui reçoit le webhook. `respond(n)` décrit la réponse au n-ième appel (à partir de 0) :
 * { status, body, headers }, ou null pour ne jamais répondre.
 */
export async function startWebhookServer() {
  const server = http.createServer((req, res) => {
    const chunks = []
    req.on('data', (c) => chunks.push(c))
    req.on('end', () => {
      const n = hook.requests.length
      hook.requests.push({
        method: req.method,
        path: req.url,
        headers: req.headers,
        body: JSON.parse(Buffer.concat(chunks).toString('utf8')),
      })
      const answer = hook.respond(n, req)
      if (answer) res.writeHead(answer.status, answer.headers).end(answer.body ?? '')
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const hook = {
    url: `http://localhost:${server.address().port}/webhook/referow`,
    host: `localhost:${server.address().port}`,
    requests: [],
    respond: null,
    reset() {
      hook.requests = []
      hook.respond = () => ({ status: 200, body: 'ok' })
    },
    close: () =>
      new Promise((resolve) => {
        server.close(resolve)
        server.closeAllConnections()
      }),
  }
  hook.reset()
  return hook
}
