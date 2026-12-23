# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two groups. Guitarists of every level, guitar in hand, in the middle of practice, study or teaching. Often late at night in low light. They glance at the screen, get the answer, and go back to playing. And complete beginners at singing, who know none of the words and want to understand their body before they try a technique. It began as the author's personal notebook and is shared publicly.

## Product Purpose

A music handbook. For guitar, the site shows where intervals, scales, arpeggios and chords sit on the neck, and teaches first position through etudes that can be heard and followed. Success: a player finds a shape in any key within seconds, without putting the guitar down for long. For singing, it explains one technique at a time from zero, and shows what happens inside the body at each step. Success: a beginner can say what each part does, try the exercise safely, and know when to stop.

The site is growing beyond guitar. Singing came first; other instruments are undecided.

## Positioning

Everything is labelled by its interval distance from a chosen root, and the same neck and the same interval colours carry through scales, chords and etudes. The singing guide pairs plain words with its own moving pictures and shows its sources.

## Operating Context

- Main job (confirmed): quick lookup while practising. The explorer leads; chords and lessons support it.
- Used one-handed or at arm's length, on a laptop, tablet or phone on a stand.
- The singing guide is read slowly, step by step, often on a phone.
- Static site on GitHub Pages deployed from `main`, served under the repository name.

## Capabilities and Constraints

Confirmed scope of the rewrite:

- Fretboard explorer: intervals, scales, modes and arpeggios in any key, with sound, tunings and position boxes.
- Chord library: playable voicings with interval colours.
- Playable etudes, for sight-reading: standard notation only, never tablature (user decision, 2026-12-23). Guitar markings (fretting fingers, circled strings, p i m a) appear only where needed. Audio playback, tempo and loop. The neck view is off until asked for.

- Singing (user decision, 2026-12-23): a fry scream guide for complete beginners who cannot sing. It teaches the anatomy (diaphragm, vocal folds, glottis) and the technique in plain words, with original 3D pictures for each step. Claims about the body cite research; coaching advice is labelled as advice; gaps in the evidence are stated.

Ear and neck drills were offered and not chosen. No accounts, no backend. `/intervals/`, `/chords/`, `/first-position-etudes/`, `/singing/` and `/singing/fry-scream/` are published URLs and must keep working.

Guitar music is written an octave above sounding pitch. Any audio must transpose accordingly.

## Brand Commitments

- Name: Wil Handbook (renamed from Guitar Moves by the user, 2026-12-23, to make room for other instruments).
- Inspiration (confirmed): The Moody Blues' *Long Distance Voyager* (1981). Cosmic, contemplative, navigational. A reference, never a reproduction: no band name, logo or cover art on the site.
- Always dark, and blue is the material.
- Look (chosen by the user, 2026-12-23): the category standard played straight. A familiar dark fretboard app: wood neck, red root, blue notes. No irony, no quirk.
- Craft bar named by the user: Fender Play and Fender Tune.
- Calm over clever. Nothing bounces, no hype, no gamification.

## Evidence on Hand

- The previous etude scores contain wrong notes, incomplete bars and a wrong Aura Lee. They are not a source of musical truth.
- No testimonials, usage figures or recordings exist. Do not invent any.

## Product Principles

1. The picture leads: on guitar tools the fretboard, in singing guides the body, is the first thing seen and the largest thing on screen.
2. Technical precision is the beauty: correct spelling, correct pitch, legible labels.
3. One neck, one colour language, everywhere.
4. A shape worth finding is worth linking: state lives in the URL.
5. A beautifully made reference, personal rather than corporate.

## Accessibility & Inclusion

Colour never carries an interval alone; its label is always present. Full keyboard use and reduced motion are supported.
