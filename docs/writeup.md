# One design system for nine platforms: what broke and how it was fixed

_A field report from building universal-ds: one set of tokens, one React component library and one
native capability API for iOS, Android, three web bundlers, Electron, Tauri and a browser
extension._

## TL;DR

- One codebase reaches nine targets because the components are built on React Native primitives.
  react-native-web renders them in the browser and NativeWind v5 styles them on device.
- Most real problems lived **between** tools, not inside them:
  - CSS cascade layers versus react-native-web's runtime styles;
  - one exact `lightningcss` version;
  - Metro choosing the wrong stylesheet;
  - a native line-height that came out 12× too tall.
- Every fix below started from an observed failure. Where possible it ends in a test that fails
  without the fix, so the problem cannot return quietly.
- The most valuable habit was **reproducing CI in a fresh clone**. Three bugs existed only there.

## The shape of the system

```
tokens (W3C DTCG JSON)
  └─ Style Dictionary → Tailwind v4 @theme · CSS variables (light/dark) · typed JS
tailwind-config → web.css (browsers, Electron, Tauri, extension) · native.css (NativeWind)
ui        → 19 components on React Native primitives + tailwind-variants
platform  → getDeviceInfo · sha256 · haptic, implemented per runtime
app       → the shared screens every target renders
```

Each target is a thin shell around `app`:

- **Web:** Vite, Next.js (App Router, SSR), Rsbuild
- **Mobile:** Expo (iOS, Android, web)
- **Desktop:** Electron, Tauri v2
- **Browser:** a WXT extension

Nx runs the graph, caches every task, and enforces which layers may import which.

## 1. The cascade war: Tailwind lost to an invisible reset

**Symptom.** In Storybook every button was transparent. The classes were on the element and the CSS
contained `.bg-primary`, yet the computed background was `rgba(0, 0, 0, 0)`.

**Cause.** react-native-web injects atomic reset classes at runtime, for example
`background-color: transparent` on every `View`. Those rules are **unlayered**. Tailwind v4 puts its
utilities inside `@layer utilities`, and in the CSS cascade unlayered rules always beat layered ones,
whatever their order.

The first fix (import the utilities unlayered) worked in Vite and failed in Next.js. There,
react-native-web's server-rendered `<style>` lands _after_ the app's stylesheet, so with equal
specificity the reset won again.

**Fix.** The utilities are emitted unlayered **and** scoped under `:root`:

```css
:root {
  @tailwind utilities;
}
```

That gives every utility a specificity of (0,2,0) against react-native-web's (0,1,0), so it wins in
any stylesheet order. Inline `style` props still win over classes, as in React Native.

**Guard.**

- A contract test compiles `web.css` and asserts the selector shape.
- E2E checks the _computed_ background of a primary button on Vite, Rsbuild, Next.js (also with
  JavaScript disabled) and Expo web.
- [ADR 0005](adr/0005-web-cascade.md).

## 2. One library, one exact version

**Symptom.** NativeWind's compiler crashed with
`failed to deserialize; expected an object-like struct named Specifier`.

**Cause.** react-native-css deserializes lightningcss's internal syntax tree, and that tree changed
shape after **1.30.1**. 1.30.2 is explicitly rejected, and 1.31+ fails. Tailwind 4.3 meanwhile asks
for 1.33.

**Fix.** A workspace-wide `overrides` pin to 1.30.1. Tailwind works with it, which is proven by a
test that compiles `native.css` through Tailwind _and_ react-native-css.

**Lesson.** A release candidate in the stack (NativeWind v5) is a conscious bet. Write down the
assumption ([ADR 0004](adr/0004-nativewind-v5.md)) and test it, so every upgrade has to prove itself.

## 3. Expo web compiled the native stylesheet

**Symptom.** In the Expo web build the theme toggle did nothing, and `body` had no background.

**Cause.** The layout imported `../global.css`. Metro applies platform suffixes (`.web.css`) only to
imports _without_ an extension, so the web build silently used the native entry. That entry has no
`[data-theme]` selectors and no base styles.

**Fix.** Import `../global`. Metro then resolves `global.web.css` on web and `global.css` on iOS and
Android.

**Guard.** E2E switches themes on the Expo web export like on every other web target.

## 4. A line height of 192 points

**Symptom.** On the first Release builds on device, every text-containing control was absurdly tall,
and the device lab was pushed out of the first screen.

**Cause.** Tailwind emits line heights as `var(--tw-leading, <length>)`. react-native-css converted
the fallback length to a number, and its runtime resolver then treated that number as a
_multiplier_. `text-xs` (16 pt line height) became 192 pt; a 40 pt heading became 1440.

**Fix.** Native typography overrides the line heights with unitless ratios, which the installed
resolver turns back into the token heights. The web keeps its lengths.

**Guard.** A contract test compiles every typography utility, runs the _installed_ runtime resolver
and compares the result with the font sizes in `tokens/src/base.json`. It failed with
`192 !== 16` before the override ([ADR 0009](adr/0009-native-runtime-layout.md)).

