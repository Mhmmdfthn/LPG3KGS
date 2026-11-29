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

    if (!pageTarget) throw new Error('Target page not found')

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

    // 1. Test 360 x 740 (Samsung Android standard)
    await call('Emulation.setDeviceMetricsOverride', {
      width: 360,
      height: 740,
      deviceScaleFactor: 2,
      mobile: true
    })
    await new Promise(r => setTimeout(r, 800))

    const eval360 = await call('Runtime.evaluate', {
      expression: `JSON.stringify({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        headerWidth: document.querySelector('.header-inner')?.scrollWidth,
        brandWidth: document.querySelector('.brand-link')?.offsetWidth,
        headingWidth: document.querySelector('.hero-heading')?.scrollWidth,
        hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth
      })`,
      returnByValue: true
    })
    console.log('Metrics at 360px mobile:', eval360.result?.result?.value)

    const shot360 = await call('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(`${ARTIFACT_DIR}\\mobile_360.png`, Buffer.from(shot360.result.data, 'base64'))
    console.log('Saved mobile_360.png')

    // 2. Test 375 x 812 (iPhone standard)
    await call('Emulation.setDeviceMetricsOverride', {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true
    })
    await new Promise(r => setTimeout(r, 600))

    const eval375 = await call('Runtime.evaluate', {
      expression: `JSON.stringify({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth
      })`,
      returnByValue: true
    })
    console.log('Metrics at 375px mobile:', eval375.result?.result?.value)

    const shot375 = await call('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(`${ARTIFACT_DIR}\\mobile_375.png`, Buffer.from(shot375.result.data, 'base64'))
    console.log('Saved mobile_375.png')

    // 3. Test Mobile Hamburger Menu Click
    await call('Runtime.evaluate', {
      expression: `document.querySelector('.btn-mobile-menu-toggle')?.click()`
    })
    await new Promise(r => setTimeout(r, 300))
    const shotMenu = await call('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(`${ARTIFACT_DIR}\\mobile_menu_open.png`, Buffer.from(shotMenu.result.data, 'base64'))
    console.log('Saved mobile_menu_open.png')

    // Close Menu
    await call('Runtime.evaluate', {
      expression: `document.querySelector('.btn-mobile-menu-toggle')?.click()`
    })
    await new Promise(r => setTimeout(r, 200))

    // 4. Test Desktop 1366 x 768 (Standard Laptop)
    await call('Emulation.setDeviceMetricsOverride', {
      width: 1366,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false
    })
    await new Promise(r => setTimeout(r, 800))

    const evalDesk = await call('Runtime.evaluate', {
      expression: `JSON.stringify({
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        heroPaddingBottom: window.getComputedStyle(document.querySelector('.section-hero')).paddingBottom,
        katalogPaddingTop: window.getComputedStyle(document.querySelector('.section-katalog')).paddingTop
      })`,
      returnByValue: true
    })
    console.log('Metrics at 1366px desktop:', evalDesk.result?.result?.value)

    const shotDesk = await call('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(`${ARTIFACT_DIR}\\desktop_1366.png`, Buffer.from(shotDesk.result.data, 'base64'))
    console.log('Saved desktop_1366.png')

    // 5. Test Login Modal Dialog on Desktop
    await call('Runtime.evaluate', {
      expression: `document.querySelector('.btn-login-main')?.click()`
    })
    await new Promise(r => setTimeout(r, 400))
    const shotModal = await call('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(`${ARTIFACT_DIR}\\login_modal_open.png`, Buffer.from(shotModal.result.data, 'base64'))
    console.log('Saved login_modal_open.png')

    ws.close()
  } finally {
    chrome.kill()
  }
}

run().catch(console.error)
