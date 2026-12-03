# 3.x public contract implementation plan

> Execute with superpowers:subagent-driven-development. Use an Opus implementer for each task and review the tasks in order on `pending/3.0-final`.

**Goal.** Ship the five-member modal handle and expose exactly the supported imports.

**Architecture.** Keep the rendered component as the resolved object. Narrow its declarations and the service result. Move inter-module operations behind internal imports. Enforce the package boundary through the published manifest and verify it in an installed tarball.

**Stack.** Ember, Glint, TypeScript, Rollup, pnpm, QUnit and Chrome.

**Spec.** [Approved public contract](../specs/2026-12-02-3x-public-contract-design.md).

## Global constraints

- Preserve `readonly state` and bound, zero-argument `open()`, `close()`, `confirm()` and `cancel()`, all returning `Promise<RemodalHandle>`.
- Retain duplicate-name stacking, per-instance identity, existing option precedence, callback semantics, supported Ember versions, Glint template names, migration guide anchors and documented CSS hooks.
- Use the approved spec's complete member and import tables. This work ends on the pending branch. Version changes, release candidates and registry operations belong to the release beads.

## Review focus

| Condition | Expected result | Task |
| --- | --- | --- |
| A second instance registers the same name | A previously obtained handle still controls its original instance | 1 |
| Direct confirm throws or a returned callback promise rejects | Preserve the distinction between direct rejection, observed async errors and DOM actions | 1 |
| A consumer imports the concrete class | Chaining still returns the narrow handle, state is read-only and implementation members are inaccessible | 1 |
| A classic host resolves via app-js metadata | All three re-exports resolve to the correct public class in the installed package | 2 |
| App code and test helpers use different supported entry points | They reach the same animation and scroll-lock state | 2 |

### Task 1 · er-9jj.3 · Narrow the instance and service API

Work in `src/components/ember-remodal.gts`, `src/components/ember-remodal/er-button.gts`, `src/services/remodal.ts`, `src/index.ts`, an internal registry module and the affected unit/rendering tests. Update `scripts/publish-gate/consumer-types.ts`, `scripts/publish-gate/consumer-smoke.mjs`, `README.md`, `MIGRATION.md` and `CHANGELOG.md`.

- [x] Extend the consumer type fixture first. Import `RemodalHandle` from the root. Assert its exact keys, the four operation signatures, both service results, and the concrete component's return types. Use checked negative assertions for writing state, passing a reason to close, and accessing the internal members of the component, button and service. Run `pnpm verify:published-package` and record the failing contract.
- [x] Introduce the approved interface. Use a private tracked field behind the state getter. Preserve the bound functions, move reason-bearing close into a private operation, and keep deferred resolution on the original instance. Make getters and template handlers private according to the spec.
- [x] Keep registration internal and scoped to each service. Use an internal registry entry to connect component option application to named lookup. Preserve the microtask before the tracked write, option merging, duplicate-name warning, shadow restoration, and out-of-order removal. Update unit fixtures to exercise internal registration separately from app-facing types. Replace the packed smoke's use of public registration with public behavior checks and retain the stack coverage in rendering/unit tests.
- [x] Exercise a retained handle across duplicate-name registration. Assert `await first.close() === first` while the second modal remains open. Exercise direct confirm and cancel with close enabled and disabled and a synchronous callback throw. Keep the existing async-error, race, veto, destruction and template-action coverage. Move private-field inspection in tests behind local test instrumentation only where the behavior cannot be asserted through the DOM.
- [x] Document the five members, live state, chained close, direct callback errors, option-write migration and template-only yields. Mark the beta.1 note unreleased. Run `pnpm lint`, `pnpm test` and the packed-consumer gate. If the old wildcard makes the coverage check stop on a newly built internal file, record that exact failure for task 2 and run the type fixture separately against the installed tarball. Keep the coverage check intact. Review and commit this task before starting task 2.

### Task 2 · er-9jj.4 · Make the package entry points explicit

Work in `package.json`, `src/test-support/index.ts`, the component and button modules, internal modules under `src/-private/`, `tests/rendering/published-package-test.gts`, the publish-gate fixtures, `scripts/verify-published-package.mjs`, and the migration docs. Use task 1's handle and service declarations as the packed type baseline.

- [x] Add red boundary checks to the installed consumer. Assert exact public module names, root/deep class identity, and `ERR_PACKAGE_PATH_NOT_EXPORTED` for the registry at runtime, both index aliases, direct app-tree paths and an actual internal module. Keep positive registry type coverage. Assert the component and button modules omit raw testing and focusability exports.
- [x] Replace both wildcard exports with the nine literal entries in the spec, including `./styles/ember-remodal.css` and types-only `./template-registry`. Preserve the CommonJS addon hook, CSS declaration and the three physical app-tree files. Test each app-tree file via its manifest target and verify its default export matches the public class.
- [x] Share one internal implementation of scroll-lock and animation state between component and test helpers. Move the button focusability predicate off its public module. Update source tests and keep internal files outside the public exports and classic app-tree re-exports. Verify lock acquisition, cleanup, and test animation configuration using the packaged component and supported helpers.
- [x] Update the package verification script's coverage checks for explicit exports. Keep the independent tarball install, positive and negative type assertions, and runtime smoke. Document alias replacements, the type-only registry import, the public helpers and the internal wrapper class in the unreleased migration notes.
- [x] Run `pnpm lint`, `pnpm test`, `pnpm verify:published-package`, and `pnpm build:demo`. Inspect the packed file list and the final diff. Record results and commit references on both beads and update the release table.

## Independent consumer verification

Both the Ember 5.8 compatibility build and Ember 6.12 strict build rejected the first beta.1 candidate at `b147b60`. Embroider reverse-resolves the files in `ember-addon.app-js` through the package export map when it merges the addon into an application. Loading a physical file in the package gate did not exercise that step.

- [x] Route the three supported deep imports to those same app-tree files. Each wrapper re-exports its class from the root. Verify that every metadata target resolves from its public specifier and retains class identity.
- [x] Pack a replacement from a clean commit, install those exact bytes into both hosts and run the browser tests.

Clean package commit `3a16e53` passed in both independent hosts. The final whole-branch review and scoped re-review are complete. See the release table for the exact artifact.
