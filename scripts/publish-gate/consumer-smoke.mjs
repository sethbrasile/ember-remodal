/**
 * The RUNTIME half of the publish gate: imports every entry point of the
 * INSTALLED package and asserts what each one actually hands back.
 *
 * Runs inside the throwaway fixture project that
 * `scripts/verify-published-package.mjs` builds, against `ember-remodal`
 * installed from a real `npm pack` tarball — never against `src/`, never
 * against this repo's `node_modules`. Every specifier below is written the way
 * a consumer writes it, so `package.json#exports` is what resolves them.
 *
 * ENTRIES lists the public imports and their expected exports. BLOCKED_SPECIFIERS
 * covers aliases and implementation files that the package boundary must reject.
 *
 * A negative only passes on `ERR_PACKAGE_PATH_NOT_EXPORTED`. Any other failure
 * (a missing file, a syntax error, an unknown extension) is reported, because
 * "it threw" is not the same as "the boundary refused it".
 */
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PACKAGE = 'ember-remodal';

/**
 * @typedef {'module' | 'types-only' | 'asset' | 'json' | 'cjs-hook'} EntryKind
 */

/**
 * Every entry point a consumer can reach, and what it must provide. For
 * `module` entries, `exports` is the EXACT runtime export list: an extra name
 * (a `*ForTesting` seam, the button's focusability predicate) fails the gate
 * just like a missing one.
 *
 * `types: false` marks an entry that is deliberately untyped; the runner then
 * requires `consumer-types.ts` to import it under `@ts-expect-error` instead of
 * as a positive.
 */
export const ENTRIES = [
  {
    specifier: 'ember-remodal',
    kind: 'module',
    exports: {
      default: 'function',
      EmberRemodal: 'function',
      ErButton: 'function',
      RemodalService: 'function',
    },
  },
  {
    specifier: 'ember-remodal/test-support',
    kind: 'module',
    exports: {
      remodalDialog: 'function',
      remodalDialogs: 'function',
      resetRemodalScrollLock: 'function',
      setRemodalAnimationDisabled: 'function',
      setupRemodal: 'function',
    },
  },
  {
    specifier: 'ember-remodal/components/ember-remodal',
    kind: 'module',
    exports: { default: 'function' },
  },
  {
    specifier: 'ember-remodal/components/ember-remodal/er-button',
    kind: 'module',
    exports: { default: 'function' },
  },
  {
    specifier: 'ember-remodal/services/remodal',
    kind: 'module',
    exports: { default: 'function' },
  },
  {
    // Types-only by design: `template-registry.ts` is excluded from the rollup
    // entry points because building it emits an empty chunk, and its `exports`
    // entry carries only a `types` condition. A runtime import must therefore
    // be refused by the package boundary itself.
    specifier: 'ember-remodal/template-registry',
    kind: 'types-only',
  },
  {
    // README tells consumers to import this specifier directly.
    specifier: 'ember-remodal/styles/ember-remodal.css',
    kind: 'asset',
    // Identity only, not appearance: the theme's own contents are pinned by
    // the test suite, and a gate that restates them just breaks twice.
    contains: ['.remodal', '--ember-remodal-'],
  },
  { specifier: 'ember-remodal/package.json', kind: 'json' },
  { specifier: 'ember-remodal/addon-main.js', kind: 'cjs-hook', types: false },
];

/**
 * Paths outside the contract that a 2.x/3.0-beta consumer could have written,
 * each with the file that physically backs it in the tarball. The file must
 * exist, so the rejection is proven to come from `exports` rather than from a
 * file that simply was not built. The runner also requires `consumer-types.ts`
 * to assert each one fails to resolve for TypeScript.
 */
export const BLOCKED_SPECIFIERS = [
  { specifier: 'ember-remodal/index', file: 'dist/index.js' },
  {
    specifier: 'ember-remodal/test-support/index',
    file: 'dist/test-support/index.js',
  },
  {
    specifier: 'ember-remodal/_app_/components/ember-remodal',
    file: 'dist/_app_/components/ember-remodal.js',
  },
  {
    specifier: 'ember-remodal/_app_/components/ember-remodal/er-button',
    file: 'dist/_app_/components/ember-remodal/er-button.js',
  },
  {
    specifier: 'ember-remodal/_app_/services/remodal',
    file: 'dist/_app_/services/remodal.js',
  },
  // Actual internal implementation modules.
  {
    specifier: 'ember-remodal/-private/registry',
    file: 'dist/-private/registry.js',
  },
  {
    specifier: 'ember-remodal/-private/shared-state',
    file: 'dist/-private/shared-state.js',
  },
  {
    specifier: 'ember-remodal/-private/focusable',
    file: 'dist/-private/focusable.js',
  },
];

