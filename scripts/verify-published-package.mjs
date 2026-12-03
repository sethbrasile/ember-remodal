/**
 * The publish gate: makes the TARBALL the unit under test.
 *
 * Everything else in this repo verifies build *inputs*. `pnpm test` runs against
 * `src` (with one specifier pointed at `dist`), `lint:types` type-checks `src`
 * through a `paths` mapping that sends `ember-remodal*` right back to `src`, and
 * `attw`/`publint`/`check-declaration-deps` check that entry points *resolve* —
 * not that what they resolve to is correct. The gap that leaves is the one this
 * closes: a published `.d.ts` that is semantically broken, an `exports` entry
 * whose file was never built, or a named export that quietly vanished from
 * `dist/` all pass every one of those checks.
 *
 * So: `npm pack`, install the tarball into a throwaway project OUTSIDE this
 * repo, and there —
 *
 *   1. check coverage: the tarball's literal `exports` keys must equal the
 *      nine public entries in the runtime fixture (pattern keys are never
 *      expanded; any wildcard key is reported as unexpected), every export target
 *      must ship, and both fixture files must cover the contract — positively
 *      for each public entry, negatively (under `@ts-expect-error`) for each
 *      blocked path;
 *   2. type-check `consumer-types.ts` with `skipLibCheck: false`, reporting the
 *      diagnostics that belong to the fixture or to `ember-remodal` itself;
 *   3. run `consumer-smoke.mjs`, which imports every entry at runtime and
 *      asserts what each one hands back.
 *
 * Usage:
 *   node ./scripts/verify-published-package.mjs [--keep]
 *
 * `--keep` leaves the fixture project on disk and prints its path, which is how
 * you debug a red gate.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import ts from 'typescript';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const gateDir = join(root, 'scripts', 'publish-gate');
const keep = process.argv.includes('--keep');

const FIXTURE_FILES = [
  'consumer-types.ts',
  'consumer-smoke.mjs',
  'ember-runtime-stubs.mjs',
  'tsconfig.json',
];

/**
 * Versions the fixture installs alongside the tarball, pinned to whatever THIS
 * repo resolved. A floating range here would make the gate's result depend on
 * the day it ran; taking the repo's own versions means CI (a `--frozen-lockfile`
 * install) and a local run check the same thing.
 *
 * `@glint/ember-tsc` matters more than it looks: it exact-pins its own copy of
 * `@glint/template`, and two copies of that package in one tree are nominally
 * distinct types. That is why `@glint/template` is an OPTIONAL PEER of this
 * addon rather than a dependency — as a dependency it resolved independently,
 * and the second copy turned every `WithBoundArgs` in the published yield type
 * into a `TS2344` for anyone type-checking with `skipLibCheck: false`.
 */
const FIXTURE_DEPENDENCIES = [
  '@ember/app-tsconfig',
  '@glimmer/component',
  '@glint/ember-tsc',
  'ember-source',
  'typescript',
];

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    ...options,
  });
}

/** Thrown rather than `process.exit`ed, so the fixture still gets cleaned up. */
class GateFailure extends Error {
  constructor(heading, details) {
    super(heading);
    this.name = 'GateFailure';
    this.details = details;
  }
}

function fail(heading, details) {
  throw new GateFailure(heading, details);
}

/** The version of `name` this repo actually installed. */
async function installedVersion(name) {
  const manifest = JSON.parse(
    await readFile(join(root, 'node_modules', name, 'package.json'), 'utf8'),
  );
  return manifest.version;
}

/** Every string target reachable through (possibly nested) export conditions. */
function flattenTargets(value) {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(flattenTargets);
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(flattenTargets);
  }
  return [];
}

/** Literal export targets (every condition) that are missing from the tarball. */
function missingExportTargets(packageDir, manifest) {
  const missing = [];
  for (const [key, value] of Object.entries(manifest.exports)) {
    if (key.includes('*')) continue;
    for (const target of flattenTargets(value)) {
      if (!existsSync(join(packageDir, target))) {
        missing.push(`exports["${key}"] → ${target} — not in the tarball`);
      }
    }
  }
  return missing;
}

