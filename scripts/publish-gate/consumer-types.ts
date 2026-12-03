/**
 * The TYPE half of the publish gate: the file a consumer would write if they
 * imported everything this addon publishes.
 *
 * Compiled by `scripts/verify-published-package.mjs` inside a throwaway fixture
 * project, against `ember-remodal` installed from a real `npm pack` tarball,
 * with `skipLibCheck: false` so the bodies of the shipped `.d.ts` files are
 * actually checked. This repo's own `tsconfig.json` maps `ember-remodal*` back
 * to `src/` on purpose (a fresh clone must be able to lint without building),
 * which is exactly why nothing here may reuse it.
 *
 * Every import below carries a BINDING (named, default or namespace). A
 * side-effect-only `import 'x'` is not usable as a gate: TypeScript does not
 * report an unresolvable module for one, so such an import passes even when the
 * entry point does not exist. The runner enforces the binding rule.
 *
 * The runner counts an import as covering a public entry only when it is NOT
 * under `@ts-expect-error`. Suppressed imports are negatives: each one is a
 * single-line namespace import whose only possible error is "cannot resolve",
 * so the directive goes unused (and fails the gate) if the path ever resolves.
 */

import EmberRemodalDefault, {
  EmberRemodal,
  ErButton,
  RemodalService,
} from 'ember-remodal';
import type {
  CloseReason,
  EmberRemodalArgs,
  EmberRemodalOptions,
  EmberRemodalSignature,
  EmberRemodalYield,
  ErButtonSignature as RootErButtonSignature,
  ModalState,
  RemodalHandle,
} from 'ember-remodal';

import {
  remodalDialog,
  remodalDialogs,
  resetRemodalScrollLock,
  setRemodalAnimationDisabled,
  setupRemodal,
} from 'ember-remodal/test-support';
import type {
  RemodalTestAssert,
  RemodalTestHooks,
  SetupRemodalOptions,
} from 'ember-remodal/test-support';

import EmberRemodalComponent from 'ember-remodal/components/ember-remodal';
import ErButtonComponent from 'ember-remodal/components/ember-remodal/er-button';
import type { ErButtonSignature } from 'ember-remodal/components/ember-remodal/er-button';
import RemodalServiceEntry from 'ember-remodal/services/remodal';
import type Registry from 'ember-remodal/template-registry';

// Namespace views of the runtime entries. `typeof` a module namespace lists its
// VALUE exports only, so the exact-key checks below pin each module's runtime
// surface, and `Module.Name` type references probe its type exports.
import type * as RootModule from 'ember-remodal';
import type * as ComponentModule from 'ember-remodal/components/ember-remodal';
import type * as ButtonModule from 'ember-remodal/components/ember-remodal/er-button';
import type * as ServiceModule from 'ember-remodal/services/remodal';
import type * as TestSupportModule from 'ember-remodal/test-support';

// The README tells consumers to import this specifier. A namespace import
// rather than `import 'ember-remodal/styles/ember-remodal.css'` on purpose: the
// side-effect form cannot fail, this form does unless `exports` gives the
// stylesheet entry a `types` condition that resolves.
import * as stylesheet from 'ember-remodal/styles/ember-remodal.css';

import manifest from 'ember-remodal/package.json' with { type: 'json' };

// Framework base classes, so the shape checks below can subtract what every
// component and service inherits and see only what this addon adds.
import type Component from '@glimmer/component';
import type Service from '@ember/service';

// `addon-main.js` is the build-time hook ember-cli requires from Node. It is
// deliberately untyped — no app's TypeScript ever sees it — and this pins that:
// if it ever grows a declaration, the unused directive fails the gate and the
// decision gets revisited instead of drifting. The runner does not count this
// as positive coverage (the directive would also accept "cannot resolve"); the
// entry is marked `types: false` in the smoke, which proves it loads.
// @ts-expect-error -- untyped by design
import addonMain from 'ember-remodal/addon-main.js';

// Paths outside the nine-entry contract must not resolve for TypeScript either.
// The runner requires one of these for every `BLOCKED_SPECIFIERS` entry in
// `consumer-smoke.mjs`; the smoke proves each one's file really ships.
// @ts-expect-error -- the root `/index` alias is not exported
import type * as BlockedRootIndex from 'ember-remodal/index';
// @ts-expect-error -- the test-support `/index` alias is not exported
import type * as BlockedTestSupportIndex from 'ember-remodal/test-support/index';
// @ts-expect-error -- the classic app tree is reached through app-js metadata
import type * as BlockedAppComponent from 'ember-remodal/_app_/components/ember-remodal';
// @ts-expect-error -- the classic app tree is reached through app-js metadata
import type * as BlockedAppButton from 'ember-remodal/_app_/components/ember-remodal/er-button';
// @ts-expect-error -- the classic app tree is reached through app-js metadata
import type * as BlockedAppService from 'ember-remodal/_app_/services/remodal';
// @ts-expect-error -- internal implementation modules are not exported
import type * as BlockedRegistry from 'ember-remodal/-private/registry';
// @ts-expect-error -- the raw scroll-lock/animation state stays internal
import type * as BlockedSharedState from 'ember-remodal/-private/shared-state';
// @ts-expect-error -- the button's focusability predicate stays internal
import type * as BlockedFocusable from 'ember-remodal/-private/focusable';

