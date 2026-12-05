# Sistema de diseño de Mi Comodoro

Fuente de los tokens: `src/assets/css/tokens.css` (superficies, texto, colores) y `tailwind.config.ts` (escalas). Los colores de gráficos están en `src/utils/design-tokens.ts` y deben coincidir con los `--color-*`.

## Regla de oro: relleno y texto son tonos distintos

Un color de marca no sirve igual para pintar una barra que para escribir con él. Sobre blanco, los tonos 500 de teal, ámbar y verde dan menos de 3:1.

| Uso | Claro | Oscuro | Mínimo |
| --- | --- | --- | --- |
| Texto de color | tono 700 (`--text-*`) | tono 300 (`--text-*`) | 4.5:1 |
| Relleno de barras, gráficos, íconos | tono 600 (`--color-*`) | tono 400 (`--color-*`) | 3:1 |
| Texto secundario | `slate-700` (`--text-secondary`) | `slate-300` | 4.5:1 |
| Texto terciario (metadata, captions) | `slate-600` (`--text-tertiary`) | `slate-400` | 4.5:1 |
| Deshabilitado | `slate-400` (`--text-disabled`) | `slate-500` | solo en controles |

`text-neutral-400`, `text-slate-400` y `text-gray-400` no se usan como texto en modo claro.

## Qué color significa qué

| Significado | Token de relleno | Token de texto | Señal que acompaña al color |
| --- | --- | --- | --- |
| Ingresos, marca, acciones primarias | `--color-income` (teal) | `--text-income` | flecha hacia arriba |
| Gastos, errores, alertas | `--color-danger` (rojo) | `--text-expense` | signo menos, flecha hacia abajo |
| Ahorro, avisos | `--color-saving` (ámbar) | `--text-saving`, `--text-warning` | ícono de alerta en los avisos |
| Disponible | `--color-free` (azul cielo) | `--text-free` | ícono y etiqueta de estado |
| Éxito, metas cumplidas | `--color-success` (verde) | `--text-success` | ícono de check |
| Gastos variables / fijos | `--color-expense-variable`, `--color-expense-fixed` | — | nombre de la categoría |

- El color nunca es la única señal: siempre va con signo, ícono o texto.
- No usar hexadecimales sueltos ni las clases directas `red-`, `yellow-`, `green-` o `purple-` en texto.
- Un solo color por significado: no hay dos verdes para «bien».
- Ámbar sobre blanco no lleva texto blanco; usar `amber-800` sobre `amber-50`.

## Disponible: umbrales

Se mide como la parte del ingreso que queda disponible. La lógica está en `src/utils/free-balance.ts` (`FREE_BALANCE_THRESHOLDS`) y los colores en los tokens `--free-*`.

| Margen | Estado | Color | Ícono |
| --- | --- | --- | --- |
| 25 % o más | Margen sano | azul cielo | `check_circle` |
| 10 % a menos de 25 % | Margen ajustado | ámbar | `warning` |
| Menos de 10 % | Casi sin margen | rojo | `error` |
| Negativo | Por encima de tu ingreso | rojo | `error` |
| Sin ingreso | Sin ingreso para comparar | gris | `info` |

Para mover los umbrales, cambiar solo `FREE_BALANCE_THRESHOLDS`.

## Botón primario

`bg-primary-900` con texto blanco (9.5:1). En modo oscuro conserva el mismo estilo del componente `Button`.

## Tono de los mensajes

Los avisos que bloquean o corrigen al usuario se escriben para quien no sabe de finanzas o le cuesta la disciplina:

1. Decir el hecho con números, sin juicio: «Tienes $X disponibles y el monto es $Y», no «te pasaste».
2. Una sola acción siguiente: «Puedes registrar un monto menor».
3. Sin emojis ni signos de alarma: el estado lo da el ícono y el color.
4. Lo que se bloquea se explica como lo que falta («Falta registrar un ingreso»), no como una prohibición («No puedes»).

## Verificación pixel perfect

Se mide en el navegador, no a ojo (`getBoundingClientRect` y `getComputedStyle`). Por pantalla:

1. Controles táctiles de 44 px (`min-h-11`), alineados en fila.
2. Separaciones en la escala de 4 px (1, 2, 3, 4, 5, 6, 8, 10, 12, 16).
3. Radios y tamaños de fuente dentro de la escala; mínimo 12 px.
4. Colores calculados iguales a los tokens.
5. Contraste AA calculado: 4.5:1 en texto, 3:1 en elementos de interfaz.
6. Capturas en 375, 768, 1024 y 1440 px, en claro y oscuro, sin scroll horizontal.
7. Sin avisos de Vue ni «Hydration mismatch».
8. Operable con teclado y con foco visible.

## Pendiente (fase siguiente)

Quedan usos sueltos de grises claros como texto (`text-neutral-400`, `text-neutral-500` sin pareja oscura) y de `yellow-`, `green-`, `purple-` directos. Se migran por pantalla, empezando por Dashboard, Presupuesto y Metas.
