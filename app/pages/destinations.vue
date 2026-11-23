<script setup lang="ts">
const img = useImg()
const { m } = useLang()
const d = computed(() => m.value.destinations)
usePageSeo(d.value.seoTitle, d.value.sub)
</script>

<template>
  <section class="ts-black" style="padding-top:clamp(110px,14vw,190px)">
    <div class="ts-wrap" style="margin-bottom:40px">
      <span class="ts-label">{{ d.label }}</span>
      <h1 class="ts-display" data-nosplit style="margin-top:18px;font-size:clamp(2.8rem,8vw,8rem)">{{ d.title1 }}<br>{{ d.title2 }}</h1>
    </div>
    <h2 class="sr-only">{{ d.label }}</h2>
    <DestinationExplorer priority />
  </section>
  <!-- Le serveur place ici le CSS complet du site : voir server/plugins/perf-head.ts -->
  <div hidden data-css-rest v-html="''" />
  <FinalCta :line1="m.home.finalTitle1" :line2="m.home.finalTitle2" :image="img('destinations.final')" />
</template>
