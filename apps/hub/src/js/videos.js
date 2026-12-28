// Zufällige Videos auf der Startseite: mischt die vorhandenen Karten, zeigt die ersten
// und rückt mit „Andere zeigen“ weiter, bis alle einmal dran waren.
export function mischen(liste, zufall = Math.random) {
  const l = [...liste]
  for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [l[i], l[j]] = [l[j], l[i]] }
  return l
}
export function start(doc = document) {
  const liste = doc.querySelector('#videos'), knopf = doc.querySelector('#videos-neu')
  if (!liste) return
  // „fest“ (videos.json): beim Öffnen immer dabei, danach wie alle anderen
  let stapel = mischen([...liste.children])
  stapel = [...stapel.filter((e) => 'fest' in e.dataset), ...stapel.filter((e) => !('fest' in e.dataset))]
  const sichtbar = () => [...liste.children].filter((e) => e.offsetParent).length || 1
  const zeigen = () => { stapel.forEach((e) => { e.querySelector('video').pause() }); liste.replaceChildren(...stapel) }
  zeigen()
  if (liste.children.length <= 1) return
  knopf.hidden = false
  knopf.addEventListener('click', () => {
    const n = sichtbar(), gesehen = stapel.slice(0, n)
    stapel = [...stapel.slice(n), ...mischen(gesehen)]
    zeigen()
  })
  // Immer nur ein Video zugleich
  liste.addEventListener('play', (e) => { for (const v of liste.querySelectorAll('video')) if (v !== e.target) v.pause() }, true)
}
if (typeof document !== 'undefined') start()
