# Classic compatibility patch and 3.0 migration releases

This is the execution order as of 2026-11-24. It updates the [August implementation plan](2026-08-20-two-step-upgrade-path.md). The [upgrade design](../specs/2026-08-20-two-step-upgrade-path-design.md) and the four owner decisions in the finalized November review govern the migration. The full findings are on this workstation at `/home/seth/dev/ember-remodal/.agents/qc/2026-11-18-deep-review.md`. Run Beads commands from `/home/seth/dev/ember-remodal`, where the live tracker resides.

The [3.0.0 final release table](#after-this-plan-300-final) tracks the current beta and the stable release gates.

## December 1 release history

Version 2.18.1 is published on npm `latest`. The public tarball matches the tested artifact at `f7c489e`, and the release tag points to that commit. Both patch beads and their epic are closed. [GitHub Release](https://github.com/sethbrasile/ember-remodal/releases/tag/v2.18.1)

The native-dialog rewrite merged into `master` in PR #59. Draft PR #54 proposes updating the older classic toolchain to Ember 3.28 and currently has merge conflicts. [Merged rewrite](https://github.com/sethbrasile/ember-remodal/pull/59) · [Classic toolchain draft](https://github.com/sethbrasile/ember-remodal/pull/54)

The 2.19.0 candidate on `2.x` is `2deada0`. All three addon suites passed 142/142, four independent hosts tested the CI tarball, and each of the ten warning removals failed a relevant test. CI artifact `15549838721` holds the 20-file tarball with SHA-256 `998b412141920b6898f27a7c5dd298e5a529cf05c3bb49b2fb839c4666023627`. The ten-row table is on er-f0t.5 and in the commit. [Compatibility run](https://github.com/sethbrasile/ember-remodal/actions/runs/46768661909)

Pages is live from `master` at `6491233`, switched to the Actions source. All 13 master CI jobs passed in run 46790602126, and the homepage, a direct migration deep link and the ten warning anchors were checked on the public site.

`pending/release-prep` is ahead of `master`. Its last package-affecting commit is `8c0200f`; later commits on the branch only update this plan. A Fable review of the live migration guide found that a non-string label argument (`null`, `false`, a number, an `htmlSafe` value) threw a TypeError during render in 3.0. `7174208` fixes that with 14 regression tests, and `8c0200f` revises the guide and the readiness prompt. Lint, 251/251 browser tests, the packed-package check and the demo build passed locally at `8c0200f`.

The fix changes the beta package, so the earlier candidate (`ee745e00…`, from `297a31f`) is superseded. The current 39-file candidate was packed with `npm pack` from a clean tree at `8c0200f`. Its SHA-256 is `8eb22b8949450c861975f422a2c6be97b81db5bafbbea5deb276762df1afc4ac`, and the copy is in `.agents/qc/release-candidates-2026-12-01-8c0200f/`. Against the earlier candidate, only the component source, its built file, its declaration map and the README differ. The 2.19.0 candidate is unchanged.

Seth approved the fast-forward, and `master` moved to `475e434`. All 13 CI jobs passed in run 46797147734, Push dist and Deploy demo succeeded, and the live migration page was checked in Chrome: revised guide, a direct deep link, all ten warning anchors and all 13 in-page links.

**Both packages are published.** Seth ran the paired publish on December 1. 2.19.0 is on `latest` (registry time 2026-12-02T03:08:54Z) and 3.0.0-beta.0 is on `beta` (03:11:41Z). Both public tarballs are byte-identical to the tested candidates: `998b4121…` for 2.19.0 and `8eb22b89…` for the beta. The annotated tags `v2.19.0` (at `2deada0`) and `v3.0.0-beta.0` (at `475e434`) are pushed. npm held the 2.19.0 upload as a staged publish until Seth approved it with `npm stage approve`. The beta appeared about two and a half minutes after its upload, so allow for that delay before treating a missing version as a failed publish.

`master` moved to `4af3f0c` with Seth's approval on December 1, and all 13 CI jobs passed in run 46801236943. The er-f0t epic is closed.

**The audit prompt now offers fixes.** At Seth's direction the readiness audit prompt in `MIGRATION.md` runs in four stages: size, audit, report, fix. It sizes the job and opens a discussion about sections, progress notes and subagents on large apps, audits without changing app code, writes a report to the repository's conventions, and then offers the fixes with state tracking. An independent Fable review found four must-fix paths and several resumability gaps, all applied. A dogfood run on the fixture app with file-writing tools wrote only the report, found the same breaks as the earlier run, and stopped at the offer. A second run on Opus then exercised the fix stage: after the answer "the fixes that work on both 2.x and 3.0", it made five correct edits in three files, left four findings open with the decision each one waits on, touched no 3.0-only item, and recorded scope, plan, baseline and a checkbox per finding id in the report. The December 3 sectioned run on Hanuman is recorded below.

Seth approved the GitHub Releases on December 1, and both are published: 2.19.0 marked latest and 3.0.0-beta.0 marked pre-release. What remains is Grouping 3, on er-1u2.

**Grouping 3 is done, and this plan is complete.** The demo parity commits reached `master` at `0863f87`, and CI, Push dist and Deploy demo passed (runs 46814901686, 46814901707 and 46814901714). er-1u2 is closed, so every bead in the release map below is closed. `pending/release-prep` has nothing left that `master` lacks.

## After this plan: 3.0.0 final

Seth agreed on December 2 to ship the 3.x public contract in 3.0.0-beta.1. Before 3.0.0 moves to `latest`, verify all of the following on er-9jj.10:

- Walk one real consumer from 2.18 to 2.19, read its warnings, then upgrade it to beta.1. The same app can cover er-9jj.7 if it exercises the sectioned audit.
- Allow 14 days from the release candidate’s npm publication with no reported release blocker. The December 3 classic webpack blocker reset this gate to beta.2. Record its registry timestamp and earliest stable date on er-9jj.12 and er-9jj.10.
- Verify zero open high or critical advisories in the published dependency closure.
- Obtain Seth's approval of the individual dispositions for the nine issues and PR #54. Post approved comments and closures after stable.

| Bead | Work | Size | Effort | Status or prerequisite |
| --- | --- | --- | --- | --- |
| er-9jj.1 | Decide the exit criteria for the beta | S | Owner decision | Agreed December 2, recorded above |
| er-9jj.2 | Design the 3.x public contract | M | High | Closed. Seth approved the [contract spec](../specs/2026-12-02-3x-public-contract-design.md) at `ca958bc` |
| er-9jj.3 | Narrow the component and service surface to that contract | L | Medium | Complete at `c057cbe`. Opus reviewed the implementation. Lint and 275 Chrome tests passed. The installed handle declarations passed consumer checks |
| er-9jj.4 | Make the `exports` map list only real, public entry points, including `template-registry` | S | Medium | Closed at `3a16e53`. Ember 5.8 and 6.12 both built and ran the installed tarball. All nine public entries, eight blocked imports, and three classic app-tree targets passed |
| er-9jj.5 | Fall back to the label when `@ariaLabelledBy` does not resolve | S | Low | Complete on `pending/3.0-final` at `e83f93e`. 260 browser tests passed |
| er-9jj.6 | Resolve the open Dependabot alerts on `master` | S | Low | Master rescanned December 3. GitHub auto-dismissed #297. Five open alerts are development-only (#244, #245, #295, #296, #298). Seth chose to keep these alerts open. Published-closure remediation complete |
| er-9jj.7 | Run the audit prompt's sectioned path on a large app | M | Medium | Closed. Five sections on Hanuman at `248624c`, checkpoint-only resume, reviewed prompt correction and verified demo build. Runtime upgrade verified on .10 |
| er-9jj.8 | Triage the nine old GitHub issues and draft PR #54 | S | Low | Seth approved all ten dispositions December 3. Post after stable with public-action approval |
| er-9jj.9 | Publish 3.0.0-beta.1 on `beta` | S | Medium | Published and verified on npm December 3 at 16:52:29.099 UTC. Closed. Approved annotated tag and GitHub prerelease verified at deployed master `15ccb27` |
| er-9jj.10 | Release 3.0.0 on `latest` | M | Medium | Hanuman upgrade and disposition review complete. The 14-day beta.2 soak runs through December 17 at 17:55:44.593 UTC. Recheck blockers, the stable package audit and the final candidate before promotion |
| er-9jj.11 | Repair default classic Ember CLI package imports and prepare beta.2 | M | Medium | Closed at deployed master `b24cba0`. The same tarball passed default classic CLI, compatibility Vite and strict Vite hosts |
| er-9jj.12 | Verify beta.2 publication and record the new soak window | S | Medium | Public npm bytes and tags verified. Soak deadline recorded. Awaiting approval for the GitHub tag and prerelease |

**Beta.1 release candidate, December 2.** Clean package commit `3a16e533253a9c10cfe4fcf981c1b0f11e78bc25` on `pending/3.0-final`. The 54-file tarball has SHA-256 `7ccd223a8dfc64a268fd66f33f758e9a921b6c80d601545bafef8fa508ff24e7`. The artifact, manual publish block and host logs are in `.agents/qc/release-candidates-2026-12-02-3a16e53/`. All 279 addon Chrome tests, lint, the demo build, 56 installed-package runtime assertions and the consumer declaration checks passed. The production lockfile audit with no exclusions found zero advisories across 46 dependencies. Both the Ember 5.8 compatibility host and Ember 6.12 strict host verified every installed package file against that tarball, built and passed in Chrome. Fable found no blocker in the repaired implementation.

The first candidate at `b147b60` failed both independent builds because Embroider could not reverse-resolve the classic app-tree files. The replacement uses the three supported deep imports for those files. Importing the service through its deep path now goes through the package root, which also imports the component and its theme.

**December 3 integration.** Seth approved fast-forwarding master from `69b0407` to `15ccb2798cb4b38bd87888c1b724373804e58dd6`. All 13 CI jobs passed. Pages deployed, and the dist workflow published `7cf4a7e` for that master SHA. Chrome opened the live demo modal and loaded the new migration section by direct URL. Seth published the retained candidate. [CI](https://github.com/sethbrasile/ember-remodal/actions/runs/47127470199) · [Deploy demo](https://github.com/sethbrasile/ember-remodal/actions/runs/47127470437) · [Push dist](https://github.com/sethbrasile/ember-remodal/actions/runs/47127470225)

**Beta.1 publication.** npm recorded `3.0.0-beta.1` at `2026-12-03T16:52:29.099Z`. The 90,104-byte public tarball matches the tested artifact byte for byte, including SHA-256, npm SHA-512 integrity and SHA-1 shasum. At publication the registry served `beta=3.0.0-beta.1` and `latest=2.19.0`. Seth approved the annotated tag `v3.0.0-beta.1` and [GitHub prerelease](https://github.com/sethbrasile/ember-remodal/releases/tag/v3.0.0-beta.1). The tag resolves to deployed master `15ccb27` and GitHub still marks `v2.19.0` latest. The original beta.1 soak would have ended December 17 at 10:52:29.099 a.m. Central. A confirmed classic-host blocker invalidated that deadline. Seth approved all ten issue dispositions December 3. [npm tarball](https://registry.npmjs.org/ember-remodal/-/ember-remodal-3.0.0-beta.1.tgz)

**Beta.2 decision, December 3.** Hanuman and a separate minimal Ember CLI 5.8.1 app both compiled beta.1 and threw when importing `ErButton` in Chrome. Both used Ember 5.8.0, Glimmer 1.1.2 and ember-auto-import 2.13.1 with webpack 5.113.0. A host-side webpack rule let the Hanuman trial continue. Seth approved preparing a fixed beta.2 with default classic CLI and Vite host verification, followed by a fresh 14-day soak from its npm publication. Seth approves public actions and runs the publish.

**Beta.2 verification, December 3.** Seth approved moving master to `b24cba09da9d99c2064da0d4e8ecc2076be69eae` from `15ccb27`. The release tarball has 54 files, 90,335 bytes and SHA-256 `d8907dcdd6af45fbf3b7e9353484a875bcbaddc01dc34309d3eab3876fe158d9`. A clean repack matched byte for byte. The Ember 5.8 classic host passed all ten Chrome assertions with its default webpack configuration. The Ember 5.8 compatibility and 6.12 strict Vite hosts also passed. All 279 addon tests, 56 packed runtime assertions, type checks, lint and the demo build passed. The unfiltered production audit found zero advisories across 46 dependencies. All 13 master CI jobs passed. The public demo opened the dialog and served the migration deep link. The dist branch published `3a2e1fb`. The artifact and publish script are in `.agents/qc/release-candidates-2026-12-03-b24cba0/`. [CI](https://github.com/sethbrasile/ember-remodal/actions/runs/47164424354) · [Deploy demo](https://github.com/sethbrasile/ember-remodal/actions/runs/47164424282) · [Push dist](https://github.com/sethbrasile/ember-remodal/actions/runs/47164424080)

**Beta.2 publication.** npm recorded `3.0.0-beta.2` at `2026-12-03T17:55:44.593Z`. The registry tarball matched the tested 90,335 bytes, SHA-256, npm SHA-512 integrity and SHA-1 shasum. The registry serves `beta=3.0.0-beta.2` and `latest=2.19.0`. The earliest stable release is December 17, 2026 at 11:55:44.593 a.m. Central (`2026-12-17T17:55:44.593Z`), provided the soak stays free of release blockers and the stable candidate passes its release checks. [Public npm tarball](https://registry.npmjs.org/ember-remodal/-/ember-remodal-3.0.0-beta.2.tgz)

**Public consumer search.** Wildnote’s Hanuman locks ember-remodal 2.18.0 and Ember 3.5.1. Its survey editor renders question and tagging dialogs, accesses the DOM through jQuery, and reopens the addon component to override two lifecycle callbacks. Seth selected this app for the sectioned audit. Huayra Curriculum also locks 2.18.0 and uses named dialogs in several résumé workflows, on Ember 2.16.x. Both would need host upgrades for a running beta.1 trial. The search found no verified direct consumer already on Ember 5.8 or newer. [Hanuman lockfile](https://github.com/wildnote/hanuman/blob/248624caa2d159849989eb39ecf2d2927f24f817/frontend/yarn.lock#L4637-L4639) · [Component override](https://github.com/wildnote/hanuman/blob/248624caa2d159849989eb39ecf2d2927f24f817/frontend/app/instance-initializers/ember-remodal-patch.js) · [Huayra Curriculum lockfile](https://github.com/HuayraLinux/huayra-curriculum/blob/2b6f7c001961eb23d943d6220ca62c60e8cd18b2/package-lock.json#L6341-L6344)


**Hanuman audit, December 3.** Seth chose sectioned mode on the real survey admin. Its frontend has two shared dialog wrappers. One session could ordinarily cover this scope. Opus split the work into host floors, question editing, bulk tagging, shared code and tests. A fresh session completed the report from the saved progress file. The coordinator verified every check from 0a/0b through 10. Only the uncommitted report and progress file were added to the consumer checkout.

At the audited upstream revision, the frontend locks Ember 3.5.1, lacks the classic build dependencies required by beta.1, and targets IE 11 in production even though the Rails admin rejects that browser. The app also reopens the classic addon component at startup. The report traces both workflows and gives checks for the keyboard exits, tag-fetch callback, native dialog state and body-mounted popovers. That audit covered source only. Seth approved a separate local Hanuman port for the running consumer trial. On both 2.18.0 and 2.19.0, Chrome passed all 17 assertions across five existing tests for bulk tagging and question open, edit and cancel. The broader selection passed 68 of 96 assertions on each version after two guards for pre-existing deferred DOM lookups. On 2.19 the console emitted `ember-remodal.v3-available`, pointing to the migration guide. On the local Ember 5.8 port, all eight focused cases passed (40 assertions) with the published beta.1 and a host workaround. Removing that workaround and installing the exact beta.2 tarball passed the same 40 assertions. These tests exercised the real frontend’s question editor and bulk tagging with its Mirage fixtures. Extending the trial to save an edit and cancel a new question exposed a Hanuman observer that wrote to an unloaded Ember Data record. Fixing the observer in the local port brought all ten focused cases to green (52 assertions). The broader question and tagging selection passed 79 of 123 assertions on beta.2. Its remaining failures are recorded in the local evidence with the runnable trial bundle at `.agents/qc/er-9jj.10-hanuman/`.

A delegated section proposed replacing a modal-name selector and questioned two supported arguments. Checking the beta.1 card and argument definitions showed that all three usages survive. The audit prompt now supplies guide passages to workers that cannot open the guide and requires verification of both the app evidence and claims about addon behavior. An independent Opus check passed on the actual invocation. The built demo contains the revised prompt from the shared migration guide. The report, progress file and review are retained locally in `.agents/qc/er-9jj.7-hanuman/`.

## Release map

| Bead | Work | When it can start |
| --- | --- | --- |
| er-cct.1 | Finish the 2.18.1 compatibility evidence on `fix/2.18.1-compat` | Now |
| er-cct.2 | Publish 2.18.1 on `latest` | er-cct.1 verified and Seth approves this release |
| er-f0t.6 → er-f0t.5 | QC Grouping 1 on `2.x`, including the ten warning tests | er-cct.1 verified, independently of patch publication |
| er-f0t.7 | QC Grouping 2 on `pending/release-prep`, fix the demo examples | Grouping 1 verified, including er-f0t.5 |
| er-f0t.8 | QC Grouping 4 on `pending/release-prep`, finish master housekeeping | Grouping 2 verified |
| er-f0t.9 | Deploy Pages and verify a deep link | All three QC groupings verified and Seth approves the deploy |
| er-f0t.2 | Publish 2.19.0 on `latest` | Pages verified, patch publication resolved, the beta candidate verified, and Seth approves the paired release |
| er-f0t.10 | Publish 3.0.0-beta.0 on `beta` | Straight after 2.19.0 verifies, in the same release window |
| er-1u2 | Grouping 3, finish demo parity against the original acceptance criteria | After the releases |

Owner decision, 2026-11-24: the `v3-available` warning keeps its wording ("ember-remodal 3.0 is available"). To keep that true, 2.19.0 and 3.0.0-beta.0 publish in one release window. 2.19.0 does not go out until the beta candidate is verified and ready to follow immediately.

The independent patch is epic er-cct. The migration stays under er-f0t. Its completed feasibility, readiness-prompt and guide beads remain historical evidence. er-f0t.2 closes at verified publication, so er-f0t.6 tracks the engineering work that has to finish earlier. If Seth decides to skip the patch publish, record that disposition on er-cct.2 before promoting 2.19. An older patch published later must never move `latest` backwards.

**December 1 scope decision.** Seth selected the narrower 2.18.1 after the strict Yarn upgrade test and an independent Fable review. The patch fixes close-before-open and the native close button’s accessible name. Its runtime dependency map matches 2.18.0. Apps using a yielded block opener supply `ember-wormhole` just as they did on 2.18.0. Keep that dependency change deferred on 2.x unless it passes the legacy upgrade check.

The patch workflow tests the three block-trigger hosts with their own wormhole dependency. A fourth host uses the built-in opener on Node 9.11.2 with strict Yarn. It opens and closes a modal on published 2.18.0, upgrades using the CI tarball, compares the other lockfile entries, and runs the browser checks after a frozen reinstall. Use the latest verification on er-cct.2 for the approved scope’s SHA, run and tarball hash. Runs 45493917080 and 46753921017 built superseded candidates.

## Original November patch handoff (historical)

The steps below record the original probe design. The December 1 decision above supersedes its host-independent wormhole requirement and three-consumer matrix.

Start in the **main checkout** and claim `er-cct.1`. Locate `fix/2.18.1-compat` with `git worktree list`; the branch is backed up on origin and its original worktree is temporary. The verified starting commit is `3b6f174`, based on `v2.18.0`. It already supplies the wormhole runtime dependency, fixes close-before-open, names the native close button and sets both version locations. Preserve the classic API, string actions, service properties, RSVP results and existing toolchain floors.

The original probe apps, their tests, the logs and the tarballs were built in `/tmp/remodal-patch-s7ROV7`, which the system empties after ten days. A copy is in the main checkout at `.agents/qc/2.18.1-consumer-probes/` (local and git-ignored, like the review), with a `SHA256SUMS` file. It holds `modal-consumer/` (Ember 2.18.2), `floor/` (Ember 2.3.2), `consumer3/` (Ember 3.28.12), the six Ember 2.3.2 runtime files, the jQuery 2.2.4 tarball and the packed candidates.

1. Port the successful packed-app checks into the branch as a repeatable command. The ember-audio v1 backport's `scripts/test-consumer.sh` (`origin/fix/64-v1-backport` in ember-audio, commit `e103253`) illustrates how to generate an independent app, install a tarball and verify the installed code. Use the copied probe apps as source material and commit what the command needs as fixtures on the branch, outside the tarball. The committed command must run from a clean checkout with no dependency on this workstation or a sibling repo.
2. Run headless Chrome on the actual packed candidate at the three previously observed configurations.
   - **Floor, Ember 2.3.2.** The probe used Ember CLI 2.18 with the Ember **2.3.2 runtime and matching compiler**, plus jQuery **2.2.4**. It is the Ember CLI 2.18.2 blueprint app after two swaps inside `node_modules`. Six files in `ember-source/dist` (`ember.debug.js`, `ember.prod.js`, `ember.min.js`, `ember-runtime.js`, `ember-template-compiler.js`, `ember-testing.js`) were replaced with the builds from `https://github.com/components/ember` at tag `2.3.2` (`98e3bff9dbbbb7907b8e5ada7483ba0c16c18481`), because `ember-source` is not on npm before 2.11. `jquery/dist/jquery.js` was replaced with the file from `jquery@2.2.4`. Both `package.json` files still report 2.18.2 and 3.3.1 afterwards, so only the in-browser `VERSION` and `$.fn.jquery` assertions prove what ran. The committed command fetches both by pinned commit and version and checks them against recorded SHA-256 values before swapping. In the probe, `ember.min.js` was a copy of `ember.prod.js` and `jquery.min.js` stayed at 3.3.1. Decide whether a production build of the floor is in scope, and cover both files if it is.
   - **Unswapped, Ember 2.18.2.** Run the same app once before the swap. It is the one consumer with an unmodified runtime, and the branch README already cites it.
   - **Upper, Ember 3.28.12.** The probe used CLI **3.28.6**, Ember **3.28.12**, `@ember/jquery` and enabled jQuery integration.

   Pin and assert the resolved runtime versions in every consumer. Install only the host prerequisites. Let the package supply `ember-wormhole`. Exercise the yielded block trigger, real open/close state, service access and a close-before-open promise resolving to the component. The probe tests are a starting point, not the finished check: none asserts that the close-before-open promise resolves to the component, and the 3.28 test asserts no versions. They also ran against `rc.tgz`, whose addon code matches the final pack but whose README and test script do not. Confirm the relevant checks catch the original defects, using 2.18.0 or a controlled omission.
3. Run the three consumers in CI alongside the existing full addon suite on Ember 2.12.2, 2.16.4 and 2.18.2. CI packs the tarball once, every consumer installs that file, and the job uploads it as a workflow artifact and prints its SHA-512 integrity. Verify production build and tarball contents. The candidate has 20 files under both npm 6.13.4 and npm 11, one fewer than 2.18.0 because `yarn.lock` is no longer packed. Replace the README's open-ended compatibility table with the tested configurations, distinguishing full-suite and consumer evidence, Node/CLI setup and the Ember 3.28 deprecations. The README names only configurations CI runs. Keep unverified FastBoot, browser and Ember 4+ claims out of the tested range.
4. Record SHA, resolved versions, CI link, pack contents, the tarball's integrity hash, the CI artifact that holds it and results in er-cct.1. Once green, close it, surface er-cct.2 for a separate publish decision, and use the QC handoff below. Patch publication is independent of Pages. The old 2.18 demo stays live through prep.

## QC handoff for a fresh session

Use Fable 5.2 as recommended by the reviewer for the Ember 2.18 property work. Invoke the following from `/home/seth/dev/ember-remodal` once er-cct.1 is verified. The report is local to that checkout. If resuming, inspect the cycle state there and continue the first incomplete grouping.

```text
/qc

Use the finalized .agents/qc/2026-11-18-deep-review.md in the main
ember-remodal checkout and docs/superpowers/plans/2026-11-24-release-sequence.md
on pending/release-prep. Use .agents/qc/ for cycle state. The findings and
owner decisions are final. Skip a new deep-review. Read er-cct.1 for the
verified patch commit and consumer evidence. er-cct.2 records the completed
2.18.1 publication.

Work one grouping at a time. Record each verification on its existing bead.

1. Grouping 1, er-f0t.6 and er-f0t.5. Work in ~/dev/ember-remodal-2x on
   2.x, using Node 8.17.0 and yarn 1.22.19. Install with yarn install
   --frozen-lockfile --ignore-engines --ignore-optional --non-interactive.
   Use the pinned Node for builds, tests and pack. Carry the patch fixes,
   regression coverage and packed-consumer checks forward selectively.
   2.x already has its own close-before-open warning (Ember.Logger.warn)
   and native close title, from eleven commits that sat unpublished on the
   old master (v2.18.0..df25509, a range the review did not cover; its only
   functional changes are those two). Keep the 2.18.1 warning
   implementation so 2.19 does not change it again. The title is the same
   on both branches. The v3-available wording is settled: leave it as
   written. Set 2.19.0 in package.json and vendor/ember-remodal/register-version.js.
   For A1, guard warning output and config access so a warning cannot break a
   modal. For A2, use the decided real-property accessor and prove native
   .modal, get('modal') and set('modal', x) preserve 2.18 behavior on Ember
   2.18. For A3, keep detection and correct the message: the service property
   lookup goes away, while open()/close() on the promise result still work.
   Preserve all warning IDs, anchors and opt-out behavior. Remove each of the
   ten warning calls in turn, see a relevant test fail, restore it and record
   the ten-row mutation table. Verify the suite, pack, three block-trigger hosts
   and the strict Node 9 upgrade without wormhole.

2. Grouping 2, er-f0t.7. On pending/release-prep fix the install tag, CSS
   import, private imports in displayed/copied examples, sample dialog-state
   assertion, and real CSS hooks. Follow the report for C6–C10 and structural
   assertions. C3 is settled: rewrite #src specifiers at display time.
   Verify tests, demo build, copyable examples and tarball exclusion.

3. Grouping 4, er-f0t.8. Follow the report for audit/lint, clean-tree and
   docs housekeeping. Verify pnpm lint, tests, published-package checks,
   pack contents, clean release tree and warning anchors. Time B5 to the
   actual registry transitions, including 2.18.1 if it ships. Apply current
   authoring preferences to prose; page-authoring applies to demo pages.
   Leave Grouping 3 on er-1u2 for after the releases.

Keep master-bound work on pending/release-prep. Ordinary 2.x pushes are
fine. A master push triggers Deploy demo and push-dist. Stop after reporting
the tested commits, evidence and separate readiness verdicts for Pages,
2.19.0 and 3.0.0-beta.0. Seth approves each outward action. 2.19.0 and the
beta are presented together because they publish in one release window.
Leave npm publication, tags, GitHub releases, Pages settings, deploy reruns
and integration into master for those decisions.
```

## Release-day verification

For each approval, present the exact branch, SHA, artifact or deploy, and intended effect. Recheck current registry tags and whether the target version exists. If a previous attempt already published it, verify integrity before resuming the remaining steps.

Seth runs `npm login` and every `npm publish` in his own terminal. This workstation is not logged in to npm, and an agent shell cannot complete an interactive login or a one-time code. The agent prepares the exact command block and verifies the registry afterwards. For the two classic releases, publish the tarball file that CI built and tested on the approved commit: download the workflow artifact, confirm the recorded integrity hash, then `npm publish <file>`. Never publish a fresh pack of a working tree. The npm 6 that ships with Node 8.17 may not support the current login flow. Any current npm can publish the file.

Wrap the whole publish block in a Bash subshell with `set -euo pipefail`. A download, checksum, login or registry check that fails must stop execution before publication. After login, recheck the expected previous `latest` and that the target version is absent. Pass the public npm registry and the intended dist-tag explicitly to the publish command.

- **2.18.1** comes from `fix/2.18.1-compat`. Verify the published tarball and Git tag against the approved candidate, and `latest=2.18.1`. Use the patch README’s 2.18.1 notes for close-before-open, the explicitly named close button and English tooltip, and the omission of the development lockfile. Include the existing host requirement for yielded block triggers. Update the exact-version lines (`README.md:107`, `MIGRATION.md:156`) on `pending/release-prep`. That satisfies er-cct.2, and the lines reach master with the approved integration.
- **2.19.0 and 3.0.0-beta.0** publish in one window, 2.19.0 first. Present both candidates in one approval request and start only when both are verified. If the beta publish fails after 2.19.0 is out, report it at once. `latest` stays at 2.19.0.
- **Pages** uses the tested modern commit. Include master integration and its automatic workflows in the approval request. Switch the source to Actions, run the intended deploy, and verify the live homepage and a direct deep link. The demo's beta installation command becomes usable when the beta publishes.
- **2.19.0** comes from `2.x`. Verify both version locations, the packaged consumer smoke, live migration anchors, the intended Git tag and `latest=2.19.0`.
- **3.0.0-beta.0** comes from the verified modern package. Confirm the prepublish clean-tree check and pack contents, publish to `beta`, verify the intended Git tag and both registry values (`beta=3.0.0-beta.0`, `latest=2.19.0`). Update unreleased/date wording at publication.
