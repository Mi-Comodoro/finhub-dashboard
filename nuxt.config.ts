import { fileURLToPath } from 'node:url'

import { resolveLegalConfig } from './src/common/constants/legal-defaults'

// Datos legales: reales por variable; por defecto solo en app-dev/local (ver legal-defaults.ts)
const legal = resolveLegalConfig(process.env, process.env.NODE_ENV === 'development')

const resolvePath = (relativePath: string) => fileURLToPath(new URL(relativePath, import.meta.url))

export default defineNuxtConfig({
  future: {
    compatibilityVersion: 4
  },
  compatibilityDate: '2026-05-26',

  routeRules: {
    // Cabeceras básicas contra clickjacking y sniffing; la política CSP completa queda pendiente (Firebase y fuentes propias)
    '/**': {
      headers: {
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()'
      }
    },
    '/dashboard/debts': { redirect: '/dashboard/accounts' },
    '/dashboard/receivables': { redirect: '/dashboard/accounts' },
    // Los datos del usuario se cargan en el cliente: renderizar en el servidor pintaba «Usuario» y un avatar vacío
    '/dashboard/profile': { ssr: false },
    '/dashboard/settings': { ssr: false },
    // El rol y los datos de admin solo existen en el cliente: renderizar en el servidor causaba errores de hidratación
    '/admin/**': { ssr: false, headers: { 'x-robots-tag': 'noindex, nofollow' } },
    // Las páginas con sesión no deben aparecer en buscadores
    '/dashboard/**': { headers: { 'x-robots-tag': 'noindex, nofollow' } }
  },

  app: {
    head: {
      title: 'Mi Comodoro',
      htmlAttrs: { lang: 'es' },
      meta: [
        {
          name: 'description',
          content: 'Control financiero personal inteligente'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Mi Comodoro' },
        { property: 'og:title', content: 'Mi Comodoro' },
        { property: 'og:description', content: 'Control financiero personal inteligente' },
        { property: 'og:locale', content: 'es_CO' }
      ],
      link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.png' }]
    }
  },

  srcDir: 'src/',
  serverDir: 'src/server/',

  alias: {
    '@types': resolvePath('./src/types'),
    '@api-types': resolvePath('./src/types/api'),
    '@domain-types': resolvePath('./src/types/domain'),
    '@ui-types': resolvePath('./src/types/ui')
  },

  devtools: { enabled: process.env.NODE_ENV === 'development' },
  css: ['~/assets/css/main.css'],

  typescript: {
    strict: true,
    shim: false
  },

  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3005/api/v1',
      wsBase: process.env.NUXT_PUBLIC_WS_BASE || 'http://localhost:3005',
      // Datos legales del registro: variables reales o, solo en app-dev/local, los valores por defecto
      legalControllerName: legal.controllerName,
      legalContactEmail: legal.contactEmail,
      legalPrivacyUrl: legal.privacyUrl,
      legalTermsUrl: legal.termsUrl,
      // true si alguno de los 4 viene del valor por defecto: la UI avisa que son datos provisionales
      legalUsingDefaults: legal.usingDefaults
    },
    FB_API_KEY: process.env.FB_API_KEY,
    FB_AUTH_DOMAIN: process.env.FB_AUTH_DOMAIN,
    FB_PROJECT_ID: process.env.FB_PROJECT_ID,
    FB_STORAGE_BUCKET: process.env.FB_STORAGE_BUCKET,
    FB_MESSAGING_SENDER_ID: process.env.FB_MESSAGING_SENDER_ID,
    FB_APP_ID: process.env.FB_APP_ID,
    FB_MEASUREMENT_ID: process.env.FB_MEASUREMENT_ID
  },

  components: [
    { path: '@/components/atoms', pathPrefix: false, extensions: ['.vue'] },
    { path: '@/components/molecules', pathPrefix: false, extensions: ['.vue'] },
    { path: '@/components/organisms', pathPrefix: false, extensions: ['.vue'] },
    { path: '@/components/business', pathPrefix: false, extensions: ['.vue'] }
  ],

  ignore: ['**/*.types.ts', '**/types/**'],

  imports: {
    autoImport: true,
    dirs: ['composables', 'stores', 'middlewares', 'utils']
  },

  modules: ['@pinia/nuxt', '@nuxt/eslint', '@nuxt/image'],

  image: {
    domains: ['lh3.googleusercontent.com']
  },

  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {}
    }
  },

  vite: {
    server: {
      watch: {
        usePolling: process.env.NODE_ENV === 'development',
        interval: 1000,
        ignored: ['**/node_modules/**', '**/.git/**', '**/.nuxt/**', '**/dist/**']
      },
      hmr: {
        overlay: process.env.NODE_ENV === 'development',
        clientPort: 3000,
        protocol: 'ws',
        host: 'localhost',
        timeout: 60000
      },
      strictPort: false,
      cors: true,
      fs: {
        strict: false,
        allow: ['.', '/src', '/assets']
      }
    },

    optimizeDeps: {
      include: [
        '@vue/devtools-core',
        '@vue/devtools-kit',
        'echarts/core',
        'echarts/charts',
        'echarts/components',
        'echarts/renderers',
        'vue-echarts',
        'firebase/app',
        'firebase/auth',
        'vue',
        '@vue/runtime-core',
        'country-flag-icons/string/3x2',
        '@heroicons/vue/20/solid',
        'libphonenumber-js'
      ]
    },

    css: {
      devSourcemap: process.env.NODE_ENV !== 'production'
    },

    build: {
      minify: 'esbuild',
      sourcemap: process.env.NODE_ENV !== 'production',
      chunkSizeWarningLimit: 1500,

      rollupOptions: {
        onwarn(warning, warn) {
          if (
            warning.code === 'MODULE_LEVEL_DIRECTIVE' ||
            warning.message.includes('/* #__PURE__ */') ||
            warning.message.includes('Sourcemap is likely to be incorrect') ||
            warning.message.includes('A comment "/* #__PURE__ */"')
          ) {
            return
          }
          warn(warning)
        }
      }
    },

    plugins: []
  }
})
