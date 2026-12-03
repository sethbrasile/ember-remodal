import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import type { EmberRemodalOptions } from '#src/components/ember-remodal.gts';
// Internal on purpose: registration is not part of the app-facing surface, so
// these fixtures reach the registry module directly instead of the service.
import {
  lookupModal,
  mergeServiceOptions,
  registerModal,
  unregisterModal,
  type RegistryEntry,
  type RemodalHandle,
} from '#src/-private/registry.ts';
import {
  captureWarnings,
  lookupService,
} from '../helpers/remodal-test-helpers.ts';

/**
 * A stand-in for a rendered modal: a five-member handle plus the registry
 * entry the component would build for it. The overrides live on the fake, not
 * on the handle, exactly as they are private on the real component.
 */
class FakeModal implements RemodalHandle {
  openCalls = 0;
  closeCalls = 0;
  destroyed = false;
  overrides: EmberRemodalOptions | null = null;
  // Snapshot of the overrides as they stood when open() was called, so tests
  // can assert the service applies them BEFORE starting the transition.
  overridesAtOpen: EmberRemodalOptions | null = null;

  readonly entry: RegistryEntry = {
    handle: this,
    isDestroyed: () => this.destroyed,
    applyOptions: (options) => {
      this.overrides = mergeServiceOptions(this.overrides, options);
    },
  };

  get state(): 'closed' {
    return 'closed';
  }

  open = (): Promise<RemodalHandle> => {
    this.openCalls++;
    this.overridesAtOpen = this.overrides;
    return Promise.resolve(this);
  };

  close = (): Promise<RemodalHandle> => {
    this.closeCalls++;
    return Promise.resolve(this);
  };

  confirm = (): Promise<RemodalHandle> => Promise.resolve(this);

  cancel = (): Promise<RemodalHandle> => Promise.resolve(this);
}

