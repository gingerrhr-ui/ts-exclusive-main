// Ordre des ressources dans le HTML (performance du premier affichage).
// 1. Les préchargements (police principale, photo du hero, logo) passent juste après la balise viewport, avant le CSS intégré :
//    le navigateur les découvre dans les premiers octets reçus et lance leur téléchargement tout de suite.
// 2. Les préchargements de scripts (modulepreload) passent en priorité basse : ils ne se disputent plus la connexion
//    avec la photo du hero et la police, qui conditionnent l'affichage ; les scripts arrivent juste après.
// 3. CSS critique : le CSS complet (~80 Ko) précède normalement tout le contenu et retarde le titre du hero d'un « vol » réseau.
//    Le <head> ne reçoit que le CSS du premier écran (server/assets/critical.css, voir scripts/critical-css.mjs) ; le CSS complet
//    est placé juste après le hero (repère <div hidden data-css-rest>), dans le même document : rien de plus à télécharger.
//    Sécurité : le CSS critique porte l'empreinte du CSS complet dont il est tiré ; si le CSS du site a changé depuis, ou si la page
//    n'a pas de repère, le CSS complet reste dans le <head> comme avant.
import { createHash } from 'node:crypto'

const MARK = '<div hidden data-css-rest></div>'
// CSS critique : lu une fois dans les ressources serveur (server/assets/critical.css) ; null s'il est absent
let loaded: Promise<{ hash: string; css: string } | null> | null = null
const loadCritical = () => (loaded ||= (async () => {
  try {
    const item = await useStorage('assets:server').getItem('critical.css')
    const text = typeof item === 'string' ? item : item ? String(item) : ''
    const m = /^\/\*([0-9a-f]{16})\*\//.exec(text)
    return m ? { hash: m[1], css: text.slice(m[0].length) } : null
  } catch { return null }
})())
const sha = (s: string) => createHash('sha1').update(s).digest('hex').slice(0, 16)

export default defineNitroPlugin((nitroApp) => {
  nitroApp.hooks.hook('render:html', async (html) => {
    const crit = await loadCritical()
    let head = html.head.join('')

    const early: string[] = []
    head = head.replace(/<link rel="preload"[^>]*>/g, (tag) => { early.push(tag); return '' })
    head = head.replace(/<link rel="modulepreload"(?![^>]*fetchpriority)/g, '<link rel="modulepreload" fetchpriority="low"')

    const styles = head.match(/<style(?![^>]*data-keep)[^>]*>[\s\S]*?<\/style>/g)
    if (crit && styles?.length && html.body.some(b => b.includes(MARK))) {
      const inner = styles.map(s => s.replace(/^<style[^>]*>/, '').replace(/<\/style>$/, '')).join('')
      if (sha(inner) === crit.hash) {
        head = head.replace(styles[0], () => `<style>${crit.css}</style>`)
        for (const s of styles.slice(1)) head = head.replace(s, '')
        const full = styles.join('')
        html.body = html.body.map(b => b.replace(MARK, () => `<div hidden data-css-rest>${full}</div>`))
      }
    }

    // 4. Le JavaScript de l'application ne se charge qu'une fois le HTML lu (DOMContentLoaded, donc après le premier affichage du titre) ou dès la première interaction.
    //    La page est entièrement rendue par le serveur : les scripts ne servent qu'à la rendre interactive, ils ne doivent pas
    //    ralentir son premier affichage. Les liens fonctionnent sans eux ; un appui sur le bouton du menu avant leur arrivée est rejoué.
    const entry = head.match(/<script type="module" src="([^"]+)"[^>]*><\/script>/)
    if (entry) {
      const hrefs: string[] = []
      head = head.replace(/<link rel="modulepreload"[^>]*href="([^"]+)"[^>]*>/g, (_m, h) => { hrefs.push(h); return '' })
      head = head.replace(entry[0], () => '')
      // préchargements « au cas où » des composants chargés à la demande (hydratation différée) : inutiles, et encore en vol quand la page se ferme
      head = head.replace(/<link rel="prefetch"[^>]*>/g, '')
      const loader = '(function(){var d=0,H=' + JSON.stringify(hrefs) + ';function go(){if(d)return;d=1;H.forEach(function(h){var l=document.createElement("link");l.rel="modulepreload";l.href=h;l.crossOrigin="";document.head.appendChild(l)});var s=document.createElement("script");s.type="module";s.crossOrigin="";s.src=' + JSON.stringify(entry[1]) + ';document.head.appendChild(s)}'
        + 'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();["pointerdown","keydown","touchstart","scroll"].forEach(function(e){addEventListener(e,go,{once:true,passive:true,capture:true})});'
        + 'document.addEventListener("click",function(e){var t=e.target;if(t&&t.closest&&t.closest(".ts-burger"))window.__tsMenu=1},true)})()'
      head += '<script>' + loader + '</script>'
    }

    const viewport = head.match(/<meta name="viewport"[^>]*>/)
    if (viewport && early.length) {
      const at = (viewport.index ?? 0) + viewport[0].length
      head = head.slice(0, at) + early.join('') + head.slice(at)
    } else if (early.length) {
      head = early.join('') + head
    }
    html.head = [head]
  })
})