/** A suppressed import proves a path is blocked and cannot count as a positive. */
function typeImports(source) {
  const file = ts.createSourceFile(
    'consumer-types.ts',
    source,
    ts.ScriptTarget.Latest,
  );
  const lines = source.split('\n');
  const bound = new Set();
  const suppressed = new Set();
  const problems = [];
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause) continue;
    const specifier = statement.moduleSpecifier.text;
    const { line } = file.getLineAndCharacterOfPosition(
      statement.getStart(file),
    );
    const previous = (lines[line - 1] ?? '').trim();
    if (/^\/\/\s*@ts-ignore\b/.test(previous)) {
      problems.push(`${specifier} — use a checked @ts-expect-error assertion`);
    } else if (/^\/\/\s*@ts-expect-error\b/.test(previous)) {
      suppressed.add(specifier);
    } else {
      bound.add(specifier);
    }
  }
  return { bound, suppressed, problems };
}

async function main() {
  console.log('publish gate: packing…');
  const packDir = mkdtempSync(join(tmpdir(), 'ember-remodal-pack-'));
  const packed = JSON.parse(
    run('npm', ['pack', '--json', '--pack-destination', packDir], {
      cwd: root,
    }),
  );
  const tarball = join(packDir, packed[0].filename);
  console.log(
    `publish gate: packed ${packed[0].filename} (${packed[0].files.length} files, ${(packed[0].size / 1024).toFixed(1)} kB)`,
  );

  const fixture = mkdtempSync(join(tmpdir(), 'ember-remodal-publish-gate-'));

  try {
    if (!relative(root, fixture).startsWith('..')) {
      fail('the fixture project must live outside this repository', [fixture]);
    }

    const dependencies = { 'ember-remodal': `file:${tarball}` };
    for (const name of FIXTURE_DEPENDENCIES) {
      dependencies[name] = await installedVersion(name);
    }

    await writeFile(
      join(fixture, 'package.json'),
      `${JSON.stringify(
        {
          name: 'ember-remodal-publish-gate-fixture',
          private: true,
          version: '0.0.0',
          type: 'module',
          dependencies,
        },
        null,
        2,
      )}\n`,
    );
    for (const file of FIXTURE_FILES) {
      await copyFile(join(gateDir, file), join(fixture, file));
    }

    console.log('publish gate: installing the tarball into a fresh project…');
    // npm, not pnpm: a consumer's flat `node_modules` is where a second copy of
    // a transitively-pinned package shows up, and that is a failure mode this
    // gate exists to see.
    try {
      run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], {
        cwd: fixture,
        stdio: ['ignore', 'inherit', 'inherit'],
      });
    } catch {
      fail('the packed tarball does not install into a fresh project', [
        'see the npm output above',
      ]);
    }

    const installed = join(fixture, 'node_modules', 'ember-remodal');
    const manifest = JSON.parse(
      await readFile(join(installed, 'package.json'), 'utf8'),
    );

    // The fixture lists the supported imports. A wildcard in the manifest is
    // an unexpected key even if it currently happens to serve just one file.
    const { ENTRIES, BLOCKED_SPECIFIERS } = await import(
      pathToFileURL(join(gateDir, 'consumer-smoke.mjs')).href
    );
    const contract = new Set(ENTRIES.map((entry) => entry.specifier));
    const required = new Set(
      Object.keys(manifest.exports).map((key) =>
        key === '.' ? manifest.name : `${manifest.name}/${key.slice(2)}`,
      ),
    );
    const gaps = missingExportTargets(installed, manifest);
    for (const specifier of required) {
      if (!contract.has(specifier))
        gaps.push(`Unexpected export: ${specifier}`);
    }
    for (const specifier of contract) {
      if (!required.has(specifier)) gaps.push(`Missing export: ${specifier}`);
    }

    // The type fixture: public entries positively, blocked paths negatively.
    const { bound, suppressed, problems } = typeImports(
      await readFile(join(gateDir, 'consumer-types.ts'), 'utf8'),
    );
    gaps.push(...problems);
    for (const entry of ENTRIES) {
      const { specifier } = entry;
      if (entry.types === false) {
        if (!suppressed.has(specifier)) {
          gaps.push(
            `${specifier} — untyped by design; consumer-types.ts must import it under @ts-expect-error to pin that`,
          );
        }
      } else if (!bound.has(specifier)) {
        gaps.push(
          `${specifier} — missing an unsuppressed import with a binding in consumer-types.ts`,
        );
      }
    }
    for (const { specifier } of BLOCKED_SPECIFIERS) {
      if (!suppressed.has(specifier)) {
        gaps.push(
          `${specifier} — blocked, but consumer-types.ts does not assert that it fails to resolve`,
        );
      }
    }
    for (const specifier of bound) {
      const ours =
        specifier === manifest.name ||
        specifier.startsWith(`${manifest.name}/`);
      if (ours && !contract.has(specifier)) {
        gaps.push(
          `${specifier} — imported as a positive by consumer-types.ts but not in the public contract`,
        );
      }
    }

    if (gaps.length > 0) {
      fail(
        `${gaps.length} gap(s) between the tarball, the public contract and the gate`,
        gaps,
      );
    }
    console.log(
      `publish gate: exports serve exactly the ${contract.size} public entry points, all covered by both fixture files; ${BLOCKED_SPECIFIERS.length} blocked paths asserted.`,
    );

    // 2. Types.
    console.log('publish gate: type-checking with skipLibCheck: false…');
    let tscOutput = '';
    let tscExited = false;
    try {
      tscOutput = run(
        'npx',
        ['tsc', '--noEmit', '--pretty', 'false', '-p', 'tsconfig.json'],
        { cwd: fixture },
      );
    } catch (error) {
      // A non-zero exit is the expected shape here (third-party diagnostics
      // under skipLibCheck: false); the diagnostics are what we parse.
      tscExited = true;
      tscOutput = `${error.stdout ?? ''}${error.stderr ?? ''}`;
    }

    // An empty non-zero run means tsc never ran (npx failed, process killed).
    // Without this, "no diagnostics" would read as "types clean".
    if (tscExited && !tscOutput.trim()) {
      fail('tsc did not run in the fixture project', [
        'the type-check exited non-zero and produced no output',
      ]);
    }

    const ours = [];
    let ignored = 0;
    let keeping = false;
    for (const line of tscOutput.split('\n')) {
      const start = line.match(/^(\S[^(]*)\((\d+),(\d+)\): (error|warning) /);
      if (start) {
        const file = start[1].split(sep).join('/');
        // Third-party libraries never opted into `skipLibCheck: false`; today
        // ember-source's own types and `@glimmer/*` report ~200 diagnostics
        // under it. Ours are the fixture's and the package under test's.
        keeping =
          !file.startsWith('node_modules/') ||
          file.startsWith('node_modules/ember-remodal/');
        if (!keeping) ignored += 1;
      } else if (/^error TS/.test(line)) {
        // Config-level errors have no file and are always ours.
        keeping = true;
      }
      if (keeping && line.trim()) ours.push(line);
    }

    if (ours.length > 0) {
      fail('the published types do not check against a consumer', ours);
    }
    console.log(
      `publish gate: types clean (${ignored} third-party lib diagnostics ignored).`,
    );

    // 3. Runtime.
    console.log('publish gate: importing every entry point at runtime…');
    try {
      run('node', ['consumer-smoke.mjs'], {
        cwd: fixture,
        stdio: ['ignore', 'inherit', 'inherit'],
      });
    } catch {
      fail('the published package does not behave when imported', [
        'see the smoke output above',
      ]);
    }

    console.log('\n✓ publish gate: the packed tarball is consumable.\n');
  } catch (error) {
    if (!(error instanceof GateFailure)) throw error;
    console.error(`\n✗ publish gate: ${error.message}\n`);
    for (const detail of error.details) console.error(`  - ${detail}`);
    console.error('');
    process.exitCode = 1;
  } finally {
    if (keep) {
      console.log(`publish gate: fixture kept at ${fixture}`);
      console.log(`publish gate: tarball kept at ${tarball}`);
    } else {
      rmSync(fixture, { recursive: true, force: true });
      rmSync(packDir, { recursive: true, force: true });
    }
  }
}

await main();
