<script setup lang="ts">
// Survol (ou tap) d'une destination : la grande image, le texte et la carte changent en douceur.
// Les destinations viennent de l'admin (Destinations).
// priority : l'explorateur est le premier élément de la page (page Destinations) : sa photo est celle du premier écran
import slabFont from '~/assets/fonts/roboto-slab-latin.woff2?url'
const props = defineProps<{ priority?: boolean }>()
const { m, lp } = useLang()
const { data: content } = await useContent()
const { data: settings } = await useSettings()
const dests = computed(() => content.value.destinations)
const active = ref(0)
const cur = computed(() => dests.value[active.value] || dests.value[0])
const DEST_W = [600, 800, 1000, 1400, 1800]
const DEST_Q = 62 // qualité des variantes fabriquées à la compilation (scripts/prebuild-media.mjs)
if (props.priority && dests.value[0]) {
  const first = dests.value[0].image
  // Le texte de la destination (Roboto Slab) est dans le premier écran : sa police est demandée tout de suite (sinon elle arrive après l'affichage et le texte se décale)
  useHead({
    link: [
      { rel: 'preload', as: 'image', href: sized(first, 1000, DEST_Q), imagesrcset: srcsetOf(first, DEST_W, DEST_Q), imagesizes: '100vw', fetchpriority: 'high' },
      { rel: 'preload', as: 'font', type: 'font/woff2', href: slabFont, crossorigin: 'anonymous' }
    ],
    style: [{ 'data-keep': '', innerHTML: `@font-face{font-family:'Roboto Slab';font-style:normal;font-weight:100 900;font-display:swap;src:url(${slabFont}) format('woff2')}` }]
  })
}
// Seule l'image de la destination active est demandée au chargement de la page ; les autres arrivent dès que la section approche
const root = ref<HTMLElement>()
const armed = ref(false)
const live = ref(false) // la section est à l'écran : l'animation de la carte tourne
onMounted(() => {
  if (!('IntersectionObserver' in window)) { armed.value = true; return }
  const io = new IntersectionObserver((entries) => { for (const e of entries) { live.value = e.isIntersecting; if (e.isIntersecting) armed.value = true } }, { rootMargin: '600px 0px' })
  if (root.value) io.observe(root.value)
  onBeforeUnmount(() => io.disconnect())
})
// Position réelle des villes sur le contour de Madagascar (voir app/utils/madagascar.ts). Destination inconnue : repère au centre.
const center: [number, number] = [72, 135]
const pin = (slug: string): [number, number] => madagascar.pins[slug] || center
</script>

<template>
  <section v-if="dests.length" id="destinations" ref="root" class="ts-dest" :class="{ live }">
    <div class="layers" aria-hidden="true" :style="priority && lqipOf(dests[0].image) ? { backgroundImage: `url(${lqipOf(dests[0].image)})` } : undefined">
      <img
        v-for="(d, i) in dests" :key="d.slug" :src="active === i || armed ? sized(d.image, 1000, DEST_Q) : undefined"
        :srcset="active === i || armed ? srcsetOf(d.image, DEST_W, DEST_Q) : undefined" sizes="100vw"
        :class="{ on: active === i }" alt="" :loading="priority && i === 0 ? 'eager' : 'lazy'" :fetchpriority="priority && i === 0 ? 'high' : undefined" decoding="async"
      >
    </div>
    <div class="ts-wrap in">
      <div class="names">
        <NuxtLink
          v-for="(d, i) in dests" :id="d.slug" :key="d.slug" :to="{ path: lp('/contact') }" :class="{ on: active === i }"
          @mouseenter="active = i" @focus="active = i" @click.prevent="active = i"
        >{{ d.name }}</NuxtLink>
      </div>
      <div class="side">
        <div class="mapcard" aria-hidden="true">
          <svg :viewBox="madagascar.viewBox" role="img" :aria-label="'Madagascar'">
            <path v-for="(d, k) in madagascar.paths" :key="k" :d="d" stroke-width="1" stroke-linejoin="round" />
            <template v-for="(d, i) in dests" :key="d.slug">
              <circle class="ring" :class="{ on: active === i }" :cx="pin(d.slug)[0]" :cy="pin(d.slug)[1]" r="6" />
              <circle class="pin" :class="{ on: active === i }" :cx="pin(d.slug)[0]" :cy="pin(d.slug)[1]" :r="active === i ? 5 : 3.4" />
            </template>
          </svg>
        </div>
        <div v-if="cur" class="detail">
          <h3 :key="active">{{ cur.name }}</h3>
          <p>{{ cur.description }}</p>
          <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:28px">
            <NuxtLink :to="lp('/contact')" class="ts-btn">{{ m.destinations.cta }} <span class="ts-arr" /></NuxtLink>
            <a class="ts-btn" :href="waLink(settings.whatsapp)" target="_blank" rel="noopener">WhatsApp</a>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
