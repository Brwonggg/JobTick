# Clickable project and header links in the resume PDF

## Context
Step 4 asks for project links, but they are lost. `formatFromForm` sends them to the AI, whose output schema has no link field, so nothing is saved. The PDF header (email, LinkedIn, GitHub) is plain text too.

Paths are relative to `mobile-web/`. No database schema change.

## Decisions (from the interview)
- **Which URL:** one per project. The first non-`github.com` URL in the field (live site), otherwise the first URL.
- **PDF style:** project name stays bold black, underlined, and clickable.
- **Header:** email (`mailto:`), LinkedIn and GitHub are clickable and underlined. Phone stays plain.
- **Bad input:** add `https://` to anything that looks like a domain. Other text is ignored and the name stays plain. No form warning or blocking.
- **On screen:** in all three previews, a linked name is underlined with a small `↗` that opens the link in a new tab. Clicking the name still edits it where editing exists.
- **Tailoring:** links are copied back in code by project name (ignoring case and outer spaces). No match means no link. A URL written by the AI is never kept.
- **Old resumes:** no link editor. Only newly generated resumes get links.

## Implementation outline
1. New `src/utils/links.js`: `toUrl(text)` (returns an `http(s)` URL or `''`) and `pickProjectLink(field)`.
2. `src/components/ResumeCreator.jsx` (`handleGenerate`): leave links out of the AI text. After the reply, set `proj.link` from the form entry at the same position, only when the project count is unchanged (same rule as education).
3. `convex/resumes.ts` (tailoring): after the AI reply, replace each tailored project's `link` with the original's for the same name, or remove it. Polish mode already keeps it (`mergePolish` spreads the original entry).
4. `src/utils/exportResumePdf.js`: helper that draws text, underlines it and calls `doc.link()` over it. Use it for the project name and the three header items. The header is drawn piece by piece so each item gets its own click area, with the same centred position.
5. Previews: `ResumeCreator.jsx`, `ResumeViewer.jsx`, the tailored result (`src/screens/ProfileScreen.jsx`): underline plus `↗` anchor (`target="_blank" rel="noopener noreferrer"`). One CSS rule in `src/styles/App.css`.

## Edge cases
- Only `http` and `https` are produced from the Links field.
- Renaming a project in a preview keeps its link, because the link is stored on the entry.
- If the AI changes the number of projects when generating, no links are attached.
- Two projects with the same name: the first one's link is used when tailoring.

## Limits
- Saved resumes have no links until generated again. The Projects step is not prefilled from the master resume, so projects must be imported or typed again.
- Uploaded resumes are out of scope.

## Verify
- `npm run build`.
- Node check of `pickProjectLink`.
- Export a sample PDF and confirm the link targets and underline position.
