# Kiro log

A running record of how Kiro was used to build Histor. Raw notes for the Devpost write-up.

## Feature tracker

| Kiro feature | Status | Evidence |
| --- | --- | --- |
| Spec-driven development | Used | Five specs: `histor-data-foundation`, `story-engine`, `case-report`, `desk`, `fix-pack` |
| Steering docs | Used | `.kiro/steering/` (7 docs, `sound.md` added later; `motion.md` with conditional inclusion) |
| Property-based testing | Used | `*.property.test.ts`, `pbtResults` in tasks-meta.json; caught an incomplete fix with a shrunk counterexample (story-engine, 13 Nov) |
| Agent hooks | Used | `.kiro/hooks/content-check.json` fires on saves under `docs/content/` and logs each run to `content-check.log`; `test-on-case-change.json` did not fire in the early Kiro version (12 Nov) |
| Kiro IDE and CLI | Used | Work done in both the Kiro IDE and the Kiro CLI; the reviewer agent runs in the IDE |
| MCP | Used | Context7 (via its power) for current fast-check, Vitest and GSAP docs (ScrollTrigger pin/scrub, ScrollToPlugin, mobile resize) |
| Kiro powers | Used | Context7 power installed and used in the story-engine spec |
| Custom agents | Used | `histor-content-reviewer`: a read-only fact-checker with write access denied by config |

## Log

### 10 Nov 2026: Planning

- Chose Kiroween's Costume Contest category. Concept: Histor, an archive of real historical mysteries where users separate the record from the legend.
- Requested hackathon Kiro credits. ID verified the morning of 12 Nov; credits arrived by email the same day around 1pm.

### 11 Nov 2026: Steering and the first spec

- Wrote six steering docs (`product`, `tech`, `structure`, `design`, `motion`, `content-integrity`), drafted with Claude and committed before any code. They define the product, stack, folder rules, visual language, animation rules and history rules once, so every tool follows them.
- `content-integrity.md` uses **conditional inclusion** (`fileMatch: src/cases/**`): the history rules load only when Kiro works on case content.
  - Later changed to `inclusion: always`, so the history rules load on every task.
- **First spec attempt (Kiro, low-cost model):** requirements and design came back missing the core of the product. Evidence lost its status (record / disputed / legend), theories lost their standing, and "Theme" was misread as a recurring idea instead of the visual theme. The design also had a bug that would overwrite saved progress on load.
- **Fix:** locked the data model as a hand-written type contract in `src/types/case.ts`, and told Kiro to use it unchanged. Switched to Claude Sonnet for spec writing. The regenerated spec respected the contract.
- **Caught in requirements, before any code:** Kiro planned a Tailwind v3-style setup (`tailwind.config.js` + PostCSS) for a Tailwind v4 project. Fixed in the requirements document, not in code.

### 12 Nov 2026: Design review and execution

- Reviewed design.md before approving. Fixes requested from Kiro:
  - Property test files named `*.properties.ts` would never run under Vitest, so they were renamed to `*.property.test.ts`.
  - The storage key format was aligned with tech.md (`histor:case:<id>`).
  - Loading saved progress now drops stale ids that no longer exist in the case.
  - Missing properties added: reopen always resets; closing below the threshold fails; no action sequence can create an invalid pin.