/**
 * The classic resolver metadata: each `ember-addon.app-js` key, the root export
 * its physical target must re-export, and the public deep specifier that must
 * resolve to that same physical target. Embroider's `mergeMaps` reverse-maps
 * every app-js target through `exports` (`externalName`) and fails the host
 * build when no public specifier reaches it.
 */
const APP_JS = Object.freeze({
  './components/ember-remodal.js': {
    rootName: 'EmberRemodal',
    specifier: 'ember-remodal/components/ember-remodal',
  },
  './components/ember-remodal/er-button.js': {
    rootName: 'ErButton',
    specifier: 'ember-remodal/components/ember-remodal/er-button',
  },
  './services/remodal.js': {
    rootName: 'RemodalService',
    specifier: 'ember-remodal/services/remodal',
  },
});

const require = createRequire(import.meta.url);
const failures = [];
const checked = [];
/** Module namespaces by specifier, for the identity checks. */
const namespaces = new Map();

function check(label, condition, detail) {
  if (condition) {
    checked.push(label);
  } else {
    failures.push(`${label}: ${detail}`);
  }
}

function firstLine(error) {
  return String(error?.message ?? error).split('\n')[0];
}

function sameList(actual, expected) {
  return (
    actual.length === expected.length &&
    actual.every((value, index) => value === expected[index])
  );
}

/** The installed package's directory, located through its own `exports`. */
function packageDir() {
  return dirname(fileURLToPath(import.meta.resolve(`${PACKAGE}/package.json`)));
}

/**
 * Passes only if importing `specifier` is refused by `package.json#exports`.
 * Success, or any other error code, is a failure with the reason spelled out.
 */
async function expectNotExported(label, specifier) {
  try {
    await import(specifier);
  } catch (error) {
    check(
      label,
      error.code === 'ERR_PACKAGE_PATH_NOT_EXPORTED',
      `expected ERR_PACKAGE_PATH_NOT_EXPORTED, got ${error.code ?? error.name}: ${firstLine(error)}`,
    );
    return;
  }
  failures.push(`${label}: "${specifier}" resolved and loaded`);
}

async function checkModule(entry) {
  const namespace = await import(entry.specifier);
  namespaces.set(entry.specifier, namespace);

  const expected = Object.keys(entry.exports).sort();
  const actual = Object.keys(namespace).sort();
  check(
    `${entry.specifier} exports exactly [${expected.join(', ')}]`,
    sameList(actual, expected),
    `got [${actual.join(', ')}]`,
  );

  for (const [name, expectedType] of Object.entries(entry.exports)) {
    check(
      `${entry.specifier} → ${name}`,
      typeof namespace[name] === expectedType,
      `expected a ${expectedType}, got ${typeof namespace[name]}`,
    );
  }
}

async function checkTypesOnly(entry) {
  await expectNotExported(
    `${entry.specifier} (types-only) has no runtime module`,
    entry.specifier,
  );
}

async function checkAsset(entry) {
  const url = import.meta.resolve(entry.specifier);
  const contents = await readFile(fileURLToPath(url), 'utf8');
  check(
    `${entry.specifier} (asset)`,
    contents.length > 0,
    'resolved to an empty file',
  );
  for (const needle of entry.contains) {
    check(
      `${entry.specifier} contains ${needle}`,
      contents.includes(needle),
      'the published stylesheet no longer contains it',
    );
  }
}

async function checkJson(entry) {
  const manifest = await import(entry.specifier, { with: { type: 'json' } });
  check(
    entry.specifier,
    manifest.default?.name === 'ember-remodal',
    `expected the addon manifest, got name=${manifest.default?.name}`,
  );
}

function checkCjsHook(entry) {
  const shim = require(entry.specifier);
  check(
    entry.specifier,
    typeof shim === 'object' && shim !== null && shim.name === 'ember-remodal',
    `expected the v1 addon shim descriptor, got ${JSON.stringify(shim)?.slice(0, 120)}`,
  );
}

