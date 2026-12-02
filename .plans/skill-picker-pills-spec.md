# Spec: Pill picker for Programming Languages and Technologies (Step 5)

Paths are relative to `mobile-web/`.

## Goal
Typing a comma list into "Programming Languages" and "Technologies" is slow. Replace both inputs with LinkedIn-filter-style pills of popular choices. The user clicks to select, and can type anything we missed.

## Decisions (from the interview)

| Topic | Decision |
|---|---|
| Scope | Step 5 only: Programming Languages and Technologies. Certifications, Honors, Interests stay plain text. Step 4 per-project "Technologies Used" and the inline skills edit in the preview/viewer are unchanged. |
| Pill look | LinkedIn-style rounded pills, outlined grey when unselected. Selected = accent-tinted fill, accent border and a leading check icon (not colour alone). The whole pill toggles. |
| Technologies layout | Five small groups, each a wrapping row of pills with a quiet group name. No "Show more". Languages is one flat wrapping row. |
| List size | About 20 languages and about 50 technologies in 5 groups (Frontend, Backend, Data and AI, Cloud and DevOps, Tools). No robotics group. |
| Custom entries | A text input under the pills ("Add another…"). Enter or comma adds the item as a selected chip with a × to remove. Pasting `Elixir, Phoenix` splits into two. Customs render at the end of that field's pill rows. Removing a custom deletes it; unticking a list pill just deselects it. |
| Duplicates | Case-insensitive match against the list and current customs. A match selects the existing pill instead of adding a duplicate. No alias guessing. |
| Order | Order of clicking. First pick first on the resume. |
| Prefill | Saved comma text is parsed on load: items matching the list light up, the rest become custom chips. Fresh resume starts with nothing selected. |
| Validation | Both still required: Next is disabled until each has at least one selection (pills + customs). |
| Data shape | `formData.skills.languages` / `.technologies` stay comma-joined strings. Pills read/write that string, so `skillsText`, the `formatFromForm` prompt, tailoring and PDF are untouched. The AI still reclassifies misplaced items. |

## UI details (fit the existing theme)
- Tokens only: `--border`, `--bg-white`, `--text`, `--text-secondary`, `--text-muted`, `--accent`, `--accent-light`, `--blue-100/200`, `--radius`. No new fonts or colours. Pill: 14px / weight 500, `border: 1.5px solid var(--border)` (same weight as `.form-input`), fully rounded, padding about 6px 14px.
- Selected check icon: inline SVG using `currentColor`, outline weight about 2px to match text at weight 500.
- Group name: 13px `--text-muted`, sentence case, no all caps.
- Press feedback follows the project's pattern (`scale: 0.96`, 150ms ease-out, `:not(:disabled)`), transitions on named properties only (`background-color, border-color, color, scale`), wrapped in `prefers-reduced-motion: no-preference`. Hover only under `@media (hover: hover)`. No animation on toggling (high-frequency).
- Pills are `<button type="button" aria-pressed>` so Space/Enter toggle and keyboard focus is visible (reuse the `:focus-visible` ring style of `.form-input:focus`).
- Custom input reuses `.form-input`. Chips for customs reuse the selected pill style plus a × button with an `aria-label` ("Remove Elixir"). Backspace on an empty input does nothing (keep it simple).
- Mobile: pills wrap; no horizontal scroll; tap targets at least 36px tall.
- Label rows keep "Programming Languages *" and "Technologies *" exactly as today.

## Implementation outline (minimal)
1. New small component `src/components/SkillPicker.jsx` (about 70 lines): props `value` (comma string), `onChange(string)`, `options` (flat array or `[{group, items}]`), `placeholder`. Internally: parse `value` into an ordered array, toggle/add/remove, then `onChange(arr.join(', '))`.
2. Option lists in `src/data/skillOptions.js`: `LANGUAGE_OPTIONS`, `TECHNOLOGY_GROUPS`.
3. `ResumeCreator.jsx`: in `renderField`, when `field.options` is set render `<SkillPicker>` instead of the `<input>`. Add `options` to the two fields in the `skills` STEP. `canProceed` already checks a non-empty string, so validation needs no change.
4. `src/styles/App.css`: add `.skill-pill`, `.skill-pill.selected`, `.skill-group`, `.skill-group-name`, `.skill-custom-input` rules near the other `.creator-*`/form rules.

## Edge cases
- Items with commas inside (rare) can't be a single custom entry; commas always split.
- Whitespace trimmed; empty entries ignored; max length per custom item about 40 chars.
- Resumes with `C++`, `C#`, `Node.js` stored as strings: matching is by exact lowercase text, so these round-trip.
- Order is preserved when a list pill is unticked and re-ticked (re-ticking appends).

## Verification
- `npm run build`.
- Browser: step 5 fresh (nothing selected, Next disabled), select pills, add custom with Enter/comma/paste, add `javascript` (selects existing pill), remove a custom, go Back then Next (selection restored from the string), generate and confirm resume order follows click order, check mobile width and keyboard tab/space, dark/other theme tokens if any.
