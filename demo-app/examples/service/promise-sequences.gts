import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import EmberRemodal from '#src/components/ember-remodal.gts';
import type EmberRemodalComponent from '#src/components/ember-remodal.gts';
import type RemodalService from '#src/services/remodal.ts';
import DemoLog from '../../components/demo-log.gts';
import { stamp } from '../../utils/stamp.ts';

const FIRST = 'demo-sequence-first';
const SECOND = 'demo-sequence-second';
const PAUSE_MS = 1000;

// Resolves with the modal after a pause, so each step stays on screen long
// enough to see.
function pause(modal: EmberRemodalComponent): Promise<EmberRemodalComponent> {
  return new Promise((resolve) => setTimeout(() => resolve(modal), PAUSE_MS));
}

export default class PromiseSequences extends Component {
  @service declare remodal: RemodalService;

  @tracked entries: string[] = [];

  closeFirstThenOpenSecond = (): void => {
    void this.remodal
      .open(FIRST)
      .then(pause)
      .then((first) => first.close())
      .then(() => this.log('First closed'))
      .then(() => this.remodal.open(SECOND))
      .then(pause)
      .then((second) => second.close())
      .then(() => this.log('Second closed'));
  };

  openSecondOverFirst = (): void => {
    void this.remodal
      .open(FIRST)
      .then(pause)
      .then(() => this.remodal.open(SECOND))
      .then((second) => {
        this.log('Second opened over first');
        return pause(second);
      })
      .then((second) => second.close())
      .then(() => this.log('Second closed, first still open'));
  };

  clearLog = (): void => {
    this.entries = [];
  };

  private log(message: string): void {
    this.entries = [...this.entries, stamp(message)];
  }

  <template>
    <div class="demo-buttons">
      <button
        type="button"
        class="demo-button"
        {{on "click" this.closeFirstThenOpenSecond}}
      >Close first, then open second</button>
      <button
        type="button"
        class="demo-button subtle"
        {{on "click" this.openSecondOverFirst}}
      >Open second over first</button>
    </div>
    <DemoLog @entries={{this.entries}} @onClear={{this.clearLog}} />

    <EmberRemodal
      @forService={{true}}
      @name={{FIRST}}
      @title="First modal"
      @confirmButton="Close"
    />
    <EmberRemodal @forService={{true}} @name={{SECOND}} @title="Second modal" />
  </template>
}
