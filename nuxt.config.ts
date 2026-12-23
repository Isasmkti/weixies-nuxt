// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: true,
  // DevTools is useful for targeted debugging, but loading it on every dev
  // startup adds several seconds on some Windows environments. Enable it only
  // when explicitly requested with NUXT_DEVTOOLS=true.
  devtools: { enabled: process.env.NUXT_DEVTOOLS === 'true' },

  modules: [
    '@pinia/nuxt',
    '@nuxtjs/tailwindcss',
  ],

  css: [
    '~/assets/css/main.css',
  ],

  postcss: {
    plugins: {
      'tailwindcss/nesting': false,
      'postcss-nesting': {},
    },
  },

  app: {
    head: {
      title: 'Weixies - Digital Products Marketplace',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'description', content: 'Discover premium digital products, design assets, templates, and creative tools from trusted sellers on Weixies.' },
        { name: 'theme-color', content: '#4f46e5' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', href: '/favicon.png' },
        {
          rel: 'preload',
          href: '/fonts/PolySansTrial-Neutral.woff2',
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
        {
          rel: 'preload',
          href: '/fonts/PolySansTrial-Median.woff2',
          as: 'font',
          type: 'font/woff2',
          crossorigin: 'anonymous',
        },
      ],
      script: [
        {
          innerHTML: `(() => {
            try {
              const saved = localStorage.getItem('theme') || 'system'
              const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
              const dark = saved === 'dark' || (saved === 'system' && prefersDark)
              document.documentElement.classList.toggle('dark', dark)
              document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
            } catch (err) {
              console.error('Error occurred while setting theme:', err)
            }
          })()`,
        },
      ],
    },
    pageTransition: {
      name: 'page-slide',
      mode: 'out-in',
    },
  },

  tailwindcss: {
    configPath: '~/tailwind.config.js',
  },

  // Authentication currently comes from Supabase's browser session. Rendering
  // private pages on the server would therefore produce a different page tree
  // from the client-side role redirect and can corrupt hydration/layout state.
  // Keep public marketplace routes SSR-enabled for SEO, and render account
  // workspaces only after the browser session has been checked.
  routeRules: {
    '/**': {
      headers: {
        'Content-Security-Policy': "default-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.googleusercontent.com https://*.supabase.co https://*.pinimg.com; font-src 'self'; connect-src 'self' https://*.supabase.co; frame-src 'self'; object-src 'none'"
      }
    },
    '/dashboard': { ssr: false },
    '/cart': { ssr: false },
    '/wishlist': { ssr: false },
    '/purchases': { ssr: false },
    '/purchases/**': { ssr: false },
    '/orders': { ssr: false },
    '/orders/**': { ssr: false },
    '/messages': { ssr: false },
    '/messages/**': { ssr: false },
    '/refunds': { ssr: false },
    '/refunds/**': { ssr: false },
    '/become-seller': { ssr: false },
    '/seller': { ssr: false },
    '/seller/**': { ssr: false },
    '/admin': { ssr: false },
    '/admin/**': { ssr: false },
  },

  nitro: {
    tasks: {
      'payment-status-check': {
        handler: '~/server/tasks/payment-status-check',
        description: 'Check payment status for pending orders'
      }
    }
  },

  vite: {
    optimizeDeps: {
      include: [
        '@supabase/supabase-js',
      ]
    }
  },

  runtimeConfig: {
    // `NUXT_*` variables are resolved by Nitro at runtime in production. The
    // unprefixed fallbacks keep the existing local `.env` convention working.
    xenditSecretKey: process.env.NUXT_XENDIT_SECRET_KEY || process.env.XENDIT_SECRET_KEY || '',
    xenditWebhookToken: process.env.NUXT_XENDIT_WEBHOOK_TOKEN || process.env.XENDIT_WEBHOOK_TOKEN || '',
    xenditPayoutWebhookToken: process.env.NUXT_XENDIT_PAYOUT_WEBHOOK_TOKEN || process.env.XENDIT_PAYOUT_WEBHOOK_TOKEN || '',
    xenditBusinessId: process.env.NUXT_XENDIT_BUSINESS_ID || process.env.XENDIT_BUSINESS_ID || '',
    supabaseServiceRoleKey: process.env.NUXT_SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    cronSecret: process.env.NUXT_CRON_SECRET || process.env.CRON_SECRET || '',
    // Gemini credentials stay private to Nitro. Never move these values into
    // runtimeConfig.public or call Gemini directly from the browser.
    geminiApiKey: process.env.NUXT_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.NUXT_GEMINI_MODEL || process.env.GEMINI_MODEL || 'gemini-3.7-flash',
    geminiEmbeddingModel: process.env.NUXT_GEMINI_EMBEDDING_MODEL || process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2',
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || '',
      supabaseUrl: 'https://fvqvdcsbbklxmnqusrlb.supabase.co',
      supabaseAnonKey: 'sb_publishable_WCN1OssVUJja7c159tuslQ_ouBV5LGC',
    },
  },
})
