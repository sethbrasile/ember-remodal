import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { click, render } from '@ember/test-helpers';
import { htmlSafe } from '@ember/template';
import type { SafeString } from '@ember/template';
import copyCode from '../../demo-app/modifiers/copy-code.ts';
import migrationSrc from '../../MIGRATION.md?highlight';

function trustedHtml(html: string): SafeString {
  return htmlSafe(html);
}

const MigrationArticle = <template>
  <article class="docs-markdown" {{copyCode}}>{{trustedHtml
      migrationSrc.html
    }}</article>
</template>;

module('Rendering | migration page', function (hooks) {
  setupRenderingTest(hooks);

  test('renders the two-step upgrade path with copy buttons', async function (assert) {
    await render(<template><MigrationArticle /></template>);

    assert.dom().includesText('The two-step upgrade path');
    assert.dom('.docs-markdown .demo-copy').exists();
  });

  test('guide links resolve on the demo or point to the source document', async function (assert) {
    await render(<template><MigrationArticle /></template>);
    const article = document.querySelector('.docs-markdown')!;
    const headings = [...article.querySelectorAll('h1,h2,h3,h4,h5,h6')];
    const ids = new Set(headings.map((heading) => heading.id));
    assert.false(ids.has(''), 'every heading is addressable');
    assert.strictEqual(
      ids.size,
      headings.length,
      'each heading has a unique id',
    );
    const links = [...article.querySelectorAll('a[href]')];
    const fragments = links
      .map((a) => a.getAttribute('href')!)
      .filter((href) => href.startsWith('#'));
    assert.true(fragments.length > 0);
    for (const fragment of fragments)
      assert.true(ids.has(fragment.slice(1)), fragment);
    for (const [, relative] of migrationSrc.text.matchAll(
      /\]\(((?:README|CHANGELOG)\.md[^)]*)\)/g,
    )) {
      assert
        .dom(
          `a[href="https://github.com/sethbrasile/ember-remodal/blob/master/${relative}"]`,
          article,
        )
        .exists();
    }
  });

  // ember-remodal 2.19 prints these fragments in its console warnings, as
  // links into this guide. That release cannot be edited after it ships, so a
  // renamed heading here turns a published warning into a dead link.
  test('the headings that the 2.19 warnings link to keep their ids', async function (assert) {
    await render(<template><MigrationArticle /></template>);

    for (const id of [
      'the-two-step-upgrade-path',
      'string-actions--function-arguments',
      'hashtracking-removed',
      'the-services-property-aliases-are-removed',
      'reaching-the-modal-component-through-the-service-is-removed',
      'the-modal-property-and-getstate-is-removed',
      'serviceopen--close-on-an-unrendered-name-always-reject',
      'ember-remodal-class-no-longer-merges-class',
      'er-button-the-import-path-moved-and-both-arguments-were-renamed',
      'disableanimationwhiletesting--classic-resolver-only',
    ]) {
      assert.dom(`[id="${id}"]`).exists(id);
    }
  });

  test('copy writes the code block to the clipboard', async function (assert) {
    let written = '';
    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText(text: string) {
          written = text;
          return Promise.resolve();
        },
      },
    });

    try {
      await render(<template><MigrationArticle /></template>);

      const promptPre = [
        ...document.querySelectorAll('.docs-markdown pre'),
      ].find((pre) =>
        pre.textContent?.includes('Audit this Ember app for upgrade readiness'),
      );
      const promptCopy = promptPre?.parentElement?.querySelector('.demo-copy');

      if (!(promptCopy instanceof HTMLElement)) {
        throw new Error('the readiness prompt block has a copy button');
      }

      await click(promptCopy);

      assert.true(
        written.includes('Audit this Ember app for upgrade readiness'),
        'clipboard received the readiness prompt',
      );
      assert.dom(promptCopy).hasText('Copied');
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      });
    }
  });
});
