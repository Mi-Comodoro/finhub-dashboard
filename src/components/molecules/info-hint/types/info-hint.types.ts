export interface InfoHintProps {
  /** Explicación corta en lenguaje sencillo (una o dos frases) */
  text: string
  /** Nombre accesible del botón, por ejemplo «¿Qué es Disponible?» */
  label: string
  /** `on-dark` para tarjetas de fondo oscuro (variante accent) */
  tone?: 'default' | 'on-dark'
}
