<script setup lang="ts">
// En-tête de page : grande photo, label, titre, sous-titre court et, si besoin, un bouton d'action
const props = defineProps<{ label: string; title: string; sub?: string; image: string; cta?: string; ctaTo?: any }>()
// La photo d'en-tête est demandée dès les premiers octets du HTML (voir server/plugins/perf-head.ts)
const widths = [600, 800, 1000, 1400, 1800]
useHead({ link: [{ rel: 'preload', as: 'image', href: sized(props.image, 1000, 62), imagesrcset: srcsetOf(props.image, widths, 62), imagesizes: '100vw', fetchpriority: 'high' }] })
</script>

<template>
  <section class="ts-pagehero">
    <div class="bg" :style="lqipOf(image) ? { backgroundImage: `url(${lqipOf(image)})` } : undefined"><img v-parallax="0.1" :src="sized(image, 1000, 62)" :srcset="srcsetOf(image, [600, 800, 1000, 1400, 1800], 62)" sizes="100vw" alt="" fetchpriority="high"></div>
    <div class="ts-wrap in">
      <span class="ts-label">{{ label }}</span>
      <h1 class="ts-display">{{ title }}</h1>
      <p v-if="sub" class="ts-subtitle">{{ sub }}</p>
      <div v-if="cta && ctaTo" class="hero-cta">
        <NuxtLink :to="ctaTo" class="ts-btn solid">{{ cta }} <span class="ts-arr" /></NuxtLink>
      </div>
    </div>
  </section>
  <div hidden data-css-rest v-html="''" />
</template>
