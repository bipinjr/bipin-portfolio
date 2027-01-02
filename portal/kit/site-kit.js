/* Goes into a client's own site during preparation (copied in, so the site depends on nothing else).
   <script src="/site-kit.js" data-home="https://bipinjr.vercel.app" data-site="SITE-ID" defer></script>

   1. Counts visits and enquiries. No cookies, and nothing about the visitor is stored on their device.
   2. Lets the client edit by tapping, only when the page is open inside their own dashboard.
      Mark each item in the page with its name from the content file: <p data-edit="opening_hours">. */
;(function () {
  var me = document.currentScript, home = new URL(me.dataset.home, location.href).origin, site = me.dataset.site

  // ---- a festival offer shows only between its two dates: <p data-offer data-from="2027-10-01" data-to="2027-10-05" hidden>
  var now = new Date(), today = [now.getFullYear(), ('0' + (now.getMonth() + 1)).slice(-2), ('0' + now.getDate()).slice(-2)].join('-')
  document.querySelectorAll('[data-offer]').forEach(function (el) { el.hidden = !(el.dataset.from && today >= el.dataset.from && today <= el.dataset.to) })

  // ---- counting
  function tell(kind) {
    try { navigator.sendBeacon(home + '/api/portal?do=hit', JSON.stringify({ site: site, kind: kind })) } catch (e) { /* counting must never break the page */ }
  }
  if (window.parent === window) {
    tell('visit')
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]')
      if (a && /^(tel:|mailto:|https?:\/\/(wa\.me|(api|web)\.whatsapp\.com)\/)/.test(a.href)) tell('enquiry')
    }, true)
    document.addEventListener('submit', function () { tell('enquiry') }, true)
    return
  }

  // ---- editing
  var on = false
  function show(el, value) {
    if (value && typeof value.text === 'string' && el.hasAttribute('data-offer')) { el.textContent = value.text; el.hidden = !value.text; return }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      var img = el.matches('img') ? el : el.querySelector('img')
      if (img && /^(https?:|data:image\/|\/)/.test(value.src || '')) { img.removeAttribute('srcset'); img.src = value.src; img.alt = value.alt || '' }
    } else if (typeof value === 'string') el.textContent = value
    // Lists are laid out by the site itself, so they show after Bipin approves them.
  }
  window.addEventListener('message', function (e) {
    if (e.origin !== home || e.source !== window.parent || !e.data || e.data.portal !== 1) return
    if (e.data.start && !on) {
      on = true
      var css = document.createElement('style')
      css.textContent = '[data-edit]{cursor:pointer!important;outline:2px dashed rgb(46 98 128/.55);outline-offset:4px;border-radius:2px;transition:outline-color .18s,background-color .18s}' +
        '[data-edit]:hover,[data-edit]:focus-visible{outline:2px solid #2e6280}[data-edit][data-edit-on]{outline:3px solid #2e6280}'
      document.head.appendChild(css)
      document.querySelectorAll('[data-edit]').forEach(function (el) { if (e.data.keys.indexOf(el.dataset.edit) < 0) el.removeAttribute('data-edit'); else el.tabIndex = 0 })
      var pick = function (ev) {
        var el = ev.target.closest && ev.target.closest('[data-edit]')
        if (ev.type === 'keydown' && ev.key !== 'Enter') return
        if (el || (ev.target.closest && ev.target.closest('a,button,form'))) { ev.preventDefault(); ev.stopPropagation() }
        if (el) window.parent.postMessage({ portal: 1, pick: el.dataset.edit }, home)
      }
      document.addEventListener('click', pick, true)
      document.addEventListener('keydown', pick, true)
    }
    if (on && e.data.set) Object.keys(e.data.set).forEach(function (k) {
      document.querySelectorAll('[data-edit="' + k + '"]').forEach(function (el) { show(el, e.data.set[k]) })
    })
    if (on && 'focus' in e.data) document.querySelectorAll('[data-edit]').forEach(function (el) {
      var hit = el.dataset.edit === e.data.focus
      el.toggleAttribute('data-edit-on', hit)
      if (hit) el.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  })
  window.parent.postMessage({ portal: 1, ready: true }, home)
})()
