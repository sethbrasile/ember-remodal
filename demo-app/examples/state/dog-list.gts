import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { fn } from '@ember/helper';
import { on } from '@ember/modifier';
import { service } from '@ember/service';
import EmberRemodal from '#src/components/ember-remodal.gts';
import type RemodalService from '#src/services/remodal.ts';

interface Dog {
  name: string;
  breed: string;
  photoUrl: string;
}

const DOGS: Dog[] = [
  {
    name: 'Biscuit',
    breed: 'Corgi',
    photoUrl:
      'https://images.dog.ceo/breeds/corgi-cardigan/n02113186_13333.jpg',
  },
  {
    name: 'Juniper',
    breed: 'Whippet',
    photoUrl: 'https://images.dog.ceo/breeds/whippet/n02091134_12759.jpg',
  },
  {
    name: 'Pepper',
    breed: 'Schnauzer',
    photoUrl:
      'https://images.dog.ceo/breeds/schnauzer-miniature/n02097047_1721.jpg',
  },
  {
    name: 'Otis',
    breed: 'Beagle',
    photoUrl: 'https://images.dog.ceo/breeds/beagle/n02088364_10108.jpg',
  },
];

const MODAL_NAME = 'demo-dog-detail';

export default class DogList extends Component {
  @service declare remodal: RemodalService;

  @tracked selectedDog: Dog | null = null;

  selectDog = (dog: Dog): void => {
    this.selectedDog = dog;
    void this.remodal.open(MODAL_NAME);
  };

  <template>
    <ul class="demo-dogs">
      {{#each DOGS as |dog|}}
        <li>
          <button
            type="button"
            class="demo-dog-card"
            {{on "click" (fn this.selectDog dog)}}
          >
            <img
              class="demo-dog-photo"
              src={{dog.photoUrl}}
              width="320"
              height="200"
              alt={{dog.name}}
            />
            <span class="demo-dog-name">{{dog.name}}</span>
          </button>
        </li>
      {{/each}}
    </ul>

    <EmberRemodal
      @forService={{true}}
      @name={{MODAL_NAME}}
      @ariaLabelledBy="demo-dog-heading"
      as |m|
    >
      {{#if this.selectedDog}}
        <h2 id="demo-dog-heading">{{this.selectedDog.name}}</h2>
        <img
          class="demo-dog-photo"
          src={{this.selectedDog.photoUrl}}
          width="320"
          height="200"
          alt={{this.selectedDog.name}}
        />
        <p>{{this.selectedDog.breed}}</p>
        <button
          type="button"
          class="remodal-cancel"
          {{on "click" m.closeAction}}
        >Close</button>
      {{/if}}
    </EmberRemodal>
  </template>
}
