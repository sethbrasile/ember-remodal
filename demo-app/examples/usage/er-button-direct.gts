import Component from '@glimmer/component';
import { service } from '@ember/service';
import { ErButton } from '#src/index.ts';
// demo-hide
import type DemoToastsService from '../../services/demo-toasts.ts';

// The demo rendering test checks for content instead of a dialog in this example.
export const noDialog = true;
// demo-show

export default class ErButtonDirect extends Component {
  // demo-hide
  @service('demo-toasts') declare toasts: DemoToastsService;
  // demo-show

  handleClick = (): void => {
    // A direct import has no modal action attached. This demo shows a toast on click.
    this.toasts.push('ErButton clicked directly');
  };

  <template>
    {{! With no @destination, the button appears here. The native button
        receives keyboard focus and ErButton forwards its click to handleClick. }}
    <ErButton @onClick={{this.handleClick}}>
      <button type="button" class="demo-button">Say hello</button>
    </ErButton>
  </template>
}
