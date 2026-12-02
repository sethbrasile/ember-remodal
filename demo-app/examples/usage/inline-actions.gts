import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import EmberRemodal from '#src/components/ember-remodal.gts';
import type { CloseReason } from '#src/components/ember-remodal.gts';

export default class InlineActions extends Component {
  @tracked events: string[] = [];

  record(event: string): void {
    this.events = [...this.events, event];
  }

  handleOpen = (): void => {
    this.record('onOpen');
  };

  handleConfirm = (): void => {
    this.record('onConfirm');
  };

  handleCancel = (): void => {
    this.record('onCancel');
  };

  handleClose = (reason?: CloseReason): void => {
    this.record(`onClose (reason: ${reason ?? 'none'})`);
  };

  <template>
    <EmberRemodal
      @openButton="Open modal with actions"
      @openButtonClasses="demo-button"
      @title="Watch the hooks fire"
      @text="Confirm, cancel, or close this modal with Escape, a backdrop click or ✕, then check the list under the button."
      @confirmButton="Confirm"
      @cancelButton="Cancel"
      @onOpen={{this.handleOpen}}
      @onConfirm={{this.handleConfirm}}
      @onCancel={{this.handleCancel}}
      @onClose={{this.handleClose}}
    />
    {{#if this.events.length}}
      <ol class="demo-log">
        {{#each this.events as |event|}}
          <li>{{event}}</li>
        {{/each}}
      </ol>
    {{/if}}
  </template>
}
