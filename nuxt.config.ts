// Pages publiques : mises en cache par le réseau de diffusion 30 s, puis servies pendant qu'une version fraîche est préparée (60 s).
// La réponse arrive du réseau proche du visiteur au lieu d'être générée à chaque visite ; une modification faite dans l'administration
// apparaît en une à deux minutes au plus. L'administration et l'API ne sont jamais mises en cache.
const pageCache = { headers: { 'cache-control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=60' } }
const publicPages = ['', '/services', '/services/**', '/flotte', '/destinations', '/tarifs', '/contact', '/a-propos', '/corporate', '/hospitality', '/evenements']
const pageRules = Object.fromEntries(publicPages.flatMap(p => [[p || '/', pageCache], ['/en' + p, pageCache]]))

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  imports: {
    imports: [
      { name: 'useSettings', from: '~/composables/useSite' },
      { name: 'useTexts', from: '~/composables/useSite' },
      { name: 'useImages', from: '~/composables/useSite' },
      { name: 'useImg', from: '~/composables/useSite' },
      { name: 'useLang', from: '~/composables/useSite' },
      { name: 'useContent', from: '~/composables/useSite' },
      { name: 'waLink', from: '~/composables/useSite' },
      { name: 'usePageSeo', from: '~/composables/useSite' },
      { name: 'numberedServices', from: '~/utils/services' },
      { name: 'apartService', from: '~/utils/services' },
      { name: 'serviceNumber', from: '~/utils/services' },
      { name: 'splitPoint', from: '~/utils/services' },
      { name: 'paragraphsOf', from: '~/utils/services' },
      { name: 'madagascar', from: '~/utils/madagascar' },
      { name: 'sized', from: '~/utils/images' },
      { name: 'lqipOf', from: '~/utils/images' },
      { name: 'BLANK', from: '~/utils/images' },
      { name: 'srcsetOf', from: '~/utils/images' },
      { name: 'photos', from: '~/utils/images' },
      { name: 'serviceImages', from: '~/utils/images' },
      { name: 'imageSlots', from: '~/utils/images' },
      { name: 'slotDefault', from: '~/utils/images' },
      { name: 'prepareImage', from: '~/utils/prepareImage' },
      { name: 'uploadImage', from: '~/utils/prepareImage' }
    ]
  },
  css: ['~/assets/css/fonts.css', '~/assets/css/site.css', '~/assets/css/site2.css', '~/assets/css/site3.css', '~/assets/css/site4.css'],
  // Les feuilles de style sont intégrées au HTML : aucune feuille externe ne bloque le premier affichage
  features: { inlineStyles: true },
  pageTransition: false, // la transition entre pages est gérée par le rideau (plugins/fx.client.ts)
  routeRules: {
    ...pageRules,
    '/admin/**': { ssr: false },
    // variantes statiques des photos d'en-tête : le nom contient l'identifiant, la largeur et la qualité, le contenu ne change jamais
    '/m/**': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } }
  },
  runtimeConfig: {
    databaseUrl: process.env.DATABASE_URL,
    authSecret: process.env.AUTH_SECRET,
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
    smtpHost: process.env.SMTP_HOST,
    smtpPort: process.env.SMTP_PORT,
    smtpUser: process.env.SMTP_USER,
    smtpPass: process.env.SMTP_PASS,
    mailFrom: process.env.MAIL_FROM,
    mailTo: process.env.MAIL_TO,
    // SITE_URL (ou NUXT_PUBLIC_SITE_URL au démarrage) prime ; sinon l'adresse du site en ligne en production, localhost en développement.
    // L'adresse n'est volontairement pas déduite de l'en-tête Host de la requête : il peut être falsifié.
    public: { siteUrl: process.env.SITE_URL || (process.env.NODE_ENV === 'production' ? 'https://velys-group.com' : 'http://localhost:3000') }
  },
  hooks: {
    // Duplique toutes les pages publiques sous /en pour la version anglaise
    'pages:extend'(pages) {
      const copies = pages
        .filter(p => !p.path.startsWith('/admin'))
        .map(p => ({ ...p, name: `en-${p.name}`, path: '/en' + (p.path === '/' ? '' : p.path) }))
      pages.push(...copies)
    }
  },
  app: {
    head: {
      htmlAttrs: { lang: 'fr' },
      title: 'TS EXCLUSIVE | Executive & Private Mobility',
      // Posé avant le premier affichage : marque le JS actif et mémorise que l'intro a déjà été jouée dans cette session
      script: [{ innerHTML: "document.documentElement.classList.add('js');try{if(sessionStorage.getItem('ts-seen'))document.documentElement.classList.add('ts-seen');else sessionStorage.setItem('ts-seen','1')}catch(e){}", tagPosition: 'head' }],
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#0c2646' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico', sizes: 'any' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
      ]
    }
  }
})
