export type ConsentSegment = { type: 'text'; value: string } | { type: 'token'; value: string }

/** Parte un texto con valores {entre llaves} en trozos de texto y de marcador, en orden. */
export const parseConsentTemplate = (template: string): ConsentSegment[] =>
  template
    .split(/(\{[a-zA-Z]+\})/)
    .filter(Boolean)
    .map(part =>
      part.startsWith('{') && part.endsWith('}')
        ? { type: 'token', value: part.slice(1, -1) }
        : { type: 'text', value: part }
    )
