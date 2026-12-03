/* eslint-disable @typescript-eslint/no-extraneous-class */
type FormatType = 'numeric' | 'short' | 'long' | 'full'
class DateUtils {
  static getProgress(startDate: Date, endDate: Date) {
    const now = new Date()
    const MS_PER_DAY = 1000 * 60 * 60 * 24

    const totalTime = endDate.getTime() - startDate.getTime()
    const elapsed = now.getTime() - startDate.getTime()

    // Asegurar que el tiempo restante no sea negativo si la fecha ya pasó
    const remainingTime = Math.max(0, endDate.getTime() - now.getTime())

    // 1. Días restantes (Usar Math.floor o Math.ceil dependiendo de si quieres ser optimista)
    // Con Math.max evitamos días negativos
    const remainingDays = Math.max(0, Math.ceil(remainingTime / MS_PER_DAY))

    // 2. Porcentaje de progreso
    // Si totalTime es 0 (fechas iguales), evitamos división por cero
    let percentage = totalTime > 0 ? (elapsed / totalTime) * 100 : 100
    percentage = Number(Math.min(Math.max(percentage, 0), 100).toFixed(2))

    return {
      percentage,
      remainingDays
    }
  }
  /**
   * Criterio unico de fechas:
   * - Fecha pura (YYYY-MM-DD, o medianoche UTC exacta como 2026-11-16T00:00:00.000Z) -> se muestra en UTC,
   *   para que un vencimiento no cambie de dia segun la zona del usuario.
   * - Instante (datetime con hora real) -> se muestra en la zona horaria del usuario
   *   (DateUtils.setTimeZone, alimentada desde useTimezone; por defecto America/Bogota).
   * Casos: '2026-11-17T02:52:00Z' -> 16/11/2026 (Bogota) | '2026-11-16' -> 16/11/2026 | '2026-11-16T00:00:00.000Z' -> 16/11/2026
   */
  static defaultTimeZone = 'America/Bogota'

  static setTimeZone(timeZone: string | null | undefined) {
    if (timeZone) DateUtils.defaultTimeZone = timeZone
  }

  /**
   * Fecha sin hora (YYYY-MM-DD) tal como la eligió el usuario. Un Date del selector es medianoche local:
   * toISOString() la convierte a UTC y en husos al este de UTC la corre un día atrás, así que se leen
   * los componentes locales. Un texto YYYY-MM-DD ya es una fecha pura y se devuelve igual.
   */
  static toDateOnly(value: Date | string): string {
    if (typeof value === 'string') {
      if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10)
      value = new Date(value)
    }
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  }

  static isPureDate(date: Date | string | number): boolean {
    if (typeof date === 'string') {
      return /^\d{4}-\d{2}-\d{2}$/.test(date) || /T00:00:00(\.0+)?(Z|\+00:00)$/.test(date)
    }
    const time = date instanceof Date ? date.getTime() : date
    return Number.isFinite(time) && time % 86_400_000 === 0
  }

  static formatDate(
    date: Date | string | number | null,
    type: FormatType = 'numeric',
    timeZone?: string
  ) {
    if (!date) return '---'
    const dateObj = date instanceof Date ? date : new Date(date)
    if (isNaN(dateObj.getTime())) {
      console.warn('Fecha inválida detectada:', date)
      return 'Fecha inválida'
    }
    const tz = timeZone ?? (DateUtils.isPureDate(date) ? 'UTC' : DateUtils.defaultTimeZone)
    const formats: Record<FormatType, Intl.DateTimeFormatOptions> = {
      numeric: { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: tz }, // 24/05/2024
      short: { day: '2-digit', month: 'short', year: 'numeric', timeZone: tz }, // 24 may 2024
      long: { day: 'numeric', month: 'long', year: 'numeric', timeZone: tz }, // 24 de mayo de 2024
      full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz } // viernes, 24 de mayo...
    }

    return new Intl.DateTimeFormat('es-CO', formats[type]).format(dateObj)
  }

  static getRelativeTime(date: Date | string | number | null | undefined): string {
    if (!date) return '---'

    const dateObj = date instanceof Date ? date : new Date(date)
    if (isNaN(dateObj.getTime())) return 'Fecha inválida'

    const now = new Date()
    const diffInMs = dateObj.getTime() - now.getTime()
    const diffInDays = Math.round(diffInMs / (1000 * 60 * 60 * 24))

    // Configurador de formato relativo en español
    const rtf = new Intl.RelativeTimeFormat('es-CO', { numeric: 'auto' })

    // 1. Manejo de Hoy y Ayer (automático por 'numeric: auto')
    if (Math.abs(diffInDays) < 7) {
      return rtf.format(diffInDays, 'day') // Retorna "hoy", "ayer", "hace 2 días", etc.
    }

    // 2. Manejo de Semanas
    const diffInWeeks = Math.round(diffInDays / 7)
    if (Math.abs(diffInWeeks) < 4) {
      return rtf.format(diffInWeeks, 'week') // Retorna "hace 1 semana", "hace 2 semanas", etc.
    }

    // 3. Manejo de Meses
    const diffInMonths = Math.round(diffInDays / 30)
    return rtf.format(diffInMonths, 'month') // Retorna "el mes pasado" o "hace X meses"
  }

  static formatSmartDate(date: Date | string | number | null | undefined): string {
    if (!date) return '---'
    const dateObj = date instanceof Date ? date : new Date(date)
    if (isNaN(dateObj.getTime())) return 'Fecha inválida'

    const now = new Date()
    // Eliminamos la hora para comparar solo fechas (días)
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const targetDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())

    const diffInMs = targetDate.getTime() - today.getTime()
    const diffInDays = Math.round(diffInMs / (1000 * 60 * 60 * 24))

    // 1. Formateador para la hora (08:45 AM)
    const timeStr = new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(dateObj)

    // 2. Si es Hoy o Ayer, usamos el texto relativo + la hora
    if (diffInDays === 0 || diffInDays === -1) {
      const rtf = new Intl.RelativeTimeFormat('es-CO', { numeric: 'auto' })
      const relativePart = rtf.format(diffInDays, 'day') // "hoy" o "ayer"
      // Capitalizamos la primera letra (Hoy / Ayer)
      const capitalized = relativePart.charAt(0).toUpperCase() + relativePart.slice(1)
      return `${capitalized}, ${timeStr}`
    }

    // 3. Si es más antiguo (semanas/meses), usamos el formato relativo normal
    return this.getRelativeTime(date)
  }

  static getMonthNumber(monthName: string): number {
    const monthMap: Record<string, number> = {
      // Español
      enero: 1,
      febrero: 2,
      marzo: 3,
      abril: 4,
      mayo: 5,
      junio: 6,
      julio: 7,
      agosto: 8,
      septiembre: 9,
      octubre: 10,
      noviembre: 11,
      diciembre: 12,
      // Inglés (por si acaso)
      january: 1,
      february: 2,
      march: 3,
      april: 4,
      may: 5,
      june: 6,
      july: 7,
      august: 8,
      september: 9,
      october: 10,
      november: 11,
      december: 12
    }
    const normalized = monthName?.toLowerCase().trim() || ''
    return monthMap[normalized] || NaN
  }
}
export default DateUtils
