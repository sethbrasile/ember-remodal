import Service from '@ember/service';
import type { EmberRemodalOptions } from '../components/ember-remodal.js';
import { type RemodalHandle } from '../-private/registry.js';
export default class RemodalService extends Service {
    open(name?: string, opts?: EmberRemodalOptions): Promise<RemodalHandle>;
    close(name?: string): Promise<RemodalHandle>;
}
declare module '@ember/service' {
    interface Registry {
        remodal: RemodalService;
    }
}
//# sourceMappingURL=remodal.d.ts.map