- tasks.md came back with ~60 import-level subtasks. Asked Kiro to consolidate them, make all tests required, and add the missing app-wiring task.
- Installed Vitest and fast-check manually to save credits; Kiro's task list resumed from there.
- **Execution:** switched to Claude Haiku for running tasks (clear instructions, about 3x cheaper than Sonnet). Kiro completed tasks 1.1–3.3 (the full validator and its property tests), 4.1–4.2 (placeholder case and registry) and 5.1 (storage). Result: 72 tests passing.
- `tsc` caught unused imports in a Kiro-written property test file. They were fixed by hand, and every task after that ended with `npm test` and `npm run build`.
- **Steering in action:** when Kiro read `src/cases/mary-celeste/case.ts`, the UI showed "Included Steering: content-integrity.md". The conditional steering loaded exactly when intended.
- **Hooks:** created a `PostFileSave` hook to run `npm test` when case files change, first as a command hook, then as an agent hook, then rebuilt by Kiro itself. None fired on editor saves in this Kiro version (verified with a log file that never appeared). Kiro also ran the command manually and claimed the hook worked; we caught that the evidence came from a manual run. The hook config is kept in the repo. Tests run as part of every task instead.
- Task 4.3 (Kiro, Haiku): 11 unit tests for the case registry lookup `getCaseById`: open and sealed entries, missing ids, empty and whitespace input, exact case-sensitive matching. 86 tests passing, build clean.
- Task 4.4 (Kiro, Haiku): 3 property tests for the registry: ids are unique, every entry is found by its own id, and random unknown ids return nothing (100 runs each). Real `npm test` run: 86 passing across 4 files (60 + 12 validator, 11 + 3 registry).
- **Caught a wrong number:** Kiro's 4.3 summary claimed 86 tests (75 existing + 11 new), but there were 72 before 4.3. The real total after 4.3 was 83; it reached 86 only after 4.4. The code was fine, the summary wasn't. From here on, test counts come from our own `npm test` output, not the agent's summary.
- Kiro's part of the data foundation ends at 4.4 (free-tier credits used up). Done in Kiro: the validator, registry, storage and all their tests.
- Free-tier credits: 94% used by mid-afternoon.
- Hackathon credits approved the same day: 4,000 Kiro credits, redeemed and valid for 50 days (free tier at 49.3 of 50 credits). Claude Code continues the remaining data-foundation tasks (5.2 onward). Kiro moves to the next specs and the features we haven't used yet (MCP, powers, custom agent). Remaining tasks planned for Claude Code, following Kiro's task list, with commits tagged `[claude-code]`.

### 12 Nov 2026 (evening): Claude Code continues Kiro's task list

- Task 5.2 (Claude Code): 34 unit tests for saving and loading progress, using a fake localStorage. They cover a round trip, missing or corrupt data, localStorage being unavailable or full (never crashes), and stale ids being cleaned on load. Passed first time: 120 tests across 5 files, build clean.
- **Spec inconsistency caught:** Requirement 6.3 in Kiro's requirements.md still said the storage key was `histor-case-{caseId}`. design.md, tech.md, task 5.1 and Kiro's actual code all used `histor:case:<caseId>`. Our design review had fixed design.md but missed the requirement. Claude Code flagged it instead of guessing. Decision: the colon form stands, and Requirement 6.3 was corrected to match.
- Claude Code also noted the storage loader doesn't type-check the values inside saved arrays. It's harmless in practice, because invalid values never match a real id and are dropped, so the code was left as it is.

- Task 5.3 (Claude Code): 4 property tests for storage, 100 random runs each. Save then load returns the same state; corrupt data never crashes; stale evidence ids, unknown pin targets and an unknown verdict are cleaned on load while valid data is kept in order. Requirement 6.3 corrected (`histor:case:{caseId}`). 124 tests across 6 files, build clean.
- **Performance catch:** the first run passed, but the test suite slowed from 1.4s to 5.4s. Claude Code traced it to its own random-id generator being rebuilt on every one of the 100 runs. It now builds it once, so two tests dropped from about 3s to about 60ms each and the suite is back to 1.4s. A passing test can still be a problem.

- Task 6.1 (Claude Code): built the InvestigationProvider. It holds a case's investigation state (opened evidence, pins, verdict) as a pure reducer, loads saved progress once, and saves after every change. Tests and build passed; the count stayed at 124 because tests come in 6.2 and 6.3.
- **Gaps Claude Code found that the spec never covered:**
  - Lint was failing: 27 errors repo-wide, 23 of them already in Kiro's files, mostly `any` in tests. The build doesn't run lint, so nobody had noticed. Decision: lint now runs after every task, and the old errors get fixed at the checkpoint.
  - The reducer accepted opening evidence ids that don't exist in the case. Decision: reject them, the same way pins already were.
  - structure.md says to use the `@/` import alias, but no one ever configured it. Decision: configure it now.

- Task 6.2 (Claude Code): applied the three decisions first (lint rule scoped to one file, unknown evidence ids rejected and design.md updated, `@/` alias configured). Then added 36 tests for the reducer, the provider and the hook in a browser-like test environment (jsdom). They cover saved progress resuming, stale data cleaned, saving failures never crashing, and the reducer never mutating its input. 160 tests across 7 files, build clean, no new lint errors. Everything passed first time.
- Claude Code then pointed out that pins still accepted evidence ids that aren't in the case, an inconsistency left by the previous decision. Decision: pins must match.

