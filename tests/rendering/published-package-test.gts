import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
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

// Imported by PACKAGE NAME on purpose. Every other test in this suite reaches
// for `#src/*`, which is why nothing here exercised `package.json#exports`, the
// the built component and the public helper state together — the gap
// that let a published-declarations bug survive a fully green local run.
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
    assert.strictEqual(document.body.style.paddingRight, '');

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
    assert.dom(document.documentElement).doesNotHaveClass('remodal-is-locked');
    assert.strictEqual(document.body.style.paddingRight, '');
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
