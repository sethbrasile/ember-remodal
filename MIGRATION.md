# Migrating from ember-remodal 2.x to 3.0

Version 3 is a ground-up rewrite as a v2 addon on the native `<dialog>`
element. The public API was preserved wherever it could be, so for most apps
the upgrade is small — but "most" is not "all", and this guide lists every
change that can reach your code.

If you are new to ember-remodal, read the [README](README.md) instead; this
document assumes you have a working 2.x integration in front of you.

## The two-step upgrade path

Do this in two steps. Do not jump straight to 3.0.

**Step 1 — run the app on 2.19 and fix what it warns about.** Install
`ember-remodal@2.19` on your existing classic stack. Keep jQuery integration
and any host-provided wormhole used by yielded triggers working through this
step. Open every modal in the app, including routes and features outside the
test suite. The warnings are `console.warn` on purpose: they survive a
production build, so a real session that opens every modal you actually use is
the source of truth. Each `[ember-remodal] DEPRECATION` line names a stable id
and links the section of this guide that replaces that usage. Fix each one you
can while still on 2.19. A few replacements, such as the `state` property and
`ember-remodal/test-support`, exist only in 3.0 and wait for the swap. Warnings
fire once per id per page load, no matter how many modals trigger them. If you
are staying on 2.x, turn them all off with:

```js
// config/environment.js
ENV['ember-remodal'] = Object.assign({}, ENV['ember-remodal'], {
  silenceDeprecations: true,
});
```

If you are upgrading, leave the warnings on. Three of them can stay in the
console after your code is ready:

- `ember-remodal.v3-available` announces the upgrade. Every app logs it.
- `ember-remodal.component-via-service` fires when your code calls `open()` or
  `close()` on a modal component directly. Reading the component off the
  service, as in `this.get('remodal.my-modal')`, has to change. Calling
  `close()` on the component that an awaited `service.open()` resolved with
  works in both versions, and 2.19 still warns about it.
- `ember-remodal.disable-animation-while-testing` fires when your test config
  sets that flag. Keep the flag while you run 2.19, and switch to `setupRemodal`
  from `ember-remodal/test-support` once 3.0 is installed.

**Step 2 — audit the code, then switch versions.** Run the prompt below even
if the console stayed quiet. The warnings cannot see CSS selectors, test
selectors or markup assumptions, and they miss some code too. Writing to a
modal through a service path, as in `this.set('remodal.my-modal.text', …)`,
logs nothing. The string-action and `hashTracking` checks run once, when the
component is inserted, so options passed later through
`service.open(name, options)` are not checked.

2.x runs on Ember 3.28 and earlier, and 3.0 needs Ember 5.8 or later, so the
addon swap and the Ember upgrade land together. While the app is still on 2.19
you can already move to closure actions, `service.open(name, options)` and the
`data-test-id` selectors, which work in both versions. The `ember-remodal-`
class hooks, `::backdrop`, the native `<dialog>` selectors and
`ember-remodal/test-support` exist only in 3.0, so make those changes on the
branch that installs it.

### The readiness audit prompt

Paste everything in the block below into your coding assistant (Claude
Code, Cursor, Copilot, or any agent that can search your repository). It
measures how much of your app touches ember-remodal, audits it without
changing anything, writes a report into your repository, and then offers to
make the fixes. Nothing in your app changes until you say yes. A small app
runs straight through to the report. On a large one the assistant stops
first to agree with you on how to split the work: sections, a progress
file, and subagents where your tool has them. To continue in a new session,
paste the prompt again and point it at the report or progress file. An
assistant that cannot write files gives the report in the chat, and an
unattended run ends at the report.

