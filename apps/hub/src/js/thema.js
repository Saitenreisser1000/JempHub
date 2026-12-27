// Farbschema: System, Hell oder Dunkel. Steht inline im <head>, damit nichts aufblitzt.
// Nutzt denselben Speicher wie packages/theme (Cookie auf .jemphub.com, lokal localStorage):
// Die Wahl gilt damit auch in den Musik-Apps. „System“ löscht die gespeicherte Wahl.
;(function () {
  var KEY = 'jemp-theme'
  var root = document.documentElement
  var mq = matchMedia('(prefers-color-scheme: dark)')
  function lesen() {
    var m = document.cookie.match(/(?:^|;\s*)jemp-theme=(light|dark)/)
    if (m) return m[1]
    try { var v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'system' } catch (e) { return 'system' }
  }
  function zeigen(wahl) {
    root.dataset.wahl = wahl
    root.dataset.theme = wahl === 'system' ? (mq.matches ? 'dark' : 'light') : wahl
    dispatchEvent(new Event('jemp-thema'))
  }
  function setzen(wahl) {
    var domain = /(^|\.)jemphub\.com$/.test(location.hostname) ? '; domain=.jemphub.com' : ''
    var sicher = location.protocol === 'https:' ? '; Secure' : ''
    try {
      document.cookie = KEY + '=' + (wahl === 'system' ? '' : wahl) + '; path=/; max-age=' + (wahl === 'system' ? 0 : 31536000) + '; SameSite=Lax' + domain + sicher
      if (wahl === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, wahl)
    } catch (e) {}
    zeigen(wahl)
  }
  root.classList.add('js')
  zeigen(lesen())
  mq.addEventListener('change', function () { zeigen(root.dataset.wahl) })
  addEventListener('pageshow', function (e) { if (e.persisted) zeigen(lesen()) })
  window.jempThema = { setzen: setzen }
})()
