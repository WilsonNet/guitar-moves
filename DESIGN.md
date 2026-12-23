---
name: Wil Handbook
description: A dark music handbook where the instrument, wood neck or human body, is the interface.
colors:
  ground: "#11151f"
  header: "#181d2a"
  control: "#1c2230"
  control-hover: "#283042"
  edge: "#333d54"
  text: "#edf0f8"
  muted: "#a3adc4"
  blue: "#2563eb"
  blue-hover: "#1d55d4"
  link: "#8db4ff"
  staff: "#69738c"
  fret: "#7a7067"
  nut: "#e8e0d0"
  steel: "#b9b6b0"
  i1: "#d13438"
  i2: "#7a55d3"
  i3: "#17804a"
  i4: "#0c7885"
  i5: "#2563eb"
  i6: "#b04f12"
  i7: "#b5307c"
typography:
  display:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: "1.1875rem"
    fontWeight: 600
    lineHeight: 1.15
  body:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  control:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  note:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1
  label:
    fontFamily: "'Figtree Variable', system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
rounded:
  segment: "5px"
  checkbox: "6px"
  control: "8px"
  round: "50%"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  section: "44px"
  page: "clamp(16px, 3.4vw, 48px)"
components:
  button:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "48px"
  button-hover:
    backgroundColor: "{colors.control-hover}"
  button-active:
    backgroundColor: "{colors.edge}"
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "#ffffff"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.blue-hover}"
  select:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text}"
    typography: "{typography.control}"
    rounded: "{rounded.control}"
    padding: "0 42px 0 18px"
    height: "48px"
  segmented:
    backgroundColor: "{colors.control}"
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "4px"
  segmented-selected:
    backgroundColor: "{colors.edge}"
    textColor: "{colors.text}"
    rounded: "{rounded.segment}"
    padding: "0 14px"
    height: "40px"
  checkbox:
    backgroundColor: "{colors.control}"
    rounded: "{rounded.checkbox}"
    size: "24px"
  checkbox-checked:
    backgroundColor: "{colors.blue}"
    textColor: "#ffffff"
  nav-link:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    padding: "10px 14px"
  nav-link-current:
    backgroundColor: "{colors.edge}"
    textColor: "{colors.text}"
  chip:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text}"
    typography: "{typography.title}"
    rounded: "{rounded.control}"
    padding: "8px 18px 8px 10px"
    height: "56px"
  note:
    backgroundColor: "{colors.i5}"
    textColor: "#ffffff"
    typography: "{typography.note}"
    rounded: "{rounded.round}"
    size: "38px"
  note-root:
    backgroundColor: "{colors.i1}"
  voicing:
    backgroundColor: "{colors.control}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "14px 8px 16px"
  voicing-selected:
    backgroundColor: "{colors.control-hover}"
  transport:
    backgroundColor: "{colors.header}"
    padding: "12px clamp(16px, 3.4vw, 48px)"
---

# Design System: Wil Handbook

## Overview

**Creative North Star: "The Practice Neck"**

The instrument is the interface. On guitar pages that is the fretboard; in the singing guide it is the body (see Voice Figure). A dark wood neck spans the page, round labelled notes sit on its strings, and everything else is quiet equipment around it: a title that names what is shown, a row of roots, a play button. It is the familiar fretboard app played straight, with a red root and blue notes, made carefully enough to read from arm's length in a dim room.

The page is always dark. Blue-black surfaces carry the controls, and the wood, nut, frets and strings are the only warm, material things on screen. That contrast is what makes the neck the first thing seen. The cosmic reference behind the project survives only as the blue-black ground and the blue itself; the build has no stars, nebulae or other space imagery.

**Key Characteristics:**
- One full-width wood neck leads every guitar tool, and one 3D body leads the singing guide; controls stay flat and cool around it.
- Red marks the root, blue marks other notes, and every note carries its label.
- One typeface, Figtree, at sizes legible from arm's length.
- Large flat controls, separated by tone rather than outline or shadow.
- Interface motion confirms a state change and nothing more. Only the voice figure moves on its own, because movement is its subject.