```text
Audit this Ember app for upgrade readiness from ember-remodal 2.x to 3.0,
write up what you find, then offer to make the fixes. Work in four stages
and finish each before starting the next: size, audit, report, fix.

Until the person approves work in stage 4, the only files you create or
change are the report and your own progress notes. Everything else stays as
it is: source, tests, styles, config, dependencies, lockfiles and git
history.

If you cannot ask the person anything in this run (a headless, batch or CI
run, or you were told not to ask), make each choice yourself where this
prompt says to ask, note it in the report, and end after stage 3.

If the person points you at a report or progress notes from an earlier run,
read them and continue from the first unfinished item.

Stage 1. Size the job and agree on how to run it.

Take inventory first, by search. Identify each consuming workspace, engine,
in-repo addon, dummy app, and shared modal wrapper, and the files that
mention ember-remodal, er-button, the remodal service, or the modal's CSS
and test selectors. Callers of a shared wrapper count too. Exclude
generated output and third-party internals. If reviewing ember-remodal
itself, treat its demo/dummy apps, consumer fixtures and consumer-facing
tests as the callers; keep library implementation evidence separate from
app findings.

Then give the person a rough size per workspace (matching files and call
sites) and say how you propose to run the audit.
- If you can read every matching file in this session and still have room
  to write the report, say so and continue without waiting.
- If not, or you are unsure, lay out the options and wait for the person's
  choice: sections (by workspace, directory or check group) and their
  order; a notes file that records progress so a new session can resume; a
  line count where a section's size is unclear; handing sections to
  subagents or parallel tasks, if your environment has them, and what each
  one returns. Say which you would pick and why. The person knows their
  repo, budget and tooling, so the choice is theirs.

Stage 2. Audit.

This stage reads and records. Where a check below says pass, move, replace,
update or use, record that as the fix to recommend.

Follow actual imports, re-exports, renamed services, contextual components,
option builders and forwarded arguments to their call sites. Inspect
app-owned app/, src/, addon/, vendor overrides, styles, templates
(including inline hbs, gjs and gts), JS/TS, build config, tests, page
objects, snapshots and browser automation.

The audit is finished when every check below has a status and evidence for
every app in the inventory. In a sectioned run:
- When a section is finished, write its status and its findings, with
  file:line evidence, to the notes file before starting the next section,
  and tell the person the path. A new session must be able to continue
  from that file alone. If you cannot write files, give each section's
  findings in your reply as you finish it.
- Give each handed-off task the full text of the checks that apply to it.
  Include the relevant migration-guide passages when the worker cannot
  open the guide. For each status and finding, check the app's file:line
  evidence and any claim about 3.0 behavior against the guide or addon
  source. Mark behavior you cannot confirm for verification.

Check the production requirements before reporting readiness:
0a. Resolve ember-source for each app from its manifest, workspace overrides
    and lockfile. Ember 5.8 is the minimum, and 2.x itself only runs on
    Ember 3.28 and earlier, so an app still on 2.x normally fails this until
    its Ember upgrade. Also check @glimmer/component >= 1.1.2, v2 addon
    build support (ember-auto-import 2 or later in a classic ember-cli
    build) and any strict-resolver service registry. In typed loose
    templates, check Glint's template-registry augmentation.
0b. Resolve production browser targets, including config/targets.js,
    Browserslist files, shared presets, environment-specific lists and any
    explicit mobile/WebView support policy. Minimums: Chrome/Edge 99,
    Firefox 98, Safari/iOS Safari 15.4. Both dialog.showModal() and CSS
    @layer are required. Use the project's installed resolver for queries
    like “last 2 versions”. Record the resolved versions. If the supported
    set cannot be established, say what evidence is missing.

Trace each of these through real app uses, even if someone already ran 2.19.
Warnings fire once per id, can be silenced and only cover paths exercised.

1. Callbacks and arguments. Inspect direct args, @options/hash, service.open
   options, spreads and wrappers for string onOpen/onClose/onConfirm/onCancel
   names. Pass bound functions. A closure action that already produces a
   function is valid. Check string actions still handled in a route or a
   classic actions hash; the function has to be reachable from the template.
   A whitespace-only title, message or button label now counts as absent.
   Move curly class= to an angle-bracket HTML attribute on the outer span,
   or use @modalClasses/@modifier for the card. Inspect classic component
   subclasses, layout overrides and generated element IDs.
2. Service and state. Find service option aliases, named property reads or
   writes (dot, brackets, destructuring, Ember get/set/getPath/setProperties),
   .modal and getState(). Trace the receiver: the handle returned by
   await open()/close() exposes open(), close(), confirm(), cancel() and
   read-only state. Replace
   service lookups/writes with open(name, opts) or app-owned tracked state.
   Check conditional rendering, duplicate names, route teardown and default
   names; calls for an unrendered name reject. Catch the promise, including
   calls made from a synchronous try block. Check persistent option overrides.
3. Lifecycle and plugin use. Find hashTracking, #modal links, direct jQuery
   .remodal(), plugin data, events and data-remodal-* actions/targets. Map
   real uses to router state, yielded actions, callbacks or awaited service
   calls. Check old vendor CSS/JS imports, plugin configuration and wormhole
   destinations. Verify other consumers before suggesting dependency removal.
4. Promises and callbacks. Flag reliance on RSVP.Promise identity or RSVP
   runloop scheduling. Plain await/then/catch/finally and RSVP helpers that
   accept thenables still work. Check reliance on callback this, close reason,
   event order, synchronous vs async vetoes, and assumptions about a
   still-open dialog after an await. Trace click-handler errors that app
   monitoring or tests expect to reach Ember.onerror.
5. CSS and selectors. Check .window .close .button .open .link .text .outer
   .inner .title .paragraph .yielded .content .native .confirm .cancel
   .invisible in modal context, including nested Sass, scoped selectors and
   strings assembled by page objects. Use the ember-remodal- prefixed hooks;
   @legacyClassNames is a temporary per-modal bridge. Leave unrelated app
   classes alone. Check .remodal-bg.remodal-is-* (use html.remodal-is-locked
   .remodal-bg) and assumptions about the modal being moved to the app root.
6. DOM and tests. Replace [data-remodal-id] and generated #open-button-*
   lookups. Distinguish the outer @dataTestId span, the modalWindow card and
   the modalWrapper dialog. Scope remodalDialog() if several are rendered.
   Style the overlay via dialog.remodal-wrapper::backdrop; for DOM assertions
   use the dialog itself. A closed dialog stays in the DOM, so its presence
   does not prove it is open; check its open property. An outside-dismissal
   test needs mousedown and click on the backdrop area, outside the card and
   off the scrollbar. Inspect low-level event helpers before flagging a real
   browser click.
7. Trigger controls. Check curly, angle-bracket, dynamic and imported
   er-button (including EmberRemodal::ErButton), aliases and re-exports.
   The old components/er-button import moves to
   components/ember-remodal/er-button or the named ErButton root export.
   Replace modalId strings with @destination (an Element) and action with
   @onClick, or use the yielded controls. Keep already-valid direct imports.
   Follow m.open/m.confirm/m.cancel for any block-param name into child
   components. Verify an enabled, keyboard-operable control and visible label.
8. Accessibility. Check titled, block-only and frameless dialogs for an
   accessible name. @ariaLabelledBy must resolve to text; ordinary aria-*
   splattributes land on the outer span. Where Escape is disabled, find the
   actual keyboard exit before suggesting @hasCustomKeyboardExit. Check
   focus restoration, callers expecting one modal to replace another,
   stacked dialogs, native form dismissal and programmatic opens. Flag
   snapshots depending on generated IDs or exact attributes.
9. Styling. Review built-in confirm/cancel button contrast, hover and focus
   after theme classes are applied, including options passed by the service.
   Check custom backdrop selectors and reduced-motion assumptions. For
   conflicting !important close-glyph font or frameless visibility overrides,
   important declarations in the earliest declared layer win. Preserve a
   visible, usable dialog. Ordinary unlayered styles can override normal
   addon declarations without !important. Inspect broad element resets only
   where their computed styles can change the dialog, buttons or headings.
   If the app's own CSS uses @layer, check where ember-remodal falls in the
   layer order.
10. Testing and diagnostics. Check disableAnimationWhileTesting against the
    app's resolver, custom timeouts, synchronous focus/visibility assertions
    and leaked scroll locks. setupRemodal(hooks, { disableAnimation: true })
    works in either resolver. Update filters for the old warning id ending
    in close-called-on-unitialized-modal to use “uninitialized”. Distinguish
    these Ember warnings from the 2.19 console.warn deprecations. Synthetic
    keydown events don't trigger the native cancel event. Use a real Escape
    key in a browser test or dispatch a cancelable cancel event in Ember.

Stage 3. Write the readiness report.

Write it to a file, following this repository's conventions. Look at where
the repo keeps docs, audits, ADRs or plans, and at its instructions for
contributors and agents, then match their location, naming, format and
tone. If nothing indicates a place, use docs/ if it exists and the
repository root if not, name the file ember-remodal-3-readiness.md, and
tell the person where it is. If you cannot write files, give the complete
report in your reply. Leave the file uncommitted for the person to review.
The report is complete when every app has a verdict and every check has a
status for that app.

List the apps, files/paths and tools actually examined, commands run, how
the audit was run (one pass, sections, handed-off work) and any inaccessible
areas. Give each finding a short stable id, such as C5-2 for the second
finding under check 5, so the fix stage can refer to it. For each check
give a status (clear, change, verify, or not applicable), all distinct
file:line matches, the consequence, and a concrete fix or verification.
Group repeated uses of a wrapper and list its affected callers. Separate
confirmed breaks from visual checks and dynamic paths requiring a human or
browser. Don't report example text, unrelated framework classes, or valid
new APIs as defects. Never infer a clean result from an unsearched
directory.

Give one verdict per app: NOT READY for an unmet Ember or browser floor;
READY WITH CHANGES for confirmed migration work; READY only when all required
checks are evidenced and clear. Items that only need a visual or browser
check after the upgrade do not block READY; list them as the post-upgrade
checklist. If a required check is unresolved, withhold READY and state
exactly what would settle it. Report code findings even when today's Ember
version is below the floor. Separate fixes that are safe on 2.x from changes
to make with 3.0. End with fix order and a short app-specific smoke test
covering open, confirm, cancel, Escape, backdrop and reopening from a second
caller where relevant. Distinguish tests you ran from tests you recommend.

Stage 4. Offer the fixes.

When the report is written, tell the person each verdict and where the
report is. If the report lists no fixes, or you cannot edit files, the
report is the handover: say so and end. Otherwise ask which of these they
want, and make no edits until they answer:
- the fixes that are safe on 2.x, made now;
- those plus the changes that need 3.0. Offer this only where this branch
  meets the Ember floor. If 3.0 is not installed there yet, ask whether to
  install it as part of the work. Where the floor is unmet, say that these
  changes wait for the Ember upgrade, which this prompt does not perform;
- no fixes, with the report as the handover.

If the approved fixes will not fit in one session, or the audit ran in
sections, propose a plan and get the person's agreement first: batches in
the report's fix order, each small enough to review and verify alone, how
they map onto the repo's branch, commit and pull-request conventions, and
whether to split the work across sessions or subagents as in stage 1.

Track state as you fix, wherever you can write files. Keep a checkbox per
finding id in the report file, under a note of the approved scope and
plan. If the repo has its own tracker or task list, ask whether to use
that instead. A new session must be able to continue from the record
alone. Before the first fix, run the checks this repo uses (tests, lint,
type check, build) and record what already fails. Tick a finding only after
its verification has passed, and record what you ran and the result. If you
cannot run it, mark the finding changed but unverified and give the person
the command. Keep visual and browser checks open for the person. If a fix
would change behavior beyond the migration, or the report left a decision
open, ask before making it.

The fix stage ends when every approved finding is ticked or left open with
a reason. Finish with what changed, what is still open, and the smoke test
and visual checks for the person to run. Leave the audit verdict as written
and state the status after the fixes beside it.

The migration guide explains each change and its fix:
https://github.com/sethbrasile/ember-remodal/blob/master/MIGRATION.md
```

