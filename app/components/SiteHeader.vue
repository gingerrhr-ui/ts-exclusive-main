<script setup lang="ts">
import { photos, serviceImages, sized } from '~/utils/images'
const img = useImg()
// Le logo de l'en-tête est demandé dès le début du HTML (il est visible au premier affichage)
useHead({ link: [{ rel: 'preload', as: 'image', href: img('logo.dark'), fetchpriority: 'high' }] })

const { lang, m, lp, otherPath } = useLang()
const { data: content } = await useContent()
const { data: settings } = await useSettings()
const route = useRoute()

const scrolled = ref(false)
const open = ref(false)
const hover = ref('')
const progress = ref(0)

onMounted(() => {
  const on = () => {
    scrolled.value = window.scrollY > 40
    const max = document.documentElement.scrollHeight - window.innerHeight
    progress.value = max > 0 ? Math.min(1, window.scrollY / max) : 0
  }
  on()
  // Les scripts arrivent après l'affichage : un appui sur le bouton du menu avant leur arrivée (repéré dans le <head>) ouvre le menu maintenant
  if ((window as any).__tsMenu) open.value = true
  window.addEventListener('scroll', on, { passive: true })
  const esc = (e: KeyboardEvent) => e.key === 'Escape' && (open.value = false)
  window.addEventListener('keydown', esc)
  onBeforeUnmount(() => {
    window.removeEventListener('scroll', on)
    window.removeEventListener('keydown', esc)
  })
})
watch(open, (v) => {
  if (import.meta.client) {
    document.documentElement.style.overflow = v ? 'hidden' : ''
    const lenis = (window as any).__lenis
    if (lenis) (v ? lenis.stop() : lenis.start())
  }
})
watch(() => route.fullPath, () => { open.value = false })

const imgOf = (key: string) => {
  if (key.startsWith('s:')) { const slug = key.slice(2); return content.value.services.find(s => s.slug === slug)?.image || serviceImages[slug] || photos.night }
  if (key.startsWith('d:')) return content.value.destinations.find(d => d.slug === key.slice(2))?.image || photos.baobabsRoad
  return img('menu.' + key)
}
const previewKeys = computed(() => [
  ...content.value.services.map(s => 's:' + s.slug),
  ...content.value.destinations.map(d => 'd:' + d.slug),
  'fleet', 'exp', 'corp', 'events', 'about', 'price'
])

const experiences = computed(() => {
  const t = m.value.menu.experienceItems
  return [
    { label: t[0], to: '/#experience', key: 'exp' }, { label: t[1], to: '/corporate', key: 'corp' }, { label: t[2], to: '/hospitality', key: 'corp' },
    { label: t[3], to: '/evenements', key: 'events' }, { label: t[4], to: '/a-propos', key: 'about' }, { label: t[5], to: '/tarifs', key: 'price' }
  ]
})
const fleetItems = computed(() => m.value.menu.fleetItems.map(label => ({ label, to: '/flotte', key: 'fleet' })))
</script>

<template>
  <header class="ts-header" :class="{ scrolled }">
    <div class="ts-wrap row">
      <NuxtLink :to="lp('/')" class="ts-brand" aria-label="TS EXCLUSIVE"><img :src="img('logo.dark')" :alt="m.common.logoAlt" width="267" height="48" fetchpriority="high"></NuxtLink>
      <div class="ts-tools">
        <NuxtLink :to="otherPath" class="ts-link" :lang="lang === 'fr' ? 'en' : 'fr'" :hreflang="lang === 'fr' ? 'en' : 'fr'" :aria-label="lang === 'fr' ? 'EN – English' : 'FR – Français'">{{ lang === 'fr' ? 'EN' : 'FR' }}</NuxtLink>
        <NuxtLink :to="lp('/contact')" class="ts-btn sm hide-m">{{ m.nav.quote }}</NuxtLink>
        <button class="ts-burger" type="button" :aria-expanded="open" :aria-label="m.nav.menu" @click="open = true"><i /><i /><i /></button>
      </div>
      <i class="ts-progress" :style="{ transform: 'scaleX(' + progress + ')' }" aria-hidden="true" />
    </div>
  </header>

  <div class="ts-menu" :class="{ open }" :aria-hidden="!open" role="dialog" aria-label="Menu">
    <div class="top">
      <NuxtLink :to="lp('/')" class="ts-brand"><img :src="img('logo.dark')" alt="TS EXCLUSIVE" width="267" height="48" loading="lazy" decoding="async"></NuxtLink>
      <button class="ts-burger is-close" type="button" :aria-label="m.nav.close" @click="open = false"><i /><i /></button>
    </div>
    <div class="body">
      <div class="cols" @mouseleave="hover = ''">
        <div class="group">
          <h4 class="reveal-i" :style="{ '--i': 0 }">{{ m.menu.services }}</h4>
          <NuxtLink v-for="(s, n) in content.services" :key="s.id" class="reveal-i" :class="{ apart: s.apart }" :style="{ '--i': n + 1 }" :to="lp('/services/' + s.slug)" @mouseenter="hover = 's:' + s.slug">{{ s.title }}</NuxtLink>
        </div>
        <div class="group">
          <h4 class="reveal-i" :style="{ '--i': 2 }">{{ m.menu.fleet }}</h4>
          <NuxtLink v-for="(f, n) in fleetItems" :key="f.label" class="reveal-i" :style="{ '--i': n + 3 }" :to="lp(f.to)" @mouseenter="hover = f.key">{{ f.label }}</NuxtLink>
        </div>
        <div class="group">
          <h4 class="reveal-i" :style="{ '--i': 4 }">{{ m.menu.experiences }}</h4>
          <NuxtLink v-for="(e, n) in experiences" :key="e.label" class="reveal-i" :style="{ '--i': n + 5 }" :to="lp(e.to)" @mouseenter="hover = e.key">{{ e.label }}</NuxtLink>
        </div>
        <div class="group">
          <h4 class="reveal-i" :style="{ '--i': 6 }">{{ m.menu.destinations }}</h4>
          <NuxtLink v-for="(d, n) in content.destinations" :key="d.slug" class="reveal-i" :style="{ '--i': n + 7 }" :to="lp('/destinations#' + d.slug)" @mouseenter="hover = 'd:' + d.slug">{{ d.name }}</NuxtLink>
        </div>
      </div>
      <div class="preview" aria-hidden="true">
        <img v-for="k in previewKeys" :key="k" :src="sized(imgOf(k), 900)" :class="{ on: (hover || 'fleet') === k }" alt="" loading="lazy">
      </div>
    </div>
    <div class="foot">
      <a :href="waLink(settings.whatsapp)" target="_blank" rel="noopener">WhatsApp</a>
      <a v-if="settings.email" :href="`mailto:${settings.email}`">{{ settings.email }}</a>
      <span v-if="settings.phone">{{ settings.phone }}</span>
      <NuxtLink :to="otherPath">{{ lang === 'fr' ? 'English' : 'Français' }}</NuxtLink>
    </div>
  </div>
</template>
