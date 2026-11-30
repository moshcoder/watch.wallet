// watch.wallet in the browser: register the service worker and turn on push alerts.
(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const unb64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {})

  // Funnel events for CrawlProof (stats.js sets window.crawlproof when the beacon is on; harmless when it is not).
  const track = (name, label) => { try { if (window.crawlproof) window.crawlproof.track(name, label || '') } catch (_) {} }
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-cp-event]')
    if (el) track(el.dataset.cpEvent, el.dataset.cpLabel || location.pathname)
  })

  // "Hear a sample alert": the words the phone call says, spoken by the browser. Shown only where speech works;
  // the transcript under it is always on the page.
  for (const btn of document.querySelectorAll('[data-sample-call]')) {
    if (!('speechSynthesis' in window)) continue
    btn.hidden = false
    btn.addEventListener('click', () => {
      speechSynthesis.cancel()
      const u = new SpeechSynthesisUtterance(btn.dataset.sampleCall)
      u.lang = 'en-US'
      u.rate = 0.95
      const voice = speechSynthesis.getVoices().find((v) => v.lang === 'en-US' && /female|samantha|zira|aria|jenny/i.test(v.name))
      if (voice) u.voice = voice
      const label = btn.textContent
      btn.textContent = '\u25A0 Playing\u2026'
      track('sample_call', location.pathname)
      u.onend = u.onerror = () => { btn.textContent = label }
      speechSynthesis.speak(u)
    })
  }
  const pushBtn = $('push-on')
  if (!pushBtn) return
  const status = $('push-status')
  if (!('PushManager' in window)) {
    pushBtn.disabled = true
    status.textContent = 'This browser cannot do push. On iPhone, add this site to your home screen first.'
    return
  }
  const csrf = document.querySelector('input[name=csrf]')?.value || ''
  pushBtn.addEventListener('click', async () => {
    try {
      if ((await Notification.requestPermission()) !== 'granted') { status.textContent = 'Notifications are blocked for this site.'; return }
      const reg = await navigator.serviceWorker.ready
      const v = pushBtn.dataset.vapid
      const key = unb64(v.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (v.length % 4)) % 4))
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }))
      const res = await fetch('/push', { method: 'POST', headers: { 'content-type': 'application/json', 'x-csrf': csrf }, body: JSON.stringify(sub) })
      status.textContent = res.ok ? 'On. Alerts will show up on this device.' : 'Could not save it; reload and try again.'
    } catch (e) { status.textContent = e.message || String(e) }
  })
})()