/** The root and the deep entries hand back the same class objects. */
function checkClassIdentity() {
  const root = namespaces.get(PACKAGE);
  if (!root) {
    failures.push('class identity: the root entry did not load');
    return;
  }
  check(
    `${PACKAGE}: default === EmberRemodal`,
    root.default === root.EmberRemodal,
    'the default and named component exports are different objects',
  );
  for (const [specifier, rootName] of [
    ['ember-remodal/components/ember-remodal', 'EmberRemodal'],
    ['ember-remodal/components/ember-remodal/er-button', 'ErButton'],
    ['ember-remodal/services/remodal', 'RemodalService'],
  ]) {
    const deep = namespaces.get(specifier);
    check(
      `${specifier} default === root ${rootName}`,
      deep !== undefined && deep.default === root[rootName],
      deep ? 'the deep import is a different class object' : 'did not load',
    );
  }
}

/**
 * Classic hosts reach the app tree through `ember-addon.app-js`. Each mapped
 * file must physically ship under `dist/_app_/`, re-export the same class as
 * the root, AND be the file its public deep specifier resolves to: Embroider
 * (`ModuleResolver.mergeMaps` → `externalName`) reverse-maps each app-js target
 * through `exports`, and a target no public specifier reaches fails real host
 * builds with "not accessible from outside the package". Loading the file by
 * URL alone does not prove that, so the gate checks the resolution too.
 */
async function checkAppJs() {
  const dir = packageDir();
  const manifest = JSON.parse(
    await readFile(join(dir, 'package.json'), 'utf8'),
  );
  const appJs = manifest['ember-addon']?.['app-js'] ?? {};
  const root = namespaces.get(PACKAGE);
  if (!root) {
    failures.push('app-js: the root entry did not load');
  }

  const expectedKeys = Object.keys(APP_JS).sort();
  const actualKeys = Object.keys(appJs).sort();
  check(
    `ember-addon.app-js maps exactly [${expectedKeys.join(', ')}]`,
    sameList(actualKeys, expectedKeys),
    `got [${actualKeys.join(', ')}]`,
  );

  for (const [key, { rootName, specifier }] of Object.entries(APP_JS)) {
    const label = `app-js ${key}`;
    const target = appJs[key];
    if (typeof target !== 'string') {
      failures.push(`${label}: no target in ember-addon.app-js`);
      continue;
    }
    const file = resolve(dir, target);
    const inPackage = relative(dir, file).split(sep).join('/');
    if (!inPackage.startsWith('dist/_app_/') || !existsSync(file)) {
      failures.push(
        `${label}: target ${target} is not a shipped file under dist/_app_/`,
      );
      continue;
    }
    const fileUrl = pathToFileURL(file).href;
    let resolved;
    try {
      resolved = import.meta.resolve(specifier);
    } catch (error) {
      failures.push(
        `${label}: public specifier ${specifier} does not resolve — ${error.code ?? error.name}: ${firstLine(error)}`,
      );
    }
    if (resolved !== undefined) {
      check(
        `${label}: ${specifier} resolves to the app-js target ${target}`,
        resolved === fileUrl,
        `it resolves to ${resolved}, so Embroider cannot reverse-map ${target} to a public specifier`,
      );
    }
    try {
      const namespace = await import(fileUrl);
      check(
        `${label} → ${target} exports exactly [default]`,
        sameList(Object.keys(namespace), ['default']),
        `got [${Object.keys(namespace).join(', ')}]`,
      );
      const deep = namespaces.get(specifier) ?? (await import(specifier));
      check(
        `${label}: ${specifier} and ${target} hand back the same class`,
        typeof namespace.default === 'function' &&
          deep.default === namespace.default,
        'the deep specifier and the app-js target export different objects',
      );
      if (!root) {
        continue;
      }
      check(
        `${label} → ${target} re-exports root ${rootName}`,
        namespace.default === root[rootName],
        `its default export is not the root ${rootName} class`,
      );
    } catch (error) {
      failures.push(
        `${label}: ${target} failed to load — ${error.code ?? error.name}: ${firstLine(error)}`,
      );
    }
  }
}

