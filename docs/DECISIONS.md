# Genie Lab: build decisions

Decisions that settle conflicts between the design system (`design-system/README.md`), the IA plan (`docs/IA_AND_USER_FLOWS.md`) and the build brief. The design system decides how things look and the IA plan decides what the platform does; this file records where one overrides the other.

## Settled in the build brief

| Topic | Decision |
|---|---|
| Active navigation item | `canvas` capsule, `ink` text, `aria-current="page"`, visible text label |
| Notifications | None in version 1 |
| Platform name | "Genie Lab" in plain type as the Home link; description "Clinic Genie Vibe Coding Intern Platform" on the Welcome tour and in page titles ("Syllabus · Genie Lab"). No logo |
| Top bar | Left: Genie Lab. Centre: Home, Syllabus, My work, Toolkit. Right: Help, Settings, initials avatar |
| Locked days | "Opens on [date]" |
| Missing lesson file | "Coming soon", never "Locked" |
| Recorded review decisions | "Recorded by you from an external review" |
| Settings | Name, text size, reduced motion. No theme switch: the design system defines a light theme only |

## Settled on 15 November 2026 (Phase 0)

| # | Topic | Decision |
|---|---|---|
| 1 | Navigation on narrow screens | Follow the design system: Home, Syllabus, My work and Toolkit stay visible as text at every width. Below 1024 px they wrap onto their own full-width row (`ob-topbar--compact`). Below 768 px Settings and the avatar move into an accessible account menu; Help stays in the bar at every width because it fits (changed in Phase 1). No hamburger menu for the four items |
| 2 | Lesson screen bar | Use the focused lesson bar from the brief and IA plan (back link to the day, breadcrumb, "Section 3 of 9" with progress, Outline, Help, Home) instead of the four-item top bar |
| 3 | Badge treatments (revised in Phase 3, option b) | The design system has no radius below 14px, so a tag cannot look rectangular at badge height. The three kinds differ by fill, outline and icon instead. Lesson progress: filled pill with a round icon and a word, no outline. Review decision: outlined tag (`border-control` edge), "Not submitted" on `surface`, an icon and a word. Day access: icon and word with no container. Colours follow the design system's status vocabulary |
| 4 | Lesson widths at 1280 px and over | Outline rail 240 px, Your task panel 280 px, reading column takes the remaining width up to `width-prose` |
| 5 | Breakpoints | Layout changes at 1280 and 1024 px (IA plan). Frame, type scale and gutters change at 1200 and 768 px (design system). At 720 px: one column, `-sm` type styles, `gutter-mobile` |
| 6 | Submission badge | Evidence from lessons that are not review points shows "Submitted" (`lavender`) |
| 7 | Welcome tour | Four steps following the IA plan ("Step 1 of 4"), with Skip tour |
| 8 | Sign in and Sign out | ~~No sign-in page and no Sign out in version 1~~ Reversed during Phase 6: students sign in with an email and password and can sign out from Settings (see 10) |
| 9 | Design system source | `design-system/` holds a read-only snapshot of the Intern Onboarding design system artifact (version `1794732072-685e`): `README.md` plus `tokens.json` and `bundle.css` copied byte for byte |

## Settled during Phase 6

| # | Topic | Decision |
|---|---|---|
| 10 | Student accounts and storage | Progress is saved in Neon against each student's account and retrieved when they sign in again. Sign-in is email and password with Better Auth, accounts stored in Neon, no public sign-up: supervisors create accounts with `npm run create-intern`. Everything a student does is stored in Neon: lesson progress, submissions and versions, recorded review decisions, share links, knowledge check answers, settings, and evidence files (in a table, up to 10 MB each, until a file store is chosen). Without `DATABASE_URL` the app keeps its local development mode |
| 11 | Lesson bar | Sticky from 1024px so Help, Outline and the section position stay in view and opening Help never costs the reader their place. Not sticky below 1024px, where the bar wraps to three rows |

## Settled on 12 December 2026 (redesign)

