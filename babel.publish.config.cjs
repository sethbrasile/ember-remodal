/**
 * This babel.config is only used for publishing.
 *
 * For local dev experience, see the babel.config
 */

// In classic builds webpack can hand strict ESM the AMD module record as the
// default import. Both host modules below default-export a constructor. Keep
// native constructors intact and unwrap the record before defining subclasses.
const hostClasses = new Set(['@glimmer/component', '@ember/service']);

function hostDefaultImportInterop({ template }) {
  const buildUnwrap = template.statement(
    'const LOCAL = RAW !== null && typeof RAW === "object" && "default" in RAW ? RAW.default : RAW;',
  );

  return {
    name: 'ember-remodal-host-default-import-interop',
    visitor: {
      Program: {
        exit(program) {
          for (const statement of program.get('body')) {
            if (!statement.isImportDeclaration()) continue;
            if (statement.node.importKind === 'type') continue;

            const source = statement.node.source.value;
            if (!hostClasses.has(source)) {
              continue;
            }

            for (const specifier of statement.get('specifiers')) {
              if (!specifier.isImportDefaultSpecifier()) continue;

              const local = specifier.node.local.name;
              const raw = program.scope.generateUidIdentifier(local);

              program.scope.removeOwnBinding(local);
              specifier.node.local = raw;
              program.scope.registerBinding('module', specifier);

              const [inserted] = statement.insertAfter(
                buildUnwrap({ LOCAL: local, RAW: raw.name }),
              );
              program.scope.registerDeclaration(inserted);
            }
          }
        },
      },
    },
  };
}

module.exports = {
  plugins: [
    [
      '@babel/plugin-transform-typescript',
      {
        allExtensions: true,
        allowDeclareFields: true,
        onlyRemoveTypeImports: true,
      },
    ],
    [
      'babel-plugin-ember-template-compilation',
      {
        targetFormat: 'hbs',
        transforms: [],
      },
    ],
    [
      'module:decorator-transforms',
      {
        runtime: {
          import: 'decorator-transforms/runtime-esm',
        },
      },
    ],
    hostDefaultImportInterop,
  ],

  generatorOpts: {
    compact: false,
  },
};
