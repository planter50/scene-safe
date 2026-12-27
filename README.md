# Scene Safe

A free, interactive study site for the EMT course and the NREMT exam.

**Use it here: https://planter50.github.io/scene-safe/**

No sign-up, no ads, no tracking. Progress is saved in your own browser, and the site works offline after the first visit.

## What is inside

- **48 lessons** in plain language, with diagrams you can click, sorting and ordering exercises, and checks as you read
- **641 written questions** in all five NREMT item types (multiple choice, multiple response, build list, drag and drop, options table), plus **56 question generators** that create new patients and numbers every time
- **A triage board** that sorts topics into Immediate, Delayed and Minor from your results, and practice sets that follow it
- **An adaptive practice exam** with the current NREMT domain mix, a timer and no going back
- **21 simulated calls** where your choices matter
- **The lab**: hear lung sounds, name heart rhythms, read pupils, take a blood pressure by ear, find the CPR rate, work a night shift, and more than 50 small simulators and sorting games
- **A glossary of 827 terms** with pronunciation, search, saved terms, flashcards and quizzes. Hard words in lessons have dots under them, and a tap shows what they mean
- **310 flashcards** with spaced review
- **Reference**: medication cards, vital signs, skill checklists, memory aids, word parts and links to official sources
- **A study plan** built back from your exam date

## Read this first

Scene Safe is a study aid. It does not replace a state-approved EMT course, hands-on skills training or your local protocols, and you need the course to be eligible for the NREMT exam. The questions were written for this site and are not real exam items. The site is not affiliated with the National Registry of EMTs.

Content follows the NREMT EMT test plan (2025), the AHA guidelines for CPR and ECC (2025), the National EMS Scope of Practice Model (2019, with 2021 change notices) and the National Guideline for the Field Triage of Injured Patients (2021). It has not been reviewed by a medical director. If something disagrees with your instructor, textbook or protocol, go with them and [open an issue](https://github.com/planter50/scene-safe/issues/new).

## Add or fix a question

Questions are plain text in `data/questions/`. `@topic` sets the topic. The first line of a question is the exam domain, the difficulty (1 to 3) and the question.

```
@airway

pa2 For how long may you suction an adult at one time?
= 15 seconds
- 30 seconds
- 5 seconds
- 45 seconds
: Suction removes oxygen along with the fluid.
```

| Line starts with | Meaning |
| --- | --- |
| `sc` `pa` `sa` `tx` `op` | Scene, primary, secondary, treatment, operations |
| `=` and `-` | Right and wrong answers. Two `=` lines with three `-` lines make a "choose two" question |
| `+` | A step, in the correct order |
| `[Category]` | Drag and drop, with items split by a vertical bar |
| `<Category>` | Options table, in the same format |
| `:` | The explanation |

Lessons (`data/lessons/`), flashcards (`data/cards.txt`), calls (`data/calls.txt`) and reference pages (`data/ref.txt`) are plain text too.

Check your changes with `node tests/validate.mjs`.

## Run it on your computer

There is nothing to build. Start any web server in this folder, for example `python3 -m http.server`, and open the address it prints.

## Android app

The `app/` folder wraps the same website files in a native Android app with [Capacitor](https://capacitorjs.com/). It adds daily reminders, vibration, read-aloud and backups through the share menu. Everything is packed inside, so it works offline.

Every change to `main` builds a test APK, checks it on Android emulators and updates the [android-test release](https://github.com/planter50/scene-safe/releases/tag/android-test). The test key in this repo is public and is for test builds only. A store release needs its own private key.

Fonts: Overpass and Atkinson Hyperlegible, SIL Open Font License (see `fonts/LICENSES.txt`).

## Glossary format

`data/glossary.txt` has one term per line under a `## Category` heading: `Term [how to say it] :: meaning`. Terms with a pronunciation, and abbreviations in capitals, can be tapped in lessons.
