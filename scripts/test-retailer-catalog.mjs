import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000'
const CHROME_PATH = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const DEBUG_PORT = Number(process.env.CDP_PORT || 9333)
const HEADLESS = process.env.HEADLESS !== 'false'

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const failures = []
const passes = []

function check(name, condition, detail = '') {
  if (condition) {
    passes.push(name)
    console.log(`  PASS  ${name}`)
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`)
    console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
  }
}

function parseRupiah(value) {
  return Number(String(value ?? '').replace(/[^\d]/g, '')) || 0
}

function parseNumber(value) {
  return Number(String(value ?? '').replace(/[^\d]/g, '')) || 0
}

async function waitForHttp(url, timeoutMs = 60000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {}
    await sleep(250)
  }
  throw new Error(`Server tidak merespons: ${url}`)
}

async function getPageTarget() {
  const started = Date.now()
  while (Date.now() - started < 30000) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)
      const targets = await res.json()
      const page = targets.find(t => t.type === 'page')
      if (page?.webSocketDebuggerUrl) return page
    } catch {}
    await sleep(200)
  }
  throw new Error('Target halaman Chrome tidak ditemukan.')
}

async function run() {
  await waitForHttp(`${BASE_URL}/api/health`)
  console.log(`\n=== Uji Browser /retailer/catalog (${BASE_URL}) ===\n`)

  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lpg-catalog-cdp-'))
  const chromeArgs = [
    HEADLESS ? '--headless=new' : '',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--metrics-recording-only',
    '--mute-audio',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${profileDir}`,
    '--window-size=1366,900',
    'about:blank',
  ].filter(Boolean)

  const chrome = spawn(CHROME_PATH, chromeArgs, { stdio: 'ignore' })

  let ws
  const consoleErrors = []
  const pageExceptions = []
  const httpErrors = []
  const networkFailures = []

  try {
    const target = await getPageTarget()
    ws = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      ws.onopen = resolve
      ws.onerror = () => reject(new Error('Gagal membuka WebSocket CDP.'))
    })

    let messageId = 0
    const pending = new Map()

    ws.onmessage = event => {
      const message = JSON.parse(event.data)
      if (message.id && pending.has(message.id)) {
        const { resolve, reject } = pending.get(message.id)
        pending.delete(message.id)
        if (message.error) reject(new Error(message.error.message))
        else resolve(message.result)
        return
      }

      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
        consoleErrors.push(message.params.args.map(arg => arg.value ?? arg.description ?? arg.type).join(' '))
      }
      if (message.method === 'Runtime.exceptionThrown') {
        const details = message.params.exceptionDetails
        pageExceptions.push(details.exception?.description || details.text || 'Exception tidak diketahui')
      }
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        consoleErrors.push(message.params.entry.text)
      }
      if (message.method === 'Network.responseReceived') {
        const response = message.params.response
        if (response.status >= 400) {
          httpErrors.push({ status: response.status, url: response.url })
        }
      }
      if (message.method === 'Network.loadingFailed' && !message.params.canceled) {
        networkFailures.push({ error: message.params.errorText, url: message.params.requestId })
      }
    }

    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = ++messageId
        pending.set(id, { resolve, reject })
        ws.send(JSON.stringify({ id, method, params }))
      })
    }

    async function evaluate(expression, options = {}) {
      const result = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: !!options.awaitPromise,
        userGesture: true,
      })
      if (result.exceptionDetails) {
        const text = result.exceptionDetails.exception?.description || result.exceptionDetails.text
        throw new Error(`Evaluasi gagal: ${text}`)
      }
      return result.result?.value
    }

    async function waitFor(expression, timeoutMs = 30000, label = expression) {
      const started = Date.now()
      while (Date.now() - started < timeoutMs) {
        try {
          if (await evaluate(expression)) return
        } catch {}
        await sleep(150)
      }
      throw new Error(`Timeout menunggu: ${label}`)
    }

    async function navigate(url) {
      await send('Page.navigate', { url })
      await waitFor(`document.readyState === 'complete'`, 60000, `load ${url}`)
      await sleep(600)
    }

    await send('Page.enable')
    await send('Runtime.enable')
    await send('Log.enable')
    await send('Network.enable')
    await send('Page.bringToFront')
    await send('Emulation.setFocusEmulationEnabled', { enabled: true })
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1366,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    })

    // ── Login sebagai pengecer demo ─────────────────────────────────
    console.log('1. Login demo pengecer')
    await navigate(`${BASE_URL}/login`)
    await waitFor(`document.readyState === 'complete'`, 30000, 'login page')
    const loginResult = await evaluate(`(async () => {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'pengecer' }),
        credentials: 'same-origin'
      })
      return { status: res.status, body: await res.json().catch(() => null) }
    })()`, { awaitPromise: true })
    check('Login demo pengecer berhasil', loginResult?.status === 200 && !!loginResult?.body?.data?.user, `status ${loginResult?.status}`)
    if (loginResult?.status !== 200) throw new Error('Login demo gagal; pengujian katalog dihentikan.')

    // Bersihkan error yang memang berasal dari halaman login pra-sesi.
    consoleErrors.length = 0
    pageExceptions.length = 0
    httpErrors.length = 0
    networkFailures.length = 0

    // ── Halaman katalog ─────────────────────────────────────────────
    console.log('2. Memuat /retailer/catalog')
    await navigate(`${BASE_URL}/retailer/catalog`)
    await waitFor(`!!document.querySelector('.profile-trigger')`, 30000, 'header terautentikasi')
    await waitFor(`document.querySelectorAll('.catalog-grid .product-card').length > 0`, 30000, 'kartu produk')
    await sleep(1000)

    const pageState = await evaluate(`(() => ({
      title: document.title,
      cardCount: document.querySelectorAll('.catalog-grid .product-card').length,
      slideCount: document.querySelectorAll('.hero-slide').length,
      dotCount: document.querySelectorAll('.hero-dot').length,
      bannerSources: [...document.querySelectorAll('.hero-slide-img')].map(img => img.getAttribute('src')),
      profileText: document.querySelector('.profile-trigger')?.innerText?.replace(/\\s+/g, ' ').trim(),
      hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      gridColumns: getComputedStyle(document.querySelector('.catalog-grid')).gridTemplateColumns
    }))()`)

    check('Halaman katalog termuat', pageState.cardCount >= 1, `kartu: ${pageState.cardCount}`)
    check('Tidak ada overflow horizontal desktop', !pageState.hasHorizontalOverflow)
    check('Carousel memiliki slide + clone (n+2)', pageState.slideCount === pageState.dotCount + 2, `slide ${pageState.slideCount}, dot ${pageState.dotCount}`)
    // Urutan track: [clone banner terakhir, banner 1..n, clone banner pertama]
    check(
      'Clone di awal sama dengan banner terakhir',
      pageState.bannerSources?.[0] === pageState.bannerSources?.[pageState.bannerSources.length - 2],
      `${pageState.bannerSources?.[0]} vs ${pageState.bannerSources?.[pageState.bannerSources.length - 2]}`
    )
    check(
      'Clone di akhir sama dengan banner pertama',
      pageState.bannerSources?.[pageState.bannerSources.length - 1] === pageState.bannerSources?.[1],
      `${pageState.bannerSources?.[pageState.bannerSources.length - 1]} vs ${pageState.bannerSources?.[1]}`
    )
    const loadedBanners = await evaluate(`[...document.querySelectorAll('.hero-slide-img')].every(img => img.complete && img.naturalWidth > 0)`)
    check('Semua gambar banner berhasil dimuat', loadedBanners)

    // ── Carousel ────────────────────────────────────────────────────
    console.log('3. Menguji carousel banner')
    const carouselResult = await evaluate(`(async () => {
      const carousel = document.querySelector('.hero-carousel')
      const track = document.querySelector('.hero-slider-track')
      const next = document.querySelector('.carousel-arrow-next')
      const dots = [...document.querySelectorAll('.hero-dot')]
      const total = dots.length
      const samples = []

      carousel.dispatchEvent(new MouseEvent('mouseenter'))
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const translateX = () => {
        const matrix = new DOMMatrixReadOnly(getComputedStyle(track).transform)
        return matrix.m41
      }
      const activeDot = () => dots.findIndex(dot => dot.classList.contains('is-active'))

      const initial = { dot: activeDot(), x: translateX() }
      const clicks = []
      for (let click = 0; click < total; click++) {
        const before = { dot: activeDot(), x: translateX() }
        next.click()
        const frames = []
        for (let i = 0; i < 14; i++) {
          await wait(50)
          frames.push({ t: i * 50, x: translateX(), dot: activeDot() })
        }
        await wait(180)
        clicks.push({
          before,
          after: { dot: activeDot(), x: translateX() },
          frames,
          expectedDot: (click + 1) % total,
        })
      }
      carousel.dispatchEvent(new MouseEvent('mouseleave'))
      return { total, initial, clicks, width: carousel.getBoundingClientRect().width }
    })()`, { awaitPromise: true })

    check('Jumlah banner konsisten dengan indikator', carouselResult.total >= 3, `dot: ${carouselResult.total}`)
    check('Indikator awal berada di banner pertama', carouselResult.initial.dot === 0, `dot awal ${carouselResult.initial.dot}`)

    let allDotsAdvance = true
    let allForward = true
    let snapOnlyOnLast = true
    for (const [index, click] of carouselResult.clicks.entries()) {
      if (click.after.dot !== click.expectedDot) allDotsAdvance = false
      const xs = click.frames.map(frame => frame.x)

      // Deteksi snap (lompatan positif besar). Snap hanya boleh terjadi pada klik terakhir,
      // yaitu saat clone banner pertama ditukar dengan banner pertama asli.
      const snapIndex = xs.findIndex((x, i) => i > 0 && x - xs[i - 1] > carouselResult.width * 0.5)
      if (snapIndex >= 0 && index !== carouselResult.total - 1) snapOnlyOnLast = false

      // Fase sebelum snap harus bergerak maju (makin negatif), bukan mundur.
      const beforeSnap = snapIndex >= 0 ? xs.slice(0, snapIndex) : xs
      for (let i = 1; i < beforeSnap.length; i++) {
        if (beforeSnap[i] > beforeSnap[i - 1] + 1) allForward = false
      }

      const expectedX = click.before.x - carouselResult.width
      if (index < carouselResult.total - 1) {
        if (snapIndex >= 0 || Math.abs(click.after.x - expectedX) > 3) allForward = false
      } else {
        if (snapIndex < 0 || Math.abs(click.after.x - carouselResult.initial.x) > 3) allForward = false
      }
    }
    check('Setiap klik panah memajukan indikator banner', allDotsAdvance)
    check('Animasi maju tidak bergerak mundur sebelum snap', allForward)
    check('Snap hanya terjadi pada perpindahan banner terakhir ke pertama', snapOnlyOnLast)

    const lastClick = carouselResult.clicks[carouselResult.clicks.length - 1]
    const minLastX = Math.min(...lastClick.frames.map(frame => frame.x))
    check(
      'Banner terakhir bertransisi ke clone pertama sebelum snap',
      minLastX < lastClick.before.x - carouselResult.width * 0.5,
      `min x ${minLastX}, before ${lastClick.before.x}, width ${carouselResult.width}`
    )
    check(
      'Setelah banner terakhir kembali ke posisi banner pertama',
      Math.abs(lastClick.after.x - carouselResult.initial.x) <= 3,
      `after ${lastClick.after.x}, initial ${carouselResult.initial.x}`
    )
    check(
      'Indikator kembali ke banner pertama setelah snap',
      lastClick.after.dot === 0,
      `dot ${lastClick.after.dot}`
    )

    // ── Dropdown profil ─────────────────────────────────────────────
    console.log('4. Menguji dropdown profil')
    async function dropdownSnapshot() {
      return evaluate(`(() => {
        const trigger = document.querySelector('.profile-trigger')
        const el = document.querySelector('.profile-dropdown-menu')
        return {
          open: !!el,
          text: el?.innerText?.replace(/\\s+/g, ' ').trim() || '',
          links: el ? [...el.querySelectorAll('a')].map(a => ({ text: a.innerText.trim(), href: a.getAttribute('href') })) : [],
          expanded: trigger?.getAttribute('aria-expanded'),
        }
      })()`)
    }
    async function mouseMove(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    }
    async function mouseClick(x, y) {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
    }

    const triggerPoint = await evaluate(`(() => {
      const rect = document.querySelector('.profile-trigger').getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    })()`)

    await mouseMove(triggerPoint.x, triggerPoint.y)
    await sleep(350)
    const afterHover = await dropdownSnapshot()

    await mouseMove(80, 650)
    await sleep(700)
    const afterLeave = await dropdownSnapshot()

    await mouseClick(triggerPoint.x, triggerPoint.y)
    await sleep(350)
    const afterClick = await dropdownSnapshot()

    await mouseClick(80, 650)
    await sleep(350)
    const afterOutsideClick = await dropdownSnapshot()

    await mouseClick(triggerPoint.x, triggerPoint.y)
    await sleep(250)
    await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`)
    await sleep(350)
    const afterEscape = await dropdownSnapshot()

    check('Dropdown terbuka saat profil diklik', afterClick.open && afterClick.expanded === 'true')
    check('Dropdown memuat Akun Saya', afterClick.text.includes('Akun Saya'))
    check('Dropdown memuat Pesanan Saya', afterClick.text.includes('Pesanan Saya'))
    check('Dropdown memuat Komplain Saya', afterClick.text.includes('Komplain Saya'))
    check('Tautan dropdown mengarah ke halaman yang benar', ['/profile', '/retailer/orders', '/retailer/complaints'].every(href => afterClick.links.some(link => link.href === href)), JSON.stringify(afterClick.links))
    check('Dropdown tertutup saat klik di luar', !afterOutsideClick.open)
    check('Dropdown terbuka saat hover', afterHover.open)
    check('Dropdown tertutup saat kursor keluar', !afterLeave.open)
    check('Dropdown tertutup dengan tombol Escape', !afterEscape.open)

    // ── Auto-slide carousel (batas terakhir → pertama) ──────────────
    console.log('4b. Menguji auto-slide dari banner terakhir ke pertama')
    const autoSlide = await evaluate(`(async () => {
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const carousel = document.querySelector('.hero-carousel')
      const track = document.querySelector('.hero-slider-track')
      const dots = [...document.querySelectorAll('.hero-dot')]
      const total = dots.length
      const activeDot = () => dots.findIndex(dot => dot.classList.contains('is-active'))
      const translateX = () => new DOMMatrixReadOnly(getComputedStyle(track).transform).m41

      carousel.dispatchEvent(new MouseEvent('mouseenter'))
      dots[total - 1].click()
      await wait(900)
      const start = { dot: activeDot(), x: translateX() }
      carousel.dispatchEvent(new MouseEvent('mouseleave'))

      const frames = []
      for (let i = 0; i < 55; i++) {
        await wait(100)
        frames.push({ t: i * 100, dot: activeDot(), x: translateX() })
      }
      return { total, start, end: { dot: activeDot(), x: translateX() }, frames, width: carousel.getBoundingClientRect().width }
    })()`, { awaitPromise: true })

    const autoMinX = Math.min(...autoSlide.frames.map(frame => frame.x))
    const autoSnapIndex = autoSlide.frames.findIndex((frame, index) => index > 0 && frame.x - autoSlide.frames[index - 1].x > autoSlide.width * 0.5)
    check('Auto-slide memindahkan indikator dari banner terakhir ke pertama', autoSlide.start.dot === autoSlide.total - 1 && autoSlide.end.dot === 0, `${autoSlide.start.dot} → ${autoSlide.end.dot}`)
    // start berada di banner terakhir (track index total), banner pertama ada di track index 1.
    const expectedFirstX = autoSlide.start.x + (autoSlide.total - 1) * autoSlide.width
    check('Auto-slide melewati clone banner pertama sebelum snap', autoMinX < autoSlide.start.x - autoSlide.width * 0.5, `min x ${autoMinX}, start ${autoSlide.start.x}`)
    check('Auto-slide snap kembali ke posisi banner pertama', autoSnapIndex >= 0 && Math.abs(autoSlide.end.x - expectedFirstX) <= 3, `end ${autoSlide.end.x}, expected ${expectedFirstX}`)

    // ── Pencarian, filter, dan urutan ───────────────────────────────
    console.log('5. Menguji pencarian, filter, dan urutan')
    const searchFilter = await evaluate(`(async () => {
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const input = document.querySelector('.search-field')
      const setInput = value => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
        setter.call(input, value)
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }
      const cardNames = () => [...document.querySelectorAll('.catalog-grid .product-card .card-title')].map(el => el.innerText.trim())
      const cardPrices = () => [...document.querySelectorAll('.catalog-grid .product-card .card-price')].map(el => Number(el.innerText.replace(/[^\\d]/g, '')))

      setInput('Bright')
      await wait(250)
      const bright = { count: document.querySelectorAll('.catalog-grid .product-card').length, names: cardNames() }

      document.querySelector('.search-clear-btn')?.click()
      await wait(250)
      const cleared = { count: document.querySelectorAll('.catalog-grid .product-card').length, names: cardNames() }

      const filter55 = [...document.querySelectorAll('.filter-pill')].find(btn => btn.innerText.includes('5,5 kg'))
      filter55?.click()
      await wait(250)
      const filtered55 = { count: document.querySelectorAll('.catalog-grid .product-card').length, names: cardNames() }

      const filterAll = [...document.querySelectorAll('.filter-pill')].find(btn => btn.innerText.includes('Semua Produk'))
      filterAll?.click()
      await wait(250)
      const filteredAll = { count: document.querySelectorAll('.catalog-grid .product-card').length, names: cardNames() }

      const select = document.querySelector('#catalog-sort-select')
      select.value = 'price-asc'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await wait(250)
      const sortedAsc = cardPrices()

      select.value = 'default'
      select.dispatchEvent(new Event('change', { bubbles: true }))
      await wait(250)

      setInput('produk-yang-tidak-ada')
      await wait(250)
      const empty = {
        count: document.querySelectorAll('.catalog-grid .product-card').length,
        hasEmptyState: !!document.querySelector('.empty-catalog-card'),
        emptyText: document.querySelector('.empty-catalog-card')?.innerText?.replace(/\\s+/g, ' ').trim() || ''
      }

      document.querySelector('.search-clear-btn')?.click()
      await wait(250)
      const finalCount = document.querySelectorAll('.catalog-grid .product-card').length

      return { bright, cleared, filtered55, filteredAll, sortedAsc, empty, finalCount }
    })()`, { awaitPromise: true })

    check('Pencarian "Bright" hanya menampilkan produk yang cocok', searchFilter.bright.count === 2 && searchFilter.bright.names.every(name => name.toLowerCase().includes('bright')), JSON.stringify(searchFilter.bright))
    check('Tombol hapus pencarian mengembalikan seluruh produk', searchFilter.cleared.count >= 3)
    check('Filter 5,5 kg hanya menampilkan Bright Gas 5,5 kg', searchFilter.filtered55.count === 1 && searchFilter.filtered55.names[0]?.includes('5,5'), JSON.stringify(searchFilter.filtered55))
    check('Filter Semua Produk mengembalikan seluruh produk', searchFilter.filteredAll.count === searchFilter.cleared.count)
    check('Urutan harga terendah benar', searchFilter.sortedAsc.every((price, index) => index === 0 || price >= searchFilter.sortedAsc[index - 1]), JSON.stringify(searchFilter.sortedAsc))
    check('Empty state muncul untuk kata kunci tanpa hasil', searchFilter.empty.count === 0 && searchFilter.empty.hasEmptyState)
    check('Katalog kembali normal setelah pencarian dibersihkan', searchFilter.finalCount >= 3)

    // ── Keranjang ───────────────────────────────────────────────────
    console.log('6. Menguji penambahan/pengurangan item dan total keranjang')
    const cart = await evaluate(`(async () => {
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const cards = () => [...document.querySelectorAll('.catalog-grid .product-card')]
      const findCard = keyword => cards().find(card => card.querySelector('.card-title')?.innerText.includes(keyword))
      const parse = text => Number(String(text || '').replace(/[^\\d]/g, '')) || 0
      const headerBadge = () => parse(document.querySelector('.cart-count-badge')?.innerText)
      const headerTotal = () => parse(document.querySelector('.cart-copy-total')?.innerText)

      const card55 = findCard('5,5 kg')
      const card3 = findCard('LPG 3 kg')
      if (!card55 || !card3) throw new Error('Kartu produk 5,5 kg atau 3 kg tidak ditemukan')

      const price55 = parse(card55.querySelector('.card-price')?.innerText)
      const price3 = parse(card3.querySelector('.card-price')?.innerText)

      card55.querySelectorAll('.qty-step-btn')[1].click()
      await wait(100)
      const qty55 = card55.querySelector('.qty-step-input')?.value
      card55.querySelector('.add-cart-btn').click()
      await wait(300)
      const afterFirst = {
        badge: headerBadge(),
        total: headerTotal(),
        button: card55.querySelector('.add-cart-btn')?.innerText?.replace(/\\s+/g, ' ').trim(),
      }

      card3.querySelector('.add-cart-btn').click()
      await wait(300)
      const afterSecond = { badge: headerBadge(), total: headerTotal() }

      return { price55, price3, qty55, afterFirst, afterSecond }
    })()`, { awaitPromise: true })

    check('Stepper menaikkan jumlah menjadi 2', String(cart.qty55) === '2', `qty ${cart.qty55}`)
    check('Badge keranjang menjadi 2 setelah menambah 2 tabung', cart.afterFirst.badge === 2, `badge ${cart.afterFirst.badge}`)
    check('Total header sesuai 2 × harga produk', cart.afterFirst.total === cart.price55 * 2, `${cart.afterFirst.total} vs ${cart.price55 * 2}`)
    check('Tombol menampilkan jumlah item di keranjang', cart.afterFirst.button.includes('Di Keranjang (2)'), cart.afterFirst.button)
    check('Badge keranjang menjadi 3 setelah menambah produk lain', cart.afterSecond.badge === 3, `badge ${cart.afterSecond.badge}`)
    check('Total header sesuai gabungan dua produk', cart.afterSecond.total === cart.price55 * 2 + cart.price3, `${cart.afterSecond.total} vs ${cart.price55 * 2 + cart.price3}`)

    console.log('7. Memeriksa halaman keranjang dan perubahan kuantitas')
    await navigate(`${BASE_URL}/retailer/cart`)
    await waitFor(`!!document.querySelector('.summary-card')`, 30000, 'ringkasan keranjang')
    await sleep(500)

    const cartPage = await evaluate(`(async () => {
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      const parse = text => Number(String(text || '').replace(/[^\\d]/g, '')) || 0
      const summaryValue = label => {
        const row = [...document.querySelectorAll('.summary-row')].find(el => el.innerText.includes(label))
        return row ? row.innerText.replace(/\\s+/g, ' ').trim() : ''
      }
      const totalText = () => document.querySelector('.total-value')?.innerText || ''
      const rows = () => [...document.querySelectorAll('.cart-item-row')]
      const row55 = () => rows().find(row => row.innerText.includes('Bright Gas 5,5 kg'))
      const snapshot = () => ({
        rows: rows().length,
        qty: parse(summaryValue('Total Kuantitas')),
        total: parse(totalText()),
        totalText: totalText(),
        headerBadge: parse(document.querySelector('.cart-count-badge')?.innerText),
        headerTotal: parse(document.querySelector('.cart-copy-total')?.innerText),
        row55Qty: parse(row55()?.querySelector('.qty-num')?.innerText),
        row55Subtotal: parse(row55()?.querySelector('.subtotal-value')?.innerText),
      })

      const initial = snapshot()
      row55().querySelectorAll('.qty-btn')[1].click()
      await wait(300)
      const afterPlus = snapshot()
      row55().querySelectorAll('.qty-btn')[0].click()
      await wait(300)
      const afterMinus = snapshot()

      return { initial, afterPlus, afterMinus }
    })()`, { awaitPromise: true })

    check('Halaman keranjang menampilkan 2 jenis produk', cartPage.initial.rows === 2, `rows ${cartPage.initial.rows}`)
    check('Total kuantitas awal 3 tabung', cartPage.initial.qty === 3, `qty ${cartPage.initial.qty}`)
    check('Total pembayaran awal akurat', cartPage.initial.total === cart.price55 * 2 + cart.price3, `${cartPage.initial.total} vs ${cart.price55 * 2 + cart.price3}`)
    check('Badge header keranjang akurat di halaman keranjang', cartPage.initial.headerBadge === 3)
    check('Total header akurat di halaman keranjang', cartPage.initial.headerTotal === cartPage.initial.total)
    check('Subtotal baris 5,5 kg akurat', cartPage.initial.row55Subtotal === cart.price55 * 2, `${cartPage.initial.row55Subtotal} vs ${cart.price55 * 2}`)
    check('Tombol + menaikkan kuantitas dan total', cartPage.afterPlus.qty === 4 && cartPage.afterPlus.total === cart.price55 * 3 + cart.price3, JSON.stringify(cartPage.afterPlus))
    check('Subtotal baris ikut berubah setelah +', cartPage.afterPlus.row55Subtotal === cart.price55 * 3, `${cartPage.afterPlus.row55Subtotal} vs ${cart.price55 * 3}`)
    check('Tombol − menurunkan kuantitas dan total', cartPage.afterMinus.qty === 3 && cartPage.afterMinus.total === cart.price55 * 2 + cart.price3, JSON.stringify(cartPage.afterMinus))
    check('Subtotal baris kembali akurat setelah −', cartPage.afterMinus.row55Subtotal === cart.price55 * 2, `${cartPage.afterMinus.row55Subtotal} vs ${cart.price55 * 2}`)

    console.log('8. Membersihkan keranjang setelah pengujian')
    const cleared = await evaluate(`(async () => {
      const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
      document.querySelector('.clear-btn')?.click()
      await wait(250)
      const modal = document.querySelector('.modal-container')
      const modalText = modal?.innerText?.replace(/\\s+/g, ' ').trim() || ''
      const confirm = modal ? [...modal.querySelectorAll('button')].find(btn => btn.innerText.includes('Ya, Kosongkan')) : null
      confirm?.click()
      await wait(350)
      return {
        modalText,
        hasEmptyState: !!document.querySelector('.empty-cart-card'),
        emptyText: document.querySelector('.empty-cart-card')?.innerText?.replace(/\\s+/g, ' ').trim() || '',
        badge: Number(document.querySelector('.cart-count-badge')?.innerText || 0),
      }
    })()`, { awaitPromise: true })
    check('Modal konfirmasi kosongkan keranjang muncul', cleared.modalText.includes('Kosongkan Keranjang'), cleared.modalText)
    check('Keranjang kosong setelah konfirmasi', cleared.hasEmptyState && cleared.emptyText.includes('Masih Kosong'))
    check('Badge keranjang kembali 0', cleared.badge === 0, `badge ${cleared.badge}`)

    // ── Responsivitas ───────────────────────────────────────────────
    console.log('9. Memeriksa responsivitas katalog')
    await navigate(`${BASE_URL}/retailer/catalog`)
    await waitFor(`document.querySelectorAll('.catalog-grid .product-card').length > 0`, 30000, 'katalog mobile')
    await sleep(500)

    await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 2, mobile: true })
    await sleep(700)
    const mobile = await evaluate(`(() => {
      const grid = document.querySelector('.catalog-grid')
      const bottomNav = document.querySelector('.bottom-nav-bar')
      return {
        innerWidth: window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        gridColumns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
        bottomNavVisible: bottomNav ? getComputedStyle(bottomNav).display !== 'none' : false,
        headerSearchVisible: !!document.querySelector('.search-field')?.getBoundingClientRect().width,
        cartButtonVisible: !!document.querySelector('.cart-header-btn')?.getBoundingClientRect().width,
      }
    })()`)
    check('Tidak ada overflow horizontal di 360 px', !mobile.hasHorizontalOverflow, `scrollWidth ${mobile.scrollWidth}, innerWidth ${mobile.innerWidth}`)
    check('Grid katalog 2 kolom di ponsel', mobile.gridColumns === 2, `kolom ${mobile.gridColumns}`)
    check('Navigasi bawah tampil di ponsel', mobile.bottomNavVisible)
    check('Pencarian dan tombol keranjang tetap tampil di ponsel', mobile.headerSearchVisible && mobile.cartButtonVisible)

    await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false })
    await sleep(500)
    const desktop = await evaluate(`(() => {
      const grid = document.querySelector('.catalog-grid')
      const bottomNav = document.querySelector('.bottom-nav-bar')
      return {
        gridColumns: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0,
        bottomNavVisible: bottomNav ? getComputedStyle(bottomNav).display !== 'none' : false,
      }
    })()`)
    check('Grid katalog 5 kolom di desktop', desktop.gridColumns === 5, `kolom ${desktop.gridColumns}`)
    check('Navigasi bawah disembunyikan di desktop', !desktop.bottomNavVisible)

    // ── Error console & jaringan ────────────────────────────────────
    console.log('10. Memeriksa error console dan jaringan')
    const relevantHttpErrors = httpErrors.filter(item => !item.url.includes('/favicon.ico'))
    const relevantConsoleErrors = consoleErrors.filter(text =>
      !text.includes('favicon.ico') &&
      !text.includes('Failed to load resource: the server responded with a status of 401 (Unauthorized)')
    )
    check('Tidak ada error console browser', relevantConsoleErrors.length === 0, relevantConsoleErrors.slice(0, 5).join(' | '))
    check('Tidak ada exception halaman', pageExceptions.length === 0, pageExceptions.slice(0, 5).join(' | '))
    check('Tidak ada respons HTTP 4xx/5xx tak terduga', relevantHttpErrors.length === 0, JSON.stringify(relevantHttpErrors.slice(0, 5)))
    check('Tidak ada kegagalan jaringan tak terduga', networkFailures.length === 0, JSON.stringify(networkFailures.slice(0, 5)))

    console.log(`\n=== Ringkasan: ${passes.length} PASS, ${failures.length} FAIL ===`)
    if (failures.length) {
      console.log('\nDetail kegagalan:')
      failures.forEach(failure => console.log(` - ${failure}`))
    }
  } finally {
    try { ws?.close() } catch {}
    try {
      if (process.platform === 'win32') {
        spawn('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' })
      } else {
        chrome.kill('SIGKILL')
      }
    } catch {}
    await sleep(500)
    try { fs.rmSync(profileDir, { recursive: true, force: true }) } catch {}
  }

  if (failures.length) process.exitCode = 1
}

run().catch(error => {
  console.error('\nUJI GAGAL:', error)
  process.exitCode = 1
})