| # | Topic | Decision |
|---|---|---|
| 12 | Visual redesign | The platform takes a new look: a white sidebar, a pale lavender canvas, white cards, a purple `accent` and pill buttons. `design-system/` stays the read-only snapshot (decision 9). The new look lives in `src/styles/theme.css`, which loads after the generated design system CSS and overrides token values and the looks of the `ob-` classes; it adds the tokens `accent`, `accent-hover`, `accent-soft`, `on-accent`, `accent-glow` and `width-sidebar`. The heading face is Plus Jakarta Sans; the body face stays Manrope. Every colour pair in use meets WCAG 2.2 AA; the ratios are listed at the top of `theme.css`. The design system artifact has not been changed, so it and this theme now differ |
| 13 | Main bar | Replaces the brief's "Top bar" row. From 1024px the bar is a sidebar: Genie Lab in plain type, then Home, Syllabus, My work and Toolkit with icons, then Help, Settings and the learner's initials and name at the foot. Below 1024px it is the top bar of decision 1, unchanged in content. Still no logo and no notifications |
| 17 | Window height | From 1024px the signed-in frame is exactly the height of the window: the sidebar stays put and the canvas scrolls inside the frame. `CanvasScroll` starts each new page at the top and keeps the scrolling keys working while nothing has focus. Below 1024px, and on lessons, sign-in, shared links and Page not found, the page itself scrolls as before |
| 14 | Active navigation item | Replaces the brief's row: `accent-soft` capsule, `ink` text at weight 700, an `accent` icon in the sidebar, `aria-current`, visible text label |
| 15 | Bars | The main bar, the lesson bar (decisions 2 and 11) and the plain bar on sign-in, shared links and Page not found are white `shell` with `ink` text. Their buttons use `gl-barbtn`. Only code panels remain a dark surface |
| 16 | Home | A dashboard. Main column: the Continue learning card on `accent` with an `ink` button, three stat chips (lessons complete, days open, reviews accepted), the day tiles and Waiting on your supervisor. From 1360px a rail beside it holds Your progress (a ring and lessons complete by day) and Shortcuts; below 1360px the rail follows the main column. Every figure comes from the programme view; nothing is invented to fill the layout |

## Settled on 12 December 2026 (Version 2 curriculum)

Source: `INTERN_ONBOARDING_V2.md`. Where a row conflicts with an earlier decision, this section wins for the Version 2 learner journey; Version 1 pages keep their earlier behaviour as an archive.

| # | Topic | Decision |
|---|---|---|
| 18 | Curriculum version | Version 2 is a second curriculum beside the first: `content/v2/` (11 modules, 44 lessons), built into its own model. Version 1 content, routes and stored data are untouched. Stored records name their curriculum version (`v2`) |
| 19 | Pacing | Self-paced by module. A module opens when the one before it is submitted. No calendar, no days and no "behind" in the Version 2 journey |
| 20 | Practical record | One editable record per module, built across its lessons, autosaved as a private draft, submitted once with Submit answers in the module's last lesson. The submission stores each answer with the question wording the learner saw, and cannot be changed afterwards. Reading-only lessons (1.1) use Mark as read |
| 21 | Progress | A lesson is complete when its module is submitted (a reading lesson, when marked as read). Progress follows a successful submission; there is no approval queue and no review decision in Version 2 |
| 22 | Admin | A new role, listed in `genie_admins`. Admins read each intern's progress, last activity, completed lessons and submitted answers through a view that never contains drafts or self-check ticks. Learners get Page not found on admin addresses. Admin pages are read-only |
| 23 | Navigation | Replaces decision 13's items: Home, Modules, My work, plus Interns for admins. Syllabus, Day pages and the Toolkit belong to the Version 1 archive, reached from My work, and are not in the main bar |
| 24 | Home | Replaces decision 16's content: the Continue learning card names the current module and lesson; stat chips are lessons complete, modules complete and lessons in the current module; module tiles replace day tiles; Course complete replaces the card once all 11 modules are submitted |
| 25 | Legacy progress | Not mapped. No Version 1 lesson has the same learning outcome and record as a Version 2 module, so Version 1 progress stays where it is, attributed and readable, and counts for nothing in Version 2 |
| 26 | Screenshots | Optional, up to six images per record, added at the checkpoint. Private with the draft; readable by the admin only once the record is submitted |
| 27 | Module images | Each module has one photograph in two crops: a 4:3 thumbnail on its card in the module list and a 16:9 image on its own page, beside the header from 1100px and below the title, state and next action on narrower screens. The thumbnail is decorative (empty alt text, outside the keyboard order); the larger image has alt text and a credit line. Files and credits live in `content/v2/images/` and are named in `curriculum.json`, so they are replaced the same way as lesson content; `npm run generate` checks them and copies them to `public/v2/images/`. Home, lesson pages and admin pages show no module images |
| 28 | Platform icon | A white laboratory flask with soft shading on a violet rounded square (`#5b38f1`, drawn to the reference picture supplied for it), a sparkle beside the neck and the Clinic Genie brandmark inside the flask. Used for the browser tab and the home-screen icon. The brandmark is the company's own artwork (`/brand/brandmark.svg` on the company website), placed unaltered in its own colour. `src/app/icon.svg` is the source; `favicon.ico` (16, 32 and 48px) and `apple-icon.png` (180px, square corners) are rendered from it. The same drawing on a lighter tile (`#a59bf4`; `src/components/Brand.tsx`) sits with the name "Genie Lab" wherever the name is the brand: above it in the sidebar (48px), beside it on the top bar below 1024px and on the sign-in, shared-submission and not-found bars (28px). There it is decorative and hidden from assistive technology |
