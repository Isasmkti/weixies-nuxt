<template>
    <section id="cta" class="bg-surface py-20 md:py-24" v-if="store.cta">
        <div class="welcome-container">
            <div class="grid gap-8 border-y border-border py-10 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-12 md:py-12">
                <div class="max-w-2xl">
                    <p class="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-primary md:text-sm">
                            {{ store.cta.eyebrow }}
                    </p>
                    <h2 class="text-3xl font-medium leading-tight tracking-tight text-text-main sm:text-4xl md:text-5xl">
                            {{ store.cta.title }}
                    </h2>
                    <p class="mt-3 text-base leading-relaxed text-text-muted sm:text-lg">
                            {{ store.cta.subtitle }}
                    </p>
                </div>

                <div class="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center md:justify-end">
                    <NuxtLink
                            :to="store.cta.primaryUrl || '/products'"
                            class="inline-flex min-h-12 items-center justify-center rounded-ui-md bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                            {{ store.cta.primaryLabel }}
                    </NuxtLink>
                    <NuxtLink
                            :to="store.cta.secondaryUrl || '#about'"
                            class="inline-flex min-h-12 items-center justify-center rounded-ui-md border border-border px-6 py-3 text-sm font-semibold text-text-main transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                            {{ store.cta.secondaryLabel }}
                    </NuxtLink>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup>
import { useWelcomeStore } from '../stores/welcomeStore'
const store = useWelcomeStore()
</script>
