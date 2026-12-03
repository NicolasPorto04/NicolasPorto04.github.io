# TNT Dial: Web Dev Final


A deliberately frustrating phone number input. Every digit is a TNT block. Clicking a block adds its digit and lights a 15 second fuse. At 0 the block explodes, flinging every block around the play area and breaking bricks in the wall below. Frustrating, but never impossible.


Live at `https://nicolasporto04.github.io/final/`. Everything lives in this `/final/` folder.


## AI rules (graded, do not break)


- **AI may write and edit HTML and CSS only.** Vanilla HTML and CSS: no frameworks, no Tailwind, no CSS libraries.
- **Never write, edit, review or debug JavaScript.** No `<script>` tags, no `script.js` content, no inline handlers (`onclick` etc.). Nico writes all JS by hand. If asked about JS, decline and point back to these rules.
- **Never write the reflection.**
- Every AI chat used for HTML/CSS is exported to PDF and submitted, so keep each session focused on HTML/CSS.


## Files


```
final/
 index.html       AI-assisted (Part 1)
 styles.css       AI-assisted (Part 1)
 script.js        hand-written by Nico only (Part 2)
 wa14 PDFs, chat log PDFs, reflection
```


- Lowercase filenames, no spaces. GitHub Pages is case-sensitive.
- `<script src="script.js" defer></script>` is added by Nico, not AI.


## Working style


- Short, direct answers. No filler words, no em dashes.
- Change only what was asked. Show only the lines that change, with where they go.
- Never rewrite or reorganize a whole file unless asked.
- Flag assumptions instead of guessing.


## HTML conventions


- `<!DOCTYPE html>`, `lang="en"`, `UTF-8` charset, viewport meta, descriptive `<title>`.
- Adobe Fonts link (`https://use.typekit.net/ovo3cml.css`) before `styles.css`.
- 4-space indentation.
- Semantic structure: `header`, `main`, `footer`. One `h1`.
- Attributes always `name="value"`. Escape `&` as `&amp;`.
- Every input has a matching `<label for>`. Buttons are real `<button type="button">`.
- Must pass the W3C Nu HTML Checker with zero errors.


## Page structure (approved)


1. `header`: `h1` "TNT Dial" inside `.banner`, plus `.tagline`
2. Number display: `label` + read-only `input.input#phone-display` (type `tel`), value `(___) ___-____`, `aria-live="polite"`. No typing, blocks only.
3. Play area: `div.blast-field#blast-field` (dashed border, `position: relative`, `overflow: hidden`)
  - `.keypad` grid: 10 blocks, 1 to 9 in 3 columns, 0 centered under 8. Not positioned.
  - `.wall` (`aria-hidden="true"`) along the bottom: 3 `.brick-row`s of 16 `.brick`s, middle row offset with a `.brick.half` at each end.
4. Submit: `button.button#submit`, disabled by default. **Below the play area at both sizes.**
5. Status: empty `p#status`, `aria-live="polite"`.
6. `footer`: name and 2026.


TNT block markup:


```html
<button type="button" class="tnt" data-digit="1" aria-label="1"><span class="digit">1</span><span class="fuse-timer"></span></button>
```


## CSS conventions


- File order: `:root` variables, reset, base elements, layout, components, states, media queries last.
- A comment on every section.
- All colors, fonts and spacing come from the variables below. No new hex values unless a state needs a darker shade (comment why).
- Prefer classes. No IDs for styling except where the HTML already uses them.
- Flexbox for one direction, grid for two.
- States are classes JS will toggle. CSS styles them, JS never sets styles directly except `left`, `top` and `--tilt`.
- Must pass the W3C CSS validator (no `color-mix()` or other features it rejects).


### Design tokens (from WA14)


```css
--color-primary:   #B3261E;  /* TNT Red */
--color-secondary: #5C3A21;  /* Crater Brown */
--color-accent:    #E8590C;  /* Fuse Orange */
--color-neutral:   #1E1B18;  /* Soot */
--color-highlight: #FFD23F;  /* Blast Yellow */
--color-background: #F7F1E3; /* Paper */
--font-primary:   "proxima-nova", sans-serif;  /* body */
--font-secondary: "export", sans-serif;        /* headings, digits */
--spacing-xs: 0.25rem; --spacing-sm: 0.5rem; --spacing-md: 1rem;
--spacing-lg: 1.5rem;  --spacing-xl: 2rem;
--radius-sm: 4px; --radius-md: 8px; --radius-lg: 12px;
```


Reuse WA14's `.button`, `.link`, `label` and `.input` styles as they are.


### TNT block (option B, approved)


Square, TNT Red body, thick Soot outline, hard Soot drop shadow, one Soot band across the middle with the digit in Paper (`--font-secondary`). No stripes, no wick. 64px at 400px, 72px at 1200px.


| State | Class | Look |
| --- | --- | --- |
| Hover | `:hover` inside `@media (hover: hover)` | shake, body Fuse Orange |
| Focus | `:focus-visible` | dark ring, same as `.button` |
| Fuse lit | `.tnt.is-lit` | band Fuse Orange, digit Soot (Paper on orange fails contrast) |
| Countdown | `.fuse-timer` | Blast Yellow circle top right, Soot text, hidden when `:empty` |
| Last 3 sec | `.fuse-timer.is-low` | Fuse Orange |
| Fallen | `.tnt.is-fallen` | tilted, resting on top of the wall |
| Exploding | `.tnt.is-exploding` | short keyframe flash, block stays visible |
| Scattered | `.blast-field.is-scattered .tnt` | `position: absolute`, `rotate(var(--tilt))`, transitions on left/top/transform |


### Brick wall


Crater Brown bricks with a lighter top edge and darker bottom edge, Soot mortar between them. A brick takes 2 hits:


| State | Class | Look |
| --- | --- | --- |
| Intact | `.brick` | Crater Brown |
| 1 hit | `.brick.is-cracked` | darker, crack line |
| 2 hits | `.brick.is-gone` | `visibility: hidden` (leaves a hole) |


## Responsive


- Must look right at 400px and 1200px, no sideways scroll at either.
- Phone layout first, then `@media (min-width: ...)` for laptop.
- At 1200px the `h1` sits in a rounded banner box.
- Play area is tall enough at both sizes for scattered blocks to stay visible and clickable.


## Accessibility (WAVE must pass)


- Text contrast 4.5:1 (3:1 for large text and outlines).
- Visible `:focus-visible` ring on every block and on Submit.
- Never hide focusable things with `display: none` when they need to stay reachable.
- `prefers-reduced-motion: reduce` turns off shake, flash and sliding.
- Decorative parts (the wall) get `aria-hidden="true"`.


## Before calling HTML/CSS done


- [ ] W3C HTML: zero errors
- [ ] W3C CSS: zero errors
- [ ] WAVE: zero errors
- [ ] 400px and 1200px checked, no sideways scroll
- [ ] Matches the WA14 sketches and design system
- [ ] No JavaScript anywhere in index.html or styles.css