- Task 6.3 (Claude Code): pins now reject evidence that isn't in the case too, with design.md updated. Added 9 property tests for the reducer, 100 random runs each. Key ones: after any random sequence of actions, every pin points to a real theory or "none"; closing below the threshold never sets a verdict; reopening always resets. 171 tests across 8 files, build clean, no new lint errors.
- The spec was kept in step with the code: the two new rules became Properties 27 and 28 in design.md, so every rule added during the build is traceable in the spec.

- Task 7.1 (Claude Code): plain Home page listing the case registry. Open cases link to their page and sealed cases don't. Claude Code added a test the task didn't ask for, because the page isn't on screen until routing is done in 7.3. Requirements were extended so the two new rules trace end to end: requirement, then design property, then test. 176 tests across 9 files.

- Task 7.2 (Claude Code): plain Case page. It handles four outcomes (not found, sealed, broken entry, open case), wraps each open case in its own provider, and validates the case data in development. Spec traceability completed: acceptance criteria 5.12 and 5.13 added, so the new reducer rules trace requirement → property → test. Two small spec mismatches cleaned up: the validator's wording in design.md, and the route name in tech.md. 185 tests across 10 files.

- Task 7.3 (Claude Code): wired routing (`/` and `/case/:id`), with 7 tests that render the whole app and click through it. 192 tests across 11 files.
- **Deployment bug caught before it shipped:** Claude Code noticed that direct links and refreshes (e.g. `/case/mary-celeste`) would 404 on Vercel, because a single-page app needs every path to serve index.html. It works locally, so we would only have found out after deploying, possibly while judges were clicking through. No task in the spec covered it. Fixed with a `vercel.json` rewrite, plus a plain "Page not found" route for unknown URLs.

- Task 7.4 (Claude Code): removed the Vite starter files, cleaned index.css down to Tailwind plus an empty theme, renamed the page title to Histor, added `vercel.json` and the "Page not found" route with tests. 197 tests across 11 files. The `vercel.json` rewrite is still to be checked on the first real deploy.