## Colors

Cool blue-black surfaces, one working blue, and a warm wood instrument, with an interval palette that belongs to the notes.

### Primary
- **Working Blue** (`blue`, #2563eb): the primary action, the pressed state of a button, and text selection. `blue-hover` (#1d55d4) is its hover.
- **Pale Signal Blue** (`link`, #8db4ff): links, the focus ring, and the outline of the selected voicing.

### Secondary
- **Root Red** (`i1`, #d13438): the root note, on the neck, in swatches and in chord diagrams.

### Tertiary
The other interval families. By default they all take blue; the "Colour all" view gives each its own hue. Every family colour carries white text at 4.5:1 or better.
- **Second Violet** (`i2`, #7a55d3)
- **Third Green** (`i3`, #17804a)
- **Fourth Teal** (`i4`, #0c7885)
- **Fifth Blue** (`i5`, #2563eb): the same value as Working Blue, and the default note colour.
- **Sixth Rust** (`i6`, #b04f12)
- **Seventh Magenta** (`i7`, #b5307c)

### Neutral
- **Night Ground** (`ground`, #11151f): the page.
- **Header Slate** (`header`, #181d2a): the site header and the sticky transport.
- **Control Slate** (`control`, #1c2230) and its hover (`control-hover`, #283042): every resting control, chip and row.
- **Edge Slate** (`edge`, #333d54): the current item in navigation and segmented controls, select borders, and buttons sitting on the transport.
- **Cool White** (`text`, #edf0f8) and **Mist** (`muted`, #a3adc4): primary and secondary text.
- **Staff Grey** (`staff`, #69738c): staff lines in the score.
- **Bone Nut** (`nut`, #e8e0d0): the nut, on the neck and in open chord diagrams.
- **Fret Wire** (`fret`, #7a7067) and **String Steel** (`steel`, #b9b6b0): grid lines and barres in chord diagrams.
- **Rosewood** (#3a2d23 to #261d17, top to bottom): the neck itself, under its grain. The neck's wood, lit fret wire, inlays and strings are gradients written in the neck styles rather than palette tokens.

### Named Rules
**The Red Means Root Rule.** Red is the root note. No button, alert or decoration uses it.

**The Label Always Rule.** Colour never identifies an interval alone. Every note on the neck shows its interval or note name.

**The Warm Neck Rule.** Warm colour belongs to the instrument: the neck, or the working parts of the voice figure. Page surfaces and controls stay blue-black.

## Typography

**Font:** Figtree Variable, falling back to system-ui and sans-serif, for everything outside the engraved score.

Clear, friendly and sturdy at small sizes. Hierarchy comes from size and weight within one family. The notation is drawn by the score renderer in its own music faces.

### Hierarchy
- **Display** (700, 2.75rem, 1.1, -0.02em; 2rem at 680px and below): the page title, which names the shape, chord or etude on screen.
- **Headline** (700, 1.375rem, 1.25): section headings under the neck.
- **Title** (600 to 700, 1.1875rem to 1.25rem): note names in chips, chord names, lesson names.
- **Body** (400, 1rem, 1.5): prose, held to 60 to 75ch. The lead paragraph is 1.125rem in Mist.
- **Control** (600, 1rem): buttons, selects and segmented options. Root buttons and navigation step up to 1.125rem.
- **Note** (700, 1.0625rem, 1): labels inside note circles and swatches.
- **Label** (500, 0.875rem): interval names in chips and bar numbers in the score. The smallest running text; only labels inside the pinned neck (0.8125rem) and chord diagrams go below it.

### Named Rules
**The Steady Figures Rule.** Fret numbers, tempo, durations and fingerings use tabular numerals.

**The Real Accidentals Rule.** Flats and sharps are set as ♭ and ♯ and spelled for the key.

## Layout

A single column up to 1536px wide, with a fluid page margin (`page`, clamp(16px, 3.4vw, 48px)). Each tool reads top to bottom: title with root buttons at the right, toolbar with the primary action first, the neck, positions directly under it, then supporting sections 44px apart (28px for voicings, directly under the neck).

The neck is the full content width. Strings are spaced by `--string`, clamp(46px, 5vw, 68px), and frets never fall below 52px. When fifteen frets do not fit, the neck scrolls sideways to the screen edge and moves to the chosen position, while the string names stay fixed at its edge. The five-fret etude neck uses 40px string spacing, and 26px when pinned.

Gaps run 8px between sibling items, 12px to 16px between control groups and 24px around the neck. Repeated items use equal-column grids: 12 roots, 7 chord links, 6 voicings.

- **1180px and below:** toolbar and view options stack, roots stretch to the full width, voicings go to 3 columns, and the etude neck and its notes stack.
- **680px and below:** navigation takes its own full-width row, roots become 6 by 2, chips and voicings go to 2 columns, positions become one sideways-scrolling row, and the view options move below the neck and positions so the neck stays near the top.

### Named Rules
**The Neck Leads Rule.** The neck is the largest element of a tool page, and nothing sits between the main toolbar and it on a phone.

## Elevation & Depth

Interface surfaces in the page flow are flat. Depth comes from four tonal steps: `ground`, `header`, `control`, `edge`. Shadows belong to the instrument, where notes sit on strings, strings sit on wood, and the pinned neck floats over the score.

### Shadow Vocabulary
- **Note lift** (`0 2px 5px #0007`): note circles on the neck. Dimmed notes lose it and lie flat.
- **String cast** (`0 2px 3px #0008`): strings over the wood.
- **Pinned neck** (`0 6px 18px #0009`): the compact neck while it floats over the score.

### Named Rules
**The Shadows on the Instrument Rule.** Only notes, strings and the pinned neck cast shadows. Buttons, chips, rows, the header and the transport do not.

## Shapes

Gently rounded rectangles for controls (`--radius`, 8px), with 5px segments nested inside an 8px track. Circles mean notes: neck notes, chip swatches and chord diagram dots. Numbered lesson markers share the circle. The neck itself is nearly square-cornered (2px), like the object it depicts.

Borders are rare. Selects carry a 1px `edge` border to set them apart from buttons, the checkbox has a 2px slate border, and the selected voicing has a 2px `link` border. Icons are 20px line icons with a 2px rounded stroke; play and stop are filled.

## Components

Colour changes take 150ms ease-out. Keyboard focus is a 3px `link` outline offset by 2px on every control. Reduced motion collapses transitions and makes scrolling instant.

### Buttons
Flat, solid and easy to hit.
- **Shape:** 48px tall, 8px corners, 18px side padding, weight 600.
- **Default:** `control` fill, `control-hover` on hover, `edge` while pressed.
- **Primary:** `blue` fill with white text, at least 116px wide. One per tool: Play or Strum.
- **Toggled:** a pressed toggle (`aria-pressed="true"`) takes the same blue fill. Root buttons, positions, metronome and loop use it.
- **On the transport:** resting buttons use `edge`, one step lighter, to separate from the `header` bar.

### Selects
Styled like buttons, with a 1px `edge` border and a muted chevron at the right. The tuning menu sits in the header.

### Segmented Controls
An 8px `control` track with 4px padding holding 40px segments. The selected segment takes `edge` and full `text`; the others stay `muted`. Used for view choices, which stay quieter than the blue selections that change the music.

### Checkbox
A 24px box with 6px corners and a 2px slate border (#66718c) on `control`, inside a 48px-tall label. Hover lifts the border to `muted`. Checked, it fills with `blue` and shows a white tick.

### Navigation
A 72px `header` bar with the name, four links (Neck, Chords, Etudes, Singing) and an optional tuning menu. Links are `muted` and turn to `text` on hover. The current page has an `edge` fill.

### Interval Chips
A note swatch beside its note name and interval name, 56px tall on `control`. On the neck page a chip is a toggle that hides its interval: when off, the text turns `muted` and the swatch becomes a hollow 2px `edge` ring. On the chord page chips are static.

### Neck (signature)
The core component, shared by every tool.
- **Materials:** rosewood with fine grain running along the strings and top-to-bottom shading, 4px fret wires with a lit centre, a 6px `nut`, solid domed inlays at 3, 5, 7, 9, 12 (double) and 15, and steel strings that thicken from 1px to 3.5px toward the bass.
- **Notes:** 38px circles (34px on the etude neck) with a 48px hit area. Each is a button that sounds its pitch and brightens slightly on hover. Arrow keys move between notes.
- **States:** the sounding note grows to 1.22 with a 3px white outline over 180ms. Notes outside the chosen position, or in the bar but not sounding, dim to an opaque dark mix of their own colour (34% over #1d1a1c) with a grey label (#a9abb8) that stays readable at better than 5:1.
- **Open and muted strings:** open notes sit left of the nut; muted strings show a `muted` cross there.
- **Positions:** a row of toggle buttons directly under the neck narrows it to one hand position.
- **String names:** a sticky column on `ground`, always visible while the neck scrolls.
- **Pinned:** during etude playback, once the neck scrolls away, it shrinks to a compact form and stays at the top of the viewport on `ground`, with 26px strings, 24px notes and a maximum width of 900px.
- **Left-handed:** the whole neck mirrors while labels stay readable.

### Voicing Cards
A chord diagram, its place on the neck and its fingering, on `control`. Hover uses `control-hover`; the selected card keeps that fill and gains the 2px `link` border. Diagram dots carry the same interval or note labels and colours as the neck. Finger numbers sit in a `muted` row below the grid, and a line under the cards explains them.

### Link Rows
Chord links and lesson rows are flat `control` blocks with 8px corners that move to `control-hover`. The main name is bold and the supporting detail is `muted`.

### Score and Transport
Notation, with no tablature, is drawn straight on `ground`, with ink in `text` and lines in `staff`. Bars are clickable. Looped bars take a faint blue wash (#2563eb2e) and the playback cursor is a translucent blue band (#5c93ff52). The transport is a sticky `header` bar at the bottom of the viewport, with playback, tempo, metronome, loop and running time.

### Voice Figure
The singing guide's counterpart to the neck: one body, built in code and shown in one sticky WebGL stage. Text scrolls in a 35rem column beside it on desktop and under it on a phone (44dvh stage).
- **Drawing:** the body is stacked horizontal contour lines in slate-blue. Only the working parts are solid.
- **Colours:** diaphragm orange (#d9803f) with a pale centre (#f0e4cf), vocal folds cream (#f0dcc0), false folds violet (#8f6fe8), cartilage steel-blue, air pale blue. Every coloured part has a text label in the picture, and none is red.
- **Motion:** the camera travels between steps; breath and folds move because they are the lesson. A pause button is always shown, and with reduced motion the figure starts paused and views change without travel.
- **Steps:** a blue numbered circle and heading, plain text, "Do this", a `control` panel with "You have it when" and "Watch out", then "How we know" with numbered sources.

## Do's and Don'ts

### Do:
- **Do** build any new fretboard view from the shared Neck, with the same materials, note shape and interval colours.
- **Do** keep root notes in `i1` and give every note a visible label.
- **Do** keep standalone buttons and selects 48px tall and note hit areas 48px across on the main neck.
- **Do** dim a note with an opaque darker fill and a readable label.
- **Do** separate surfaces with `ground`, `header`, `control` and `edge`.
- **Do** use `blue` with white text for the primary action and pressed toggles, and `link` for text links and focus.
- **Do** check white text at 4.5:1 or better on any new note colour.

### Don't:
- **Don't** use red for anything except the root.
- **Don't** fade notes with opacity; strings show through and the label is lost.
- **Don't** put wood, nut, fret or steel colours on page surfaces or controls.
- **Don't** add shadows to controls, chips, rows, the header or the transport.
- **Don't** add a light theme; the interface is always dark.
- **Don't** add space imagery, or any band name, logo or cover art.
- **Don't** add bounce or decorative motion; interface transitions stay at 150ms to 180ms and confirm a state. The voice figure moves because movement is what it teaches.
