import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, clearRender } from '@ember/test-helpers';
import PublishedDefault, {
  EmberRemodal as PublishedNamed,
  ErButton as PublishedRootButton,
  RemodalService as PublishedRootService,
} from 'ember-remodal';
import PublishedComponent from 'ember-remodal/components/ember-remodal';
import PublishedButton from 'ember-remodal/components/ember-remodal/er-button';
import PublishedService from 'ember-remodal/services/remodal';
import {
  resetRemodalScrollLock as publishedResetScrollLock,
  setRemodalAnimationDisabled as publishedSetAnimationDisabled,
  setupRemodal as publishedSetupRemodal,
} from 'ember-remodal/test-support';
import SourceComponent from '#src/components/ember-remodal.gts';
import SourceService from '#src/services/remodal.ts';
import { scrollLockState as sourceScrollLockState } from '#src/-private/shared-state.ts';

// The three physical files `package.json#ember-addon.app-js` maps, loaded by
// the real bundler (Vite) rather than the Node smoke's runtime stubs. The
// tarball gate validates the manifest itself; this only checks that each
// re-export resolves through `exports` to the same class as the root.
const appJs = import.meta.glob<unknown>(
  [
    '../../dist/_app_/components/ember-remodal.js',
    '../../dist/_app_/components/ember-remodal/er-button.js',
    '../../dist/_app_/services/remodal.js',
  ],
  { eager: true, import: 'default' },
);

// Imported by PACKAGE NAME on purpose. Every other test in this suite reaches
// for `#src/*`, so without this file nothing would exercise
// `package.json#exports`, the built component and the public helper state
// together. That gap once let a published-declarations bug survive a fully
// green local run.
//
// `node_modules/ember-remodal` is a symlink created by scripts/link-self.mjs,
// and `pnpm test` builds `dist/` before it builds the test app, so these
// specifiers resolve exactly the way a consumer's bundler resolves them:
// through `exports`, into `dist/`.

