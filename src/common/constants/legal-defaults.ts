/**
 * Datos legales PROVISIONALES para app-dev (rama develop) y desarrollo local. Sujetos a validación legal.
 * NUNCA se usan en producción: con APP_ENV=production el build falla si falta alguna variable real
 * o si el nombre del responsable sigue siendo el de este archivo.
 *
 * Las variables reales (NUXT_PUBLIC_LEGAL_*) siempre mandan sobre estos valores.
 * Las páginas de privacidad y términos todavía no existen: darán 404 hasta la tarea T26.
 * El nombre no es un nombre legal: es un marcador de prueba.
 */
export const LEGAL_DEFAULTS = {
  controllerName: 'Responsable de Mi Comodoro (prueba cerrada)',
  contactEmail: 'contacto@migueljalvarez.com',
  privacyUrl: 'https://www.micomodoro.com/privacidad',
  termsUrl: 'https://www.micomodoro.com/terminos-y-condiciones'
} as const

type LegalKey = keyof typeof LEGAL_DEFAULTS

export type LegalConfig = Record<LegalKey, string> & { usingDefaults: boolean }

const ENV_NAMES: Record<LegalKey, string> = {
  controllerName: 'NUXT_PUBLIC_LEGAL_CONTROLLER_NAME',
  contactEmail: 'NUXT_PUBLIC_LEGAL_CONTACT_EMAIL',
  privacyUrl: 'NUXT_PUBLIC_LEGAL_PRIVACY_URL',
  termsUrl: 'NUXT_PUBLIC_LEGAL_TERMS_URL'
}

/**
 * Resuelve los datos legales públicos. Un valor vacío cuenta como «no definido».
 * - Variable real: manda siempre.
 * - Falta y (APP_ENV=develop o desarrollo local): se usa el valor por defecto.
 * - APP_ENV=production: lanza error si falta alguna o si el responsable es el valor por defecto.
 * - APP_ENV sin definir (p. ej. el CI): sin defaults y sin error; la UI bloquea el registro.
 */
export const resolveLegalConfig = (
  env: Record<string, string | undefined>,
  isLocalDev: boolean
): LegalConfig => {
  const appEnv = (env.APP_ENV ?? '').trim()
  const keys = Object.keys(LEGAL_DEFAULTS) as LegalKey[]
  const allowDefaults = appEnv === 'develop' || (appEnv !== 'production' && isLocalDev)
  const config = { usingDefaults: false } as LegalConfig

  for (const key of keys) {
    const real = (env[ENV_NAMES[key]] ?? '').trim()
    if (real) {
      config[key] = real
    } else if (allowDefaults) {
      config[key] = LEGAL_DEFAULTS[key]
      config.usingDefaults = true
    } else {
      config[key] = ''
    }
  }

  if (appEnv === 'production') {
    const missing = keys.filter(key => !config[key]).map(key => ENV_NAMES[key])
    if (missing.length) {
      throw new Error(
        `[legal] APP_ENV=production: faltan las variables legales ${missing.join(', ')}. Cárgalas antes de compilar.`
      )
    }
    if (config.controllerName === LEGAL_DEFAULTS.controllerName) {
      throw new Error(
        '[legal] APP_ENV=production: el nombre del responsable es el valor provisional de pruebas. Carga el nombre legal real en NUXT_PUBLIC_LEGAL_CONTROLLER_NAME.'
      )
    }
  }

  return config
}
