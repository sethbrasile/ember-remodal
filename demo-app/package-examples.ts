import { name, publishConfig } from '../package.json';

export const installCommand = `pnpm add ${name}@${publishConfig.tag}`;
export const stylesheetImport = `import '${name}/styles/ember-remodal.css'`;