module('Rendering | the published package surface', function (hooks) {
  setupRenderingTest(hooks);
  // Deliberately the PUBLISHED setupRemodal: the built copy of the addon has its
  // own module-level scroll-lock state, distinct from the `#src` copy every
  // other module uses, and only the built copy's own test-support entry point
  // can reset it.
  publishedSetupRemodal(hooks);

  test('the package specifiers resolve to the built copy, not back to src', function (assert) {
    // The decisive check. An `exports` map that had been short-circuited by a
    // bundler alias back to `src` would make these the same module instance, and
    // the whole point of this file would evaporate silently.
    assert.notStrictEqual(
      PublishedComponent,
      SourceComponent,
      'ember-remodal/components/ember-remodal is a different module instance than #src (i.e. it came from dist/)',
    );
    assert.notStrictEqual(
      PublishedService,
      SourceService,
      'and so is the service',
    );
  });

  test('the root entry point re-exports the same classes as the deep entries', function (assert) {
    assert.strictEqual(
      PublishedDefault,
      PublishedComponent,
      'the root default is ember-remodal/components/ember-remodal',
    );
    assert.strictEqual(
      PublishedNamed,
      PublishedComponent,
      'and so is the named EmberRemodal export',
    );
    assert.strictEqual(
      PublishedRootButton,
      PublishedButton,
      'the root ErButton is ember-remodal/components/ember-remodal/er-button',
    );
    assert.strictEqual(
      PublishedRootService,
      PublishedService,
      'the root RemodalService is ember-remodal/services/remodal',
    );
  });

  test('the bundled classic app-tree files re-export the root classes', function (assert) {
    assert.strictEqual(
      appJs['../../dist/_app_/components/ember-remodal.js'],
      PublishedDefault,
      'app-js components/ember-remodal is the root default',
    );
    assert.strictEqual(
      appJs['../../dist/_app_/components/ember-remodal/er-button.js'],
      PublishedRootButton,
      'app-js components/ember-remodal/er-button is the root ErButton',
    );
    assert.strictEqual(
      appJs['../../dist/_app_/services/remodal.js'],
      PublishedRootService,
      'app-js services/remodal is the root RemodalService',
    );
  });

  test('the built component renders and opens like the source one', async function (assert) {
    // Not a duplicate of the rest of the suite: it proves the BUILT artifact is
    // functional — templates compiled, decorators transformed, the CSS side
    // effect resolvable — rather than merely importable.
    await render(
      <template>
        <PublishedComponent @openButton="Open" @title="From the package" />
      </template>,
    );

    assert.dom('[data-test-id="title"]').hasText('From the package');

    await click('[data-test-id="openButton"]');
    assert.dom('[data-test-id="modalWindow"]').hasClass('remodal-is-opened');

    await click('[data-test-id="nativeClose"]');
    assert.dom('[data-test-id="modalWindow"]').hasClass('remodal-is-closed');
  });

  test('the built component registers with a service from another copy', async function (assert) {
    // Two installed copies of the addon: the host resolves `service:remodal` to
    // the #src class (tests/test-helper.ts), while this component is the built
    // one. Each copy has its own registry module, so registration must live on
    // the service instance — a module-local map left the source service unable
    // to see the built modal, a regression from beta.0.
    const service = this.owner.lookup('service:remodal');
    assert.true(service instanceof SourceService, 'the host service is #src');
    const keysBefore = Object.keys(service);

    await render(
      <template>
        <PublishedComponent
          @forService={{true}}
          @name="cross-copy"
          @title="Cross copy"
        />
      </template>,
    );

    const opened = await service.open('cross-copy');
    assert.true(
      opened instanceof PublishedComponent,
      'the source service resolves to the built modal',
    );
    assert.dom('[data-test-id="modalWindow"]').hasClass('remodal-is-opened');

    const closed = await service.close('cross-copy');
    assert.strictEqual(closed, opened, 'both calls resolve to the same handle');
    assert.dom('[data-test-id="modalWindow"]').hasClass('remodal-is-closed');

    assert.deepEqual(
      Object.keys(service),
      keysBefore,
      'registration added no enumerable member to the service',
    );

    await clearRender();
    await assert.rejects(
      service.open('cross-copy'),
      /not rendered/,
      'tearing the built modal down unregistered it from the source service',
    );
  });

  test('resetRemodalScrollLock releases the lock the built component holds', async function (assert) {
    // Two modals, because removing the class alone would pass even if the
    // helper and the component kept separate holder sets. Only a SHARED reset
    // empties the component's own set, so the next open is the 0 → 1 edge that
    // engages the lock again.
    await render(
      <template>
        <PublishedComponent data-test-a @openButton="Open A" @title="A" />
        <PublishedComponent data-test-b @openButton="Open B" @title="B" />
      </template>,
    );

    await click('[data-test-a] [data-test-id="openButton"]');
    assert
      .dom(document.documentElement)
      .hasClass('remodal-is-locked', 'the built component acquired the lock');
    assert.strictEqual(
      sourceScrollLockState().holders,
      0,
      'in the built copy of the state, not the #src one',
    );

    publishedResetScrollLock();
    assert
      .dom(document.documentElement)
      .doesNotHaveClass('remodal-is-locked', 'the published reset released it');

    await click('[data-test-b] [data-test-id="openButton"]');
    assert
      .dom(document.documentElement)
      .hasClass(
        'remodal-is-locked',
        "the reset emptied the component's holders, so the next open locked again",
      );

    await click('[data-test-b] [data-test-id="nativeClose"]');
    assert
      .dom(document.documentElement)
      .doesNotHaveClass('remodal-is-locked', 'closing the holder releases it');

    // A was dropped by the reset; closing it must neither relock nor throw.
    await click('[data-test-a] [data-test-id="nativeClose"]');
    // Padding restoration is covered by the source scroll-lock tests.
    assert.dom(document.documentElement).doesNotHaveClass('remodal-is-locked');
  });

  test('setRemodalAnimationDisabled switches the built component', async function (assert) {
    publishedSetAnimationDisabled(true);
    await render(<template><PublishedComponent @title="Fast" /></template>);
    assert
      .dom('[data-test-id="modalWrapper"]')
      .hasClass('disable-animation', 'the built component read the switch');
    // setupRemodal's afterEach turns it back off; this keeps the test
    // self-contained even if that hook changes.
    publishedSetAnimationDisabled(false);
  });
});

module(
  'Rendering | the published package surface | setupRemodal({ disableAnimation: true })',
  function (hooks) {
    setupRenderingTest(hooks);
    publishedSetupRemodal(hooks, { disableAnimation: true });

    test('the setup option reaches both rendered animation targets', async function (assert) {
      await render(
        <template>
          <PublishedComponent @openButton="Open" @title="Fast" />
        </template>,
      );
      assert.dom('[data-test-id="modalWrapper"]').hasClass('disable-animation');
      assert.dom('[data-test-id="modalWindow"]').hasClass('disable-animation');
      await click('[data-test-id="openButton"]');
      assert.dom('[data-test-id="modalWindow"]').hasClass('remodal-is-opened');
      await click('[data-test-id="nativeClose"]');
    });
  },
);
