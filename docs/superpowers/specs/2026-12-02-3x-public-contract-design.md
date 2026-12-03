# The ember-remodal 3.x public contract

December 2, 2026 · er-9jj.2 · Approved by Seth at revision `ca958bc`

## The service result

Seth selected a five-member handle. The 2.19 migration warning promises callers can chain open and close on the resolved modal. The migration guide also promises its state. Keeping confirm and cancel preserves the direct calls and callback error handling described in the beta.0 changelog.

```ts
export interface RemodalHandle {
  readonly state: ModalState;
  open(): Promise<RemodalHandle>;
  close(): Promise<RemodalHandle>;
  confirm(): Promise<RemodalHandle>;
  cancel(): Promise<RemodalHandle>;
}
```

The published declarations use TypeScript's erased `this: void` parameter on each operation so a caller can detach and invoke it. Each operation still takes zero arguments.

Both service methods resolve to this handle. Keep their names, optional arguments, defaults, native promise behavior and rejection for an unregistered name. A handle stays bound to its rendered instance even when a newer modal registers under the same name. Successive calls on that instance resolve to the same object. Its tracked state is live through all four phases. Preserve settlement on veto, interruption and teardown. A fulfilled open can therefore have a state other than `opened`.

Direct confirm and cancel invoke the corresponding callback and honor the existing close option. A synchronous callback throw can be caught by awaiting the direct call. A later rejection from an async callback follows the existing error-reporting path. A plain close supplies no reason. Confirm and cancel supply their respective close reasons internally. Keep the existing callback signatures, yielded actions and DOM error handling.

### Approaches considered

Returning the full component would commit 3.x to its option lookup, DOM references and event handlers. The smaller handle with open, close and state would cover the 2.19 warning but drop the two direct methods described in beta.0. Seth chose the five members above.

**Implementation proposal.** Use a narrow TypeScript interface over the existing instance. Keep the component's identity and bound methods. The interface defines what applications may rely on in JavaScript and TypeScript. Privacy for instance members is enforced in declarations. JavaScript reflection can still observe implementation details. A separate wrapper would require identity caching and forwarding tracked reads. Eliminate accidental public members from the exported declarations as well, so importing the component class cannot recover the old API. Preserve the existing behavior of calls on retained handles during teardown. The supported lifetime is the rendered instance. The builder can choose private fields, module-local functions or internal modules for cross-class access. In particular, private template access must still compile under Glint.

## Component and service members

These groups account for the component's own non-private members in beta.0. The ordinary Ember construction and destruction hooks continue to serve the framework.

| Member or group | 3.x contract |
| --- | --- |
| `state`, `open`, `close`, `confirm`, `cancel` | The five handle members above. Expose a read-only state, zero-argument operations and narrow promise results through the public class types as well. Keep reason-bearing close logic internal. |
| `isOpen`, `openAction`, `closeAction`, `confirmAction`, `cancelAction` | Public on the yielded block value only. The yield also keeps the contextual components `open`, `confirm`, `cancel`. |
| `remodal`, `serviceOverrides`, `dialogElement`, `openButtonTarget`, `opt` | Internal service integration, DOM and option resolution. |
| `name`, `forService`, `modifier`, `title`, `ariaLabel`, `ariaLabelledBy`, `closeButtonLabel`, `text`, `linkButton`, `openLink`, `openButton`, `cancelButton`, `confirmButton` | Internal getters. The corresponding documented arguments and option keys stay public. |
| `closeOnEscape`, `closeOnCancel`, `closeOnConfirm`, `closeOnOutsideClick`, `disableForeground`, `disableNativeClose`, `hasCustomKeyboardExit`, `legacyClassNames`, `disableAnimation` | Internal getters. Preserve the public options and behavior. |
| `titleId`, `labelledById`, `labelAttribute`, `hasAccessibleName`, `animationState`, `stateClass` | Internal rendering and diagnostics. |
| `registerDialog`, `attachOpenButtonTarget`, `handleOpenClick`, `handleWrapperMouseDown`, `handleWrapperClick`, `handleNativeCancel`, `handleDialogClose` | Internal modifiers and DOM handlers. |
| `constructor`, `willDestroy` | Framework lifecycle. Applications render and destroy the component through Ember. |

The injected service exposes `open(name?, options?)` and `close(name?)`. Its registration, deregistration and option merging are internal. Preserve the documented Glint signatures and both components' template arguments, blocks and element types. The button’s instance members `handleClick` and `auditFocusableContent` are internal. Treat the delegating span's `.er-button` class as internal. Apps can place their own class on the focusable control in the block. Keep the documented styling hooks and selectors.

## Package entry points

Paths below are relative to `ember-remodal`. Make the root the preferred import in examples. Keep the documented deep imports for existing applications and classic resolver re-exports.

| Entry | Exports |
| --- | --- |
| Package root | Default and named `EmberRemodal`, named `ErButton` and `RemodalService`. Types: `RemodalHandle`, `ModalState`, `CloseReason`, `EmberRemodalArgs`, `EmberRemodalOptions`, `EmberRemodalSignature`, `EmberRemodalYield`, `ErButtonSignature`. |
| `components/ember-remodal` | Default component and its existing public domain and signature types (the root's component types above, excluding the new handle and the button signature). |
| `components/ember-remodal/er-button` | Default button and `ErButtonSignature`. |
| `services/remodal` | Default service. Consumers import the new handle type from the root. |
| `test-support` | `setupRemodal`, `remodalDialog`, `remodalDialogs`, `resetRemodalScrollLock`, `setRemodalAnimationDisabled`. Types: `RemodalTestAssert`, `RemodalTestHooks`, `SetupRemodalOptions`. |
| `template-registry` | Default Glint registry interface through a types-only export. Runtime import fails at the package boundary. |
| `styles/ember-remodal.css` | The shipped stylesheet and its existing declaration. |
| `package.json`, `addon-main.js` | Package metadata and the CommonJS addon shim hook. |

Use explicit entries for the shipped files. Internal implementation modules, the `/index` aliases and `/_app_/*` are outside the import contract. Keep classic app-tree files available at the paths in `ember-addon.app-js`. Embroider reverse-resolves each target through the public deep import, so the deep path and the app-tree target must resolve to the same file. Each wrapper re-exports its named class from the root. Move or encapsulate the three raw `*ForTesting` functions, `ScrollLockState` and the button focusability predicate so consumers cannot import them through a public module. Keep the singleton state shared by the published helpers and the component.

## Beta.1 migration and verification

The beta.1 changelog, README and migration guide should show a chained close such as `await remodal.open('editor').then(modal => modal.close())`, explain the five members, and point readers to the root type. Route instance option writes to component arguments or `service.open(name, options)`. Use the yielded `m.isOpen` in templates and `handle.state` in app code. Direct users of alias paths to the corresponding public entry. Point tests at the public reset and animation helpers. For scroll-lock leak detection use `setupRemodal`; the raw state reader is internal. Document the types-only registry import. Preserve the published migration-guide anchors.

Verify from a packed tarball that the handle supports chained calls, rejects writes to state at type-check time, and hides the internal members through both the handle and the imported component/service declarations. Check public runtime exports and types, blocked alias and implementation paths, and rejection of a runtime registry import. Exercise the classic re-exports through the shipped metadata. In the browser, cover identity, state transitions, confirmation, cancellation, callback errors and yields. The existing lint, full browser suite and published-package gate must pass before beta.1.
