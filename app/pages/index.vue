<script setup lang="ts">
const img = useImg()
const { data: settings } = await useSettings()
const { data: content } = await useContent()
const { m, lp } = useLang()
const h = computed(() => m.value.home)
usePageSeo(h.value.seoTitle, h.value.seoDesc)

// Le service « à part » (conciergerie) a son propre bloc, sans numéro
const apart = computed(() => apartService(content.value.services))
const tel = computed(() => 'tel:' + String(settings.value.phone || '').replace(/[^+\d]/g, ''))

// Photo du hero : demandée dès le début du HTML (préchargement), avec les mêmes variantes que l'image de la page
const hero = computed(() => img('home.hero'))
const heroWidths = [600, 800, 1000, 1400, 1800]
const HERO_Q = 62 // sous la teinte bleue du hero, une qualité plus basse ne se voit pas et allège la photo d'un tiers

useHead({
  link: [{ rel: 'preload', as: 'image', href: sized(hero.value, 1000, HERO_Q), imagesrcset: srcsetOf(hero.value, heroWidths, HERO_Q), imagesizes: '100vw', fetchpriority: 'high' }],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org', '@type': 'LocalBusiness', name: 'TS EXCLUSIVE',
      description: h.value.seoDesc, telephone: settings.value.phone, email: settings.value.email,
      address: { '@type': 'PostalAddress', streetAddress: settings.value.address, addressCountry: 'MG' }
    })
  }]
})
</script>

