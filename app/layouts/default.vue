<script setup lang="ts">
import robotoFont from '~/assets/fonts/roboto-latin.woff2?url'
const { data: settings } = await useSettings()
await useTexts()
await useImages()
const img = useImg()
const { m, lp, lang } = useLang()
// La police principale est demandée dès le HTML (sinon le navigateur ne la découvre qu'en lisant le CSS)
useHead({ link: [{ rel: 'preload', href: robotoFont, as: 'font', type: 'font/woff2', crossorigin: 'anonymous' }] })
const socials = computed(() => [
  { k: 'instagram', label: 'Instagram', href: settings.value.instagram },
  { k: 'facebook', label: 'Facebook', href: settings.value.facebook },
  { k: 'linkedin', label: 'LinkedIn', href: settings.value.linkedin }
].filter(s => s.href))
const toTop = () => {
  const lenis = (window as any).__lenis
  if (lenis) lenis.scrollTo(0)
  else window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <div class="ts">
    <div class="ts-wipe" aria-hidden="true"><img v-lazyimg="{ src: img('logo.dark'), idle: true }" :src="BLANK" alt="" width="200" height="36"></div>
    <SiteHeader />
    <CustomCursor />
    <main><slot /></main>

    <footer class="ts-footer">
      <div class="ts-wrap">
        <div class="top">
          <div class="soc">
            <a :href="waLink(settings.whatsapp)" target="_blank" rel="noopener" aria-label="WhatsApp"><Icon name="whatsapp" :size="18" /></a>
            <a v-if="settings.email" :href="`mailto:${settings.email}`" aria-label="Email"><Icon name="mail" :size="18" /></a>
            <a v-for="s in socials" :key="s.k" :href="s.href" target="_blank" rel="noopener" :aria-label="s.label" class="txt">{{ s.label }}</a>
          </div>
          <div class="col">
            <h2>{{ m.footer.navigate }}</h2>
            <ul>
              <li><NuxtLink :to="lp('/services')">{{ m.footer.services }}</NuxtLink></li>
              <li><NuxtLink :to="lp('/flotte')">{{ m.footer.fleet }}</NuxtLink></li>
              <li><NuxtLink :to="lp('/destinations')">{{ m.footer.destinations }}</NuxtLink></li>
              <li><NuxtLink :to="lp('/tarifs')">{{ m.footer.pricing }}</NuxtLink></li>
              <li><NuxtLink :to="lp('/contact')">{{ m.footer.contactLink }}</NuxtLink></li>
            </ul>
          </div>
          <div class="col">
            <h2>{{ m.footer.contact }}</h2>
            <ul>
              <li v-if="settings.phone"><a :href="`tel:${String(settings.phone).replace(/[^+\d]/g, '')}`">{{ settings.phone }}</a></li>
              <li v-if="settings.email"><a :href="`mailto:${settings.email}`">{{ settings.email }}</a></li>
              <li v-if="settings.address">{{ settings.address }}</li>
            </ul>
          </div>
          <div class="mark">
            <img v-lazyimg="{ src: img('logo.light') }" :src="BLANK" :alt="m.common.logoAlt" width="230" height="41">
            <p class="ts-thanks">{{ m.home.thanks }}</p>
          </div>
        </div>
        <div class="bottom">
          <span>© {{ new Date().getFullYear() }} TS EXCLUSIVE · {{ m.footer.place }}. {{ m.footer.rights }}</span>
          <span class="right">
            <a href="/admin">{{ m.footer.admin }}</a>
            <button type="button" class="totop" :aria-label="m.footer.top" @click="toTop"><i /></button>
          </span>
        </div>
      </div>
    </footer>

    <div class="ts-mbar">
      <NuxtLink :to="lp('/contact')" class="ts-btn solid">{{ m.nav.quote }}</NuxtLink>
      <a class="ts-btn" :href="waLink(settings.whatsapp)" target="_blank" rel="noopener">WhatsApp</a>
    </div>

    <a class="ts-wa" :href="waLink(settings.whatsapp)" target="_blank" rel="noopener" aria-label="WhatsApp"><Icon name="whatsapp" :size="22" /></a>
  </div>
</template>