module('Unit | Service | remodal', function (hooks) {
  setupTest(hooks);

  test('the service exposes no registration API', function (assert) {
    const service = lookupService(this) as unknown as Record<string, unknown>;
    for (const member of ['register', 'unregister', 'lookup', 'modals']) {
      assert.strictEqual(
        service[member],
        undefined,
        `service.${member} is not reachable`,
      );
    }
  });

  test('open() dispatches to the registered modal and resolves with it', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    const result = await service.open('a');

    assert.strictEqual(fake.openCalls, 1, 'open() called on the modal');
    assert.strictEqual(result, fake, 'resolves with the handle');
  });

  test('open() stores option overrides on the modal; omitting them leaves overrides alone', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    await service.open('a', { title: 'Hello' });
    assert.deepEqual(fake.overrides, { title: 'Hello' });

    await service.open('a');
    assert.deepEqual(
      fake.overrides,
      { title: 'Hello' },
      'previous overrides persist when open() is called without options',
    );
  });

  test('open() merges option overrides across calls instead of replacing them', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    await service.open('a', { title: 'Hello' });
    await service.open('a', { text: 'World' });

    assert.deepEqual(
      fake.overrides,
      { title: 'Hello', text: 'World' },
      'a later call merges onto, rather than replacing, earlier overrides',
    );
  });

  test('a naming option replaces the other naming overrides instead of merging with them', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    await service.open('a', { ariaLabel: 'Old label', text: 'Body' });
    await service.open('a', { title: 'New title' });

    assert.deepEqual(
      fake.overrides,
      { title: 'New title', text: 'Body' },
      'the stale ariaLabel is dropped, the non-naming override survives',
    );
  });

  test('open() applies option overrides before starting the open transition', async function (assert) {
    // The overrides write is deferred out of any active render transaction
    // (see the backtracking-rerender regression test), but it must still land
    // before open() runs or the modal animates open showing stale content.
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    await service.open('a', { title: 'Hello' });

    assert.deepEqual(
      fake.overridesAtOpen,
      { title: 'Hello' },
      'the overrides were already applied when open() ran',
    );
  });

  test('open() with options defers the write by a microtask', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    const opening = service.open('a', { title: 'Later' });
    assert.strictEqual(
      fake.overrides,
      null,
      'nothing is written synchronously, inside the render transaction',
    );
    assert.strictEqual(fake.openCalls, 0, 'and the transition has not started');

    await opening;
    assert.deepEqual(fake.overrides, { title: 'Later' });
    assert.strictEqual(fake.openCalls, 1);
  });

  test('open() with options on a modal destroyed during the microtask resolves without touching it', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    const opening = service.open('a', { title: 'Too late' });
    fake.destroyed = true;

    assert.strictEqual(await opening, fake, 'resolves with the handle');
    assert.strictEqual(fake.overrides, null, 'no options were applied');
    assert.strictEqual(fake.openCalls, 0, 'and no open was attempted');
  });

  test('close() dispatches to the registered modal', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);

    const result = await service.close('a');

    assert.strictEqual(fake.closeCalls, 1);
    assert.strictEqual(result, fake);
  });

  test('registering the same name again shadows the previous modal, and warns', async function (assert) {
    const service = lookupService(this);
    const first = new FakeModal();
    const second = new FakeModal();

    const quiet = await captureWarnings(() =>
      registerModal(service, 'a', first.entry),
    );
    const warnings = await captureWarnings(() =>
      registerModal(service, 'a', second.entry),
    );

    assert.deepEqual(quiet, [], 'the first registration does not warn');
    assert.strictEqual(warnings.length, 1, 'the duplicate warns once');
    assert.true(
      warnings[0]?.includes('already registered with the service'),
      'with the duplicate-name diagnostic',
    );

    await service.open('a');

    assert.strictEqual(first.openCalls, 0);
    assert.strictEqual(second.openCalls, 1);
  });

  test('unregistering the shadowing modal uncovers the one it shadowed', async function (assert) {
    // The registry used to be one entry per name, so tearing down the winner
    // of a duplicate-name collision left the earlier modal registered nowhere:
    // every later `service.open('a')` rejected even though a modal named "a"
    // was still on screen.
    const service = lookupService(this);
    const first = new FakeModal();
    const second = new FakeModal();

    registerModal(service, 'a', first.entry);
    await captureWarnings(() => registerModal(service, 'a', second.entry));
    unregisterModal(service, 'a', second.entry);

    const result = await service.open('a');

    assert.strictEqual(result, first, 'resolves with the survivor');
    assert.strictEqual(first.openCalls, 1, 'the shadowed modal is reachable');
    assert.strictEqual(second.openCalls, 0, 'the destroyed one is not opened');
  });

  test('a shadowed modal can be torn down without evicting the live one', async function (assert) {
    // Destruction order is not registration order: a modal in an exiting route
    // can outlive one in the application template, or vice versa.
    const service = lookupService(this);
    const first = new FakeModal();
    const second = new FakeModal();

    registerModal(service, 'a', first.entry);
    await captureWarnings(() => registerModal(service, 'a', second.entry));
    unregisterModal(service, 'a', first.entry);

    await service.open('a');
    assert.strictEqual(second.openCalls, 1, 'the top of the stack still wins');

    unregisterModal(service, 'a', second.entry);
    await assert.rejects(
      service.open('a'),
      /can not be opened because it is not rendered/,
      'the name is gone once every registration is unregistered',
    );
  });

  test('re-registering the modal already on top does not stack a duplicate or warn', async function (assert) {
    const service = lookupService(this);
    const fake = new FakeModal();

    registerModal(service, 'a', fake.entry);
    const warnings = await captureWarnings(() =>
      registerModal(service, 'a', fake.entry),
    );
    unregisterModal(service, 'a', fake.entry);

    assert.deepEqual(
      warnings,
      [],
      're-registering the same entry is not a duplicate',
    );
    await assert.rejects(
      service.open('a'),
      /can not be opened because it is not rendered/,
      'one unregister is enough to clear one instance',
    );
  });

  test('unregistering only removes the entry when the instance matches', async function (assert) {
    const service = lookupService(this);
    const registered = new FakeModal();
    const impostor = new FakeModal();

    registerModal(service, 'a', registered.entry);

    // A stale instance (e.g. a torn-down duplicate) must not evict the
    // currently registered one.
    unregisterModal(service, 'a', impostor.entry);
    await service.open('a');
    assert.strictEqual(
      registered.openCalls,
      1,
      'still registered after mismatched unregister',
    );

    unregisterModal(service, 'a', registered.entry);
    await assert.rejects(
      service.open('a'),
      /can not be opened because it is not rendered/,
      'matching unregister removes the modal',
    );
  });

  test('registries are scoped to the service they belong to', async function (assert) {
    // Keyed by service instance, so a registration under one owner (one app,
    // one test) is invisible to every other.
    const service = lookupService(this);
    const otherService = {};
    const fake = new FakeModal();

    registerModal(otherService, 'a', fake.entry);

    assert.strictEqual(lookupModal(otherService, 'a'), fake.entry);
    assert.strictEqual(lookupModal(service, 'a'), undefined);
    await assert.rejects(
      service.open('a'),
      /can not be opened because it is not rendered/,
      'the service does not see modals registered with another service',
    );
    // Unregistering from the wrong service is a no-op, not an eviction.
    unregisterModal(service, 'a', fake.entry);
    assert.strictEqual(lookupModal(otherService, 'a'), fake.entry);
    unregisterModal(otherService, 'a', fake.entry);
    assert.strictEqual(lookupModal(otherService, 'a'), undefined);
  });

  test('open() and close() reject helpfully for unknown names', async function (assert) {
    // They must REJECT, not throw synchronously: an assert() in the lookup
    // fired before open() could return, so `service.open('typo').catch(…)`
    // never caught in dev while it did in production.
    const service = lookupService(this);

    await assert.rejects(
      service.open('missing'),
      /The requested modal, "missing" can not be opened/,
    );

    await assert.rejects(
      service.close('missing'),
      /The requested modal, "missing" can not be opened/,
    );
  });
});
