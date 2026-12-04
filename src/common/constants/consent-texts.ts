/**
 * Textos legales del registro, validados por el equipo legal. Se cambian SOLO aquí.
 *
 * Los valores entre llaves se reemplazan al mostrar el texto:
 *  - {controller}   nombre del responsable (configuración pública, nunca en el repo)
 *  - {contactEmail} correo de contacto (configuración pública)
 *  - {privacyLink}  enlace «política de privacidad» (URL de configuración pública)
 *  - {termsLink}    enlace «términos de uso» (URL de configuración pública)
 *  - {version}      versión vigente que entrega el servidor (GET /legal/versions)
 */
export const CONSENT_TEXTS = {
  notice:
    'Antes de crear tu cuenta, ten en cuenta esto: Mi Comodoro usa tu correo, tus datos de cuenta y la información financiera que registres solo para darte el servicio de la prueba cerrada. No los vendemos. Responsable: {controller}. Puedes conocer, corregir o borrar tus datos, y retirar tu autorización cuando quieras, escribiendo a {contactEmail}.',
  dataProcessing:
    'Autorizo a {controller} a tratar mis datos personales para las finalidades de la {privacyLink} (versión {version}).',
  adultAndTerms:
    'Soy mayor de edad y acepto los {termsLink} de la prueba cerrada (versión {version}).',
  privacyLinkLabel: 'política de privacidad',
  termsLinkLabel: 'términos de uso',
  testEnvironment: 'Entorno de pruebas: estos datos son provisionales.',
  hint: 'Para continuar debes marcar las dos casillas.',
  checkboxRequired: 'Debes marcar esta casilla para continuar.',
  unavailable:
    'No pudimos cargar la información legal necesaria para crear tu cuenta. Inténtalo más tarde.'
} as const

/**
 * Texto del botón de eliminar cuenta. TODAVÍA NO SE USA EN NINGUNA PANTALLA: se publicará más adelante.
 */
export const ACCOUNT_DELETION_TEXT =
  'Tu cuenta se desactiva ya y puedes volver durante 30 días. Pasado ese plazo, borramos tus datos de forma definitiva. Las copias de seguridad dejan de tenerlos, a más tardar, 14 días después.'
