// Espace d'administration seulement : il utilise Inter et Cormorant Garamond (normal et italique) depuis Google Fonts.
// Le site public, lui, n'en charge aucune : ses polices sont hébergées avec le site (assets/css/fonts.css).
export default defineNuxtPlugin(() => {
  if (!location.pathname.startsWith('/admin')) return
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300;1,400&display=swap'
  document.head.appendChild(link)
})
