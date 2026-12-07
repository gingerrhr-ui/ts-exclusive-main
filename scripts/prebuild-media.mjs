// Avant la compilation : variantes statiques des photos d'en-tête (hero), pour qu'elles soient servies par le réseau de diffusion
// dès le déploiement, dans toutes les régions, sans réveiller une fonction ni recalculer l'image.
//
// Les photos du site sont stockées en base (téléversées depuis l'admin) et réduites à la volée par /api/media/<id>.webp?w=…
// Le premier visiteur de chaque région attend alors ~1 s le calcul de la variante : c'est la photo du premier écran, elle doit arriver tout de suite.
// Ce script lit les photos choisies pour les emplacements « *.hero », crée public/m/<id>-<largeur>-<qualité>.webp et la liste app/utils/staticMedia.json
// que sized() consulte. Une photo ajoutée plus tard, ou un échec ici, retombe simplement sur l'API : rien ne casse, la page reste juste un peu plus lente.
// Il fait de même pour les photos Unsplash par défaut des emplacements « *.hero » que l'administration n'a pas remplacés (public/m/u-<photo>-…).
// Chaque entrée de la liste porte aussi une miniature floue (quelques centaines d'octets) qui sert de fond au hero avant l'arrivée de la photo.
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import sharp from 'sharp'

const WIDTHS = [600, 800, 1000, 1400, 1800] // doivent rester des multiples de 200 (paliers de l'API)
const QUALITY = 62 // = HERO_Q de app/pages/index.vue et qualité de PageHero.vue
const OUT = 'public/m'
const MANIFEST = 'app/utils/staticMedia.json'

const done = (manifest, note) => {
  fs.mkdirSync(path.dirname(MANIFEST), { recursive: true })
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest))
  console.log(`[prebuild-media] ${note}`)
}

// En local, les variables viennent du fichier .env ; sur l'hébergeur, elles sont déjà dans l'environnement
if (!process.env.DATABASE_URL && fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = /^\s*DATABASE_URL\s*=\s*(.*?)\s*$/.exec(line)
    if (m) process.env.DATABASE_URL = m[1].replace(/^(['"])(.*)\1$/, '$2')
  }
}
const url = process.env.DATABASE_URL
if (!url) {
  done({}, 'DATABASE_URL absent : aucune variante statique (les photos passent par l\'API)')
  process.exit(0)
}

// Variantes d'une photo : fichiers WebP de chaque largeur + miniature floue
const variants = async (data, prefix, rotate) => {
  const start = () => (rotate ? sharp(data, { failOn: 'none' }).rotate() : sharp(data, { failOn: 'none' }))
  for (const w of WIDTHS) {
    const buf = await start().resize({ width: w, withoutEnlargement: true }).webp({ quality: QUALITY, alphaQuality: 90, effort: 4 }).toBuffer()
    fs.writeFileSync(path.join(OUT, `${prefix}-${w}-${QUALITY}.webp`), buf)
  }
  const tiny = await start().resize({ width: 40 }).webp({ quality: 35 }).toBuffer()
  return { q: QUALITY, w: WIDTHS, lqip: 'data:image/webp;base64,' + tiny.toString('base64') }
}

const pool = new pg.Pool({ connectionString: url, max: 2, ssl: { rejectUnauthorized: false } })
try {
  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(OUT, { recursive: true })
  const rows = (await pool.query("select key, url from site_images where key like '%.hero'")).rows
  // photos des destinations (grande image de la page Destinations) : mêmes variantes que les photos d'en-tête
  const dests = (await pool.query('select image from destinations')).rows.map(r => r.image || '')
  const urls = [...rows.map(r => r.url), ...dests]
  const ids = [...new Set(urls.map(u => /^\/api\/media\/(\d+)/.exec(u)?.[1]).filter(Boolean))]
  const manifest = {}

  // 1. photos de la médiathèque choisies pour un emplacement « *.hero »
  for (const id of ids) {
    const [m] = (await pool.query('select mime, data from media where id = $1', [id])).rows
    if (!m || !/^image\/(jpeg|png|webp)$/.test(m.mime)) continue
    manifest[id] = await variants(m.data, String(id), true)
  }

  // 2. photos Unsplash par défaut des emplacements « *.hero » non remplacés (identifiants lus dans app/utils/images.ts)
  const overridden = new Set(rows.map(r => r.key))
  const src = fs.readFileSync('app/utils/images.ts', 'utf8')
  const photoOf = Object.fromEntries([...src.matchAll(/^\s*(\w+):\s*u\('([^']+)'\)/gm)].map(m => [m[1], m[2]]))
  const defaults = [...src.matchAll(/key:\s*'([\w.]+\.hero)'.*?def:\s*photos\.(\w+)/g)]
    .filter(m => !overridden.has(m[1])).map(m => photoOf[m[2]]).filter(Boolean)
  const fromDestinations = dests.map(u => /images\.unsplash\.com\/(photo-[\w-]+)/.exec(u)?.[1]).filter(Boolean)
  for (const photo of new Set([...defaults, ...fromDestinations])) {
    try {
      const res = await fetch(`https://images.unsplash.com/${photo}?auto=format&fit=crop&q=80&w=1800`)
      if (!res.ok) throw new Error('HTTP ' + res.status)
      manifest[photo] = await variants(Buffer.from(await res.arrayBuffer()), `u-${photo}`, false)
    } catch (e) {
      console.warn(`[prebuild-media] photo Unsplash ${photo} laissée chez Unsplash :`, e?.message || e)
      for (const w of WIDTHS) fs.rmSync(path.join(OUT, `u-${photo}-${w}-${QUALITY}.webp`), { force: true })
    }
  }
  done(manifest, `${Object.keys(manifest).length} photo(s) d'en-tête × ${WIDTHS.length} largeurs écrites dans ${OUT}`)
} catch (e) {
  // repli complet : aucune variante statique, les photos passent par l'API (jamais de liste qui pointe vers des fichiers absents)
  console.warn('[prebuild-media] échec :', e?.message || e)
  fs.rmSync(OUT, { recursive: true, force: true })
  done({}, 'repli sur l\'API')
} finally {
  await pool.end().catch(() => {})
}
