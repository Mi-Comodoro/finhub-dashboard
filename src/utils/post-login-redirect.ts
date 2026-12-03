const DEFAULT_PATH = '/dashboard'

/**
 * Ruta a la que volver después de iniciar sesión. Solo rutas internas protegidas
 * (`/dashboard…` o `/admin…`): cualquier otra cosa (URL externa, `//host`) cae al dashboard.
 */
export const resolvePostLoginPath = (redirect: unknown): string => {
  const value = Array.isArray(redirect) ? redirect[0] : redirect
  if (typeof value !== 'string') return DEFAULT_PATH
  if (!/^\/(dashboard|admin)(?:[/?#]|$)/.test(value)) return DEFAULT_PATH
  if (value.includes('//') || value.includes('\\')) return DEFAULT_PATH
  return value
}
