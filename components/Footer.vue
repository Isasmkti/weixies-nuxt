<template>
  <footer class="border-t border-border bg-surface text-text transition-colors duration-300">
    <div class="welcome-container py-12 lg:py-16">
      <div class="grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] md:gap-12">
        <div>
          <span class="text-xl font-semibold tracking-tight text-text-main">{{ store.footer.brandName }}</span>
          <p class="mt-4 max-w-xs text-sm leading-relaxed text-text-muted sm:text-base">
            {{ store.footer.description }}
          </p>
          <div v-if="socialLinks.length" class="mt-6 flex gap-5">
            <a v-if="validExternalUrl(store.footer.facebookUrl)" :href="store.footer.facebookUrl" target="_blank" rel="noopener noreferrer" class="text-text-muted transition hover:text-primary" aria-label="Facebook">
              <svg class="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path fill-rule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clip-rule="evenodd" />
              </svg>
            </a>
            <a v-if="validExternalUrl(store.footer.githubUrl)" :href="store.footer.githubUrl" target="_blank" rel="noopener noreferrer" class="text-text-muted transition hover:text-primary" aria-label="GitHub">
              <svg class="h-6 w-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path fill-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clip-rule="evenodd" />
              </svg>
            </a>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-x-6 gap-y-8 sm:gap-x-8 md:grid-cols-2 xl:grid-cols-4">
          <div v-for="(column, columnIndex) in visibleColumns" :key="`${column.title}-${columnIndex}`">
            <h3 class="text-sm font-bold uppercase tracking-wider text-text-main">{{ column.title }}</h3>
            <ul class="mt-4 space-y-2">
              <li v-for="(link, linkIndex) in column.links" :key="`${link.label}-${linkIndex}`">
                <NuxtLink :to="normalizeLink(link.url)" class="text-base text-text-muted transition hover:text-primary">
                  {{ link.label }}
                </NuxtLink>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="mt-10 flex flex-col items-center justify-between border-t border-border pt-6 md:mt-12 md:flex-row md:pt-8">
        <p class="text-center text-base text-text-muted md:text-left">{{ store.footer.copyright }}</p>
        <p class="mt-4 text-sm text-text-muted md:mt-0">{{ store.footer.designedText }}</p>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { computed } from 'vue'
import { useWelcomeStore } from '../stores/welcomeStore'

const store = useWelcomeStore()
const { data: publishedData } = await useFetch('/api/public-pages', { key: 'published-public-page-paths' })
const publishedPaths = computed(() => new Set((publishedData.value?.pages || []).map(page => page.path)))
const validExternalUrl = value => /^https?:\/\//i.test(String(value || '').trim())
const socialLinks = computed(() => [store.footer.facebookUrl, store.footer.githubUrl].filter(validExternalUrl))
const normalizeLink = value => String(value || '').trim() === '#about' ? '/welcome#about' : String(value || '').trim()
const managedPath = value => ['/about', '/contact', '/help'].includes(value) || /^\/(help|legal)\//.test(value)
const visibleColumns = computed(() => (store.footer.columns || []).map(column => ({
  ...column,
  links: (column.links || []).filter((link) => {
    const url = normalizeLink(link.url)
    if (!url || url === '#') return false
    return !managedPath(url) || publishedPaths.value.has(url)
  }),
})).filter(column => column.links.length))
</script>