// Exported so that no "declared but never read" diagnostic can land on the
// import lines above and satisfy their directives instead.
export type BlockedSpecifiers = [
  typeof BlockedRootIndex,
  typeof BlockedTestSupportIndex,
  typeof BlockedAppComponent,
  typeof BlockedAppButton,
  typeof BlockedAppService,
  typeof BlockedRegistry,
  typeof BlockedSharedState,
  typeof BlockedFocusable,
];

// --- the shapes, not just the specifiers -------------------------------------

/** Exact type equality, including `readonly` and optionality. */
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
function expectTrue<T extends true>(): T | undefined {
  return undefined;
}

// The resolved modal: exactly five members, and nothing else.
expectTrue<
  Equal<keyof RemodalHandle, 'state' | 'open' | 'close' | 'confirm' | 'cancel'>
>();
expectTrue<Equal<RemodalHandle['state'], ModalState>>();
expectTrue<Equal<RemodalHandle['open'], () => Promise<RemodalHandle>>>();
expectTrue<Equal<RemodalHandle['close'], () => Promise<RemodalHandle>>>();
expectTrue<Equal<RemodalHandle['confirm'], () => Promise<RemodalHandle>>>();
expectTrue<Equal<RemodalHandle['cancel'], () => Promise<RemodalHandle>>>();
expectTrue<
  Equal<Pick<RemodalHandle, 'state'>, { readonly state: ModalState }>
>();

// The service resolves to the handle, keeps its optional arguments, and
// exposes nothing else of its own.
declare const service: RemodalService;
expectTrue<
  Equal<
    RemodalService['open'],
    (name?: string, opts?: EmberRemodalOptions) => Promise<RemodalHandle>
  >
>();
expectTrue<
  Equal<RemodalService['close'], (name?: string) => Promise<RemodalHandle>>
>();
expectTrue<
  Equal<Exclude<keyof RemodalService, keyof Service>, 'open' | 'close'>
>();
const opened: Promise<RemodalHandle> = service.open('checkout', {
  title: 'Checkout',
});
const closed: Promise<RemodalHandle> = service.close('checkout');
// The chained close the 2.19 deprecation warning promised.
const chained: Promise<RemodalHandle> = service
  .open('editor')
  .then((modal) => modal.close());

declare const handle: RemodalHandle;
const state: ModalState = handle.state;
const reason: CloseReason | undefined = undefined;

// Importing the concrete classes recovers nothing the handle hides.
declare const modal: EmberRemodal;
const handleFromClass: RemodalHandle = modal;
expectTrue<
  Equal<
    Exclude<keyof EmberRemodal, keyof Component<EmberRemodalSignature>>,
    keyof RemodalHandle
  >
>();
expectTrue<Equal<EmberRemodal['state'], ModalState>>();
expectTrue<Equal<EmberRemodal['open'], () => Promise<RemodalHandle>>>();
expectTrue<Equal<EmberRemodal['close'], () => Promise<RemodalHandle>>>();
expectTrue<Equal<EmberRemodal['confirm'], () => Promise<RemodalHandle>>>();
expectTrue<Equal<EmberRemodal['cancel'], () => Promise<RemodalHandle>>>();
expectTrue<
  Equal<ReturnType<EmberRemodalComponent['open']>, Promise<RemodalHandle>>
>();
expectTrue<
  Equal<Exclude<keyof ErButton, keyof Component<ErButtonSignature>>, never>
>();
expectTrue<Equal<RootErButtonSignature, ErButtonSignature>>();

// Exact runtime exports per entry. An extra value — a `*ForTesting` seam, the
// button's focusability predicate — fails these as surely as a missing one.
expectTrue<
  Equal<
    keyof typeof RootModule,
    'default' | 'EmberRemodal' | 'ErButton' | 'RemodalService'
  >
