# Well Control Calculator

A small website for quick well control checks in oilfield (field) units. It works out hydrostatic pressure, analyses a kick and builds the main numbers of a kill sheet, converts any pressure into an equivalent mud weight, and converts between common oilfield units. Every calculator shows its formula and defines each variable, so the answers can be checked by hand. It is built with plain HTML, CSS and JavaScript, with no frameworks or libraries.

**Live site:** https://emmyrollz.github.io/well-control-calculator

![Kick Analysis and Kill Sheet card with the worked example loaded](https://github.com/user-attachments/assets/a8d526b0-563c-4205-9228-6b34722dfb8c)

## Features

- **01 Hydrostatic Pressure:** pressure at the bottom of a mud column, and the mud's pressure gradient.
- **02 Kick Analysis & Kill Sheet:** formation pressure, kill mud weight (exact, and rounded up to the next 0.1 ppg for mixing), and initial and final circulating pressures when the slow circulating rate pressure is known.
- **03 Equivalent Mud Weight:** converts a pressure at a depth into a mud weight.
- **04 Oilfield Unit Converter:** ppg ↔ SG, psi ↔ bar and ft ↔ m, updating live as you type.
- **Load example** and **Clear** buttons on every card, and a plain-English sentence explaining each result.
- **Input checks:** blank, negative, zero-depth and zero-mud-weight inputs show a friendly red message instead of a wrong answer.
- A short **"How well control works"** section explaining the ideas behind the numbers.
- Works on phones, tablets and desktops, with labelled inputs, visible keyboard focus and screen-reader announcements for results.

## Formulas

All values are in field units.

| Quantity | Formula |
|---|---|
| Hydrostatic pressure | P = 0.052 × MW × TVD |
| Pressure gradient | Gradient = 0.052 × MW |
| Formation pressure | Pf = SIDPP + 0.052 × OMW × TVD |
| Kill mud weight | KMW = OMW + SIDPP ÷ (0.052 × TVD) |
| Initial circulating pressure | ICP = SCRP + SIDPP |
| Final circulating pressure | FCP = SCRP × KMW ÷ OMW |
| Equivalent mud weight | EMW = P ÷ (0.052 × TVD) |
| Unit conversions | SG = ppg ÷ 8.33 · 1 bar = 14.5038 psi · 1 ft = 0.3048 m |

**Variables**

- **P**: pressure (psi)
- **MW**: mud weight (ppg, pounds per gallon)
- **TVD**: true vertical depth (ft)
- **0.052**: converts ppg into psi/ft
- **Pf**: formation pressure (psi)
- **SIDPP**: shut-in drill pipe pressure (psi)
- **OMW**: original mud weight (ppg)
- **KMW**: kill mud weight (ppg). The site rounds it up to the next 0.1 ppg, as is done in practice, and uses that rounded value in FCP.
- **SCRP**: slow circulating rate pressure (psi)
- **ICP / FCP**: initial / final circulating pressure (psi)
- **EMW**: equivalent mud weight (ppg)
- **SG**: specific gravity (density compared with fresh water, which weighs 8.33 ppg)

## Worked example

These are the values used by the **Load example** buttons.

Inputs: TVD = 10,000 ft, OMW = 10 ppg, SIDPP = 520 psi, SCRP = 600 psi

| Step | Working | Result |
|---|---|---|
| Hydrostatic pressure | 0.052 × 10 × 10,000 | **5,200 psi** |
| Pressure gradient | 0.052 × 10 | **0.52 psi/ft** |
| Formation pressure | 520 + 5,200 | **5,720 psi** |
| Kill mud weight | 10 + 520 ÷ (0.052 × 10,000) = 10 + 1.0 | **11.0 ppg** |
| Initial circulating pressure | 600 + 520 | **1,120 psi** |
| Final circulating pressure | 600 × 11.0 ÷ 10 | **660 psi** |
| EMW of 5,720 psi at 10,000 ft | 5,720 ÷ (0.052 × 10,000) | **11.0 ppg** |

## How to run it locally

1. Download or clone this repository.
2. Open `index.html` in any web browser.

You don't need to install or build anything.

## Project structure

```
index.html   page structure and content
style.css    colours, layout and phone/tablet styles
script.js    calculations, input checks and results
README.md    this file
```

In `script.js`, the maths lives in small "pure" functions (numbers in, result out), kept separate from the code that reads the page and shows the results.

## What I learned

- **Separating logic from the page.** I kept every formula in its own small function that only takes numbers and returns a number. This made the maths easy to test against my hand calculations before I connected it to any buttons.
- **Validating input properly.** A calculator that quietly divides by zero or accepts a negative depth gives answers that look right but aren't. I learned to check every input first and explain what is wrong in plain language.
- **Floating-point numbers.** Rounding kill mud weight *up* to the next 0.1 ppg looked simple, but computers store decimals slightly imprecisely, so 11.0 could round up to 11.1. I fixed this by tidying the number before rounding.
- **Responsive layout with CSS Grid and Flexbox.** Each card shows two columns on a laptop and one stacked column on a phone, using a media query.
- **Accessibility basics.** I used proper labels, visible focus outlines for keyboard users and `aria-live` so screen readers announce new results.
- **Well control itself.** Building the kill sheet made me understand *why* the formulas work: why the drill pipe side gives formation pressure, and why the pump pressure falls from ICP to FCP during a kill.

---

Standard oilfield formulas in field units. For quick checks; confirm against your rig's approved kill sheet.

Built by Emmanuel Morris · Petroleum & Gas Engineering · [GitHub](https://github.com/Emmyrollz)
