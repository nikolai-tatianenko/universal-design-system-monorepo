# @universal-ds/tokens

Design tokens for the universal-ds design system, written once in the
[W3C Design Tokens (DTCG)](https://www.designtokens.org/) format and compiled with Style Dictionary
for every platform: Tailwind v4 theme CSS, CSS variables for the web, NativeWind colours for
React Native, and typed JavaScript.

## Install

```sh
pnpm add @universal-ds/tokens
```

Most apps don't import this package directly: `@universal-ds/tailwind-config` pulls the CSS in.

## What's inside

| Import                                   | Contents                                                                                                    |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `@universal-ds/tokens`                   | `tokens` (typed object: colour palette, light/dark semantic colours, spacing, radius, type, shadow, motion) |
| `@universal-ds/tokens/theme.css`         | Tailwind v4 `@theme` block (spacing, radius, font sizes, line heights, …)                                   |
| `@universal-ds/tokens/colors.web.css`    | Semantic colours as `--uds-*` CSS variables, light and dark                                                 |
| `@universal-ds/tokens/colors.native.css` | The same semantic colours for NativeWind / react-native-css                                                 |
| `@universal-ds/tokens/tokens.json`       | The resolved tokens as JSON                                                                                 |

```ts
import { tokens, type SemanticColor } from '@universal-ds/tokens';

const primary = tokens.color.light.primary; // '#4f46e5'
const key: SemanticColor = 'danger';
```

## Light and dark

`colors.web.css` is light by default, follows the OS (`prefers-color-scheme`), and
`data-theme="light"` or `data-theme="dark"` forces a theme on any subtree. Semantic variables:
`background`, `foreground`, `card`, `muted`, `primary`, `secondary`, `accent`, `success`, `warning`,
`danger`, `info` (each with a `-foreground` pair), plus `border`, `input` and `ring`.

Every text/background pair is checked against WCAG AA contrast in both themes.

## License

Apache-2.0