/** The named out-of-contract paths: shipped on disk, refused by `exports`. */
async function checkBlockedSpecifiers() {
  const dir = packageDir();
  for (const { specifier, file } of BLOCKED_SPECIFIERS) {
    if (!existsSync(join(dir, file))) {
      // Without the file, a rejection would prove nothing about the boundary.
      failures.push(
        `${specifier} (blocked): ${file} is not in the tarball, so this negative check is vacuous — update BLOCKED_SPECIFIERS`,
      );
      continue;
    }
    await expectNotExported(`${specifier} (blocked)`, specifier);
  }
}

/**
 * Returns the rejection reason if `run()` hands back a rejected promise, or a
 * marker string describing what it did instead (threw synchronously, resolved,
 * or returned something that is not a promise).
 */
async function rejectionOf(run) {
  let result;
  try {
    result = run();
  } catch (error) {
    return `threw synchronously: ${error?.message}`;
  }
  if (!(result instanceof Promise)) {
    return `returned ${typeof result}, not a promise`;
  }
  try {
    await result;
    return 'resolved';
  } catch (error) {
    return error;
  }
}

/**
 * The service through `dist/`, using only what an application can call.
 * Registration is internal in 3.x — a rendered `<EmberRemodal @forService>`
 * registers itself — so the gate proves the registration API is NOT reachable
 * and that the two public methods reject (rather than throw) for a name no
 * rendered modal answers to. The duplicate-name stack is covered by the
 * rendering and unit suites, which can render real modals.
 */
async function checkServiceRegistry() {
  const { RemodalService } = await import('ember-remodal');
  const service = new RemodalService();

  for (const member of ['register', 'unregister', 'lookup', 'modals']) {
    check(
      `RemodalService: no public ${member}`,
      !(member in service),
      `the service exposes "${member}", but registration is internal in 3.x`,
    );
  }

  for (const [label, run, name] of [
    ['open(name)', () => service.open('checkout'), 'checkout'],
    ['close(name)', () => service.close('checkout'), 'checkout'],
    ['open()', () => service.open(), 'ember-remodal'],
    ['close()', () => service.close(), 'ember-remodal'],
  ]) {
    const outcome = await rejectionOf(run);
    check(
      `RemodalService: ${label} with nothing rendered rejects`,
      outcome instanceof Error &&
        outcome.message.includes(`"${name}"`) &&
        /can not be opened because it is not rendered/.test(outcome.message),
      `expected a rejection naming "${name}" with the not-rendered diagnostic, got ${
        outcome instanceof Error ? outcome.message : outcome
      }`,
    );
  }
}

async function main() {
  // Registered here rather than at module scope so that the runner can import
  // this file purely to read `ENTRIES` for its coverage check.
  const { register } = await import('node:module');
  register('./ember-runtime-stubs.mjs', import.meta.url);

  for (const entry of ENTRIES) {
    try {
      switch (entry.kind) {
        case 'module':
          await checkModule(entry);
          break;
        case 'types-only':
          await checkTypesOnly(entry);
          break;
        case 'asset':
          await checkAsset(entry);
          break;
        case 'json':
          await checkJson(entry);
          break;
        case 'cjs-hook':
          checkCjsHook(entry);
          break;
        default:
          failures.push(`${entry.specifier}: unknown entry kind`);
      }
    } catch (error) {
      failures.push(
        `${entry.specifier}: ${error.code ?? error.name} — ${error.message.split('\n')[0]}`,
      );
    }
  }

  for (const [label, run] of [
    ['class identity', checkClassIdentity],
    ['app-js', checkAppJs],
    ['blocked specifiers', checkBlockedSpecifiers],
  ]) {
    try {
      await run();
    } catch (error) {
      failures.push(
        `${label}: ${error.code ?? error.name} — ${firstLine(error)}`,
      );
    }
  }

  try {
    await checkServiceRegistry();
  } catch (error) {
    failures.push(
      `RemodalService behavior: ${error.code ?? error.name} — ${error.message.split('\n')[0]}`,
    );
  }

  if (failures.length > 0) {
    console.error(
      `\nsmoke: ${failures.length} failure(s) importing the published package:\n`,
    );
    for (const failure of failures) console.error(`  ✗ ${failure}`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `smoke: ${checked.length} assertions passed across ${ENTRIES.length} published entry points.`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}
