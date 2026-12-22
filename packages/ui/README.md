# @universal-ds/ui

Universal React components for iOS, Android (React Native) and the web (react-native-web), styled
with Tailwind classes through [react-native-css](https://github.com/nativewind/react-native-css)
(NativeWind v5).

## Install

```sh
pnpm add @universal-ds/ui @universal-ds/tailwind-config react-native-css react-native-safe-area-context
# web: react-dom react-native-web tailwindcss (+ your bundler's Tailwind plugin)
```

Peer dependencies: `react >= 19`, `react-native >= 0.81`, `react-native-css >= 3.1.0-rc.1`,
`react-native-safe-area-context >= 5` (required: the native build imports it so toasts clear the
notch and home indicator; wrap the app in its `<SafeAreaProvider>`).

## Use

```css
/* your global stylesheet */
@import '@universal-ds/tailwind-config/web.css'; /* native: @universal-ds/tailwind-config/native.css */
@import '@universal-ds/ui/styles.css'; /* registers the component classes with Tailwind */
```

```tsx
import { Button } from '@universal-ds/ui';

export const Save = () => <Button onPress={save}>Save</Button>;
```

## Bundler setup (web)

The package ships ESM `.js` + `.d.ts` in `dist/`, one file per source file. Modules with platform
variants are kept as separate files (`color-scheme.js` for the web, `color-scheme.native.js` for
React Native) and imported without an extension, so your bundler picks the variant: Metro does
this out of the box. A web bundler needs the usual react-native-web setup. With Vite:

```ts
// vite.config.ts
const extensions = ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.mjs', '.js', '.json'];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [{ find: /^react-native$/, replacement: 'react-native-web' }],
    extensions,
  },
  define: { __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production') },
  optimizeDeps: { rolldownOptions: { resolve: { extensions } } },
});
```

### Next.js

Works with Turbopack (the default) and with webpack (`next build --webpack`). Checked with the
packed tarballs in a fresh Next.js 16 app: the button takes the `--uds-primary` colour, a press
updates state, and there are no console errors.

```ts
// next.config.ts
const extensions = [
  '.web.tsx',
  '.web.ts',
  '.web.js',
  '.tsx',
  '.ts',
  '.jsx',
  '.js',
  '.mjs',
  '.json',
];

const config: NextConfig = {
  transpilePackages: ['react-native-css', 'react-native-web'],
  turbopack: {
    resolveAlias: { 'react-native': 'react-native-web' },
    resolveExtensions: extensions,
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.alias = {
      ...webpackConfig.resolve.alias,
      'react-native$': 'react-native-web',
    };
    webpackConfig.resolve.extensions = extensions;
    return webpackConfig;
  },
};
```

Components using hooks need `'use client'` in the App Router.

### Rsbuild (Rspack)

```ts
// rsbuild.config.ts
export default defineConfig({
  plugins: [pluginReact()],
  source: { define: { __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production') } },
  resolve: {
    alias: { 'react-native$': 'react-native-web' },
    extensions: ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.mjs', '.js', '.jsx', '.json'],
  },
});
```

No `resolve.fullySpecified` change was needed with Next.js 16.4 (webpack and Turbopack) or Rsbuild
2.3: both resolve the extensionless platform-variant imports in `dist/`. Checked the same way as
Next.js.

## License

Apache-2.0
