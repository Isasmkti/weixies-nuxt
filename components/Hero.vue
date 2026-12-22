<template>
  <section id="hero" class="relative min-h-[60svh] overflow-hidden bg-bg-alt">
    <div
      v-if="store.loading"
      class="absolute inset-0 z-20 flex items-center justify-center bg-bg-alt"
      role="status"
      aria-label="Loading welcome content"
    >
      <div class="h-8 w-8 rounded-full border-2 border-primary border-t-transparent motion-safe:animate-spin"></div>
    </div>

    <div v-else-if="store.error" class="absolute inset-0 z-20 flex items-center justify-center">
      <p class="max-w-lg px-6 py-4 text-center text-danger">
        Error: {{ store.error }}
      </p>
    </div>

    <div
      v-else-if="currentItem"
      class="welcome-container grid items-center gap-10 py-24 md:gap-14 lg:min-h-[85svh] lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16 lg:py-20"
    >
      <main class="flex min-w-0 flex-col items-start">
        <h1 class="max-w-xl text-4xl font-medium leading-[1.05] tracking-tight text-text-main sm:text-5xl lg:text-6xl">
          {{ currentItem.title }}
        </h1>

        <p class="mt-6 max-w-lg text-base leading-relaxed text-text-muted sm:text-lg">
          {{ currentItem.description }}
        </p>

        <div class="mt-8 flex w-full flex-col items-start gap-4 sm:w-auto sm:flex-row sm:items-center">
          <NuxtLink
            :to="currentItem.primaryUrl || '/products'"
            class="inline-flex min-h-12 w-full items-center justify-center rounded-ui-md bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:w-auto"
          >
            {{ currentItem.primaryLabel }}
          </NuxtLink>

          <NuxtLink
            :to="currentItem.secondaryUrl || '#about'"
            class="inline-flex min-h-12 items-center justify-center px-2 py-3 text-sm font-semibold text-text-main transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {{ currentItem.secondaryLabel }}
          </NuxtLink>
        </div>
      </main>

      <figure class="hero-media min-w-0 overflow-hidden rounded-ui-xl bg-bg">
        <img
          :src="currentItem.image"
          alt=""
          width="1920"
          height="1080"
          decoding="async"
          fetchpriority="high"
          class="h-full w-full object-cover"
        />
      </figure>
    </div>
  </section>
</template>

<style scoped>
.hero-media {
  aspect-ratio: 4 / 3;
}
</style>

<script setup>
import { computed, onMounted } from 'vue'
import { useWelcomeStore } from '../stores/welcomeStore'

const store = useWelcomeStore()

const currentItem = computed(() => {
    return store.hero
})

onMounted(() => {
    store.stAll()
})
</script>