#!/usr/bin/env node
import http from 'node:http'

function getArg(name, def = undefined) {
  const idx = process.argv.findIndex((a) => a === name || a.startsWith(`${name}=`))
  if (idx === -1) return def
  const v = process.argv[idx]
  const eq = v.indexOf('=')
  if (eq > -1) return v.slice(eq + 1)
  return process.argv[idx + 1] ?? def
}

const base = process.env.URL || getArg('--url', 'http://localhost:3000')
const path = '/api/transactions'
const url = new URL(path, base)

function requestJSON(url) {
  return new Promise((resolve, reject) => {
    const req = http.request(url, { method: 'GET' }, (res) => {
      let body = ''
      res.on('data', (c) => (body += c))
      res.on('end', () => {
        try {
          const json = JSON.parse(body || '{}')
          resolve({ status: res.statusCode, json })
        } catch (e) {
          resolve({ status: res.statusCode, text: body })
        }
      })
    })
    req.on('error', reject)
    req.end()
  })
}

const ok = (msg) => (console.log(`OK - ${msg}`), process.exit(0))
const fail = (msg) => (console.error(`FAIL - ${msg}`), process.exit(1))

try {
  const { status, json } = await requestJSON(url)
  if (status === 200 && json && Array.isArray(json.transactions)) {
    ok(`/api/transactions healthy, count=${json.transactions.length}`)
  } else {
    // Fallback to /api/health
    const h = await requestJSON(new URL('/api/health', base))
    if (h.status === 200) ok('/api/health healthy')
    else fail(`Unexpected response: status=${status}`)
  }
} catch (e) {
  fail(e?.message || 'request failed')
}
