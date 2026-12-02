import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { ErButton } from '#src/index.ts';
// demo-hide

// The demo rendering test checks for content instead of a dialog in this example.
export const noDialog = true;
// demo-show

export default class ErButtonDirect extends Component {
  @tracked clicks = 0;

  handleClick = (): void => {
    // A direct import has no modal action attached; @onClick is all it runs.
    this.clicks += 1;
  };

  <template>
    {{! With no @destination, the button appears here. The native button
        receives keyboard focus and ErButton forwards its click to handleClick. }}
    <ErButton @onClick={{this.handleClick}}>
      <button type="button" class="demo-button">Say hello</button>
    </ErButton>
    <p>Clicks: {{this.clicks}}</p>
  </template>
}
