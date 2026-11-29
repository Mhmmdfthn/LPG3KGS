import { spawn } from 'node:child_process'
import fs from 'node:fs'

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9222
const ARTIFACT_DIR = 'C:\\Users\\LENOVO\\.gemini\\antigravity\\brain\\b6c573fe-cf44-4af1-b98e-59501974c401'

async function run() {
  const chrome = spawn(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    `--remote-debugging-port=${PORT}`,
    'http://localhost:3000'
  ])

  try {
    let pageTarget = null
    for (let i = 0; i < 30; i++) {
      try {
        const res = await fetch(`http://127.0.0.1:${PORT}/json/list`)
        const targets = await res.json()
        pageTarget = targets.find((t) => t.type === 'page' && t.url.includes('3000'))
        if (pageTarget) break
      } catch {}
      await new Promise(r => setTimeout(r, 200))
    }

    const ws = new globalThis.WebSocket(pageTarget.webSocketDebuggerUrl)
    let msgId = 1
    const pending = new Map()

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id && pending.has(msg.id)) {
        pending.get(msg.id)(msg)
        pending.delete(msg.id)
      }
    }

    await new Promise(r => { ws.onopen = r })

    function call(method, params = {}) {
      return new Promise(resolve => {
        const id = msgId++
        pending.set(id, resolve)
        ws.send(JSON.stringify({ id, method, params }))
      })
    }

    await call('Emulation.setDeviceMetricsOverride', {
      width: 1366,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false
    })
    await new Promise(r => setTimeout(r, 1200))

    const evalClick = await call('Runtime.evaluate', {
      expression: `(() => {
        const btn = document.querySelector('.btn-login-main')
        if (!btn) return 'Button .btn-login-main not found'
        btn.click()
        return 'Clicked .btn-login-main'
      })()`,
      returnByValue: true
    })
    console.log('Eval click result:', evalClick.result?.result?.value)

    await new Promise(r => setTimeout(r, 600))

    const modalState = await call('Runtime.evaluate', {
      expression: `(() => {
        const modal = document.querySelector('.modal-backdrop-layer')
        return {
          hasModal: !!modal,
          display: modal ? window.getComputedStyle(modal).display : 'none',
          visibility: modal ? window.getComputedStyle(modal).visibility : 'hidden',
          zIndex: modal ? window.getComputedStyle(modal).zIndex : null
        }
      })()`,
      returnByValue: true
    })
    console.log('Modal state:', modalState.result?.result?.value)

    const shotModal = await call('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(`${ARTIFACT_DIR}\\login_modal_verified.png`, Buffer.from(shotModal.result.data, 'base64'))
    console.log('Saved login_modal_verified.png')

    ws.close()
  } finally {
    chrome.kill()
  }
}

run().catch(console.error)
