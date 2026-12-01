# ember-remodal 3.0 readiness report
Verdict: NOT READY
(NOT READY only for a failed hard floor; READY only with zero findings.)
| # | Check | Status (clear / needs change) | Findings (file:line) | Fix |
| --- | --- | --- | --- | --- |
| 0a | ember-source >= 5.8 | needs change | package.json:54 (`ember-source` `~2.18.0`) | Upgrade `ember-source` to `>= 5.8` before installing ember-remodal 3.0. |
| 0b | Browser floor Chrome/Edge 99, Firefox 98, Safari 15.4 | needs change | tests/dummy/config/targets.js:3 (`ie 9`); no `browserslist` in package.json and no `.browserslistrc` | Drop IE; set browserslist/`targets` to Chrome/Edge 99, Firefox 98, Safari 15.4 (no polyfill). |
| 1 | Bare single-word class hooks | needs change | tests/dummy/app/styles/content.styl:7 (`.ember-remodal > .content`) | Use `.ember-remodal > .ember-remodal-content` (or the compound `.ember-remodal.ember-remodal-yielded.ember-remodal-content`); or set `@legacyClassNames={{true}}` as a temporary bridge. |
| 2 | `[data-remodal-id]` selectors | clear | — | — |
| 3 | `.remodal-overlay` | needs change | tests/dummy/app/styles/main.styl:27 | Target `dialog.remodal-wrapper::backdrop` (there is no overlay element). |
| 4 | Overlay dismiss tests (press+release) | clear | — | — |
| 5 | Yielded open/confirm/cancel without a focusable control | clear | — | — |
| 6 | Direct `er-button` usage | clear | — | — |
| 7 | `confirmButton` / `cancelButton` now styled | needs change | tests/dummy/app/templates/inline/simple.hbs:11, tests/dummy/app/templates/inline/simple.hbs:12, tests/dummy/app/templates/inline/with-styles.hbs:4, tests/dummy/app/templates/options/actions.hbs:37, tests/dummy/app/templates/options/actions.hbs:38, tests/dummy/app/controllers/index.js:47, tests/dummy/app/controllers/index.js:68 | Visual check: 3.0 applies `remodal-confirm` / `remodal-cancel` (flat green/red). Keep or add `@confirmButtonClasses` / `@cancelButtonClasses` if the dummy look must stay Bootstrap-like. |
| 8 | `!important` vs `@layer ember-remodal` | clear | — | — |
| 9 | `registerWarnHandler` on `...-unitialized-...` typo | clear | — | — |
| 10 | RSVP-specific `open()`/`close()` promise handling | clear | — | — |

Fix order:
1. Raise `ember-source` to >= 5.8 (0a).
2. Replace `ie 9` with Chrome/Edge 99, Firefox 98, Safari 15.4 (0b).
3. Retarget `.ember-remodal > .content` to the prefixed hook (1) — dummy styles will miss yielded content otherwise.
4. Move `.remodal-overlay` z-index onto `dialog.remodal-wrapper::backdrop` (3).
5. Visually check built-in confirm/cancel buttons (7).
