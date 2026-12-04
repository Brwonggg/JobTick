# Spec: separate "Libraries" skills row

Paths are relative to `mobile-web/`.

## Goal
Data and ML libraries get their own row on the resume and their own picker in the resume creator.

Row order: **Languages, Technologies, Libraries, Certifications, Honors & Awards, Interests.**

## Decisions (from the interview)

| Topic | Decision |
|---|---|
| What counts as a library | Data and ML only. React and other web tools stay in Technologies. |
| Recognised names | Pandas, NumPy, PyTorch, TensorFlow, scikit-learn, Keras, XGBoost, LightGBM, Matplotlib, Seaborn, Plotly, SciPy, OpenCV, Hugging Face Transformers, LangChain, LlamaIndex, NLTK, spaCy, JAX, Ultralytics YOLO |
| Who classifies | A fixed list in code, not the AI. |
| Spellings | Ignore capitals and match common aliases. Rewrite them to the official name (`sklearn` becomes `scikit-learn`). |
| Old, uploaded and tailored resumes | Split automatically when shown, exported or used to prefill the form. No data migration. |
| Resume with its own "Libraries" category | Unrecognised names stay there. Names that match a Technologies pill (React, Git, ...) move to Technologies. Known Data/ML names found elsewhere are added. |
| Technologies pill typed into Libraries | Moved to Technologies. |
| Unknown custom names | Stay in the box where they were typed. |
| Order within a row | As picked or stored. |
| Project "Technologies Used" line | Aliases are tidied there too. Items are not moved or reordered. |
| Bullet text | Never changed. |
| Step 5 form | New "Libraries (optional)" picker under Technologies. |
| Required fields | Only Programming Languages. Technologies and Libraries are both optional. |
| Technologies picker groups | "Data and AI" is renamed "Databases" (PostgreSQL, MySQL, MongoDB, Redis, Firebase). |

## Changes

### 1. `src/data/skillOptions.js`
- Add `LIBRARY_OPTIONS`: the 20 names above, as one flat list.
- Add a small alias map (lowercase alias to official name): `sklearn`, `scikit learn`, `sci-kit learn` → scikit-learn; `torch` → PyTorch; `cv2`, `opencv-python` → OpenCV; `huggingface`, `hugging face` → Hugging Face Transformers; `llama index` → LlamaIndex; `xg boost` → XGBoost; `ultralytics`, `yolo` → Ultralytics YOLO. Capitalisation variants (`numpy`, `pytorch`) match without an alias.
- In `TECHNOLOGY_GROUPS`, rename "Data and AI" to "Databases" and remove the five library pills.

### 2. `src/utils/skillSections.js`
- Add `libraryName(item)`: returns the official name, or nothing if the item is not a known library.
- Add `tidyLibraryNames(list)`: replaces known names and aliases, keeps everything else.
- `orderedSkillEntries`: every technical item (all categories except certifications, honors and awards, interests) goes to:
  1. `languages`, if it is stored there and is not a known library;
  2. `libraries`, with the official name, if it is a known library;
  3. `libraries`, if it is stored there and does not match a Technologies pill;
  4. `technologies` otherwise.
- Remove case-insensitive duplicates after renaming (`sklearn` plus `scikit-learn` gives one). Leave out empty rows.
- `skillLabel('libraries')` already gives "Libraries".

### 3. `src/components/ResumeCreator.jsx`
- Add the field `libraries` (label "Libraries (optional)", `required: false`, `options: LIBRARY_OPTIONS`, placeholder "Add another library, press Enter") after `technologies`.
- Set `technologies` to `required: false`.
- Add `libraries: ''` to the initial `formData.skills` (and any reset of it).
- Do not send Libraries to the AI. After the AI step, add it as typed, the same way as honors and interests. The display split then applies the rules above.
- Leave the "Technologies:" line out of `skillsText` when that box is empty, so the AI is not invited to fill it.
- Master prefill already reads through `orderedSkillEntries`, so old masters fill the new box once the key exists in `formData.skills`.

### 4. Project technology lines
Apply `tidyLibraryNames` where project technologies are drawn: `ResumeCreator.jsx` preview, `ResumeViewer.jsx`, the tailor result preview in `ProfileScreen.jsx`, and `src/utils/exportResumePdf.js`. Display only.

### No change needed
- Skills rows in the previews, comparison view and PDF use `orderedSkillEntries`, so the new row appears by itself.
- Inline editing uses `normalizeSkills`, which is built on the same function.
- PDF bolding reads every skill key, so libraries stay bold.
- Backend prompts, tailoring, scoring and schema. No Convex deploy is needed.

## Known limits
- A library missing from the list stays in Technologies until it is typed into the Libraries box.
- Because the rules run at display time, typing a known library into Technologies in an inline edit moves it to Libraries.
- A programming language typed into the Libraries box is not moved to Languages.
- The extra row adds one line to the PDF.

## Verify
- Node check of `orderedSkillEntries`: the current resume (five libraries leave Technologies); aliases and duplicates; an uploaded resume with a "Libraries" category containing React and an unknown name; a resume with no libraries (no row).
- `npm run build`.
- Browser: Step 5 with nothing in Technologies or Libraries can continue; pills and custom entries; generate, preview, inline edit, save, reopen, export PDF; old saved resume; master prefill; mobile width.