>();
expectTrue<Equal<keyof typeof ComponentModule, 'default'>>();
expectTrue<Equal<keyof typeof ButtonModule, 'default'>>();
expectTrue<Equal<keyof typeof ServiceModule, 'default'>>();
expectTrue<
  Equal<
    keyof typeof TestSupportModule,
    | 'remodalDialog'
    | 'remodalDialogs'
    | 'resetRemodalScrollLock'
    | 'setRemodalAnimationDisabled'
    | 'setupRemodal'
  >
>();

// The deep entries declare the same classes as the root.
expectTrue<Equal<typeof ComponentModule.default, typeof EmberRemodal>>();
expectTrue<Equal<typeof ButtonModule.default, typeof ErButton>>();
expectTrue<Equal<typeof ServiceModule.default, typeof RemodalService>>();
expectTrue<Equal<typeof RootModule.default, typeof EmberRemodal>>();

// The component entry keeps its existing domain and signature types.
export type ComponentEntryTypes = [
  ComponentModule.CloseReason,
  ComponentModule.EmberRemodalArgs,
  ComponentModule.EmberRemodalOptions,
  ComponentModule.EmberRemodalSignature,
  ComponentModule.EmberRemodalYield,
  ComponentModule.ModalState,
  ButtonModule.ErButtonSignature,
];

// Types that must not be importable from any public module. Each element is a
// qualified reference into a namespace that resolves positively above, so the
// only error it can raise is "has no exported member".
export type AbsentTypeExports = [
  // @ts-expect-error -- the scroll-lock snapshot is internal
  ComponentModule.ScrollLockState,
  // @ts-expect-error -- and not re-exported by test support
  TestSupportModule.ScrollLockState,
  // @ts-expect-error -- or by the root
  RootModule.ScrollLockState,
  // @ts-expect-error -- consumers take the handle type from the root
  ComponentModule.RemodalHandle,
  // @ts-expect-error -- not from the service entry either
  ServiceModule.RemodalHandle,
  // @ts-expect-error -- the button signature lives on the button entry
  ComponentModule.ErButtonSignature,
];

declare const button: ErButton;

// Each line must stay an error; an unused directive fails the gate.
function negativeAssertions(): void {
  // @ts-expect-error -- state is read-only on the handle
  handle.state = 'opened';
  // @ts-expect-error -- and on the concrete class
  modal.state = 'opened';
  // @ts-expect-error -- close reasons are internal
  void handle.close('confirmation');
  // @ts-expect-error -- on the concrete class too
  void modal.close('cancellation');
  // @ts-expect-error -- the handle is not the component
  void handle.args;
  // @ts-expect-error -- option resolution is internal
  void modal.opt('title');
  // @ts-expect-error -- service overrides are internal
  modal.serviceOverrides = { title: 'x' };
  // @ts-expect-error -- DOM references are internal
  void modal.dialogElement;
  // @ts-expect-error -- yielded to the block only
  void modal.isOpen;
  // @ts-expect-error -- yielded to the block only
  void modal.closeAction;
  // @ts-expect-error -- option getters are internal
  void modal.closeOnEscape;
  // @ts-expect-error -- naming getters are internal
  void modal.name;
  // @ts-expect-error -- DOM handlers are internal
  void modal.handleWrapperClick;
  // @ts-expect-error -- modifiers are internal
  void modal.registerDialog;
  // @ts-expect-error -- the injected service is internal
  void modal.remodal;
  // @ts-expect-error -- registration is internal
  service.register('checkout', modal);
  // @ts-expect-error -- and so is deregistration
  service.unregister('checkout', modal);
  // @ts-expect-error -- the button's click handler is internal
  void button.handleClick;
  // @ts-expect-error -- and so is its focusability audit
  void button.auditFocusableContent;
}

declare const args: EmberRemodalArgs;
const options: EmberRemodalOptions | undefined = args.options;
declare const signature: EmberRemodalSignature;
declare const yielded: EmberRemodalYield;
const isOpen: boolean = yielded.isOpen;

declare const hooks: RemodalTestHooks;
declare const assertion: RemodalTestAssert;
const setupOptions: SetupRemodalOptions = { disableAnimation: true };
setupRemodal(hooks, setupOptions);

declare const registry: Registry;
declare const buttonSignature: ErButtonSignature;

const packageName: string = manifest.name;

export const surface = {
  EmberRemodalDefault,
  EmberRemodal,
  ErButton,
  RemodalService,
  remodalDialog,
  remodalDialogs,
  resetRemodalScrollLock,
  setRemodalAnimationDisabled,
  setupRemodal,
  EmberRemodalComponent,
  ErButtonComponent,
  RemodalServiceEntry,
  stylesheet,
  addonMain,
  opened,
  closed,
  chained,
  state,
  handleFromClass,
  negativeAssertions,
  reason,
  options,
  signature,
  isOpen,
  assertion,
  registry,
  buttonSignature,
  packageName,
};