**Lesson.** "The stylesheet contains the class" proves nothing about native layout. Execute the
runtime, or look at a screenshot from a device.

## 5. A component that ignored `className`

**Symptom.** On device the home screen collapsed to nothing.

**Cause.** `className` was passed to a third-party `SafeAreaView`. That component doesn't go through
the styled primitives, so the class never applied and its flex child collapsed.

**Fix.** At native host boundaries, use explicit `style={{ flex: 1 }}` plus a token value from
`useTokenColor()`.

## 6. One API, five implementations

`getPlatform().sha256(text)` is answered by whatever the host offers:

| Host                    | Implementation                                     |
| ----------------------- | -------------------------------------------------- |
| iOS, Android            | Pure C++ TurboModule: one implementation, sync JSI |
| Tauri                   | Rust `#[tauri::command]`                           |
| Electron                | Node `crypto` behind a typed, sandboxed preload    |
| Browser, Next.js, popup | WebCrypto                                          |
| Expo Go, tests          | TypeScript fallback                                |

The C++ module is a `NativeUdsCryptoCxxSpec` generated by React Native codegen:

- **iOS:** registered from `OnLoad.mm`.
- **Android:** autolinked as a CMake `cxxModule`.

No Kotlin or Objective-C glue is involved. The hashing core has no React Native dependency, so it is
unit-tested on the host.

**Guard.** TypeScript, C++, Rust, Node and WebCrypto all run the **same known-answer vectors**,
including the multi-block, UTF-8 and block-boundary (55, 56, 63, 64, 65 bytes) cases. On device,
Maestro taps **Hash** and asserts both the implementation name and the digest.

**Lesson.** Make the architecture visible. The UI names the implementation that answered, which
turns a claim into something a reviewer can see.

## 7. "Works on my machine", three times

Each of these passed locally and failed in a **fresh clone**:

1. **A vendored tarball was never committed.** The Node `.gitignore` template ignores `*.tgz`, so
   the QualityGate CLI tarball existed only on disk.
2. **A `package.json` was silently rolled back.** A failed `pnpm add` (the extension's `postinstall`
   ran before its tool was installed) restored the manifest, but left working symlinks behind.
3. **Generated files were assumed to exist.** Prettier's Tailwind plugin and type-aware ESLint both
   need the generated token output. The root `prepare` script now builds it on every install.

The second bug led to `@nx/dependency-checks`. Every import must now be declared in its project's
`package.json`. Hoisted `node_modules` let undeclared imports resolve anyway, and the rule found six
more of them on its first run.

**Lesson.** Run the exact CI sequence (fresh clone, frozen install, full gate) before trusting green.

## 8. Supply chain: nothing younger than seven days

The lockfile is audited against pnpm's `minimumReleaseAge: 10080`, which means no registry version
younger than seven days. The first audit found **91** such versions. They were replaced with the
newest compatible versions old enough to pass, keeping three constraints:

- Expo SDK 58's bundled native modules;
- identical React and React DOM versions;
- the lightningcss pin.

A ledger records every old and new version with its publish date
([ADR 0007](adr/0007-package-age.md)). The audit and a compatibility check are now gates, so the
policy can't erode quietly.

## 9. Quality that refuses to be fooled

[QualityGate](quality-gates.md) gives one PASS/BLOCK decision. Developers, git hooks, CI and AI
agents (over MCP) all run the same gates:

- format, lint and native lint;
- typecheck, tests and builds;
- E2E;
- package age and compatibility.

Two details were worth the effort:

- **No stale verdicts.** When Nx replayed the E2E target from cache, no fresh report was written,
  and QualityGate refused to count it. The E2E target is now deliberately uncached, so a browser
  verdict always comes from a real run.
- **Assert on the control, not its label.** On an Android tablet, Maestro matched the text "Light"
  on the label `TextView`, which is never "checked". The assertions now match the radio button by
  id.

## 10. CI economics and trust

- **CI is manual-only (`workflow_dispatch`).** Local gates and hooks give fast feedback; GitHub
  Actions confirms on demand. macOS runners cost ten times more on a private repository, and nobody
  wants an iOS build on every typo.
- **Native builds are Nx targets.** `mobile:build-android` and `mobile:build-ios` are cached
  locally and in CI, and are the same commands everywhere.
- **The remote Nx cache follows the CREEP lesson (CVE-2025-36852).** The bundled server splits
  read and write tokens and keeps entries immutable, so a pull-request build cannot poison what
  `main` later trusts.

## What I would tell myself on day one

1. Put the platform boundaries in the types first (one capability interface). The implementations
   then become interchangeable and testable.
2. Treat "it compiles" and "it runs" as different claims, and prove the second on a device.
3. Every integration between tools needs a contract test: Tailwind ↔ react-native-web,
   Tailwind ↔ react-native-css, Metro ↔ platform CSS.
4. Reproduce CI from a fresh clone before calling anything done.
5. Write the ADR while the failure is fresh. It is the best interview preparation there is.
