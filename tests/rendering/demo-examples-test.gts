import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, getRootElement } from '@ember/test-helpers';
import { setupRemodal } from '#src/test-support/index.ts';
import type { ComponentLike } from '@glint/template';
import DemoToastsService from '../../demo-app/services/demo-toasts.ts';
import {
  installCommand,
  stylesheetImport,
} from '../../demo-app/package-examples.ts';
import {
  name,
  publishConfig,
  exports as packageExports,
} from '../../package.json';
import componentSource from '../../src/components/ember-remodal.gts?raw';

interface DemoExampleModule {
  default: ComponentLike;
  noDialog?: boolean;
}

const examples = import.meta.glob<DemoExampleModule>(
  '../../demo-app/examples/**/*.gts',
  { eager: true },
);

const snippets = import.meta.glob<HighlightedSource>(
  [
    '../../demo-app/examples/**/*.{ts,gts}',
    '../../demo-app/app.gts',
    '../../demo-app/styles/*.css',
    '../../src/styles/*.css',
  ],
  { eager: true, query: '?highlight', import: 'default' },
);

module('Rendering | demo examples', function (hooks) {
  setupRenderingTest(hooks);
  setupRemodal(hooks, { disableAnimation: true });

  hooks.beforeEach(function () {
    this.owner.register('service:demo-toasts', DemoToastsService);
  });

  test('display and clipboard use the public package imports', function (assert) {
    assert.true(Object.keys(snippets).length >= Object.keys(examples).length);
    for (const [path, snippet] of Object.entries(snippets)) {
      const document = new DOMParser().parseFromString(
        snippet.html,
        'text/html',
      );
      assert.strictEqual(
        document.querySelector('code')?.textContent,
        snippet.text,
        path,
      );
      assert.false(snippet.text.includes('#src'), path);
    }
    const sample = snippets['../../demo-app/examples/testing/example-test.ts'];
    assert.true(sample?.text.includes('assert.true(remodalDialog().open)'));
    assert.true(sample?.text.includes('assert.false(remodalDialog().open)'));
    assert.true(
      snippets['../../demo-app/app.gts']?.text.includes(
        `from '${name}/services/remodal'`,
      ),
    );
  });

  test('install instructions match the package tag and stylesheet export', function (assert) {
    assert.strictEqual(installCommand, `pnpm add ${name}@${publishConfig.tag}`);
    const css = /import '\.\.\/(.+\.css)'/.exec(componentSource)?.[1];
    assert.ok(css, 'the component imports its theme');
    assert.strictEqual(stylesheetImport, `import '${name}/${css}'`);
    assert.strictEqual(
      packageExports['./styles/ember-remodal.css'].default,
      './dist/styles/ember-remodal.css',
      'the documented stylesheet specifier is a literal export of the shipped file',
    );
    assert.strictEqual(
      stylesheetImport,
      `import '${name}/styles/ember-remodal.css'`,
      'and the demo shows exactly that specifier',
    );
  });

  for (const [path, mod] of Object.entries(examples)) {
    const Example = mod.default;

    if (mod.noDialog === true) {
      test(path, async function (assert) {
        await render(<template><Example /></template>);

        const root = getRootElement() as Element;
        assert.dom(root).exists();
        assert.true(
          root.innerHTML.trim().length > 0,
          'the rendered container is not empty',
        );
      });
    } else {
      test(path, async function (assert) {
        await render(<template><Example /></template>);

        assert.dom('[data-test-id="modalWrapper"]').exists();
      });
    }
  }
});
