<template>
    <section id="features" class="bg-surface py-20 md:py-28 lg:py-32">
        <div class="welcome-container">
            <header class="grid gap-6 pb-10 md:gap-8 md:pb-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
                <div>
                    <p class="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-primary md:text-sm">
                        <span class="h-px w-8 bg-primary" aria-hidden="true"></span>
                        {{ store.featuresContent.eyebrow }}
                    </p>
                    <h2 class="max-w-3xl text-3xl font-medium leading-tight tracking-tight text-text-main sm:text-4xl md:text-5xl">
                        {{ store.featuresContent.title }}
                    </h2>
                </div>
                <p class="max-w-xl text-base leading-relaxed text-text-muted lg:justify-self-end lg:text-lg">
                    {{ store.featuresContent.description }}
                </p>
            </header>

            <div class="grid grid-cols-1 gap-x-8 md:grid-cols-2 md:gap-x-10 lg:grid-cols-4 lg:gap-x-8">
                <article
                    v-for="(feature, index) in store.features"
                    :key="feature.id || feature.name"
                    class="border-t border-border py-7"
                >
                    <div class="mb-8 flex items-center justify-between">
                        <span class="font-mono text-sm tabular-nums text-text-muted">
                            {{ String(index + 1).padStart(2, '0') }}
                        </span>
                        <component :is="getIcon(feature.icon)" class="h-5 w-5 text-primary" aria-hidden="true" />
                    </div>
                    <h3 class="mb-3 text-lg font-medium text-text-main sm:text-xl">
                        {{ feature.name }}
                    </h3>
                    <p class="text-sm leading-relaxed text-text-muted sm:text-base">
                        {{ feature.description }}
                    </p>
                </article>
            </div>
        </div>
    </section>
</template>

<script setup>
import { Globe, Scale, ShieldCheck, Zap } from 'lucide-vue-next'
import { useWelcomeStore } from '../stores/welcomeStore'

const store = useWelcomeStore()

const iconMap = {
    globe: Globe,
    scale: Scale,
    lightning: Zap,
    shield: ShieldCheck,
}

const getIcon = iconName => iconMap[iconName] || Globe
</script>
