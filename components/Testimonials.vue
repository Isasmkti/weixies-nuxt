<template>
    <section id="testimonials" class="bg-bg-alt py-20 md:py-28 lg:py-32">
        <div class="welcome-container">
            <header class="grid gap-6 border-b border-border pb-8 md:gap-10 md:pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)] lg:items-end">
                <div>
                    <p class="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-primary md:text-sm">
                        {{ store.testimonialsContent.eyebrow }}
                    </p>
                    <h2 class="max-w-3xl text-3xl font-medium leading-tight tracking-tight text-text-main sm:text-4xl md:text-5xl">
                        {{ store.testimonialsContent.title }}
                        <span class="text-primary">{{ store.testimonialsContent.highlight }}</span>
                    </h2>
                </div>
                <p class="max-w-xl text-base leading-relaxed text-text-muted lg:justify-self-end">
                    {{ store.testimonialsContent.description }}
                </p>
            </header>

            <div class="grid grid-cols-1 gap-x-8 md:grid-cols-2 lg:grid-cols-12 lg:gap-x-12">
                <article
                    v-for="(testimonial, index) in store.testimonials"
                    :key="testimonial.id"
                    class="min-w-0 border-t border-border py-7 md:py-8 lg:py-9"
                    :class="index === 0 ? 'md:col-span-2 lg:col-span-7 lg:row-span-2' : 'lg:col-span-5'"
                >
                    <blockquote class="max-w-3xl">
                        <p
                            class="leading-relaxed text-text-main"
                            :class="index === 0 ? 'text-xl sm:text-2xl md:text-3xl' : 'text-base sm:text-lg'"
                        >
                            {{ testimonial.quote }}
                        </p>
                    </blockquote>

                    <div class="mt-7 flex items-center gap-3">
                        <img
                            v-if="testimonial.image"
                            class="h-11 w-11 rounded-full bg-surface object-cover"
                            :src="testimonial.image"
                            :alt="testimonial.author"
                            loading="lazy"
                        />
                        <span
                            v-else
                            class="flex h-11 w-11 items-center justify-center rounded-full bg-surface text-sm font-semibold text-text-main"
                        >
                            {{ testimonial.author?.charAt(0) || '?' }}
                        </span>
                        <div class="min-w-0">
                            <p class="truncate text-sm font-semibold text-text-main">{{ testimonial.author }}</p>
                            <p class="mt-1 text-sm text-text-muted">{{ testimonial.role }}</p>
                        </div>
                    </div>
                </article>
            </div>
        </div>
    </section>
</template>

<script setup>
import { useWelcomeStore } from '../stores/welcomeStore'
const store = useWelcomeStore()
</script>
