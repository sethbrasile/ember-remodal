# ember-remodal

[![npm version](https://img.shields.io/npm/v/ember-remodal.svg)](https://www.npmjs.com/package/ember-remodal)

**[Interactive demo & documentation →](https://sethbrasile.github.io/ember-remodal)**

This README covers **ember-remodal 3.0 beta**, a TypeScript v2 addon built on
the browser’s native `<dialog>`. It keeps the classic Remodal theme and uses
the browser for focus containment, the top layer and Escape handling.

**2.19.0 is the current stable release.** Its jQuery-based addon adds console
warnings to help you prepare for 3.0. See the [2.19.0 documentation](https://github.com/sethbrasile/ember-remodal/blob/2.x/README.md)
for the classic API. To move to 3.0, follow the [migration guide](https://github.com/sethbrasile/ember-remodal/blob/master/MIGRATION.md)
for callback, service and styling changes. The [changelog](https://github.com/sethbrasile/ember-remodal/blob/master/CHANGELOG.md)
lists changes between betas.

## Contents

- [Compatibility](#compatibility)
- [Browser support](#browser-support)
- [Installation](#installation)
  - [TypeScript and Glint](#typescript-and-glint)
- [Usage](#usage)
  - [Inline](#inline)
  - [Block form with yielded buttons](#block-form-with-yielded-buttons)
  - [As a service](#as-a-service)
- [Promises and state](#promises-and-state)
- [Options](#options)
- [Callbacks](#callbacks)
- [Styling and theming](#styling-and-theming)
  - [The cascade contract: `@layer ember-remodal`](#the-cascade-contract-layer-ember-remodal)
  - [Styling hooks](#styling-hooks)
  - [Theming with custom properties](#theming-with-custom-properties)
  - [Per-modal themes with `@modifier`](#per-modal-themes-with-modifier)
  - [Custom animations](#custom-animations)
- [Testing](#testing)
- [Accessibility](#accessibility)
- [Development warnings](#development-warnings)
- [Contributing](#contributing)
- [License](#license)

## Compatibility

| ember-remodal | Ember                                                                                          |
| ------------- | ---------------------------------------------------------------------------------------------- |
| 3.x           | Ember >= 5.8 with v2 addon support. Classic builds require `ember-auto-import` 2 and webpack 5 |
| 2.x           | Classic jQuery addon. The 2.19.0 release was tested on hosts from Ember 2.3.2 through 3.28.12  |

The 5.8 floor is exercised in CI: the `@embroider/try` matrix runs 5.8, 5.12,
6.4, 6.12, `latest`, `beta` and `alpha`, plus a `glimmer-component-1.1.2`
scenario pinning the declared `@glimmer/component` floor against Ember 5.8, and
a floating-dependency job.

## Browser support

| Engine       | Minimum              |
| ------------ | -------------------- |
| Chrome, Edge | 99                   |
| Firefox      | 98                   |
| Safari       | 15.4 (macOS and iOS) |

These minimums cover both the native dialog and its theme. The addon ships no
polyfills. A browser with dialog support but no CSS cascade layers can open
the dialog without the theme.

The floor is set by three hard requirements, and different ones bind on
different engines:

- **`HTMLDialogElement.prototype.showModal()`** — the top layer, focus
  containment and the native `cancel`/`close` events. Firefox 98, Safari 15.4.
- **`@layer`** — the whole stylesheet ships inside `@layer ember-remodal`, and
  an engine that does not recognise the at-rule discards it together with its
  block, so it gets no theme at all rather than an unlayered one. Chrome 99,
  Firefox 97, Safari 15.4. This is what makes Chrome 99 rather than Chrome 37
  the Chromium floor.
- **`Element.getAnimations({ subtree: true })` and the `CSSAnimation`
  interface** — how `open()` and `close()` know when the animation has
  finished. Chrome 84, Firefox 75, Safari 13.1, so below the floor set by the
  other two on every engine. (The animation filter uses a bare
  `instanceof CSSAnimation`, which would be a `ReferenceError` rather than a
  `false` if the global were absent. It is present everywhere `showModal()` and
  `@layer` are.)

Two smaller notes. `:focus-visible` (Chrome 86, Firefox 85, Safari 15.4) draws
the focus rings; without it the addon's focus indication would be gone, since
upstream's `outline: none` was removed rather than replaced conditionally.
`::backdrop` inheritance is newer still — see the caveat under
[Theming](#theming-with-custom-properties) — but it degrades to the built-in
overlay colour rather than to nothing.

The suite runs in headless Chrome only; Firefox and Safari are supported by
API-availability reasoning and manual checks, not by CI.

## Installation

3.0 is in beta and published under the `beta` dist-tag, so `ember-remodal@latest`
still resolves to the 2.x line:

```sh
pnpm add ember-remodal@beta
```

(`npm install ember-remodal@beta` / `yarn add ember-remodal@beta` work the same
way. `ember install ember-remodal` installs the 2.x line.)

**Upgrading from 2.x?** Install `ember-remodal@2.19`, fix what its warnings
report, then run the readiness audit and move to 3.0 — see
[The two-step upgrade path](https://github.com/sethbrasile/ember-remodal/blob/master/MIGRATION.md#the-two-step-upgrade-path).

The theme is imported by the component, so there is nothing to add to your
build. If you want to control when it loads, import it yourself:

```js
import 'ember-remodal/styles/ember-remodal.css';
```

### TypeScript and Glint

The package ships its own declarations and Glint signatures. `EmberRemodal`,
`ErButton`, `RemodalService`, `EmberRemodalOptions`, `EmberRemodalArgs`,
`EmberRemodalSignature`, `EmberRemodalYield`, `ErButtonSignature`,
`RemodalHandle`, `ModalState` and `CloseReason` are all exported from the package root.

In a **strict-mode** (`.gjs` / `.gts`) app, importing the component is all Glint
needs. In a **loose-mode (classic) template**, where `{{ember-remodal}}`
resolves by name, add the addon's template registry to your own so Glint knows
what those names are:

```ts
// types/glint.d.ts
import '@glint/environment-ember-loose';
import type EmberRemodalRegistry from 'ember-remodal/template-registry';

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry extends EmberRemodalRegistry {}
}
```

That registers `EmberRemodal` / `ember-remodal` and
`EmberRemodal::ErButton` / `ember-remodal/er-button`. Without it a Glint-enabled
classic app type-errors on every `{{ember-remodal}}` invocation.
`ember-remodal/template-registry` is a **types-only** entry point — it emits no
JavaScript, so import it with `import type`, never as a runtime module.

The component and service also support deep imports from
`ember-remodal/components/ember-remodal`,
`ember-remodal/components/ember-remodal/er-button` and
`ember-remodal/services/remodal`. For test helpers, use
`ember-remodal/test-support`.

## Usage

### Inline

The component can render everything for you, including the trigger:

```gjs
import EmberRemodal from 'ember-remodal';

<template>
  <EmberRemodal
    @openButton="Open modal"
    @title="Hello"
    @text="Some text content."
    @confirmButton="Sounds good"
    @cancelButton="No thanks"
    @onConfirm={{this.save}}
  />
</template>
```

In loose-mode (classic) templates the component resolves as `<EmberRemodal />` /
`{{ember-remodal}}` with no import.

### Block form with yielded buttons

The block receives a hash (conventionally `m`) of button components and actions,
so you bring your own markup:

```gjs
import EmberRemodal from 'ember-remodal';

<template>
  <EmberRemodal @title="Custom content" as |m|>
    <m.open>
      <button type="button">Open</button>
    </m.open>

    <p>Anything you like: forms, images, other components…</p>

    <m.cancel><button type="button" class="remodal-cancel">Cancel</button></m.cancel>
    <m.confirm><button type="button" class="remodal-confirm">Confirm</button></m.confirm>
  </EmberRemodal>
</template>
```

- `m.open` — a trigger component. Even though it is declared inside the block, it
  renders _outside_ the `<dialog>` — it is portaled to a target span that is a
  sibling of the `<dialog>` inside the component's own root element — so it is
  always visible and clickable, and it lands where you invoked the component
  rather than at the application root.
- `m.confirm` / `m.cancel` — close the modal with reason `'confirmation'` /
  `'cancellation'` and fire `@onConfirm` / `@onCancel`.
- `m.isOpen` — `true` while the modal is opening, open, or closing. Use it to
  defer expensive content: `{{#if m.isOpen}}…{{/if}}`. It stays `true` through
  the closing animation so lazy content does not vanish mid-transition.
- `m.openAction`, `m.closeAction`, `m.confirmAction`, `m.cancelAction` — plain
  zero-argument functions, for the `{{on}}` modifier on your own elements.

`m.open`, `m.confirm` and `m.cancel` render a click-delegating `<span>`, so
**their blocks must contain your own focusable control.**
`<m.open>Open modal</m.open>` works with a mouse but is unreachable by keyboard;
use `<m.open><button type="button">Open modal</button></m.open>`. The addon warns
in development if it finds nothing focusable in the block.

### As a service

Render one modal with `@forService={{true}}` (typically in your application
template), then drive it from anywhere:

```gjs
import EmberRemodal from 'ember-remodal';

<template>
  <EmberRemodal @forService={{true}} @name="wat" />
</template>
```

```js
import Component from '@glimmer/component';
import { service } from '@ember/service';

export default class extends Component {
  @service remodal;

  openModal = () => {
    // Rejects if no modal named "wat" is currently rendered, so handle it
    // rather than leaving the promise floating.
    this.remodal.open('wat', { title: 'Hello' }).catch(console.error);
  };
}
```

Give each service-driven modal its own `@name`. Two modals registered under one
name is last-writer-wins — the most recently rendered one answers `open()` and
`close()` — and the addon warns about it in development. Registrations are
stacked rather than overwritten, so destroying the winner uncovers the modal it
was shadowing instead of leaving the name unreachable.

## Promises and state

`open(name, options?)` and `close(name)` return native promises. Each resolves
with a handle to that particular rendered modal. Use the handle to open, close,
confirm or cancel the same modal, even if another modal registers under its name.

```ts
import type { RemodalHandle } from 'ember-remodal';

const editor: RemodalHandle = await this.remodal.open('editor');
await editor.close();
```

You can also chain calls: `await this.remodal.open('editor').then(modal => modal.close())`.
Calling `confirm()` or `cancel()` runs the corresponding callback and honors
`closeOnConfirm` or `closeOnCancel`. If the callback throws synchronously,
the direct call rejects. A rejected promise returned by an asynchronous
callback goes to the addon's existing error reporter.

Both **reject** when no modal is currently rendered under that name, in every
build. `open()` also rejects if the modal's `<dialog>` never renders or the
browser refuses `showModal()`.

Options passed to `open()` override the rendered arguments and `@options`, and
merge into — rather than replace — the options set by a previous `open()` call,
so they persist until replaced.

The one exception is the naming group — `title`, `ariaLabel` and
`ariaLabelledBy`. Supplying any of them to `open()` clears the overrides for
the other two. Without that, `open('x', { ariaLabel: 'Session expired' })`
followed by `open('x', { title: 'Delete record?' })` would leave the dialog
displaying one thing and announcing another.

Read the handle’s tracked, read-only `state` to see where the transition ended.
A vetoed open, for example, can resolve while the modal is still closed.
The four states are
`'closed' | 'opening' | 'opened' | 'closing'`. It is the replacement for 2.x's
`modal.getState()`, and `m.isOpen` is the same information yielded into the
template (`true` for anything other than `'closed'`).

## Options

All options can be passed as individual arguments (`@title="Hi"`) or grouped in
an `@options` hash. The `@options` hash wins over individual arguments (matching
2.x's `setProperties`-based precedence); options passed to `service.open()` win
over both. That includes the callbacks, so
`@options={{hash onConfirm=this.save}}` and `service.open('x', { onClose })` both
work.

### Content

| Option             | Default         | Description                                                                                                                                                                        |
| ------------------ | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`            | —               | Renders an `<h2>`, and names the dialog via `aria-labelledby`                                                                                                                      |
| `text`             | —               | Renders a `<p>`                                                                                                                                                                    |
| `ariaLabel`        | —               | Accessible name for a modal with no visible `@title`. Wins over `@title` when both are given                                                                                       |
| `ariaLabelledBy`   | —               | Id (or space-separated ids) of your own markup that names the dialog — a heading in the block, typically. Wins over both `@ariaLabel` and `@title`, matching the accname algorithm |
| `closeButtonLabel` | `'Close Modal'` | `aria-label` and `title` for the built-in close button. An option so it can be translated                                                                                          |

If none of the IDs in `@ariaLabelledBy` exists, the dialog uses `@ariaLabel`
or the text of `@title` as its fallback name. A referenced heading takes
precedence as soon as it renders.

A blank string (`@title=" "`)
counts as absent — the accname algorithm trims it to nothing, so pretending
otherwise would produce a dialog the guard reports as named and a screen reader
announces as "dialog". The same rule holds for every argument in this table:
`@text=" "` renders no paragraph, and `@closeButtonLabel=" "` falls back to
`'Close Modal'` rather than leaving the close button unnamed.

```hbs
{{! Name the dialog from your own heading instead of duplicating its text }}
<EmberRemodal @openButton="Edit" @ariaLabelledBy="edit-heading">
  <h2 id="edit-heading">Edit your profile</h2>
</EmberRemodal>
```

### Triggers and buttons

| Option          | Default | Description                                                             |
| --------------- | ------- | ----------------------------------------------------------------------- |
| `openButton`    | —       | Label; renders a `<button>` trigger                                     |
| `openLink`      | —       | Label; renders an `<a>` trigger                                         |
| `linkButton`    | —       | Legacy alias for an `<a>` trigger (takes precedence over the other two) |
| `confirmButton` | —       | Label; renders a confirm button (`remodal-confirm`)                     |
| `cancelButton`  | —       | Label; renders a cancel button (`remodal-cancel`)                       |

A blank or whitespace-only label counts as absent for **every** option in this
table. No control is rendered: a trigger with no perceivable label is announced
as bare "button" / "link" (WCAG 4.1.2), and a blank `confirmButton` /
`cancelButton` is not counted by the keyboard-exit gate below either, because a
control with no perceivable label is not a way out. `linkButton` / `openLink` /
`openButton` are tried in that order, so a blank one falls through to the next
rather than winning the chain.

### Identity

| Option       | Default           | Description                                                             |
| ------------ | ----------------- | ----------------------------------------------------------------------- |
| `name`       | `'ember-remodal'` | Registry key for service usage; also added as a class on the modal card |
| `forService` | `false`           | Registers this modal with the `remodal` service under `name`            |
| `dataTestId` | —                 | Sets `data-test-id` on the outer component element                      |

### Class hooks

| Option                 | Default | Description                                                                                   |
| ---------------------- | ------- | --------------------------------------------------------------------------------------------- |
| `modifier`             | `''`    | Extra class on both the `<dialog>` and the card — remodal's theming hook                      |
| `modalClasses`         | —       | Extra classes for the modal card                                                              |
| `buttonClasses`        | —       | Extra classes for the open trigger and the confirm and cancel buttons; not the ✕ close button |
| `outerButtonClasses`   | —       | Extra classes for trigger (outside) buttons and links                                         |
| `innerButtonClasses`   | —       | Extra classes for confirm/cancel (inside) buttons                                             |
| `openButtonClasses`    | —       | Extra classes for the `openButton`                                                            |
| `openLinkClasses`      | —       | Extra classes for the `openLink`                                                              |
| `confirmButtonClasses` | —       | Extra classes for the confirm button                                                          |
| `cancelButtonClasses`  | —       | Extra classes for the cancel button                                                           |
| `legacyClassNames`     | `false` | Re-emits the bare 2.x single-word class tokens — see [Styling hooks](#styling-hooks)          |

### Behavior

| Option                  | Default                      | Description                                                                                                                                           |
| ----------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `closeOnEscape`         | `true`                       | Close when Escape is pressed. `false` is honored only while the modal renders some other control that closes it — see [Accessibility](#accessibility) |
| `hasCustomKeyboardExit` | `false`                      | Declares that your block content provides a keyboard-operable way out, so `@closeOnEscape={{false}}` is honored. Only consulted alongside it          |
| `closeOnOutsideClick`   | `true`                       | Close when the backdrop (outside the card) is clicked. Requires the press _and_ the release to land there                                             |
| `closeOnConfirm`        | `true`                       | Close when confirm fires (`false` keeps it open, `@onConfirm` still fires)                                                                            |
| `closeOnCancel`         | `true`                       | Close when cancel fires                                                                                                                               |
| `disableForeground`     | `false`                      | Removes the card styling so content floats on the backdrop (lightbox style). Pass `@ariaLabel` with it                                                |
| `disableNativeClose`    | value of `disableForeground` | Hides the built-in × close button                                                                                                                     |
| `disableAnimation`      | `false`                      | Skips the open/close animations                                                                                                                       |

## Callbacks

Function arguments (2.x also accepted string action names):

| Argument        | Called                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------- |
| `@onBeforeOpen` | Before opening; return `false` to veto the open                                          |
| `@onOpen`       | After the opening animation completes                                                    |
| `@onClose`      | After closing; receives `'confirmation'`, `'cancellation'`, or `undefined` as the reason |
| `@onConfirm`    | When the confirm button (or `m.confirm` / `m.confirmAction`) fires                       |
| `@onCancel`     | When the cancel button (or `m.cancel` / `m.cancelAction`) fires                          |

`@onClose` also fires when a modal is destroyed while open — a route transition,
an `{{#if}}` flipping — so cleanup keyed on it runs in that case too.

## Styling and theming

The theme retains these classic Remodal class names: `remodal`, `remodal-wrapper`,
`remodal-close`, `remodal-confirm`, `remodal-cancel`, `remodal-is-locked`,
`remodal-bg`, `remodal-is-initialized`, and the state classes
`remodal-is-opening` / `-opened` / `-closing` / `-closed`.

**The state classes and `remodal-bg` are not related, though.** The
`remodal-is-*` classes go on the `<dialog>` and on the modal card, and never on
`.remodal-bg` — so upstream Remodal's documented background hook,
`.remodal-bg.remodal-is-opened`, matches nothing here. The port re-expresses it
as `html.remodal-is-locked .remodal-bg`; see
[the migration note](https://github.com/sethbrasile/ember-remodal/blob/master/MIGRATION.md#the-rest-of-the-theme) if you have 2.x CSS
keyed on the upstream form. `remodal-is-locked` is on `<html>` for as long as
any modal is open, so it also covers the closing animation, where upstream's
`remodal-is-opened` had already been swapped for `remodal-is-closing`.

The default theme (ported from Remodal v1.1.1, MIT) ships with the addon and is
applied automatically. It is not a pixel-for-pixel copy: it deviates from
upstream in eleven places, all for accessibility, layout correctness or cascade
safety, and each one is revertible from your own stylesheet. The canonical,
machine-checked list is the deviation registry in
[CHANGELOG.md](https://github.com/sethbrasile/ember-remodal/blob/master/CHANGELOG.md#deliberate-deviations-from-upstream-remodal) — the
header comment of `src/styles/ember-remodal.css` summarises it, and
`pnpm verify:css-deviations` fails if any registry entry has no test that would
notice its loss.

Apply `remodal-bg` to the page content you want blurred while a modal is open.
The dialog stays in the component’s DOM subtree, but `showModal()` paints it
in the browser’s top layer, outside an ancestor’s blur. The filter on
`.remodal-bg` does change the containing block of ordinary fixed-position
descendants. Put fixed headers or chat widgets outside the blurred container
if they should stay anchored to the viewport.

### The cascade contract: `@layer ember-remodal`

The whole stylesheet ships inside `@layer ember-remodal`. Normal unlayered author declarations
beat normal layered author declarations **regardless of specificity or source order**, so any
declaration of yours wins over the addon's without a specificity fight — which
matters because the theme ships as a side-effect import whose bundle position
the addon cannot control. `.remodal { padding: 0 }` in your own stylesheet
simply wins, wherever it lands in the bundle. That covers geometry, layout and
typography, not only the colours the custom properties expose.

Two consequences worth knowing:

- **`!important` precedence is inverted inside a layer.** A layered
  `!important` beats an unlayered one, so the stylesheet's two deliberate
  `!important` declarations (the close glyph's `font-family`, and
  `visibility: visible` on the `@disableForeground` card) are not overridable
  by a plain `!important` of yours. To override either, declare your layer before
  `ember-remodal` in the initial layer order and mark the override important.
  The [migration guide](https://github.com/sethbrasile/ember-remodal/blob/master/MIGRATION.md#breaking-the-stylesheet-ships-inside-layer-ember-remodal) shows the CSS.
- **An engine with no `@layer` support gets no theme at all** — not an
  unlayered fallback. An unrecognised at-rule is discarded together with its
  block, so every rule in the sheet goes with it, and no unlayered copy is
  shipped. That makes `@layer` part of the addon's browser floor rather than a
  progressive enhancement; see [Browser support](#browser-support) for why the
  floor is set by `showModal()` anyway on every engine but one.

### Styling hooks

For a yielded button, place your class on the focusable control inside the
block. The delegating span’s `.er-button` class is internal.

Every part of the modal is addressable. **Changed in 3.0:** the bare
single-word tokens 1.x/2.x emitted beside the namespaced ones (`window`,
`close`, `button`, `title`, `text`, `content`, `open`, `link`, `native`,
`inner`, `outer`, `confirm`, `cancel`, `paragraph`, `yielded`, `invisible`) are
retired, because CSS frameworks own those names — Bootstrap's `.close` and
`.invisible`, Bulma/Foundation's `.button` — and a bare token is a collision
the addon cannot reliably win. Each has an `ember-remodal-`-prefixed
replacement, matching the `ember-remodal-invisible` hook:

| Part                                  | Selector                                                     |
| ------------------------------------- | ------------------------------------------------------------ |
| Modal card (the "window")             | `.ember-remodal.ember-remodal-window`                        |
| A named modal's card                  | `.ember-remodal.<name>.ember-remodal-window`                 |
| Open button                           | `.ember-remodal.ember-remodal-open.ember-remodal-button`     |
| Open link / link button               | `.ember-remodal.ember-remodal-link.ember-remodal-text`       |
| Confirm button                        | `.ember-remodal.ember-remodal-confirm.ember-remodal-button`  |
| Cancel button                         | `.ember-remodal.ember-remodal-cancel.ember-remodal-button`   |
| Built-in close button                 | `.ember-remodal.ember-remodal-native.ember-remodal-close`    |
| Title                                 | `.ember-remodal.ember-remodal-title.ember-remodal-text`      |
| Text                                  | `.ember-remodal.ember-remodal-paragraph.ember-remodal-text`  |
| Content yielded in block form         | `.ember-remodal.ember-remodal-yielded.ember-remodal-content` |
| Open / confirm / cancel buttons       | `.ember-remodal.ember-remodal-button`                        |
| Confirm and cancel buttons            | `.ember-remodal.ember-remodal-inner.ember-remodal-button`    |
| Open button (trigger)                 | `.ember-remodal.ember-remodal-outer.ember-remodal-button`    |
| Frameless card (`@disableForeground`) | `.ember-remodal-invisible.remodal`                           |
| Overlay (2.x: `.remodal-overlay`)     | `dialog.remodal-wrapper::backdrop`                           |

These `remodal-*` hooks are retained: `.remodal`, `.remodal-wrapper`,
`.remodal-close`, `.remodal-confirm`, `.remodal-cancel`, `.remodal-bg`,
`.remodal-is-locked`, `.remodal-is-initialized` and the `remodal-is-*` state
classes.

Three notes on the table. The overlay is now the dialog's `::backdrop`
pseudo-element, so there is no `.remodal-overlay` element to select.
`.ember-remodal.ember-remodal-outer.ember-remodal-button` matches the
`@openButton` only — the `@openLink` and `@linkButton` forms render as
`.ember-remodal.ember-remodal-outer.ember-remodal-link.ember-remodal-text`. And
`ember-remodal-button` is **not** on the built-in close button, which carries
`ember-remodal-native ember-remodal-close` instead (as it did in 2.x, where the
bare `button` token was likewise absent from it) — reach it with
`.ember-remodal.ember-remodal-native.ember-remodal-close`, or with
`.remodal-close`.

If you have 2.x CSS keyed on the bare tokens and cannot update it right now,
`@legacyClassNames={{true}}` (or `legacyClassNames: true` in `@options` /
`service.open()`) re-emits every one of them alongside the namespaced hooks.
It is opt-in per modal, and it re-opens the collisions it exists to work
around, so treat it as a migration bridge rather than a setting. See
[MIGRATION.md](https://github.com/sethbrasile/ember-remodal/blob/master/MIGRATION.md#theme-changes).

### Theming with custom properties

The theme declares its palette as CSS custom properties on `:where(html)` in
the `ember-remodal` layer. Set them on `:root` in your unlayered app CSS for
site-wide defaults, or on the card to style its contents. To target a single
backdrop, use `@modifier` to put a class on the dialog itself.

| Property                                      | Default                 |
| --------------------------------------------- | ----------------------- |
| `--ember-remodal-background`                  | `#fff`                  |
| `--ember-remodal-color`                       | `#2b2e38`               |
| `--ember-remodal-color-scheme`                | `light`                 |
| `--ember-remodal-overlay`                     | `rgba(43, 46, 56, 0.9)` |
| `--ember-remodal-close-color`                 | `#767981`               |
| `--ember-remodal-close-color-hover`           | `#2b2e38`               |
| `--ember-remodal-button-color`                | `#fff`                  |
| `--ember-remodal-confirm-background`          | `#2e7d32`               |
| `--ember-remodal-confirm-background-hover`    | `#1b5e20`               |
| `--ember-remodal-cancel-background`           | `#c62828`               |
| `--ember-remodal-cancel-background-hover`     | `#b71c1c`               |
| `--ember-remodal-focus-ring`                  | `#2b2e38`               |
| `--ember-remodal-focus-ring-inverse`          | `#fff`                  |
| `--ember-remodal-frameless-color`             | `#fff`                  |
| `--ember-remodal-frameless-close-color`       | `#fff`                  |
| `--ember-remodal-frameless-close-color-hover` | `#fff`                  |

**`--ember-remodal-overlay` is the one property with a caveat.** It is consumed
inside `dialog.remodal-wrapper::backdrop`, and a `::backdrop` inherits from its
originating element starting in Chrome/Edge 122, Firefox 120 and Safari 17.4.
See [browser compatibility data for backdrop inheritance](https://github.com/mdn/browser-compat-data/blob/main/css/selectors/backdrop.json). Every `var()` in the sheet therefore carries its default as
an inline fallback, so an engine that does not inherit into `::backdrop` still
paints the built-in overlay colour; what it will not pick up is _your_ override.
If you must be certain of the overlay colour everywhere, set the background on the
dialog’s `::backdrop` directly — that is what `demo-app/styles/demo-midnight.css` does for `demo-midnight`:

```css
dialog.remodal-wrapper.my-theme::backdrop {
  background: rgba(10, 12, 20, 0.85);
}
```

The three `frameless` properties are the `@disableForeground` card, whose text
and close glyph sit directly on `--ember-remodal-overlay` rather than on a card
background. Lighten the overlay and you must set these too, or you get white on
light.

`--ember-remodal-color-scheme` sets `color-scheme` on the card, so form controls,
selects and scrollbars inside a dark modal render dark. **It is not a dark
mode**: `color-scheme` changes how the browser paints native widgets and
scrollbars and swaps no author colour, so the card's own background and text
stay exactly what the two properties above say they are. The addon ships no
`prefers-color-scheme` block at all — the default palette is light until you
say otherwise. Opting in is one media query:

```css
@media (prefers-color-scheme: dark) {
  :root {
    --ember-remodal-background: #1b1f2a;
    --ember-remodal-color: #e8eaf2;
    --ember-remodal-color-scheme: dark;
    --ember-remodal-close-color: #8b91a5;
    --ember-remodal-close-color-hover: #e8eaf2;
    --ember-remodal-focus-ring: #e8eaf2;
    --ember-remodal-focus-ring-inverse: #10131a;

    /* Re-pair confirm and cancel. The defaults are dark fills chosen against a
       WHITE card: on #1b1f2a, #2e7d32 measures 3.21:1 and #c62828 only 2.93:1,
       so only the cancel fill falls below 3:1 against this card. The light
       fills below give both buttons more contrast against the dark card. */
    --ember-remodal-button-color: #10131a;
    --ember-remodal-confirm-background: #66bb6a; /* 6.96:1 vs card, 7.86:1 label */
    --ember-remodal-confirm-background-hover: #81c784;
    --ember-remodal-cancel-background: #ef5350; /* 4.72:1 vs card, 5.33:1 label */
    --ember-remodal-cancel-background-hover: #ef9a9a;
  }
}
```

**Re-pair the buttons whenever you change `--ember-remodal-background`.** The
confirm/cancel defaults are picked for contrast against their own white label
text on a white card; nothing in the addon re-derives them from the card colour,
so a dark card leaves the fills too close to the surface behind them.

The card and the three buttons draw their focus ring as a pair — a
`--ember-remodal-focus-ring` outline plus a `--ember-remodal-focus-ring-inverse`
halo — so one of them clears 3:1 against the surface whichever way you theme it.
The `<dialog>` itself (focused by `showModal()` when there is no other focusable
control, e.g. under `@disableForeground`) draws an inset ring in the inverse
colour alone, against the backdrop. Set both properties when you change the
card's background.

Drop the `@media` wrapper from that block to apply the dark theme
unconditionally instead.

To restore upstream Remodal's original confirm/cancel colours (which fail WCAG
1.4.3 AA against their white labels — that is why they were changed):

```css
:root {
  --ember-remodal-confirm-background: #81c784;
  --ember-remodal-confirm-background-hover: #66bb6a;
  --ember-remodal-cancel-background: #e57373;
  --ember-remodal-cancel-background-hover: #ef5350;
}
```

### Per-modal themes with `@modifier`

`@modifier="my-theme"` puts the class on both the `<dialog>` and the card, so you
can scope a theme to one modal. Setting the custom properties on the card cascades
them to everything inside it:

```hbs
<EmberRemodal @modifier="midnight" @openButton="Open" @title="Midnight" />
```

```css
.remodal.midnight {
  --ember-remodal-background: #1b1f2a;
  --ember-remodal-color: #e8eaf2;
  --ember-remodal-color-scheme: dark;
  --ember-remodal-focus-ring: #e8eaf2;
  --ember-remodal-focus-ring-inverse: #10131a;

  /* See the note above: the confirm/cancel defaults are chosen against a white
     card and need re-pairing on a dark one. */
  --ember-remodal-button-color: #10131a;
  --ember-remodal-confirm-background: #66bb6a;
  --ember-remodal-confirm-background-hover: #81c784;
  --ember-remodal-cancel-background: #ef5350;
  --ember-remodal-cancel-background-hover: #ef9a9a;

  border-radius: 12px;
}

/* ::backdrop does not inherit from the card, so scope it to the dialog. */
dialog.remodal-wrapper.midnight::backdrop {
  background: rgba(10, 12, 20, 0.85);
}
```

That is exactly how the demo app's `demo-midnight` theme is written — see
`demo-app/styles/demo-midnight.css` for the full worked example.

Finer-grained hooks are available as options: `modalClasses`, `buttonClasses`,
`outerButtonClasses`, `innerButtonClasses`, and the per-button variants (see
[Class hooks](#class-hooks)).

### Custom animations

Custom open/close animations are recognized and awaited by `open()` / `close()`
only if their CSS `@keyframes` name starts with `remodal-` (matching the built-in
`remodal-opening-keyframes` and friends) and they target the `<dialog>`, its
`::backdrop`, or the `.remodal` card. This is deliberate: animations on other
elements inside your yielded content — a spinner, say — are ignored, so an
infinite animation cannot hang `open()` / `close()` forever.

All built-in animations and transitions are suppressed under
`prefers-reduced-motion: reduce`.

**One caveat if your modal content uses `position: fixed`.** The built-in card
animation is a `transform: scale()`, and a non-`none` transform makes the card
a containing block for its fixed descendants. So for the 300 ms an open or
close animation runs, `position: fixed` content inside the modal positions
against the card rather than the viewport, then snaps back when the animation
finishes. This is the transient form of the permanent
`transform: translate3d(0, 0, 0)` that upstream Remodal applied to the card and
this port removed. `@disableAnimation={{true}}`, `prefers-reduced-motion:
reduce`, or a custom animation that does not use `transform` all remove the
window entirely.

## Testing

Animations are wrapped in `@ember/test-waiters`, so `await click(…)` and
`await settled()` already wait for them — no configuration required.

Beyond that, the addon ships a test-support entry point:

```js
import { setupRemodal } from 'ember-remodal/test-support';

module('Integration | checkout', function (hooks) {
  setupRenderingTest(hooks);
  setupRemodal(hooks, { disableAnimation: true });
});
```

**Add `setupRemodal(hooks)` even if you do not want `disableAnimation`.** The
document scroll lock is module-level state — a class on `<html>` and an inline
style on `<body>`, both outside `#ember-testing` and `#qunit-fixture`. Neither
QUnit's fixture reset nor `setupRenderingTest`'s teardown can clean it up, so a
test that ends with a transition still in flight leaks a locked document into
every test that follows. `setupRemodal` force-resets it before and after each
test, and fails the test that leaked rather than letting the failure cascade.

| Export                              | Purpose                                                                                                                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `setupRemodal(hooks, options?)`     | Installs the reset/leak-detection hooks. `options.disableAnimation` turns animations off for the module                                     |
| `resetRemodalScrollLock()`          | Force-releases the scroll lock. Only needed if you manage QUnit hooks yourself                                                              |
| `setRemodalAnimationDisabled(flag)` | Turns animations off (or back on) process-wide. Prefer the `setupRemodal` option, which also unwinds it                                     |
| `remodalDialog(scope?)`             | The one modal `<dialog>` in scope. Throws when the scope holds none, when it holds more than one, or when a string scope matches no element |
| `remodalDialogs(scope?)`            | Every modal `<dialog>` in scope, in document order — the helper to reach for with stacked modals                                            |

The exported types are `RemodalTestHooks`, `RemodalTestAssert` and
`SetupRemodalOptions`. The module deliberately imports neither `qunit` nor
`@ember/test-helpers` — the hook and assert types are structural, and QUnit's own
`NestedHooks` and `Assert` satisfy them — so it pulls no undeclared package into
your resolution.

With more than one modal on screen, scope the lookup rather than taking the
first match:

```js
const dialog = remodalDialog('[data-test-id="confirm-delete"]');
```

Any selector or element works as a scope; `@dataTestId="confirm-delete"` on the
component is the tidiest way to create one. A scope that _is_ a modal `<dialog>`
names that dialog rather than the modals nested inside its content, which is
what makes a modal-inside-a-modal addressable.

### The classic-resolver fallback

The 2.x `config/environment` flag still works, but **only in apps using the
classic `ember-resolver`**:

```js
// config/environment.js — classic-resolver apps only
if (environment === 'test') {
  ENV['ember-remodal'] = { disableAnimationWhileTesting: true };
}
```

A strict-resolver app registers no `config:environment` module at all, so the
addon cannot read it and the flag is silently inert. `setupRemodal(hooks, {
disableAnimation: true })` works in both kinds of app and is the supported path.

## Accessibility

- The modal is a native `<dialog>` opened with `showModal()`: it renders in the
  browser's top layer, contains focus while open, and handles Escape natively
  (intercepted so the closing animation still plays).
- Content outside the open dialog is inert to assistive technology, courtesy of
  the platform — no `aria-hidden` bookkeeping.
- **Focus restoration** is the platform's: `showModal()` snapshots the focused
  element and the browser restores it when the dialog closes. Two caveats worth
  knowing. It lands when the closing animation finishes — roughly 300ms after
  `close()` is called, not immediately. And it restores whatever was focused at
  open time, which is not reliably the trigger: Safari does not focus a
  `<button>` on click, so the snapshot is frequently `<body>`. If focus placement
  matters to your flow, set it yourself in `@onClose`.
- **The dialog needs an accessible name.** `showModal()` supplies
  `role="dialog"` and implicit `aria-modal` but no name. `@title` provides one
  (the `<h2>` gets a generated id and the dialog an `aria-labelledby`); when
  there is no visible title — a `@disableForeground` overlay — pass
  `@ariaLabel`; when the name is already on screen as your own markup, pass
  `@ariaLabelledBy` with its id rather than duplicating the text. Opening with
  no name that actually resolves warns in development — including an
  `@ariaLabelledBy` whose idref points at nothing, which is an attribute that is
  present and names nothing at all.
- **The built-in close button** is a real `<button>` carrying both `aria-label`
  and `title`, defaulting to `'Close Modal'` and settable with
  `@closeButtonLabel`. The `title` alone was not enough: the visible × comes
  from `.remodal-close::before`, and pseudo-element content participates in
  name-from-contents, which outranks `title` — so the button announced as
  "times, button". The CSS now also uses the alt-text form
  `content: "\00d7" / ""` to keep the glyph out of the name computation
  entirely.
- **The yielded `m.open` / `m.confirm` / `m.cancel` blocks must contain a
  focusable control** — they render a click-delegating `<span>`. See
  [Block form](#block-form-with-yielded-buttons).
- **`@closeOnEscape={{false}}` is conditional.** It is honored only while the
  modal has some other way out, and the addon works that out by **enumerating
  the exits it renders** rather than by looking for something focusable in the
  DOM. The exits are: the built-in close button; a `@cancelButton` with
  `@closeOnCancel`; a `@confirmButton` with `@closeOnConfirm`; and
  `@hasCustomKeyboardExit={{true}}`, which is how you declare that your own
  block content provides the way out. With none of those, Escape closes the
  modal anyway, because `showModal()` makes focus containment real and the
  alternative is an inescapable keyboard trap (WCAG 2.1.2, Level A). A
  development warning explains it at open time. This is not dev-only behavior:
  development and production must not disagree about whether a modal can be
  escaped.

  Two things deliberately do **not** count. A backdrop click is not a keyboard
  exit (and `@closeOnOutsideClick` defaults to `true`, so counting it would
  suppress Escape almost everywhere). And "the block contains something
  focusable" is not an exit either: an `<input type="hidden">`, a
  `<button disabled>` and a cancel button under `@closeOnCancel={{false}}` are
  all focusable-ish and none of them lets anyone leave. Declaring your exit is
  one argument, and the fail-safe direction is the default:

  ```hbs
  <EmberRemodal
    @closeOnEscape={{false}}
    @disableNativeClose={{true}}
    @hasCustomKeyboardExit={{true}}
    @ariaLabel="Terms of service"
    as |m|
  >
    <button type="button" {{on "click" m.closeAction}}>I agree</button>
  </EmberRemodal>
  ```

- **Escape can force-close a modal regardless of `@closeOnEscape={{false}}`.**
  The addon calls `preventDefault()` on the dialog's `cancel` event, but in
  browsers implementing the HTML close-watcher algorithm that event is
  dispatched _non-cancelable_ when the window has no history-action activation.
  For a modal the user opened by clicking, that means a quick second Escape can
  force-close it; for a modal opened programmatically with no preceding user
  gesture, the _first_ Escape can. This is a platform behavior, not addon
  behavior, and the modal's state stays consistent either way — `@onClose`
  still fires.
- The default confirm and cancel colours meet WCAG 1.4.3 AA against their white
  labels (5.13:1 and 5.62:1); upstream Remodal's did not.
- Focus is drawn with `:focus-visible` rings on the dialog, the card and all
  three buttons. Upstream set `outline: none` on all of them.
- A `forced-colors: active` block keeps confirm and cancel distinguishable in
  Windows High Contrast, where their backgrounds are overridden, by giving cancel
  a dashed border.
- All open/close animations and colour transitions are suppressed under
  `prefers-reduced-motion: reduce`.

## Development warnings

These are `@ember/debug` warnings, stripped from production builds. Each can be
filtered by id with `registerWarnHandler`.

| Id                                                  | Fires when                                                                                                                             |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `ember-remodal.modal-without-accessible-name`       | A modal is opened with no resolvable name — no `@title`, no `@ariaLabel`, and no `@ariaLabelledBy` that points at an element with text |
| `ember-remodal.no-keyboard-exit`                    | A modal is opened with `@closeOnEscape={{false}}` and renders no control that closes it                                                |
| `ember-remodal.er-button-without-focusable-content` | An `<m.open>` / `<m.confirm>` / `<m.cancel>` block contains no focusable control                                                       |
| `ember-remodal.duplicate-service-name`              | Two `@forService` modals register under the same `@name` (the newest wins until it is destroyed)                                       |
| `ember-remodal.close-called-on-uninitialized-modal` | `close()` is called on a modal that has never been opened. Harmless; the promise resolves                                              |

## Demo

The interactive demo and documentation site linked at the top of this file is
`demo-app/`. `pnpm start` runs it locally; `pnpm build:demo` builds it to
`dist-demo/`. It deploys to GitHub Pages from `master` via
[`.github/workflows/deploy-demo.yml`](https://github.com/sethbrasile/ember-remodal/blob/master/.github/workflows/deploy-demo.yml).

## Contributing

See the [Contributing](https://github.com/sethbrasile/ember-remodal/blob/master/CONTRIBUTING.md) guide for details.

- `pnpm install` — install dependencies
- `pnpm start` — serve the demo app (Vite prints the URL; http://localhost:5173
  by default)
- `pnpm test` — build the addon, link it into `node_modules`, then run the suite
  in headless Chrome
- `pnpm lint` / `pnpm lint:fix` — lint everything
- `pnpm build` — build the addon, including declarations

## License

This project is licensed under the [MIT License](LICENSE.md). The default theme
is ported from [Remodal](https://github.com/vodkabears/Remodal) by Ilya Makarov,
also MIT licensed; Remodal's copyright and permission notice are reproduced in
[LICENSE.md](LICENSE.md#third-party-licenses).
