<template>
    <section id="about" class="bg-bg-alt py-20 md:py-28 lg:py-32" v-if="store.about">
        <div class="welcome-container">
            <div class="grid gap-8 md:gap-12 lg:grid-cols-[minmax(10rem,0.7fr)_minmax(0,1.3fr)] lg:gap-16">
                <p class="text-xs font-semibold uppercase tracking-[0.18em] text-primary md:text-sm">
                    {{ store.about.title }}
                </p>
                <div>
                    <h2 class="max-w-4xl text-3xl font-medium leading-tight tracking-tight text-text-main sm:text-4xl md:text-5xl">
                        {{ store.about.subtitle }}
                    </h2>
                    <p class="mt-6 max-w-3xl text-base leading-relaxed text-text-muted sm:mt-8 sm:text-lg">
                        {{ store.about.description }}
                    </p>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup>
import { useWelcomeStore } from '../stores/welcomeStore'
const store = useWelcomeStore()
</script>
