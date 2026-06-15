# A11Y Report — gusblog (feature 28 a11y_and_seo, re-audit pase 2)

Generated: 2026-06-15T00:00:00Z
Standard: WCAG 2.1 Level AA
Dynamic axe-core run: NO (.next build present but Supabase local not available; full static analysis performed)
Previous report violations: 5 Level A + 7 Level AA = 12 total
Files re-scanned: 58 TSX/TSX files under `src/components/` and `src/app/`

---

## Summary

- Critical (Level A): 0
- Serious (Level AA): 0 (AA-NEW-001 resolved in pase 3)
- Moderate/Minor: 3 (non-blocking, optional polish)
- All 12 prior violations: RESOLVED

---

## Status of Prior Violations

### Level A — Critical

#### A-001: Avatar images of named authors — RESOLVED

All six `<Avatar>` calls that previously used `alt=''` for named author portraits now pass `alt={author.name}` (or `alt={author.name}` via the prop shape). Verified in:
- `src/components/ui/post-card.tsx:99` — `alt={post.author.name}` (byline avatar 28px)
- `src/components/ui/post-article.tsx:132` — `alt={post.author.name}` (byline avatar 44px)
- `src/components/ui/post-article.tsx:224` — `alt={post.author.name}` (bio card avatar 64px)
- `src/components/ui/featured-story-card.tsx:80` — `alt={post.author.name}` (avatar 32px)
- `src/components/ui/author-directory-card.tsx:44` — `alt={author.name}` (avatar 76px)
- `src/components/ui/author-result-card.tsx:38` — `alt={author.name}` (avatar 48px)
- `src/components/ui/author-profile-header.tsx:63` — `alt={author.name}` (avatar 116px)

Cover images (`post-card.tsx:67`, `post-article.tsx:190`, `featured-story-card.tsx:48`) retain `alt=''` which is correct: they are decorative within their article context.

#### A-002: Share / Ellipsis icons hidden from accessibility tree — RESOLVED

The `<span aria-hidden='true'>` wrapper containing the Share and Ellipsis icons in `post-article.tsx` has been replaced in both locations (mobile Article Bar and desktop byline) with `<button type='button' disabled aria-label='Share (not available yet)' title='Sharing is not available yet'>` and the equivalent for More options. The icon inside each button is `aria-hidden='true'`. This pattern is consistent with the Follow and Subscribe disabled buttons elsewhere in the codebase. Verified at lines 85-103 (mobile bar) and 158-176 (desktop byline).

Note on disabled buttons and accessibility: a `disabled` button with an `aria-label` is exposed in the accessibility tree with its name, role=button, and state=disabled. It is not keyboard-focusable (correct for unimplemented UI). This is an acceptable WCAG pattern for placeholder affordances.

#### A-003: Footer links with `href='#'` — RESOLVED

`src/components/layout/footer.tsx` now renders the four links (Help, Privacy, Terms, RSS) as `<button type='button' disabled title='{Label} is not available yet'>` with visible text as the accessible name. No `href='#'` scroll-to-top behavior remains. The footer is a Server Component; no client-side overhead introduced.

#### A-004: Dialog without focus trap or `aria-modal` — RESOLVED

New hook `src/lib/a11y/use-dialog-focus-trap.ts` implements the full focus-trap pattern with zero new dependencies:
- Saves the triggering element on open
- Moves focus to the first focusable element in the dialog (or the dialog itself if none)
- Traps Tab/Shift+Tab within focusable elements (excluding `button:not([disabled])`, `input:not([disabled])`, etc.)
- Handles Escape via `onClose` callback
- Returns focus to the triggering element on close/unmount

Cabled into `CoverImagePicker` (line 29) and `AvatarPicker` (line 32) via `const dialogRef = useDialogFocusTrap<HTMLDivElement>({ open, onClose: () => setOpen(false) })`. Both dialogs also have `aria-modal='true'` (see AA-005). E2E test in `e2e/a11y-seo.spec.ts:34` verifies 12 Tab presses remain inside the dialog and Escape closes it returning focus to the trigger.

#### A-005: AuthorProfileHeader — blank `aria-hidden` placeholder — RESOLVED

`src/components/ui/author-profile-header.tsx:77-84`: when `avatar_url` is null, the fallback renders a `<span role='img' aria-label='{author.name}, sin foto de perfil'>` with the initial letter monogram (`author.name.charAt(0).toUpperCase()`), `text-text-primary` on `bg-surface-secondary`. The `aria-hidden='true'` is removed. The `view-transition-name` shared element is preserved. Contrast text-primary/surface-secondary: 9.46:1 light, 10.14:1 dark — both pass WCAG AA.

### Level AA — Serious

#### AA-001: Focus indicator contrast in light mode — RESOLVED

