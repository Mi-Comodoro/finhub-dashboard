// Datos legales públicos: solo se pasan las que tienen valor (una vacía anularía el valor compilado)
const legalEnv = Object.fromEntries(
  [
    'NUXT_PUBLIC_LEGAL_CONTROLLER_NAME',
    'NUXT_PUBLIC_LEGAL_CONTACT_EMAIL',
    'NUXT_PUBLIC_LEGAL_PRIVACY_URL',
    'NUXT_PUBLIC_LEGAL_TERMS_URL'
  ]
    .map(name => [name, process.env[name]])
    .filter(([, value]) => value)
)

module.exports = {
  apps: [
    {
      name: 'micomodoro',

      script: '/var/www/intranet/micomodoro-app/.output/server/index.mjs',

      cwd: '/var/www/intranet/micomodoro-app',

      instances: 1,

      exec_mode: 'fork',

      env: {
        NODE_ENV: 'production',
        HOST: '0.0.0.0',
        PORT: 3000,
        NUXT_PUBLIC_WS_BASE: process.env.NUXT_PUBLIC_WS_BASE || 'http://localhost:3005',
        ...legalEnv
      }
    }
  ]
}
