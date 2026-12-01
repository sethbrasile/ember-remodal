# ember-remodal

[![Build Status](https://travis-ci.org/sethbrasile/ember-remodal.svg?branch=master)](https://travis-ci.org/sethbrasile/ember-remodal) [![npm version](https://badge.fury.io/js/ember-remodal.svg)](http://badge.fury.io/js/ember-remodal) [![Code Climate](https://codeclimate.com/github/sethbrasile/ember-remodal/badges/gpa.svg)](https://codeclimate.com/github/sethbrasile/ember-remodal) [![Dependencies](https://david-dm.org/sethbrasile/ember-remodal.svg)](https://david-dm.org/sethbrasile/ember-remodal) [![Test Coverage](https://codeclimate.com/github/sethbrasile/ember-remodal/badges/coverage.svg)](https://codeclimate.com/github/sethbrasile/ember-remodal/coverage) [![Ember Observer Score](http://emberobserver.com/badges/ember-remodal.svg)](http://emberobserver.com/addons/ember-remodal) [![Donate](https://img.shields.io/badge/Donate-PayPal-green.svg)](https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=QDPUK852HN9U2)

#### [Interactive Demo/Documentation](http://sethbrasile.github.io/ember-remodal)

Under the hood, ember-remodal uses a jQuery-based modal library called
[remodal](http://vodkabears.github.io/remodal/).

## Changes in 2.18.1

- Calling `close()` before a modal has opened now resolves the promise to the modal component. Development builds also log a warning. In 2.18.0 this call could throw.
- The native close button now has the accessible name “Close Modal” and an English tooltip with the same text. With the default theme, Chrome previously announced the × glyph.
- The published tarball omits the addon's development `yarn.lock`. The addon's runtime dependencies are the same as in 2.18.0.

## Compatibility

The [classic compatibility workflow](https://github.com/sethbrasile/ember-remodal/actions/workflows/compatibility.yml) tests the configurations below.

The addon's own test suite, on Node 8.17.0 with Ember CLI 2.18.2:

| Ember  | What runs                         |
| :----- | :-------------------------------- |
| 2.12.2 | full suite                        |
| 2.16.4 | full suite                        |
| 2.18.2 | full suite and a production build |

Separate apps that install the packed tarball (the same file that gets published) and run in headless Chrome:

| App     | Ember   | jQuery | Setup                                                                                              |
| :------ | :------ | :----- | :------------------------------------------------------------------------------------------------- |
| `floor` | 2.3.2   | 2.2.4  | Ember CLI 2.18.2 app on Node 8.17.0, with the Ember 2.3.2 runtime and template compiler swapped in |
| `2.18`  | 2.18.2  | 3.3.1  | the same app with its original runtime                                                                            |
| `upgrade` | 2.18.2 | 3.3.1 | Ember CLI 2.18.2 app upgrading from 2.18.0 on Node 9.11.2 with Yarn Classic engine checks enabled |
| `3.28`  | 3.28.12 | 3.8.0  | Ember CLI 3.28.6 app on Node 24.21.0, with `@ember/jquery` 0.5.2                                   |

The floor, 2.18 and 3.28 apps install `ember-wormhole` themselves and exercise the yielded block trigger (`{{#modal.open}}`). The upgrade app uses the built-in `openButton` and the `remodal` service. It upgrades without installing wormhole or adding a Yarn resolution, checks that only the addon's lockfile entry changed, then reinstalls from the frozen lockfile. All four apps check the native close button, service open and close, and the promise returned when closing before opening.

On Ember 3.28 your app needs `@ember/jquery` and the `jquery-integration` optional feature turned on. Ember warns about that flag at build time. The app then logs these deprecations from ember-remodal and ember-wormhole: `ember-global`, `this-property-fallback`, `ember-component.send-action`, `ember-views.curly-components.jquery-element`, `has-block-and-has-block-params` and `deprecated-run-loop-and-computed-dot-access`.

CI coverage is limited to the configurations in the tables. FastBoot, Ember Engines, Ember 4 and later, and browsers other than Chrome are outside that coverage.

## Installation
`ember install ember-remodal`

**Using a yielded block trigger?** As in 2.18.0, your app must supply `ember-wormhole` for `{{#modal.open}}…{{/modal.open}}`. If that trigger already works in your app, keep your existing wormhole dependency. For a new setup, the classic CI apps use `ember-wormhole@0.5.5` on Ember 2.x and `ember-wormhole@0.6.1` on Ember 3.28. The built-in `openButton` and service-only usage work without wormhole.

## Upgrading to 1.0.0+

If you are on Ember 2.3+, you can upgrade to ember-remodal 1.0.0+. To upgrade,
just upgrade ember-remodal to the newest less-than-1.0 version, make sure all
deprecations are gone, then you're all set to upgrade.

##### Buy Seth Brasile a Beer!
With the paypal donation link above^ :D

# Collaborating

PRs are welcome, please contribute! If you have a use-case which this does not suit,
please feel free to fix it and PR or open an issue.

## Installation

* `git clone` this repository
* Use Node 8.17.0 and Yarn Classic 1.22 to reproduce the historical dependency tree.
* `yarn install --frozen-lockfile --ignore-engines --ignore-optional`

## Running

* `ember server`
* Visit the 'dummy' app at http://localhost:4200

## Running Tests

* `yarn ember test` to run the suite on the installed Ember version.
* `ember test --server`
* `npm pack`, then `scripts/test-consumer.sh 2.18 ember-remodal-2.19.0.tgz`, to test the packed tarball in one of the apps from the Compatibility table. Use `floor` for the oldest runtime, `upgrade` for the Node 9.11.2 upgrade test, or `3.28` for the Node 24.21.0 host.

## Building

* `ember build`

For more information on using ember-cli, visit [http://www.ember-cli.com/](http://www.ember-cli.com/).