- [The two-step upgrade path](#the-two-step-upgrade-path)
- [Requirements](#requirements)
- [Install](#install)
- [Breaking changes](#breaking-changes)
- [Accessibility behavior changes](#accessibility-behavior-changes)
- [Theme changes](#theme-changes)
- [Testing your upgrade](#testing-your-upgrade)
- [What stayed the same](#what-stayed-the-same)
- [New in 3.0](#new-in-30)

## Requirements

- **Ember >= 5.8.** Use a build that consumes v2 addons. On a classic v1
  build, the addon's compatibility shim needs `ember-auto-import` 2 in the
  consuming parent. Older Ember versions must stay on 2.x. The floor is
  exercised in CI across 5.8, 5.12, 6.4, 6.12, latest, beta and alpha, plus a
  scenario that pins the `@glimmer/component >= 1.1.2` floor against 5.8.
- **The browser floor is Chrome/Edge 99, Firefox 98, Safari 15.4** — the addon
  needs `dialog.showModal()` and `@layer`, and there is no polyfill path. See
  [Browser support in the README](README.md#browser-support). 2.x had no such
  floor: a jQuery-driven `<div>` ran anywhere jQuery did.
- **jQuery and the `remodal` library are no longer used or installed.** If
  nothing else in your app needs jQuery, you can remove it.
- **Yielded triggers no longer need the host to supply `ember-wormhole`.**
  Version 3 uses Ember's built-in `{{in-element}}`. Remove the app's wormhole
  dependency only after checking its other templates and addons.
- **`@glimmer/component` is a peer dependency** (`>= 1.1.2`). Check the
  version the consuming app resolves, and declare the peer directly if your
  package manager requires it.

## Install

3.0 is in beta. It is published under the `beta` dist-tag, and `latest` stays
on the 2.x line. `npm view ember-remodal dist-tags` shows what is available:
step 1 needs 2.19.0 under `latest`, and the install below needs a `beta` entry.
The prompt's audit changes no app code, so you can run it at any point.

```sh
pnpm add ember-remodal@beta
```

In a strict template, import `EmberRemodal` from `ember-remodal`. Apps using
`ember-strict-application-resolver` also need a `'./services/remodal'` entry
in their application module map pointing to the default export of
`ember-remodal/services/remodal`. The classic resolver discovers the service
from the addon's app re-export. In a loose-template Glint app, extend the
template registry with the default **type** from `ember-remodal/template-registry`.
The component imports its own theme.

## Breaking changes

### String actions → function arguments

2.x used `sendAction`-style string action names for its four callbacks —
`onOpen`, `onClose`, `onConfirm` and `onCancel`. 3.0 takes plain functions (and
adds a fifth, `onBeforeOpen`):

```hbs
{{! 2.x }}
{{ember-remodal openButton="Open" onOpen="modalDidOpen" onClose="modalDidClose"}}
```

```hbs
{{! 3.0 }}
<EmberRemodal
  @openButton="Open"
  @onOpen={{this.modalDidOpen}}
  @onClose={{this.modalDidClose}}
/>
```

`@onClose` now also receives the close reason — `'confirmation'`,
`'cancellation'`, or `undefined` when the modal was closed some other way.
If a callback uses `this`, pass an `@action` method or an arrow function
bound to its owner. Existing closure actions that already supply a function
can stay. If the old string bubbled to a route or lived in an `actions` hash,
expose the function on the template's owner or pass it down from its caller.
For `@onBeforeOpen`, only a synchronous `false` vetoes the open.
Finish any asynchronous permission check before calling `open()`.

### RSVP promises → native promises

2.x returned `rsvp` promises from `open()` and `close()`. 3.0 returns native
ones. The awaiting/`.then()` shape is unchanged, but:

- `result instanceof RSVP.Promise` is now `false`. This is the only break at the
  instance level: RSVP's promise instances expose `then`, `catch` and `finally`
  and nothing else, all three of which a native promise has too. (`.fail()` is
  jQuery Deferred, not RSVP, and never worked on the returned value.)
- The RSVP helpers you may have wrapped the result in are module functions and
  statics, not methods on the promise — `RSVP.hash({ modal: open('x') })`,
  `RSVP.all([…])`, `RSVP.Promise.resolve(…)` — so they were never reached
  through the returned value and all of them accept a native thenable. Nothing
  to change.
- RSVP promises resolved inside an autorun, so a `.then()` callback that mutated
  tracked state or scheduled work often happened to land inside a runloop.
  Native promise callbacks do not. If a callback of yours relies on that, wrap it
  yourself.
- Callback errors take new routes. If a callback throws while `open()` or
  `close()` is running, the promise you were given rejects. If it throws
  during a click or an Escape press, the error goes to `console.error`,
  because a DOM event has no caller to reject. A callback that returns a
  rejected promise is logged the same way, and the transition does not wait
  for it. Check tests and error reporting that expected these to reach
  `Ember.onerror` or a window error handler.

### `hashTracking` removed

Remodal's URL-hash tracking (`#modalname` in the address bar) is gone. In an
Ember app the router owns the URL; if you need URL-driven modals, drive
`service.open()` / `close()` from a route or a query param instead.

### The service's property aliases are removed

2.x's `remodal` service exposed a grab-bag of properties that aliased onto
whichever modal was registered under the default name — `service.title`,
`service.text`, `service.confirmButton`, `service.closeOnEscape`,
`service.modifier`, `service.buttonClasses`, and several more (see the old
`addon/services/remodal.js`). Pass options through `service.open()` instead:

```js
// 2.x
this.remodal.set('title', 'Are you sure?');
this.remodal.open();

// 3.0
this.remodal.open('ember-remodal', { title: 'Are you sure?' });
```

### Reaching the modal component through the service is removed

This one was documented in 2.x, with three distinct call shapes, so it is worth
spelling out. 2.x's `_setProperties()` ran
`this.get('remodal').set(this.get('name'), this)`, which put every
`forService=true` modal component on the service as a property. That made all of
this work:

```js
// 2.x — all three of these are gone in 3.0
const modal = this.get('remodal.my-second-modal');
modal.setProperties({ title: 'A Modal', text: 'Text in a modal' });
modal.set('text', 'Other text in a modal');
modal.open();

this.set('remodal.my-awesome-modal.text', text);
```

3.0 keeps its registry in a private `Map`, so there is no property to read and
nothing to `set()`. Everything above becomes one `open()` call, which merges the
options and then opens:

```js
// 3.0
this.remodal.open('my-second-modal', {
  title: 'A Modal',
  text: 'Other text in a modal',
});
```

Options given to `open()` persist for the modal — they merge into any set by a
previous call, exactly like 2.x's `setProperties`. Calling `open()` again while
the modal is already open does not close and reopen it: the new options are
applied in place and the open dialog re-renders with them. So to change the text
of an open modal, call `open()` again with the new `text`, or drive the content
from your own tracked state in a block-form modal.

### Moving from the beta.0 component type to RemodalHandle

For TypeScript annotations on a service result, import `RemodalHandle` from
`ember-remodal`. The handle exposes read-only `state`, plus `open()`,
`close()`, `confirm()` and `cancel()`. Each operation resolves with the same
handle, so a chain such as `await remodal.open('editor').then(modal => modal.close())`
continues to work.

If you read `modal.isOpen` in JavaScript, use `modal.state !== 'closed'`.
In a template, keep using the yielded `m.isOpen`. Move writes to component
options into arguments or `service.open(name, options)`. For a confirmation or
cancellation, call the matching method to run the callback and supply its close
reason. A plain `close()` takes no argument.

### Updating beta.0 imports

Replace `ember-remodal/index` with `ember-remodal` and
`ember-remodal/test-support/index` with `ember-remodal/test-support`. For a
direct `_app_` import, use the named `EmberRemodal`, `ErButton` or
`RemodalService` export from the root. Classic template and service lookups
continue to use their existing names. Glint registry augmentation uses
`import type EmberRemodalRegistry from 'ember-remodal/template-registry'`.

If your tests imported `resetScrollLockForTesting` or
`setAnimationDisabledForTesting` from the component, use
`resetRemodalScrollLock` or `setRemodalAnimationDisabled` from
`ember-remodal/test-support`. For leak detection, `setupRemodal(hooks)`
checks the lock after each test and releases it. The raw lock state
(`scrollLockStateForTesting` and its `ScrollLockState` type) and the button's
focusability check (`hasFocusableDescendant`) are internal and have no public
replacement. For custom button styling, put
your own class on the focusable control inside the yielded block.

### The `modal` property (and `getState()`) is removed

2.x exposed the wrapped jQuery remodal instance as `modal`, which is how the
repro in [#44](https://github.com/sethbrasile/ember-remodal/issues/44) reached
`remodal.<name>.modal` and called `getState()` on it. Both are gone with the
library. The replacements:

- Read `handle.state` on the handle returned by the service. Its values are
  `'closed' | 'opening' | 'opened' | 'closing'`. In a template, `m.isOpen` is
  the yielded boolean (true for anything other than `'closed'`).
- **The DOM element**: pass `@dataTestId="my-modal"` and select
  `[data-test-id="my-modal"]` for the outer component element, or
  `[data-test-id="modalWindow"]` for the modal card and
  `[data-test-id="modalWrapper"]` for the `<dialog>` itself. In tests,
  `remodalDialog()` from `ember-remodal/test-support` hands you the `<dialog>`
  directly.

### `service.open()` / `close()` on an unrendered name always reject

2.x called a bare `assert(message)` — which threw synchronously in development
and did nothing coherent in a production build, where asserts are stripped. 3.0
returns a rejected promise in every build:

```js
try {
  await this.remodal.open('not-rendered');
} catch (error) {
  // error.message explains that no modal is registered under that name
}
```

Any `try`/`catch` you wrote around a synchronous throw needs to become a
`.catch()` or an `await` inside `try`.

Render the service-driven modal with `@forService={{true}}` and a stable
`@name` before its caller runs. If a route and the application template
register the same name, 3.0 warns in development and uses the newest instance.
Destroying that instance exposes the earlier one again.

### `{{ember-remodal class="…"}}` no longer merges `class`

2.x was a classic `Component` with `tagName: 'span'`, so `class="x"` in a curly
invocation merged onto its element. 3.0 is a Glimmer component, and curly
invocation passes `class=` as an _argument_, which the component ignores. Use
angle-bracket invocation, where `class` is an attribute again:

```hbs
{{! 2.x }}
{{ember-remodal class="my-wrapper" openButton="Open"}}

{{! 3.0 }}
<EmberRemodal class="my-wrapper" @openButton="Open" />
```

For the modal itself rather than the outer element, `@modalClasses` and
`@modifier` are the right hooks.

### `er-button`: the import path moved and both arguments were renamed

You rarely need this component directly — it is yielded as `m.open` /
`m.confirm` / `m.cancel` with its arguments already bound — but it is a
documented export, so both changes are public.

The deep import path:

```diff
- import ErButton from 'ember-remodal/components/er-button';
+ import ErButton from 'ember-remodal/components/ember-remodal/er-button';
```

The loose-mode template name is unchanged (`ember-remodal/er-button`), and
`ErButton` is also re-exported from the package root.

**Both arguments were renamed.** Typed templates can catch the old arguments
when the component signature is available. The 2.x component took `modalId=`
(an `elementId` string, from which it derived a `#open-button-<id>` wormhole
destination) and `action=` (a `sendAction` string or closure action). 3.0 takes
`@destination` — an `Element`, not an id string — and `@onClick`:

```hbs
{{! 2.x }}
{{#ember-remodal/er-button modalId=someElementId action=(action "confirm")}}
  <button type="button">Confirm</button>
{{/ember-remodal/er-button}}

{{! 3.0 — angle-bracket }}
<ErButton @destination={{this.targetElement}} @onClick={{this.confirm}}>
  <button type="button">Confirm</button>
</ErButton>
```

Because the loose-mode name still resolves, `{{ember-remodal/er-button
modalId=… action=…}}` keeps compiling and keeps rendering its block. Nothing
in an untyped template checks those arguments. With no
`@destination` the block renders **in place** instead of being portaled, which
for an open trigger inside a modal means the trigger is inside the closed
`<dialog>` and invisible. And with no `@onClick`, clicking it throws a
`TypeError` from the wrapper's click handler. So grep for `er-button` before you
upgrade. The fix is almost always to delete the direct invocation and use the
yielded `m.open` / `m.confirm` / `m.cancel`, which bind both arguments for you.

### The `close`-before-`open` warning id is spelled correctly

`ember-remodal.close-called-on-unitialized-modal` is now
`ember-remodal.close-called-on-uninitialized-modal`. If you filter it with
`registerWarnHandler`, update the id or the filter stops matching.

### `data-remodal-id` is gone

The modal card no longer carries `data-remodal-id="{{elementId}}"`; it existed
only so the jQuery library could find the element. Selectors keyed on it should
move to `[data-test-id="modalWindow"]`, or to `@dataTestId` on the component.

### The overlay is `::backdrop`, not `.remodal-overlay`

CSS targeting `.remodal-overlay` should move to
`dialog.remodal-wrapper::backdrop`. For a single theme, pass
`@modifier="midnight"` and style `dialog.remodal-wrapper.midnight::backdrop`
directly. `@modalClasses` applies to the card. A test that used to query the
overlay element should assert on the dialog's native `open` property.

### Confirm and cancel buttons are styled now

They carry the `remodal-confirm` / `remodal-cancel` theme classes (flat
green/red buttons from the Remodal default theme). In 2.x they rendered
unstyled, because the addon shipped the theme but never applied those classes.
Your `@confirmButtonClasses` / `@cancelButtonClasses` still apply — check for
visual conflicts, or override `.remodal-confirm` / `.remodal-cancel`, or set
`--ember-remodal-confirm-background` / `--ember-remodal-cancel-background`.

### Backdrop dismissal requires press _and_ release

`@closeOnOutsideClick` (still `true` by default) now dismisses only when both
the `mousedown` and the `click` land on the backdrop, and never when the press
landed on the dialog's own scrollbar. Under remodal 1.x, dragging a text
selection from inside the card and releasing over the backdrop discarded the
modal, because the `click` dispatches on the common ancestor.

### Under-the-hood differences that may affect edge cases

- **Direct users of the jQuery plugin.** The classic build supplied the
  plugin, its styles and its delegated event handlers. Look for
  `$(...).remodal()`, `$.remodal.lookup`, `window.REMODAL_GLOBALS` and
  imports of `vendor/remodal/dist/*`. Move per-dialog configuration into
  arguments or the options passed to the service. A `data-remodal-target`
  trigger needs a yielded open control or a service call. Wire buttons with
  `data-remodal-action` to the corresponding confirm, cancel or close action.
  Use `@onOpen` / `@onClose` for completed transitions and `@onConfirm` /
  `@onCancel` for choices in place of jQuery listeners for `opened`,
  `closed`, `confirmation` or `cancellation`. Check any `opening` or
  `closing` listener separately if its timing matters.
- **Placement.** The old plugin moved the card into a wrapper at the app root.
  The native dialog stays where its component renders, even while displayed
  in the top layer. It inherits text styles from that spot, and it cannot
  display inside an ancestor that is `display: none`. Replace selectors that
  assume a direct child of the root or an `#open-button-<elementId>` wormhole
  target. Use the yielded open component, or provide an element you own as the
  direct button's destination.
- **Blank labels.** A whitespace-only title, message or button label now counts
  as absent: `@title=" "` renders no heading and `@confirmButton=" "` renders
  no button. 2.x rendered the element with nothing in it. `null`, `false` and
  other falsy values still mean absent, and numbers and `htmlSafe` values
  still render as they did.
- **Multiple dialogs.** Opening B while A is open leaves A underneath. If the
  flow should replace A, await its close before opening B. If A should stay
  open, scope focus and visibility assertions to the active dialog.
- **Classic subclasses.** If your app extended the addon's classic component
  with `.extend()`, replaced its layout, or used `elementId` to wire up
  controls, wrap the Glimmer component and pass arguments and block content.
  Use an explicit HTML `id` on the outer element for app-owned selectors.
- The wrapper element _is_ the `<dialog>`. It keeps the `remodal-wrapper` class
  the jQuery library used to add at runtime, and gains
  `data-test-id="modalWrapper"`.
- The modal renders in the browser's top layer, so `z-index` hacks around the
  old wrapper are unnecessary and have no effect.
- Focus containment and restoration are the browser's native modal behavior.
  `showModal()` snapshots the currently focused element and restores it on
  close — so restoration happens when the closing animation finishes, roughly
  300ms after `close()` is called, not immediately.
- `remodal-is-initialized` is still emitted on the card for 1.x/2.x consumer CSS
  and test selectors, but no addon rule targets it: upstream used it to unwind an
  anti-FOUC `display: none`, which a `<dialog>` makes unnecessary.

## Accessibility behavior changes

Three of these change what your app does at runtime, not only what it looks
like.

### `@closeOnEscape={{false}}` is conditional now

It is honored only while the modal has some other way out. With none, Escape
closes the modal anyway, and a dev-mode warning
(`ember-remodal.no-keyboard-exit`) explains why. Under 1.x/2.x the modal was a
plain `<div>` a keyboard user could Tab out of; `showModal()` makes focus
containment real, so "Escape suppressed and nothing else closes this" is now an
inescapable keyboard trap (WCAG 2.1.2, Level A). This is deliberately not
dev-only — development and production must not disagree about whether a modal
can be escaped.

The addon decides this by **enumerating the exits it renders**, not by looking
for something focusable in your DOM. To keep Escape suppressed, do one of:

- render the built-in close button (drop `@disableNativeClose` /
  `@disableForeground`);
- render a `@cancelButton` or `@confirmButton` that actually closes (i.e. leave
  `@closeOnCancel` / `@closeOnConfirm` at their `true` default);
- pass `@hasCustomKeyboardExit={{true}}` to declare that your own block content
  provides the way out.

A focusable control in your block is **not** enough on its own, and that is a
deliberate change from the first 3.0 beta: an `<input type="hidden">`, a
`<button disabled>`, a `[tabindex="-1"]` container and a cancel button under
`@closeOnCancel={{false}}` all look focusable to a DOM query while letting
nobody leave. Getting that wrong in the permissive direction traps the user, so
an exit the addon did not render has to be declared.

### Escape can force-close regardless of `@closeOnEscape={{false}}`

3.0 intercepts the `<dialog>`'s `cancel` event and calls `preventDefault()` so
the closing animation plays. In browsers implementing the HTML close-watcher
algorithm, that event is dispatched **non-cancelable** when the window has no
history-action activation — and then `preventDefault()` does nothing and the
dialog closes.

In practice:

- A modal the user opened by clicking something: the first Escape is
  cancelable, so `@closeOnEscape={{false}}` holds. A second Escape in quick
  succession can still force-close (the abuse-prevention guard).
- A modal opened **programmatically** with no preceding user gesture — a timer,
  a websocket message, `service.open()` from a route hook: the first Escape can
  force-close it.

This is a platform behavior, not addon behavior, and the modal's internal state
stays consistent either way: the queued native `close` event re-syncs `state`
and `@onClose` still fires with no reason.

### Yielded `m.open` / `m.confirm` / `m.cancel` blocks must contain a focusable control

Those components render a click-delegating `<span>` and rely on your block
supplying the real control. `<m.open>Open modal</m.open>` compiles and works
with a mouse, but a keyboard user can never reach it (WCAG 2.1.1). 3.0 warns in
development (`ember-remodal.er-button-without-focusable-content`). Write:

```hbs
<EmberRemodal @title="Custom content" as |m|>
  <m.open><button type="button">Open modal</button></m.open>
</EmberRemodal>
```

This was equally true in 2.x; it was simply never diagnosed.

### The rendered markup gained naming attributes

If you snapshot the modal's markup, expect a generated `id` on its built-in
heading. The dialog uses `@ariaLabelledBy` first, then `@ariaLabel`, then
the built-in heading from `@title`. With none of these, it has no naming
attribute. HTML attributes on `<EmberRemodal>` land on the outer span.
The close button already has an English `aria-label` and tooltip in 2.18.1
and 2.19. Version 3 makes that label configurable.

Three new options take part: `@ariaLabel` (a name for a modal with no visible
`@title`), `@ariaLabelledBy` (the id of your own on-screen markup, so a
block-only modal can be named without duplicating its heading text), and
`@closeButtonLabel` (default `'Close Modal'`, translatable). If none of the IDs
in `@ariaLabelledBy` exists yet, the dialog falls back to `@ariaLabel` or the
text of `@title`. When the referenced heading renders, it supplies the name.
Opening a dialog that still has no name triggers the development warning
`ember-remodal.modal-without-accessible-name`.

One more thing worth knowing if you drive modals from the service: the three
naming keys are mutually exclusive across `service.open()` calls. Everything
else merges cumulatively as it did in 2.x, but supplying any one of these
clears the overrides for the other two, so
`open('x', { ariaLabel: 'Session expired' })` followed by
`open('x', { title: 'Delete record?' })` cannot leave the dialog displaying one
thing and announcing another.

## Theme changes

### Breaking: the bare single-word class hooks are retired

**This is a change to the addon's public CSS contract — read it before you
upgrade if you have any styling keyed on the modal's markup.**

1.x and 2.x emitted a bare single-word class token beside every namespaced one.
The card carried `window`, the built-in close button carried `native` and
`close`, confirm and cancel carried `button`, and the title, text and yielded
wrapper carried `title`, `text`, `paragraph`, `yielded` and `content` — plus
`open`, `link`, `inner`, `outer`, `confirm`, `cancel` and (under
`@disableForeground`) `invisible`.

Every one of those is gone in 3.0. They were unwinnable collisions: Bootstrap
3/4/5 own `.close` and `.invisible`, Bulma and Foundation own `.button`, and an
app can own `.window` or `.content`. Every addon rule backing them sits at
specificity (0,1,0), which ties those frameworks exactly, so which one won was
decided by bundle order — something the addon explicitly cannot control, since
its stylesheet ships as a side-effect import of the component module. Round one
of this rewrite namespaced only `invisible`, after Bootstrap's
`visibility: hidden !important` was found rendering a fully hidden modal that
still held the top layer and trapped focus. 3.0 finishes the job.

Each has an `ember-remodal-`-prefixed replacement in 3.0:

| 2.x compound hook                | 3.0 replacement                                              |
| -------------------------------- | ------------------------------------------------------------ |
| `.ember-remodal.window`          | `.ember-remodal.ember-remodal-window`                        |
| `.ember-remodal.<name>.window`   | `.ember-remodal.<name>.ember-remodal-window`                 |
| `.ember-remodal.open.button`     | `.ember-remodal.ember-remodal-open.ember-remodal-button`     |
| `.ember-remodal.link.text`       | `.ember-remodal.ember-remodal-link.ember-remodal-text`       |
| `.ember-remodal.confirm.button`  | `.ember-remodal.ember-remodal-confirm.ember-remodal-button`  |
| `.ember-remodal.cancel.button`   | `.ember-remodal.ember-remodal-cancel.ember-remodal-button`   |
| `.ember-remodal.native.close`    | `.ember-remodal.ember-remodal-native.ember-remodal-close`    |
| `.ember-remodal.title.text`      | `.ember-remodal.ember-remodal-title.ember-remodal-text`      |
| `.ember-remodal.paragraph.text`  | `.ember-remodal.ember-remodal-paragraph.ember-remodal-text`  |
| `.ember-remodal.yielded.content` | `.ember-remodal.ember-remodal-yielded.ember-remodal-content` |
| `.ember-remodal.button`          | `.ember-remodal.ember-remodal-button`                        |
| `.ember-remodal.inner.button`    | `.ember-remodal.ember-remodal-inner.ember-remodal-button`    |
| `.ember-remodal.outer.button`    | `.ember-remodal.ember-remodal-outer.ember-remodal-button`    |
| `.invisible.remodal`             | `.ember-remodal-invisible.remodal`                           |

The `remodal-*` names are all untouched: `.remodal`, `.remodal-wrapper`,
`.remodal-close`, `.remodal-confirm`, `.remodal-cancel`, `.remodal-bg`,
`.remodal-is-locked`, `.remodal-is-initialized` and the `remodal-is-*` state
classes. Most 2.x styling keys off those and needs no change at all.

**The bridge.** `@legacyClassNames={{true}}` re-emits every retired token
alongside the namespaced hooks, so 2.x CSS keeps matching:

```hbs
<EmberRemodal @title="Legacy CSS" @legacyClassNames={{true}} />
```

It also works through `@options` and `service.open(name, opts)`
(`legacyClassNames: true`). It is opt-in per modal and it re-opens exactly the
collisions it exists to work around — a Bootstrap app that turns it on gets
`.close { opacity: .5 }` on the close glyph back. Treat it as a bridge while
you rename selectors, not as a setting to leave on.

### Breaking: the stylesheet ships inside `@layer ember-remodal`

The whole theme is wrapped in a cascade layer. Unlayered author CSS beats
layered author CSS regardless of specificity **or** source order, so the
override promise the 3.0 docs make is now stronger than the custom properties
alone could make it: `.remodal { padding: 0 }` in your stylesheet wins outright,
and the guarantee covers geometry and layout rather than only colour.
This also applies to global resets. Check an open dialog's computed styles
if your app styles all `dialog` or `button` elements. If your own CSS uses
layers, the later layer wins among layered rules, and the first `@layer`
statement the browser reads sets the order. Name `ember-remodal` in that
statement, after a reset layer that should not restyle the modal and before
the layers that should override it.

Two consequences, recorded as deliberate deviations ten and eleven:

1. **`!important` precedence is inverted inside a layer.** A layered
   `!important` beats an unlayered one, so the stylesheet's two deliberate
   `!important` declarations — the close glyph's `font-family`, and
   `visibility: visible` on the `@disableForeground` card — can no longer be
   overridden by a plain `!important` of yours. For the `visibility` one that is
   the point: it exists to survive Bootstrap's
   `.invisible { visibility: hidden !important }`. If you need to win either,
   establish the layer order **before either layer is first used**. Put the
   override in the earlier layer and mark the declaration important:

   ```css
   @layer my-overrides, ember-remodal;

   @layer my-overrides {
     .remodal-close::before {
       font-family: system-ui !important;
     }
   }
   ```

2. **Engines without `@layer` support get no theme at all.** An unrecognised
   at-rule is discarded together with its block, so such an engine drops every
   rule in the stylesheet rather than falling back to an unlayered copy — and
   no unlayered copy is shipped. That makes `@layer` part of the addon's
   browser floor. It costs nothing in practice: `@layer` shipped alongside
   `dialog.showModal()` in Safari (15.4) and ahead of it in Firefox (97 vs 98),
   so Chrome 84–98 is the only window in which the addon's required APIs exist
   without it. See
   [Browser support in the README](README.md#browser-support).

### The rest of the theme

Every `remodal-*` class hook still exists **with one exception**:
`.remodal-overlay` is gone, because the overlay is the dialog's `::backdrop`
now and there is no element to carry the class
([above](#the-overlay-is-backdrop-not-remodal-overlay)). Everything else — the
full list is in the
[styling table in the README](README.md#styling-hooks) — is unchanged.

The ported theme deviates from upstream Remodal in eleven places, each for a
WCAG, correctness or cascade-safety reason, and each revertible. The canonical
list is the deviation registry in
[CHANGELOG.md](CHANGELOG.md#deliberate-deviations-from-upstream-remodal); the
ones most likely to be visible in a 2.x app:

- Confirm and cancel are darker (`#2e7d32` / `#c62828`) so white label text
  reaches AA contrast. Set `--ember-remodal-confirm-background` and
  `--ember-remodal-cancel-background` back to `#81c784` / `#e57373` (and the
  `-hover` variants to `#66bb6a` / `#ef5350`) for upstream fidelity.
- The close button's × glyph is darker (`#767981` rather than `#95979c`) so it
  reaches 3:1 against the card. Set `--ember-remodal-close-color` back for
  upstream fidelity.
- The dialog, card and buttons draw `:focus-visible` rings; upstream set
  `outline: none` on all of them.
- `@disableForeground`'s styling hangs off `ember-remodal-invisible` rather than
  the bare `invisible` class, which Bootstrap owns — and the bare class is no
  longer emitted at all unless you pass `@legacyClassNames={{true}}` (see
  above). Its foreground and close glyph are themable now
  (`--ember-remodal-frameless-color`,
  `--ember-remodal-frameless-close-color`), because they sit on the overlay
  rather than on a card background: lighten `--ember-remodal-overlay` and you
  need to set them too.
- **`.remodal-bg` blurring works again, but off a different hook.** Upstream's
  rule was `.remodal-bg.remodal-is-opened { filter: blur(3px) }`; the port uses
  `html.remodal-is-locked .remodal-bg`. The reason is that the `remodal-is-*`
  state classes go on the `<dialog>` and the modal card and never on the page
  background, so upstream's selector matches nothing here. **If you have 2.x
  CSS keyed on `.remodal-bg.remodal-is-opened`, or on any other
  `.remodal-bg.remodal-is-*` combination, it silently stops matching** — move
  it to `html.remodal-is-locked .remodal-bg`. Two behavioural notes: the lock
  class is on `<html>` for as long as _any_ modal is open, so the blur now
  persists through the closing animation (upstream's had already swapped
  `remodal-is-opened` for `remodal-is-closing` by then) and across stacked
  modals; and the `<dialog>` renders in place rather than being moved to the
  application root, so keep the modal's own markup **outside** the
  `.remodal-bg` subtree — an ancestor filter can apply to top-layer descendants
  and would blur the modal along with the page. A filter also makes
  `.remodal-bg` a containing block for its own `position: fixed` descendants
  while a modal is open, so scope it to the content you actually want blurred
  rather than to `<body>` if it contains a fixed nav or widget.

## Testing your upgrade

### `disableAnimationWhileTesting` — classic resolver only

The 2.x recipe still works, but only in an app using the classic
`ember-resolver`:

```js
// config/environment.js — classic-resolver apps only
if (environment === 'test') {
  ENV['ember-remodal'] = Object.assign({}, ENV['ember-remodal'], {
    disableAnimationWhileTesting: true,
  });
}
```

A strict-resolver app registers no `config:environment` module at all, so the
addon cannot read it and the flag is silently inert. Use the published test
support instead — it works in both kinds of app:

```js
import { setupRemodal } from 'ember-remodal/test-support';

module('Integration | checkout', function (hooks) {
  setupRenderingTest(hooks);
  setupRemodal(hooks, { disableAnimation: true });
});
```

`setupRemodal(hooks)` is worth adding even without `disableAnimation`: the
document scroll lock is module-level state on `<html>` and `<body>`, outside
`#ember-testing`, so a test that ends mid-transition otherwise leaks it into
every test that follows. See
[the test-support reference in the README](README.md#testing).

### Animations are awaited automatically

The open/close animations are wrapped in `@ember/test-waiters`, so
`await click(…)` and `await settled()` already wait for them. Most suites can
drop their manual waits.

For Escape, an end-to-end browser test can press the key. A synthetic
`keydown` in an Ember test does not invoke the browser's default action.
Exercise the addon's handler with
`remodalDialog().dispatchEvent(new Event('cancel', { cancelable: true }))`,
then `await settled()`. Use a real keypress to verify browser focus and
force-close behavior. A closed dialog stays in the DOM, so assert on
`remodalDialog().open` to distinguish its open and closed states.

### Selector updates in tests

- Any bare single-word class selector — `.window`, `.close`, `.button`,
  `.title`, `.text`, `.content`, `.invisible` and the rest — →
  the `ember-remodal-` prefixed form (`.ember-remodal-window`, …). See
  [the table above](#breaking-the-bare-single-word-class-hooks-are-retired).
- `.remodal-overlay` → `dialog.remodal-wrapper::backdrop` (there is no element
  to select; assert on the dialog instead).
- `[data-remodal-id=…]` → `[data-test-id="modalWindow"]` or your own
  `@dataTestId`.
- With more than one modal rendered, use `remodalDialogs()` or scope the lookup:
  `remodalDialog('[data-test-id="my-modal"]')`.

## What stayed the same

- **Every component argument**: `title`, `text`, `confirmButton`,
  `cancelButton`, `openButton`, `openLink`, `linkButton`, `name`, `forService`,
  `dataTestId`, `modifier`, `modalClasses`, `buttonClasses`,
  `outerButtonClasses`, `innerButtonClasses`, `openButtonClasses`,
  `openLinkClasses`, `confirmButtonClasses`, `cancelButtonClasses`,
  `closeOnEscape`, `closeOnCancel`, `closeOnConfirm`, `closeOnOutsideClick`,
  `disableForeground`, `disableNativeClose`, `disableAnimation`, and the
  `options` hash — same names, same defaults. (`closeOnEscape` is now
  conditional; see above.)
- **The yielded block API**: `m.open`, `m.confirm`, `m.cancel` work as before,
  including portaling `m.open` out of the dialog.
- **The `remodal` service**: `open(name, opts?)` and `close(name)`, the same
  default name (`'ember-remodal'`), and the same persistent option overrides,
  merged cumulatively across calls exactly like 2.x's `setProperties`.
- **Option precedence**: `@options` wins over individual arguments, and
  `service.open()` overrides win over both. Classic 2.x copied the options
  hash onto the component after insertion. Version 3 reads current arguments
  and `@options` on render, with a non-null service override taking precedence.
  The five callbacks now take part in that resolution too, so
  `@options={{hash onConfirm=this.save}}` and `service.open('x', { onClose })`
  work again.
- **Promise resolution points**: `open()` and `close()` still resolve with the
  modal component once the animation finishes — and now they resolve reliably
  for interrupted and rapid open/close sequences
  ([#44](https://github.com/sethbrasile/ember-remodal/issues/44)). The promise
  _type_ changed; see [RSVP](#rsvp-promises--native-promises) above.
- **CSS class names**: `remodal`, `remodal-wrapper`, the `remodal-is-*` state
  classes, `remodal-is-initialized`, `remodal-close`, `remodal-is-locked`,
  `remodal-bg`, and the `ember-remodal` class itself. (The bare single-word
  tokens beside them are **not** preserved — see
  [Theme changes](#breaking-the-bare-single-word-class-hooks-are-retired).)
- **`data-test-id` hooks**: `modalWindow`, `openButton`, `openLink`,
  `linkButton`, `confirmButton`, `cancelButton`, `nativeClose`, `title`, `text`,
  `yielded` — plus `modalWrapper`, which is new (2.x had no test hook on the
  wrapper).

## New in 3.0

- `m.isOpen` for lazy content, and `m.openAction` / `m.closeAction` /
  `m.confirmAction` / `m.cancelAction` for `{{on}}` on your own elements.
- `@onBeforeOpen` — return `false` to veto opening.
- `@ariaLabel`, `@ariaLabelledBy` and `@closeButtonLabel` — the naming options.
- `@hasCustomKeyboardExit` — how you declare that your block content provides
  the way out, which is what makes `@closeOnEscape={{false}}` honorable for a
  modal whose exit the addon did not render.
- `@legacyClassNames` — the opt-in bridge that re-emits the retired bare class
  tokens.
- A live, read-only `state` on the handle returned by the service.
- **Stacked modals**: opening a modal from within another modal works naturally
  via the top layer, and the scroll lock is reference-counted across them.
- **`ember-remodal/test-support`**: `setupRemodal`, `resetRemodalScrollLock`,
  `setRemodalAnimationDisabled`, `remodalDialog`, `remodalDialogs`.
- Animations suppressed under `prefers-reduced-motion: reduce`, a
  `forced-colors: active` block, and the whole palette exposed as CSS custom
  properties.
- Full TypeScript types and Glint signatures, importable from `ember-remodal`.