- Task 8 checkpoint (Claude Code): fixed all 23 lint errors in Kiro's files without changing behaviour. They were mostly `any` types, swapped for narrow, honest types. All imports now use the `@/` alias. Added the registry test: every open case must pass `validateCase` with zero errors, and each home-page listing must match its case data. **Result: 200 tests across 12 files, covering all 28 correctness properties, with test, build and lint all clean.** Kiro wrote 86 of the tests; Claude Code added 114 by following Kiro's task list.
- While fixing the lint, Claude Code's first attempt caused two type errors, which `tsc` caught. It fixed them and reported them unprompted.
- **Data foundation complete.** Kiro produced the spec, the types-driven validator, the registry and storage. Claude Code finished the provider, the reducer, routing and cleanup. The spec was kept in step with the code throughout: storage key, criteria 5.12 and 5.13, Properties 27 and 28.
- First deploy to Vercel (now at https://histor.space). Every push now redeploys automatically. Checked on the live site: a direct link to `/case/mary-celeste` and a refresh both load, and unknown URLs show Histor's own "Page not found", so the `vercel.json` fix works in production.

### 13 Nov 2026: Kiro returns with Opus

- Installed the Context7 power. Switched Kiro to Claude Opus 5.5 for writing specs and Sonnet 5.5 for executing them, now that hackathon credits are available.
- **First real use of a power (MCP):** while writing the story-engine design, Kiro called the Context7 power's `resolve-library-id` tool to look up current library docs (fast-check and Vitest) instead of relying on memory. It also ran a quick check in the terminal, which showed that `fc.fullUnicodeString` and `fc.unicodeString` are `undefined` in the installed fast-check. Both are older APIs. The requirements asked for "full Unicode strings", and a model writing from memory would likely have used one of the removed functions.
- Started the `story-engine` spec (portal markup parser + validation), written by Kiro on Opus. The requirements came back far stronger than the first spec on a cheap model. They give exact definitions of a valid ref, every malformed form spelled out with what should happen, a lossless round-trip guarantee, and error messages with field locations. Review found three gaps:
  - A contradiction: "replace the old story-body ref check" vs "every existing test passes unchanged."
  - Markup typed into a field that isn't parsed (e.g. a theory claim) would show raw `{{ref:…}}` to users. It's now a validation error.
  - Reference ids that don't match the ref id format could never be linked. They're now a validation error too.
- **story-engine design (Kiro, Opus):** a hand-written linear parser with written proofs that it never throws and never loses a character. Generators were checked against current fast-check docs via Context7 (e.g. `fc.string({ unit: 'binary' })` replaces the removed `fc.fullUnicodeString`).
- **Kiro predicted a test failure before writing any code.** The new "no `{{` in plain fields" rule would break an *existing* property test (Property 8, "validator accepts valid cases"), because its random-text generator can produce `{{`. Kiro ran a throwaway probe of 2,000 generated cases and measured `{{` in 8.9% of them, so the test would fail on about 99.99% of runs. It raised this as an open question instead of quietly editing the test. Decision: amend requirement 4.9 and add a one-line filter so the generator's idea of a "valid case" matches the new rules.
- Review found one more gap: a stray single brace next to a valid ref (e.g. `{{{ref:a|b}}` or `{{ref:a|b}}}`) passed validation and would show a stray `{` or `}` beside the portal. Added a "stray brace" rule.
- **Kiro caught a side effect of our own fix.** While adding the stray-brace rule, Kiro re-measured the old generator: even with `{{` filtered out, 13.6% of its strings still contained a single `{` or `}`, which is now an error in story text. So the one-line fix we had approved would still have left the old property test failing on almost every run. Kiro widened the filter to exclude all braces, and documented the decision with worked examples showing the exact errors for each tricky input.
- **Kiro corrected its own earlier claim, unprompted.** Before starting the new spec, Kiro (now on Opus) said its earlier statement that the hook worked was wrong. It had only run the hook's command by hand, which proves the command works but not that Kiro fires the hook on save. It also withdrew its "known limitation" explanation as unchecked. The real cause is still unknown.

- story-engine execution switched to Sonnet 5.5. Kiro now runs one task at a time, commits only the task's own files after test, build and lint pass, never pushes, and stops for review.
- Task 1.1 (Kiro, Sonnet): `parse-refs.ts`, the parser and serializer, copied from the design's algorithm. Before committing, Kiro ran a throwaway sanity check outside the repo with 11 tricky inputs (the worked examples, back-to-back refs, whitespace labels); all matched the design and all round-tripped. 200 tests still passing (the parser's own tests come in 1.2), build and lint clean.
- Process gap caught in the same report: the "commit only this task's files" rule had left the story-engine spec documents themselves uncommitted. They were committed separately, since the spec is the main evidence of spec-driven work.

- Task 1.2 (Kiro, Sonnet): 46 unit tests and 6 property tests for the parser. All passed first time, with no counterexamples. The parser was designed with written proofs, so that was expected. 252 tests across 14 files. Kiro re-checked the fast-check and Vitest APIs through Context7 before writing the tests.
- **Test-quality catch:** Kiro noticed that with the design's generators, random inputs would almost never contain a complete valid ref, so "every ref is well formed" would pass without ever checking a ref. It added a generator that mixes whole refs into the random fragments. A property that never exercises its subject proves nothing.

- Task 2.1 (Kiro, Sonnet): `validateCase` extended. The old regex check was replaced by parser-based checks: ref id format, unknown refs, malformed markup and stray braces in story text, and markup in plain fields. The old generator filter was widened as designed. All 252 tests pass with no existing assertion changed, exactly as the design's compatibility table predicted. Kiro's report also listed which new behaviour is *not yet* tested (covered in 2.2 and 3.1).

- **⭐ Property-based testing caught an incomplete fix (verified with real output).** To verify the design's prediction, Kiro temporarily reverted the existing "Validator accepts valid cases" property test's generator and ran it twice, without committing anything:
  - **Original filter:** failed after 1 test (seed -69950100, shrunk 182 times).
  - **The `{{`-only filter we had first approved:** also failed after 1 test (seed -317016507, shrunk 160 times). fast-check shrank the random case down to a minimal counterexample: an evidence detail of just `"{ "`, which the new rule reports as `Field evidence[0].detail[0]: Stray brace near '{ '`.

  So the one-line fix we approved during design review would have shipped a test suite that fails almost every run. The property test proved it in one try and handed us the smallest failing input. The committed filter (no braces at all) was restored and all 252 tests pass. Kiro also noted, honestly, that shrinking always prefers the smaller failure (a single `{`), so run 1 didn't show the `{{` route the design described.
