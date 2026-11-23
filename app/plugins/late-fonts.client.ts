// Roboto Slab (texte courant) et Cormorant Garamond italique (petits mots d'accroche) n'apparaissent pas dans le premier écran :
// leurs fichiers ne sont demandés qu'une fois la page affichée, pour ne pas ralentir l'image et le titre du haut de page.
// Roboto (titres, boutons, chiffres) est dans fonts.css : elle, elle est préchargée.
import slabFont from '~/assets/fonts/roboto-slab-latin.woff2?url'
import cormorantFont from '~/assets/fonts/cormorant-garamond-italic-latin.woff2?url'

const range = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD'

export default defineNuxtPlugin(() => {
  if (location.pathname.startsWith('/admin')) return
  const add = () => {
    const style = document.createElement('style')
    style.textContent =
      `@font-face{font-family:'Roboto Slab';font-style:normal;font-weight:100 900;font-display:swap;src:url(${slabFont}) format('woff2');unicode-range:${range}}` +
      `@font-face{font-family:'Cormorant Garamond';font-style:italic;font-weight:300 500;font-display:swap;src:url(${cormorantFont}) format('woff2');unicode-range:${range}}`
    document.head.appendChild(style)
  }
  const later = () => setTimeout(add, 200)
  if (document.readyState === 'complete') later()
  else window.addEventListener('load', later, { once: true })
})
