import Route from '@ember/routing/route';
import { service } from '@ember/service';
import type RouterService from '@ember/routing/router-service';

// /usage has no page of its own; send it to the first usage page.
export default class UsageIndexRoute extends Route {
  @service declare router: RouterService;

  beforeModel(): void {
    this.router.replaceWith('usage.inline');
  }
}
