// CSS critique : les règles dont dépend le premier écran (en-tête et hero), extraites du CSS complet du site.
//
// Pourquoi : le CSS est intégré au HTML (~80 Ko). Placé avant le contenu, il retarde le titre du hero d'un « vol » réseau entier sur une
// connexion lente. Le serveur (server/plugins/perf-head.ts) place donc ce CSS critique (quelques Ko) dans le <head>, et le CSS complet
// juste après le hero, dans le même document : rien à télécharger de plus, rien n'est jamais sans style.
//
// À relancer après toute modification des feuilles de style (app/assets/css/*.css) :
//   1. npm run build, puis node .output/server/index.mjs (dans un autre terminal, base de données accessible)
//   2. npm i --no-save puppeteer-core            (outil d'extraction : non nécessaire à la compilation du site)
//   3. node scripts/critical-css.mjs http://localhost:3000
// Si le CSS change sans que ce fichier soit régénéré, le serveur le détecte (empreinte) et sert simplement le CSS complet dans le <head> :
// le site reste correct, seul le gain de vitesse disparaît.
import fs from 'node:fs'
import crypto from 'node:crypto'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const postcss = require('postcss')

const base = process.argv[2] || 'http://localhost:3000'
const chrome = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const OUT = 'server/assets/critical.css'
const PAGES = ['/', '/destinations', '/services', '/flotte', '/tarifs', '/contact', '/a-propos', '/corporate', '/hospitality', '/evenements', '/en']
const VIEWPORTS = [{ width: 390, height: 844, mobile: true }, { width: 820, height: 1180, mobile: false }, { width: 1350, height: 940, mobile: false }, { width: 1920, height: 1080, mobile: false }]

const { default: puppeteer } = await import('puppeteer-core')
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox'] })

// CSS complet : les cinq balises <style> du site. Le serveur les place dans le <head> (CSS critique absent ou périmé) ou, quand le
// CSS critique est actif, après le repère <div hidden data-css-rest> : on les lit là où elles sont. Les <style data-keep> ne sont pas du site.
const html = await (await fetch(base + '/')).text()
const head = html.slice(0, html.indexOf('<body'))
const rest = /<div hidden data-css-rest>([\s\S]*?)<\/div>/.exec(html)
const source = rest && rest[1].includes('<style') ? rest[1] : head
const styles = [...source.matchAll(/<style(?![^>]*data-keep)[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1])
if (!styles.length) throw new Error('aucun <style> du site trouvé dans le <head> ni après le repère')
if (styles.length !== 5) console.warn(`attention : ${styles.length} blocs <style> lus (5 attendus)`)
const fullCss = styles.join('')
const hash = crypto.createHash('sha1').update(fullCss).digest('hex').slice(0, 16)

// Nettoyage d'un sélecteur pour le tester sur un élément : on retire pseudo-éléments et états dynamiques
const clean = (sel) => sel
  .replace(/::?(before|after|first-line|first-letter|placeholder|selection|marker|backdrop|-webkit-[\w-]+|-moz-[\w-]+)/g, '')
  .replace(/:(hover|focus|focus-visible|focus-within|active|visited|target|checked|disabled|enabled|link|any-link)\b/g, '')
  .trim()

const root = postcss.parse(fullCss)
const rules = []
root.walkRules((rule) => { if (rule.parent?.type === 'atrule' && /keyframes$/i.test(rule.parent.name)) return; rules.push(rule) })
const selectorsOf = (rule) => rule.selectors.map(clean)

// Un élément est « dans le premier écran » s'il touche la fenêtre à l'ouverture de la page
const kept = new Set()
for (const vp of VIEWPORTS) {
  for (const p of PAGES) {
    const page = await browser.newPage()
    await page.setViewport({ width: vp.width, height: vp.height, isMobile: vp.mobile, hasTouch: vp.mobile, deviceScaleFactor: 1 })
    await page.goto(base + p, { waitUntil: 'networkidle0', timeout: 120000 })
    await new Promise(r => setTimeout(r, 400))
    const all = rules.map(selectorsOf)
    const flags = await page.evaluate((sels) => sels.map((list) => list.some((s) => {
      if (!s) return true
      try {
        for (const el of document.querySelectorAll(s)) {
          const r = el.getBoundingClientRect()
          const cs = getComputedStyle(el)
          if (el === document.documentElement || el === document.body) return true
          if (cs.display === 'none') continue
          if (r.width >= 0 && r.height >= 0 && r.bottom > -50 && r.top < window.innerHeight + 50 && r.right > -50 && r.left < window.innerWidth + 50) return true
        }
      } catch { return true } // sélecteur que le navigateur ne sait pas évaluer : par prudence, on le garde
      return false
    })), all)
    flags.forEach((f, i) => { if (f) kept.add(i) })
    await page.close()
  }
  console.log(`fenêtre ${vp.width}×${vp.height} : ${kept.size} règles retenues`)
}
await browser.close()

// Blocs entièrement rendus avant le repère du CSS complet, sur certaines pages : toutes leurs règles sont gardées, même pour la partie hors écran
// (sinon leur hauteur change quand le CSS complet arrive, et la page se décale). Page Destinations : explorateur .ts-dest.
const FORCE = [/\.ts-dest\b/]
rules.forEach((rule, i) => { if (rule.selectors.some(sel => FORCE.some(re => re.test(sel)))) kept.add(i) })

// On garde aussi les règles sans effet visible sur un élément précis mais indispensables : variables et base (:root, html, body, .ts)
rules.forEach((rule, i) => { if (rule.selectors.some(s => /^(:root|html|body|\*)([\s.:#[]|$)/.test(s.trim()))) kept.add(i) })

// Construction : mêmes règles, même ordre, mêmes @media ; @keyframes utilisés ; @font-face
const out = postcss.root()
const keptRules = new Set([...kept].map(i => rules[i]))
root.walkAtRules('font-face', (a) => { out.append(a.clone()) })
const used = new Set()
let wrapper = null // bloc @media / @supports en cours d'écriture (les règles consécutives d'un même bloc restent groupées)
let wrapperOf = null
root.walkRules((rule) => {
  if (!keptRules.has(rule)) return
  rule.walkDecls((d) => { if (/^animation(-name)?$/.test(d.prop)) d.value.split(/[\s,]+/).forEach(v => used.add(v)) })
  const clone = rule.clone()
  const parent = rule.parent
  if (parent && parent.type === 'atrule') {
    if (wrapperOf !== parent) {
      wrapper = postcss.atRule({ name: parent.name, params: parent.params })
      out.append(wrapper)
      wrapperOf = parent
    }
    wrapper.append(clone)
  } else {
    wrapper = null; wrapperOf = null
    out.append(clone)
  }
})
root.walkAtRules(/keyframes$/i, (a) => { if (used.has(a.params)) out.append(a.clone()) })
const critical = out.toString().replace(/\n\s*/g, '')
fs.mkdirSync('server/assets', { recursive: true })
fs.writeFileSync(OUT, `/*${hash}*/${critical}`)
const zlib = await import('node:zlib')
const br = (s) => zlib.brotliCompressSync(Buffer.from(s)).length
console.log(`CSS complet ${fullCss.length} o (br ${br(fullCss)}) → critique ${critical.length} o (br ${br(critical)}), ${keptRules.size}/${rules.length} règles, empreinte ${hash}`)
