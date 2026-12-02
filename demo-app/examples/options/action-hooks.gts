import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import EmberRemodal from '#src/components/ember-remodal.gts';
import type { CloseReason } from '#src/components/ember-remodal.gts';
import type DemoToastsService from '../../services/demo-toasts.ts';
import DemoLog from '../../components/demo-log.gts';
import { stamp } from '../../utils/stamp.ts';

export default class ActionHooks extends Component {
  @service('demo-toasts') declare toasts: DemoToastsService;

  @tracked veto = false;
  @tracked entries: string[] = [];

  // Each hook shows a toast and adds a log line. Toasts disappear after four
  // seconds, even behind an open modal; the log keeps every call.
  private report(message: string, badge?: string): void {
    this.toasts.push(message, { badge });
    const suffix = badge === undefined ? '' : ` (${badge})`;
    this.entries = [...this.entries, stamp(message + suffix)];
  }

  clearLog = (): void => {
    this.entries = [];
  };

  toggleVeto = (event: Event): void => {
    this.veto = (event.target as HTMLInputElement).checked;
  };

  handleBeforeOpen = (): boolean => {
    if (this.veto) {
      this.report('onBeforeOpen returned false');
      return false;
    }
    this.report('onBeforeOpen fired');
    return true;
  };

  handleOpen = (): void => {
    this.report('onOpen fired');
  };

  handleConfirm = (): void => {
    this.report('onConfirm fired');
  };

  handleCancel = (): void => {
    this.report('onCancel fired');
  };

  handleClose = (reason?: CloseReason): void => {
    this.report('onClose fired', reason ?? 'none');
  };

  <template>
    <label class="demo-veto">
      <input
        type="checkbox"
        checked={{this.veto}}
        {{on "change" this.toggleVeto}}
      />
      Veto opening
    </label>
    <EmberRemodal
      @openButton="Open with all five hooks"
      @openButtonClasses="demo-button"
      @title="Every hook reports in"
      @text="Confirm, cancel, or close, then check the event log below."
      @confirmButton="Confirm"
      @cancelButton="Cancel"
      @onBeforeOpen={{this.handleBeforeOpen}}
      @onOpen={{this.handleOpen}}
      @onConfirm={{this.handleConfirm}}
      @onCancel={{this.handleCancel}}
      @onClose={{this.handleClose}}
    />
    <DemoLog @entries={{this.entries}} @onClear={{this.clearLog}} />
  </template>
}