<template>
  <section class="ts-hero">
    <div class="bg" :style="lqipOf(hero) ? { backgroundImage: `url(${lqipOf(hero)})` } : undefined"><img v-parallax="0.08" :src="sized(hero, 1000, HERO_Q)" :srcset="srcsetOf(hero, heroWidths, HERO_Q)" sizes="100vw" :alt="m.common.heroAlt" fetchpriority="high"></div>
    <div class="tint" aria-hidden="true" />
    <div class="spot" aria-hidden="true" />
    <div class="ts-wrap in">
      <div class="copy">
        <h1 class="ts-display">{{ h.title1 }}<br><em>{{ h.title2 }}</em></h1>
        <div class="cta">
          <NuxtLink :to="lp('/contact')" class="ts-btn solid">{{ m.nav.quote }} <span class="ts-arr" /></NuxtLink>
          <a class="ts-btn" :href="waLink(settings.whatsapp)" target="_blank" rel="noopener">WhatsApp</a>
        </div>
      </div>
    </div>
    <NuxtLink :to="lp('/tarifs')" class="offer"><span class="t">{{ h.viewOffer }}</span><i class="ar" /></NuxtLink>
    <div class="ts-wrap ts-hstats">
      <div v-for="x in h.stats" :key="x.l" class="st"><b>{{ x.v }}</b><span>{{ x.l }}</span></div>
    </div>
  </section>
  <!-- Le serveur place ici le CSS complet du site (le <head> ne contient que le CSS du premier écran) : voir server/plugins/perf-head.ts -->
  <div hidden data-css-rest v-html="''" />

  <section class="ts-pillars">
    <div class="ts-wrap">
      <p v-reveal class="lead">{{ h.lead }}</p>
    </div>
    <div class="ts-wrap grid3">
      <div v-for="(p, i) in h.pillars" :key="p.t" v-reveal="i * 0.08" class="it">
        <Icon :name="p.icon" :size="30" />
        <h2>{{ p.t }}</h2>
        <p>{{ p.d }}</p>
      </div>
    </div>
  </section>

  <section id="services" class="ts-sec ts-black ts-services">
    <div class="ts-wrap">
      <h2 class="sr-only">{{ h.servicesTitle }}</h2>
      <div v-reveal class="ts-rule2"><i /><span>{{ h.servicesLabel }}</span><i /></div>
      <LazyServiceMosaic :hydrate-on-visible="{ rootMargin: '300px' }" :services="content.services" />
      <div v-reveal class="ts-more"><NuxtLink :to="lp('/services')" class="ts-btn">{{ m.common.discover }} Services <span class="ts-arr" /></NuxtLink></div>
    </div>
  </section>

  <LazyConciergeBand v-if="apart" :hydrate-on-visible="{ rootMargin: '300px' }" :service="apart" />

  <section class="ts-sec ts-light ts-cloud">
    <div class="ts-wrap">
      <div v-reveal class="ts-rule2"><i /><span>{{ h.blockLabel }}</span><i /></div>
      <div class="ts-duo">
        <LazyFleetTile :hydrate-on-visible="{ rootMargin: '300px' }" :vehicles="content.vehicles" />
        <div class="stack">
          <NuxtLink v-reveal="0.1" :to="lp('/a-propos')" class="ts-tile about" :data-cursor-label="m.common.view">
            <div class="bgimg"><img v-lazyimg="{ src: img('home.about', 900), srcset: srcsetOf(img('home.about'), [480, 640, 900, 1200]) }" :src="BLANK" sizes="(max-width: 760px) 100vw, 40vw" alt="" decoding="async"></div>
            <div class="txt">
              <h3>{{ h.aboutName }}</h3>
              <p>{{ h.aboutText }}</p>
              <span class="go">{{ h.more }} <span class="ts-arr" /></span>
            </div>
          </NuxtLink>
          <a v-if="settings.phone" v-reveal="0.2" class="ts-phone" :href="tel" :aria-label="`${h.callUs} ${settings.phone}`">
            <Icon name="phone" :size="20" />
            <span class="sep" />
            <b>{{ settings.phone }}</b>
          </a>
        </div>
      </div>
    </div>
  </section>

  <section class="ts-black ts-dests">
    <div class="ts-wrap head">
      <div v-reveal class="ts-rule2"><i /><span>{{ h.destLabel }}</span><i /></div>
      <h2 v-reveal="0.1" class="ts-title">{{ h.destTitle1 }} <em>{{ h.destTitle2 }}</em></h2>
    </div>
    <LazyDestinationExplorer :hydrate-on-visible="{ rootMargin: '300px' }" />
  </section>

  <section id="experience" class="ts-sec ts-light ts-cloud">
    <div class="ts-wrap ts-route">
      <div class="stick">
        <span v-reveal class="ts-label">{{ h.expLabel }}</span>
        <h2 v-reveal="0.1" class="ts-title">{{ h.expTitle }}</h2>
        <div v-reveal="0.2" class="ts-board" aria-hidden="true">
          <img v-lazyimg="{ src: img('logo.light') }" :src="BLANK" alt="" width="167" height="30">
          <b>Tonga soa</b>
          <span>{{ h.board }}</span>
        </div>
      </div>
      <div class="ts-path" data-progress>
        <div v-for="x in h.exp" :key="x[0]" v-reveal class="ts-step">
          <h3>{{ x[0] }}</h3>
          <p>{{ x[1] }}</p>
        </div>
      </div>
    </div>
  </section>

  <section v-if="content.partners.length" class="ts-sec ts-black" style="padding-block:clamp(64px,8vw,120px)">
    <div class="ts-wrap">
      <div v-reveal class="ts-rule2"><i /><span>{{ h.trustLabel }}</span><i /></div>
      <div v-reveal="0.1" class="ts-marquee ts-marquee-dark" style="margin-top:34px" :aria-label="m.common.partnersAria"><div class="track"><span v-for="(p, i) in [...content.partners, ...content.partners]" :key="i">{{ p.name }}</span></div></div>
    </div>
  </section>

  <section v-if="content.testimonials.length" class="ts-sec ts-black">
    <div class="ts-wrap">
      <div class="ts-gap" style="margin-bottom:clamp(36px,5vw,70px)">
        <span v-reveal class="ts-label">{{ h.testiLabel }}</span>
        <h2 v-reveal="0.1" class="ts-title">{{ h.testiTitle }}</h2>
      </div>
      <div class="ts-quotes">
        <figure v-for="(t, i) in content.testimonials" :key="t.id" v-reveal="i * 0.1" class="ts-quote">
          <blockquote>« {{ t.quote }} »</blockquote>
          <figcaption><b>{{ t.name }}</b><span v-if="t.role || t.org"> · {{ [t.role, t.org].filter(Boolean).join(', ') }}</span></figcaption>
        </figure>
      </div>
    </div>
  </section>

  <section v-if="content.faqs.length" class="ts-sec ts-light ts-cloud">
    <div class="ts-wrap ts-split">
      <div class="ts-gap">
        <span v-reveal class="ts-label">{{ h.faqLabel }}</span>
        <h2 v-reveal="0.1" class="ts-title">{{ h.faqTitle }}</h2>
      </div>
      <div class="ts-faq">
        <details v-for="f in content.faqs" :key="f.id" v-reveal><summary>{{ f.question }}</summary><p>{{ f.answer }}</p></details>
      </div>
    </div>
  </section>

  <LazyFinalCta :hydrate-on-visible="{ rootMargin: '300px' }" :line1="h.finalTitle1" :line2="h.finalTitle2" :image="img('home.final')" :primary="h.quote" />
</template>
