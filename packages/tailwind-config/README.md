# @universal-ds/tailwind-config

Shared Tailwind CSS v4 entry points for the universal-ds design system, so one `className` works on
the web and in React Native.

- `web.css`: browsers, Electron, Tauri and browser extensions (Vite, Next.js, Rsbuild, …).
- `native.css`: React Native through NativeWind v5 / react-native-css (Expo), following the
  [Expo Tailwind guide](https://docs.expo.dev/guides/tailwind/).

## Install

```sh
pnpm add @universal-ds/tailwind-config tailwindcss
# React Native also needs nativewind (native.css imports nativewind/theme)
```

## Use

```css
/* web: your global stylesheet */
@import '@universal-ds/tailwind-config/web.css';
@import '@universal-ds/ui/styles.css';
```

```css
/* React Native: global.css */
@import '@universal-ds/tailwind-config/native.css';
@import '@universal-ds/ui/styles.css';
```

Both entries bring in the design tokens (`@universal-ds/tokens`) and the platform variants
`ios:`, `android:`, `native:`, `web:` and `tv:`, which match NativeWind's.

## Why utilities are not in a layer on the web

react-native-web injects unlayered reset classes at runtime (for example a transparent background
on every `View`), and where its `<style>` lands relative to yours differs per bundler. `web.css`
therefore emits utilities unlayered and scoped under `:root`, so they win regardless of stylesheet
order. Inline `style` props still override classes, as in React Native.

## License

Apache-2.0
