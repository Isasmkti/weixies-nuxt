<template>
    <section class="bg-surface py-20 md:py-28 lg:py-32">
        <div class="welcome-container">
            <header class="mb-10 grid gap-6 md:mb-14 md:grid-cols-[minmax(0,1.1fr)_minmax(16rem,0.9fr)] md:items-end md:gap-10">
                <div>
                    <p class="text-xs font-semibold uppercase tracking-[0.18em] text-primary md:text-sm">
                        Pilihan terbaru
                    </p>
                    <h2 class="mt-4 max-w-2xl text-3xl font-medium leading-tight tracking-tight text-text-main sm:text-4xl md:text-5xl">
                        Jelajahi produk pilihan
                    </h2>
                </div>
                <div class="flex flex-col items-start gap-4 md:items-end">
                    <p class="max-w-lg text-base leading-relaxed text-text-muted md:text-right">
                        Produk terbaru dari katalog Weixies, diperbarui langsung dari toko para seller.
                    </p>
                    <NuxtLink
                        to="/products"
                        class="inline-flex items-center gap-2 text-sm font-semibold text-primary transition-colors hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                        Lihat semua produk
                        <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14m-6-6 6 6-6 6" />
                        </svg>
                    </NuxtLink>
                </div>
            </header>

            <div
                v-if="store.productsLoading"
                class="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-8"
                role="status"
                aria-label="Loading products"
            >
                <div v-for="index in 5" :key="index" class="min-w-0" :class="index === 1 ? 'lg:col-span-2' : ''">
                    <div class="aspect-[4/3] bg-bg-alt"></div>
                    <div class="space-y-3 pt-4" aria-hidden="true">
                        <div class="h-3 w-24 bg-bg-alt"></div>
                        <div class="h-5 w-4/5 bg-bg-alt"></div>
                        <div class="h-4 w-2/3 bg-bg-alt"></div>
                    </div>
                </div>
            </div>

            <div v-else-if="store.productsError" class="border-y border-border py-8">
                <p class="font-semibold text-text-main">Produk belum dapat dimuat.</p>
                <p class="mt-2 text-sm text-text-muted">{{ store.productsError }}</p>
                <button
                    type="button"
                    class="mt-5 rounded-ui-sm bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    @click="store.stAll()"
                >
                    Coba lagi
                </button>
            </div>

            <div v-else-if="!store.products.length" class="border-y border-border py-8">
                <p class="font-semibold text-text-main">Belum ada produk yang dipublikasikan.</p>
                <NuxtLink to="/products" class="mt-3 inline-flex font-semibold text-primary transition-colors hover:text-primary-dark">
                    Buka katalog
                </NuxtLink>
            </div>

            <div v-else class="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-8">
                <NuxtLink
                    v-for="(product, index) in store.products"
                    :key="`${product.id}-${index}`"
                    :to="`/products/${product.slug}`"
                    class="group block min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-surface"
                    :class="index === 0 ? 'lg:col-span-2' : ''"
                >
                    <div class="product-media overflow-hidden bg-bg-alt">
                        <img
                            v-if="getProductImage(product)"
                            :src="getProductImage(product)"
                            :alt="product.name"
                            class="h-full w-full object-cover"
                            loading="lazy"
                        >
                        <div v-else class="flex h-full w-full items-center justify-center text-text-muted/40">
                            <svg class="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm12.75-11.25h.008v.008H15V8.25Z" />
                            </svg>
                        </div>
                    </div>

                    <div class="pt-4">
                        <p v-if="getProductCategory(product)" class="mb-2 text-xs font-medium uppercase tracking-wide text-text-muted">
                            {{ getProductCategory(product) }}
                        </p>
                        <h3
                            class="font-medium leading-snug text-text-main transition-colors group-hover:text-primary"
                            :class="index === 0 ? 'text-2xl md:text-3xl' : 'text-lg sm:text-xl'"
                        >
                            {{ product.name }}
                        </h3>
                        <p class="mt-2 line-clamp-2 text-sm leading-relaxed text-text-muted">
                            {{ product.description || 'Produk pilihan dari katalog Weixies.' }}
                        </p>
                        <div class="mt-4 flex items-center justify-between gap-4">
                            <span class="text-base font-semibold tabular-nums text-text-main">{{ formatIDR(product.price) }}</span>
                            <span class="text-sm font-medium text-primary">Detail</span>
                        </div>
                    </div>
                </NuxtLink>
            </div>
        </div>
    </section>
</template>

<script setup>
import { onMounted } from 'vue'
import { useWelcomeStore } from '../stores/welcomeStore'
import { formatIDR } from '../utils/currency'

const store = useWelcomeStore()

const getProductImage = (product) => {
    const images = product?.product_images || []
    return images.find((image) => image.is_primary)?.image_url
        || images[0]?.image_url
        || product?.image_url
        || null
}

const getProductCategory = (product) => {
    return product?.product_categories?.[0]?.categories?.name || null
}

onMounted(() => {
    store.stAll()
})
</script>

<style scoped>
.product-media {
    aspect-ratio: 4 / 3;
}
</style>