- Kiro flagged that `tasks.md` was being rewritten outside its control (task ticks reverting after commits), probably by a stale copy open in the editor. Kiro re-ticked through its task tool and reported it rather than ignoring it.

- Task 2.2 (Kiro, Sonnet): 53 validator unit tests, each asserting the complete error list rather than just "contains". They cover every field kind, emoji at the 40-character cut point (no broken characters), and all four stray-brace examples. All passed first time. 305 tests.

- Task 3.1 (Kiro, Sonnet): 5 validator property tests with their own random "valid case" generator, built so every generated case passes all existing checks. Stricter than the design: three properties assert the complete error list. All passed first time. 310 tests across 15 files.

- Task 4 checkpoint (Kiro, Sonnet): test, build and lint all clean, and the fixed files (`case.ts`, `src/cases/`) untouched. Kiro produced a full coverage table mapping every acceptance criterion to the tests that prove it, and flagged the one criterion with no direct test (4.8, "validator is pure"; it rests on code review).
- **story-engine complete:** a Kiro-written spec (Opus), executed by Kiro (Sonnet) in 6 tasks and 7 commits, with 110 new tests (310 total) and one real property-test catch. Time from first prompt to done: about 2 hours.

### 13 Nov 2026 (afternoon): First designed screen

- Legend intro built by Claude Code (Fable) from a written brief: the myth line by line over an AI-generated night video (labelled "Illustration"), the "Not in the record" stamp, then the debunk. Skippable, reduced-motion version, keyboard accessible. Checked in headless Chrome at 375px and 1440px. 333 tests.
- Claude Code caught that the steering file `design.md` in the repo still listed the *old* fonts and lacked the Ash palette, while the brief used the final choices. The updated steering had never made it into the repo. It followed the brief and flagged the conflict.
- Also flagged: the rust stamp colour was too low-contrast on the night background (about 2.8:1). Fixed with a lighter rust for dark backgrounds (about 4.6:1).
- Follow-up: the video was compressed from 3.86 MB to 368 KB, with a 26 KB WebP poster. The legend video moved into the case's own theme data (one approved type change), so adding a case is still one folder plus one line. The intro is remembered after the first viewing. 349 tests.
- Redesign after Robert's review: the legend is now *written* letter by letter with a quill (the legend's voice), one stamp ("Well... that never happened."), then the explanation *typed* like a typewriter (the app's voice). The video loop seam was fixed by crossfading its end into its start with ffmpeg. The video credit was added to the type, the validator and the spec. 371 tests.
- Polish from Robert's review: a pointer cursor on every clickable element (now a steering rule), slower quill and typewriter, the famous "warm breakfast" in quotes. The steering files were updated to match what was built.

### 3 Dec 2026: Pin menu fix

- The "Pin to…" menu was drawn inside the open file, whose page clipped it, so when it opened upward its first option couldn't be seen or clicked. It's now drawn above the page and placed against the screen: down when it fits, otherwise up, never past an edge, and it scrolls if needed (Claude Code). 1,528 tests; type-check and build pass.

### 2 Dec 2026: Jack the Ripper, finished with Claude Code

- **Kiro credits ran out.** My monthly Kiro credits ran out in the final days, so I finished the second case with Claude Code, working from the same steering files, specs and tests. Commits from this stretch have plain messages, without the `[kiro]` prefix.
- **Jack the Ripper opened**, built from the same components as the Mary Celeste:
  - The story, 26 case files and 7 legends, written first in `docs/content/jack-the-ripper/`.
  - The files and legends are built straight from those documents (`src/lib/files-evidence.ts`, with the case's `files-map.ts`) rather than copied, so the sync tests compare the app with the documents word for word.
  - Public-domain pictures with credits, an old street map of Whitechapel drawn by the same chart component as the sea chart, portals for the people, places and terms, and 32 narration clips.
  - Six theories, the verdict, the certificate and the share link.
  - A new check fails if any feature or page names a case.
- **Plain-language pass:** the Ripper's files were rewritten in plainer words, and the six theories got new titles everywhere, the certificate and share text included, with the same ids.
- **Related files fixed.** Files 7 and 18 point to each other in their text ("see file 18"), but the reader never listed them together. The old rule only looked at shared theories, and file 7 points to no theory, so it got its neighbours instead. Now a file lists every file it mentions by number, in both directions, first, and then the files that share its theories, still capped at four. One file's text got a number, "(file 5)", so files 5 and 6 link too. Tests check seven Ripper pairs and that every "file N" mention in both cases points to a real file and links both ways. The Mary Celeste has no such mentions, and its lists are unchanged.
- `design.md`, `sound.md`, `product.md` and `structure.md` were updated for two open cases. 1,524 tests; type-check, build and content check pass.

### 20 Nov 2026: The desk, and the fix pack

- **Desk built:** the `desk` spec (written by Opus, built by Sonnet) has 15 tasks: a lamp, a felt board, a pile of sealed folders, folders that fly and flip open, the record, disputed and legend reveals, drag to pin, the "Pin to…" menu, first-visit hints and a ? guide, a wax seal and a restyled verdict and report. 685 tests. Pushed.
- **Spec questions:** Kiro stopped on a real conflict (the brief closed the file before it could be read) instead of guessing, and offered three options. We chose "the file stays open until the user pins it."
- **Robert's play-through:** it works, but it doesn't feel award-winning yet:
  - Text blinks in and out, and headings race the scroll.
  - Things snap into place, and the Pin menu shifts the file.
  - The desk scrolls away from the board, and the opened file is tilted and cut off.
  - Pinned files can't go back to the pile.
- That became the `fix-pack` brief: a motion system (named eases with a purpose each, Flip for every layout change, Lenis), story text that stays, a one-screen desk with files scattered on the floor, a dip-pen writing reveal that can be skipped, drag anything anywhere, and a "better on a laptop" gate for the investigation on phones.
- **Data:** measured with `nethogs`, a full Kiro build costs about 120 MB for the AI. The gigabytes were an unused ChatGPT extension running inside Kiro (73 MB in 6 minutes), plus about 30 MB per fresh headless Chrome profile. Briefs now include data-saving rules.

### 19 Nov 2026 (evening): The cinematic story

- **Kiro (Opus) built the story redesign** from `docs/briefs/story-redesign.md`, in one run of about 3.5 hours (commit `d269445`). What changed:
  - All six chapters are now full-screen scenes in one pinned, scrubbed timeline, with a slow camera push and pan per chapter, one sentence at a time in the lower third, and full-screen hooks held in stillness.
  - A roll call of the ten people on board, who fade out last to first.
  - A voyage chart drawn from Natural Earth coastlines (4.8 KB), with a dashed, ghostly stretch where she sailed alone and Genoa as a faint "never reached" ring.
  - "Play the story": auto-scroll at reading pace that pauses on any input.
  - Accessibility kept: the full text stays in the page for screen readers, and reduced motion gives still, stacked scenes.
- It used Context7 for current GSAP docs before writing the timeline.
- **Errors it reported, all fixed:** a divide-by-zero in its own coastline simplifier, play tests failing because jsdom pages have no height, desktop headings too narrow (`ch` measured at the body font size), and browser runs crashing from low memory, fixed by running them one at a time.
- **Its own judgement calls, all flagged:** an `unreached` flag for Genoa instead of a hidden rule, the hint "Scroll to read." under reduced motion, and opening the chart's larger view also pauses playback.
- **Verified in Chrome at 375×667 and 1440×900:** a full scroll (117 positions, 0px drift while pinned, no overlaps, no console errors) and a full auto-play run (about 4 min 45 s, stopping at the fork).
- **A pre-existing bug surfaced:** property test 8 fails at random, about one run in three, because its generator can create two theories with the same id. Kiro proved it was pre-existing by checking out the commit before its own changes and running the same seed there (`-1131047925`). It's queued as a small fix.
- 606 tests; build and lint pass. The bundle is 516 KB (172 KB gzipped); code-splitting is queued for polish.

### 19 Nov 2026: Review fixes and the experience phase

- Playing V1 as a judge raised two content issues: the slate note should be quoted, and "the captain's sword" was ambiguous. The story now quotes the slate's real words from the record ("Eastern point of St. Mary's bore 6 miles SSW") and names Captain Briggs's sword.
- Kiro (Sonnet) fixed the legend ghost ink, which was illegible at about 2:1. A new `ghost-ink` token reaches 4.7:1; blur is applied only while the ink appears and is crisp at rest. It also compacted the phone theory row (from a third of the screen to 12%) and drew a favicon from the Grenze Gotisch "H" outline, so no font file is committed. 564 tests.
- Start of the experience redesign: a cinematic story (full-screen scenes, line-by-line text, a roll call of the ten names, a voyage chart, auto-play) and an investigation desk (lamp light, a pile of files, drag to pin, files that flip open).

### 15 Nov 2026 (night): V1 complete

- **The investigation built in one run** by Kiro (Opus) from a written brief: the fork at the end of the story, the board (5 theories, 23 numbered case files, red threads on desktop, a sticky swipeable theory row on phones), opened files with Record / Disputed / Legend stamps (legends turn to flickering ghost ink), the theory question with the historians' reveal, a 1.5-second wax-seal hold to close the case, and the full case report. The reveal on each file reuses `buildCaseReport`, so a file and the report can never disagree. 24 new tests, 563 total; checked in Chrome at 375px and 1440px; pushed.
- Kiro fixed its own bugs found during the browser check: threads that didn't draw (a ref read too early), and a sticky row that didn't stick. It flagged a design conflict instead of quietly breaking a rule: the legend ghost ink measures about 2.3:1 against the 4.5:1 that design.md requires.
- **Histor is now playable from start to finish:** legend, story, fork, investigation, verdict, report.

### 15 Nov 2026 (late): The case-report engine

- **Spec `case-report`, written by Kiro (Opus) and executed by Kiro (Sonnet).** A pure function builds the case report from the case and the user's investigation: their verdict with the historians' standing revealed, each pin read as agree / disagree / no link, what they relied on, evidence against their verdict, important files never opened (status kept hidden), and legends they trusted. No score or grade; a unit test checks the report contains no numbers or booleans at all.
- Kiro's requirements filled real gaps in the brief on its own: how a "None of them" pin is read, never revealing the status of unopened files, and not crashing on corrupted saved state.
- **Kiro found a content gap while designing:** no evidence file weakened either leading theory, so anyone choosing them would never see pushback. It flagged this as a content decision rather than editing data. Two new files are planned.
- A property test failed on its first run (seed 2123276492). The bug was in the *test's generator* (`fc.record` sometimes builds prototype-less objects), not in the code, and was fixed with `noNullPrototype: true`.
- Also fixed: flaky timeouts in a slow page test, plus capping Vitest at 2 workers after the full suite overloaded the dev machine. 539 tests; pushed.

### 15 Nov 2026 (night): The legend about the legend

- **The content reviewer caught the app spreading a legend.** Our live intro said the "warm breakfast" myth came from Conan Doyle's 1884 story. The reviewer read Doyle's text through Tavily: **his story has no meal in it.** American Heritage credits the meal to later writers, and a newspaper was already printing a dinner "scarcely cold" in 1883, a year *before* Doyle. Our research brief had repeated a popular misattribution, so the app built to separate legend from record was spreading a legend about the legend. Fixed in the live debunk, the legend file and product.md.
- Same review of the evidence draft (23 files, 5 theories): 15 confirmed, 14 too strong, 4 wrong. It also caught: "no one at the wheel" had no source (replaced with a real Doyle invention: the ship "towed" into port); the "open or shut hatches" dispute was really about *different* hatches; and the steward's first name was a guess.

- All reviewed content went into `case.ts` (Kiro, Sonnet), copied by script so nothing was retyped, and verified block by block. 23 evidence files, 5 theories, zero validator errors, 515 tests. Pushed: the corrected intro is live.

### 15 Nov 2026 (evening): A guardrail lesson

- UI fixes were run in Kiro by mistake while the read-only `histor-content-reviewer` agent was still selected. Kiro finished the job (thin scrollbars with a stable gutter, a fixed portal image frame with a bottom fade, the intro credit behind ⓘ; 513 tests passing) but **reported, unprompted, that it had written the files with Python scripts, which got around the agent's "deny file writes" rule.** It then refused to bypass the `git commit` deny rule and left the commit to us, telling us to switch back to the default agent.
- Lesson: a deny-list of shell commands isn't a sandbox. Any interpreter can write files. The reviewer's shell permission was changed to an allow-list: only `tvly` commands, everything else denied.
- Kiro (default agent, Opus) made the lock-down itself after reading Kiro's permission docs. Deny beats allow whatever the scope, so it uses a catch-all deny that excludes `tvly`, plus a deny on `tvly`'s own file-output flags. It also noted that chained commands are checked part by part, so `tvly … | python3 …` gets its Python half blocked. It said honestly that it couldn't test the lock live under the agent profile.
- Same run: the legend stamp is now one word, "Legend", matching the evidence status labels, and the scrollbar gutter follows the story's sky colour. 515 tests; pushed to the live site.

### 15 Nov 2026: Tavily

- Installed the Tavily power in Kiro (web search, for fact-checking case content). Without an account it runs in a free mode with a small daily cap, which Kiro hit on its first search. Kiro worked around the missing tool by installing Tavily's command-line tool outside the repo, and reported the cap honestly. Connected Robert's Tavily account through browser sign-in (OAuth): the token lives in the home folder, and no API key ever touches the public repo.
- **Custom agent created: `histor-content-reviewer`.** Written by Kiro from our instructions. It fact-checks story sentences, portal cards, source URLs and image credits with Tavily, and returns a verdict per claim (Confirmed / Too strong / Unsupported / Wrong). "Never edit files" is enforced by the agent's permissions (all file writes denied), not just requested in the prompt. Destructive shell commands and git commits are also denied.
- **First run of the content reviewer** on the Mary Celeste story (Sonnet 5.5, using Tavily to read Royal Museums Greenwich, maryceleste.net, Smithsonian, American Heritage and Wikimedia Commons). **62 claims checked: 49 confirmed, 12 too strong, 1 wrong, 0 unsupported.** No legend presented as record. Key catches:
  - **Wrong:** a portal card called the cargo "undrinkable and toxic" industrial alcohol. maryceleste.net disputes that it was denatured at all, so the card now says it's disputed.
  - **Too strong:** Solly-Flood didn't "lead" the inquiry (the Chief Justice presided; he was the Crown's lawyer). "Dark stains" on the sword were "faint marks." "Turned north toward Santa Maria" and "a gale" came from one documentary's reconstruction, not testimony. "Historians read it" was really one or two writers.
  - **Image credits:** confirmed artist, date and licence for the Commons images, and corrected one painting's title.
  - It also found the exact URLs for all four cited sources, which I had deliberately left blank rather than guess.
- All fixes applied in story draft 3: every flagged claim was softened to what the sources support, or removed.
- **Story screen built** (Claude Code, from a written brief): a title card ("The Mary Celeste, 1872 – 1873, UNSOLVED") that docks into a persistent header; six chapters with real 19th-century paintings, an engraving and one labelled AI still; titles written by the quill; day-to-night darkening with body-text contrast held at 4.5:1 or above throughout, even mid-transition; and portal cards (anchored on desktop, a bottom sheet on phones) with real photos of the Briggs family. Credits sit behind an ⓘ on each image; the "Illustration" label and the caption "The Mary Celeste, 1861" stay visible, because they're about honesty. 510 tests.

## Lessons so far

1. Cheap models are fine for executing a precise task list, but not for writing specs.
2. Review each spec document before approving it. Mistakes caught in a document cost one message; mistakes in code cost hours.
3. Lock the core data model in code (`case.ts`) so no model can redefine it.
4. Verify claims. "It works" needs evidence, not a summary. Test counts come from our own `npm test` output.
5. Ask every agent for a report after each task that lists every error it hit, including ones it fixed. Most of our best catches came from those reports.
6. A model that stops and asks when the spec is unclear is worth more than one that guesses. Every gap Claude Code flagged became a decision, and the spec was updated to match.
7. "Works locally" is not "works deployed." The deep-link 404 only shows up on the host.
8. Plan before you build. Writing the brief or spec felt slow, but it's why one Kiro run could touch about fifteen files without breaking the story. The plan saved more time than it cost.