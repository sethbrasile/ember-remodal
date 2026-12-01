import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, settled, find, waitUntil } from '@ember/test-helpers';
import { run } from '@ember/runloop';
import hbs from 'htmlbars-inline-precompile';
import { _resetWarnings } from 'ember-remodal/utils/deprecations';

/* eslint-disable no-console */
function warningIds(list) {
  return list.map(w => {
    let match = String(w).match(/\((ember-remodal\.[a-z0-9-]+)\)/);
    return match ? match[1] : null;
  }).filter(Boolean);
}

module('Integration | Component | ember-remodal deprecations', function(hooks) {
  setupRenderingTest(hooks);

  let warnings, originalWarn;

  hooks.beforeEach(function() {
    _resetWarnings();
    warnings = [];
    originalWarn = console.warn;
    console.warn = message => warnings.push(message);
  });

  hooks.afterEach(function() {
    console.warn = originalWarn;
  });

  test('warns about v3 being available', async function(assert) {
    await render(hbs`{{ember-remodal}}`);
    await settled(); // Wait for afterRender hooks to complete

    let ids = warningIds(warnings);
    // In test mode, we get v3 and disable-animation-while-testing warnings
    assert.ok(ids.includes('ember-remodal.v3-available'), `Expected v3-available, got: ${JSON.stringify(ids)}`);
  });

  test('warns about v3 only once per id, even with multiple instances', async function(assert) {
    await render(hbs`{{ember-remodal}}{{ember-remodal}}`);
    await settled();

    let ids = warningIds(warnings);
    assert.ok(ids.includes('ember-remodal.v3-available'), `Expected v3-available, got: ${JSON.stringify(ids)}`);
    assert.equal(ids.filter(id => id === 'ember-remodal.v3-available').length, 1);
  });

  test('warns about string action names', async function(assert) {
    await render(hbs`{{ember-remodal onOpen="someActionName"}}`);

    assert.ok(warningIds(warnings).includes('ember-remodal.string-actions'));
  });

  test('warns about hashTracking', async function(assert) {
    await render(hbs`{{ember-remodal hashTracking=true}}`);

    assert.ok(warningIds(warnings).includes('ember-remodal.hash-tracking'));
  });

  test('warns about class attribute in curly invocation', async function(assert) {
    await render(hbs`{{ember-remodal class="custom"}}`);

    assert.ok(warningIds(warnings).includes('ember-remodal.class-attribute'));
  });

  test('native modal access and Ember get/set share the live instance', async function(assert) {
    await render(hbs`{{ember-remodal forService=true}}`);

    let service = this.owner.lookup('service:remodal');
    let component = service.get('ember-remodal');
    let id = 'ember-remodal.modal-property';
    assert.notOk(warningIds(warnings).includes(id));
    assert.strictEqual(component.modal, null);
    assert.ok(warningIds(warnings).includes(id), 'native read warns');

    await run(() => service.open());
    let instance = component.modal;
    assert.strictEqual(instance.getState(), 'opened');
    _resetWarnings();
    warnings.length = 0;
    assert.strictEqual(component.get('modal'), instance);
    assert.ok(warningIds(warnings).includes(id), 'Ember get warns');

    let replacement = {};
    try {
      assert.strictEqual(run(() => component.set('modal', replacement)), replacement);
      assert.strictEqual(component.modal, replacement);
      assert.strictEqual(component.get('modal'), replacement);
    } finally {
      run(() => { component.modal = instance; });
    }
    assert.strictEqual(component.get('modal'), instance);
    await run(() => service.close());
  });

  test('component-via-service explains the supported promise flow', async function(assert) {
    await render(hbs`{{ember-remodal forService=true}}`);

    let service = this.owner.lookup('service:remodal');
    let component = await run(() => service.open());
    let returned = await run(() => component.close());
    assert.strictEqual(returned, component);

    let message = warnings.find(w => w.includes('(ember-remodal.component-via-service)')) || '';
    assert.ok(message.includes('service.get(name)'), 'the removed property lookup is identified');
    assert.ok(message.includes('still call open() and close()'), 'the promise result still supports both methods');
  });

  test('normal open and close emit exactly the two test-environment notices', async function(assert) {
    await render(hbs`{{ember-remodal openButton='open'}}`);
    await settled();

    await click('[data-test-id="openButton"]');
    let modal = await find('[data-test-id="modalWindow"]');
    await waitUntil(() => modal.classList.contains('remodal-is-opened'));

    await click('.remodal-close');
    await settled();

    assert.deepEqual(warningIds(warnings).sort(), [
      'ember-remodal.disable-animation-while-testing',
      'ember-remodal.v3-available'
    ]);
  });

  test('silenceDeprecations suppresses all warnings', async function(assert) {
    let env = this.owner.resolveRegistration('config:environment');
    let previous = env['ember-remodal'];
    env['ember-remodal'] = { silenceDeprecations: true };

    try {
      await render(hbs`{{ember-remodal hashTracking=true forService=true}}{{ember-remodal/er-button}}`);
      this.owner.lookup('service:remodal').get('title');
      assert.deepEqual(warningIds(warnings), []);
    } finally {
      env['ember-remodal'] = previous;
    }
  });

  test('warns about service option alias get', async function(assert) {
    await render(hbs`{{ember-remodal forService=true}}`);

    this.owner.lookup('service:remodal').get('title');

    assert.ok(warningIds(warnings).includes('ember-remodal.service-option-aliases'));
  });

  test('warns about service option alias set and still delegates', async function(assert) {
    await render(hbs`{{ember-remodal forService=true}}`);

    let service = this.owner.lookup('service:remodal');
    run(() => service.set('text', 'x'));

    assert.ok(warningIds(warnings).includes('ember-remodal.service-option-aliases'));
    assert.equal(service.get('ember-remodal.text'), 'x');
  });

  test('service open/close round-trip does not warn component-via-service', async function(assert) {
    await render(hbs`{{ember-remodal forService=true}}`);
    await settled();

    let service = this.owner.lookup('service:remodal');
    let modalEl = find('[data-test-id="modalWindow"]');

    await run(() => service.open());
    await waitUntil(() => modalEl.classList.contains('remodal-is-opened'));

    await run(() => service.close());
    await waitUntil(() => modalEl.classList.contains('remodal-is-closed'));

    let ids = warningIds(warnings);
    assert.ok(ids.includes('ember-remodal.v3-available'));
    assert.notOk(ids.includes('ember-remodal.component-via-service'));
  });

  test('warns when opening an unrendered name', async function(assert) {
    await render(hbs`{{ember-remodal forService=true}}`);

    let service = this.owner.lookup('service:remodal');
    assert.throws(() => service.open('nope'), /not rendered/);

    assert.ok(warningIds(warnings).includes('ember-remodal.open-on-unrendered-name'));
  });

  test('warns when invoking er-button directly', async function(assert) {
    await render(hbs`{{#ember-remodal/er-button}}x{{/ember-remodal/er-button}}`);
    await settled();

    assert.ok(warningIds(warnings).includes('ember-remodal.er-button-direct'));
  });

  test('yielded er-buttons do not warn er-button-direct', async function(assert) {
    await render(hbs`
      {{#ember-remodal as |m|}}
        {{#m.open}}<button type="button">o</button>{{/m.open}}
      {{/ember-remodal}}
    `);

    assert.notOk(warningIds(warnings).includes('ember-remodal.er-button-direct'));
  });
});