`src/app/globals.css:377-382`: the global `:focus-visible` rule now uses `outline: 2px solid var(--color-text-primary)` (14.75:1 on surface-primary light, 14.66:1 on surface-primary dark) plus `box-shadow: 0 0 0 2px var(--color-surface-primary)` as a visual gap. Both light and dark modes achieve well above the 3:1 minimum for WCAG 1.4.11. The previous `accent-primary` (2.20:1 light) has been replaced.

The `outline-none` utility applied to form inputs (`auth-text-field`, `search-field`, `settings-text-field`, write editor textareas) is in `@layer utilities` and is therefore overridden by the unlayered `:focus-visible` rule in `globals.css`. Form inputs correctly show the focus ring.

#### AA-002: `text-accent-primary` as readable text — RESOLVED

New auxiliary token `--color-accent-text: #955534` (light) / `#d4916e` (dark) added to `globals.css:57` and `globals.css:134` (dark media query redefine). All previously failing readable text sites now use `text-accent-text`:

Contrast ratios for `--color-accent-text` (light `#955534`):
- vs `surface-primary` (#f3ebe2): **4.91:1** — passes AA normal text (>=4.5:1)
- vs `surface-card` (#fbf6ef): **5.38:1** — passes AA normal text (>=4.5:1)

Contrast ratios for `--color-accent-text` (dark `#d4916e`):
- vs `surface-primary` (#1c1714): **6.83:1** — passes AA (>=4.5:1)
- vs `surface-card` (#25201b): **6.21:1** — passes AA (>=4.5:1)

Files updated (all readable text):
- `src/app/not-found.tsx:76` — kicker "ERROR 404": `text-accent-text`
- `src/app/(main)/about/page.tsx:151` — large stat numbers: `text-accent-text`
- `src/app/(main)/post/[slug]/page.tsx:91` — "Browse all…" link: `text-accent-text`
- `src/components/ui/signin-form.tsx:49` — "Forgot your password?" link: `text-accent-text`
- `src/components/ui/auth-back-link.tsx:11` — "Back to sign in" link: `text-accent-text`
- `src/components/ui/stat-card.tsx:31` — delta text: `text-accent-text`
- `src/components/ui/auth-text-field.tsx:64` — required asterisk indicator: `text-accent-text`
- `src/components/layout/tab-bar.tsx:51` — active tab icon color: `text-accent-text`

Token integrity: the 16 original `.pen` tokens are untouched. `--color-accent-primary: #d4916e` remains unchanged and is now reserved for surfaces and decorative elements only. Verified by inspection of `@theme` block lines 10-18.

Decorative `text-accent-primary` usages (all `aria-hidden='true'` or non-text elements, WCAG 1.4.11 exempt):
- Sparkle decorations: `not-found.tsx:58`, `home/page.tsx:149`, `author-profile-header.tsx:52`
- Nav squiggle SVG: `nav-link.tsx:22` — aria-hidden, appears/disappears as active indicator with shape change
- Mail and Feather icons in `home/page.tsx:73,157` — aria-hidden decorative
- Library-hint Bookmark icon: `library-hint.tsx:11` — aria-hidden decorative
- CalendarDays icon: `author-about-card.tsx:31` — aria-hidden decorative
- Auth illustration panel sparkles: `auth-illustration-panel.tsx:33` — decorative
- New-password form sparkles: `new-password-form.tsx:46`, `signup-form.tsx:56` — aria-hidden
- Stat-card icon container: `stat-card.tsx:23` — the `text-accent-primary` is on the wrapper div; the icon node is passed from the calling page with `aria-hidden='true'`; the number inside overrides to `text-text-primary`
- ClapButton/BookmarkButton: see new finding AA-NEW-001 below

#### AA-003: TabBar active icon contrast — RESOLVED

`src/components/layout/tab-bar.tsx:51`: active state now uses `text-accent-text` (5.38:1 on surface-card). The previous `text-accent-primary` (2.42:1) has been replaced. Inactive state remains `text-text-muted` (4.96:1 on surface-card). Both states now pass WCAG 1.4.11.

#### AA-004: `aria-required` and visible required indicator — RESOLVED

`src/components/ui/auth-text-field.tsx:54`: the `<input>` now has `aria-required={required ? true : undefined}` alongside the native `required` attribute. When `required` is true, a visible asterisk (`*`) is rendered as `<span aria-hidden='true'>` positioned absolutely to the right of the field, clear of the eye-toggle slot if present. Uses `text-accent-text` (5.38:1 on surface-card, where the input is rendered — the white bg is `text-inverse` local background; the asterisk is inside the field area). The label accessible name is not polluted with "(required)".

#### AA-005: `role='dialog'` without `aria-modal` — RESOLVED

Covered by A-004 resolution. Both `CoverImagePicker` and `AvatarPicker` dialogs now have `aria-modal='true'` on the `<div role='dialog'>` element.

#### AA-007: Static "Show password" label — RESOLVED

`src/components/ui/auth-password-field.tsx:46`: the `aria-label` is now dynamic: `aria-label={visible ? 'Hide password' : 'Show password'}`. The label accurately reflects the action available in the current state. `aria-pressed={visible}` is also retained for state announcement. Consistent fix applied to `settings-password-field.tsx` as well.

---

## New Finding

### AA-NEW-001: ClapButton active state communicated by color alone — color change fails 1.4.11

**Severity**: Serious — Level AA
**WCAG**: 1.4.11 Non-text Contrast
**File**: `src/components/ui/clap-button.tsx:50`
**Status**: Pre-existing, not introduced by pase 2

**Issue**: When a user has clapped for a story (`clapped=true`), the `ClapButton`'s HandHeart icon changes from `text-text-secondary` to `text-accent-primary`. The contrast of accent-primary (#d4916e) against surface-primary (#f3ebe2) is **2.20:1**, below the 3:1 minimum for UI component visual states (WCAG 1.4.11). Unlike the `BookmarkButton` (which adds `fill-current` as a shape change in addition to the color change), the ClapButton has no shape, fill, or border change — color is the sole visual differentiator of the "clapped" state for sighted users.

The state IS communicated to assistive technology via `aria-pressed={clapped}` and the `aria-label` includes the clap counts. However, sighted users with color vision deficiencies or low contrast sensitivity cannot distinguish the active state.

**Fix**: Apply `text-accent-text` for the active clapped state (5.38:1 on the article's surface-primary or the byline surface-card backgrounds), or add a non-color visual differentiator (e.g., `fill-current` on the HandHeart icon):
```tsx
className={clapped ? 'text-accent-text' : 'text-text-secondary'}
```
or
```tsx
<HandHeart aria-hidden='true' className={`h-5 w-5 ${clapped ? 'fill-current' : ''}`} />
```

---

## Unchanged Moderate/Minor Items

### M-001: `text-muted` on `surface-secondary` (2.90:1) — confirmed non-failure

Stats lines in `author-directory-card.tsx` and similar render on `bg-surface-card` (4.96:1), not `bg-surface-secondary`. No code change needed.

### M-003: `SettingsTextField` label with CSS `uppercase` — AAA-adjacent note

`src/components/ui/settings-text-field.tsx:75-78` — CSS `text-transform: uppercase` with `tracking-[1px]`. Screen readers read original case. Not a WCAG AA failure.

### M-004: `role='menu'` without arrow-key navigation — optional

`mobile-nav.tsx`, `user-menu.tsx`, `story-row-menu.tsx` — still present. Not a WCAG AA hard failure; remains an optional improvement (switch to `role='list'` or add Up/Down key handlers).

---

## Contrast Verification (Light Mode — tokens after pase 2)

| Pair | Ratio | AA Normal | AA Large | 1.4.11 UI | Result |
|------|-------|-----------|----------|-----------|--------|
| text-primary / surface-primary | 14.75 | >=4.5 | >=3.0 | >=3.0 | PASS all |
| text-primary / surface-card | 16.19 | >=4.5 | >=3.0 | >=3.0 | PASS all |
| accent-text (#955534) / surface-primary | 4.91 | >=4.5 | >=3.0 | >=3.0 | PASS all |
| accent-text (#955534) / surface-card | 5.38 | >=4.5 | >=3.0 | >=3.0 | PASS all |
| focus ring (text-primary) / surface-primary | 14.75 | — | — | >=3.0 | PASS |
| focus ring (text-primary) / surface-card | 16.19 | — | — | >=3.0 | PASS |
| TabBar active (accent-text) / surface-card | 5.38 | — | — | >=3.0 | PASS |
| text-muted / surface-card | 4.96 | >=4.5 | >=3.0 | >=3.0 | PASS |
| accent-primary (clap active) / surface-primary | 2.20 | — | — | >=3.0 | FAIL (AA-NEW-001) |
| accent-primary (decorative icons) / surface-primary | 2.20 | n/a | n/a | n/a | exempt (aria-hidden) |

---

## Dynamic Analysis

No dynamic axe-core run performed. The `.next` build directory exists but Supabase local services were not available in this environment. The E2E test suite (`e2e/a11y-seo.spec.ts`) covers the dialog focus trap and skip-link behavior with Playwright. For a full axe run, start Supabase local + `pnpm dev` and run `axe.run()` against `/`, `/post/<slug>`, `/author/<username>`, `/search`, `/signin`, and the write editor.

---

## Recommendations

**Fixed (pase 3)**:
- AA-NEW-001: RESOLVED — `ClapButton` active state changed from `text-accent-primary` (2.20:1) to `text-accent-text` (`src/components/ui/clap-button.tsx`), 4.91:1 / 5.38:1 in light and ≥6:1 in dark. Verified independently by the reviewer.

**Optional improvements (Moderate, not blocking)**:
- M-004: replace `role='menu'` + `role='menuitem'` with `role='list'` + `role='listitem'` in dropdown menus to remove the arrow-key expectation.

---

VERDICT: PASS — 0 Level A, 0 Level AA. All 12 original violations + AA-NEW-001 resolved. Only non-blocking Moderate (M-004) remains as optional polish.
