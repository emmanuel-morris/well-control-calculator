# Well Control Calculator

A browser-based calculator for standard well control checks in field units: hydrostatic pressure, kick analysis and kill sheet, equivalent mud weight, MAASP and unit conversions. Plain HTML, CSS and JavaScript; no frameworks or libraries.

**Live site:** https://emmanuel-morris.github.io/well-control-calculator/

![Kick & Kill Sheet tab with the worked example loaded](preview.png)

## Features

- **Hydrostatic:** hydrostatic pressure and pressure gradient.
- **Kick & Kill Sheet:** formation pressure, kill mud weight (calculated, and rounded up to the next 0.1 ppg for mixing), ICP and FCP when SCRP is entered. If SIDPP is zero, no weight-up is calculated and a note explains why.
- **Print kill sheet:** one-page printout with inputs, formulas, results, date and time.
- **EMW:** converts a pressure at depth to an equivalent mud weight.
- **MAASP:** maximum allowable annular surface pressure from the leak-off test. Warns if mud weight is at or above the leak-off EMW.
- **Units:** ppg ↔ SG, psi ↔ bar, ft ↔ m, updating as you type.
- Load example and Clear on every tab. Blank, zero and negative inputs are rejected with a message.
- Keyboard-accessible tabs; works on phones.

## Formulas

| Quantity | Formula |
|---|---|
| Hydrostatic pressure | P = 0.052 × MW × TVD |
| Pressure gradient | Gradient = 0.052 × MW |
| Formation pressure | Pf = SIDPP + 0.052 × OMW × TVD |
| Kill mud weight | KMW = OMW + SIDPP ÷ (0.052 × TVD) |
| Initial circulating pressure | ICP = SCRP + SIDPP |
| Final circulating pressure | FCP = SCRP × KMW ÷ OMW |
| Equivalent mud weight | EMW = P ÷ (0.052 × TVD) |
| MAASP | MAASP = (LOT EMW − MW) × 0.052 × Shoe TVD |
| Conversions | SG = ppg ÷ 8.33; 1 bar = 14.5038 psi; 1 ft = 0.3048 m |

Variables: P = pressure (psi); MW = mud weight (ppg); TVD = true vertical depth (ft); 0.052 converts ppg to psi/ft; Pf = formation pressure (psi); SIDPP = shut-in drill pipe pressure (psi); OMW = original mud weight (ppg); KMW = kill mud weight (ppg), rounded up to the next 0.1 ppg and that value used in FCP; SCRP = slow circulating rate pressure (psi); ICP / FCP = initial / final circulating pressure (psi); EMW = equivalent mud weight (ppg); MAASP = maximum allowable annular surface pressure (psi); LOT EMW = leak-off test equivalent mud weight (ppg); Shoe TVD = casing shoe true vertical depth (ft); SG = specific gravity.

## Worked example

Inputs: TVD 10,000 ft, OMW 10 ppg, SIDPP 520 psi, SCRP 600 psi. MAASP inputs: LOT EMW 14.0 ppg, MW 10.0 ppg, shoe TVD 5,000 ft.

| Quantity | Working | Result |
|---|---|---|
| Hydrostatic pressure | 0.052 × 10 × 10,000 | 5,200 psi |
| Pressure gradient | 0.052 × 10 | 0.52 psi/ft |
| Formation pressure | 520 + 5,200 | 5,720 psi |
| Kill mud weight | 10 + 520 ÷ 520 | 11.0 ppg |
| ICP | 600 + 520 | 1,120 psi |
| FCP | 600 × 11.0 ÷ 10 | 660 psi |
| EMW (5,720 psi at 10,000 ft) | 5,720 ÷ 520 | 11.0 ppg |
| MAASP | (14.0 − 10.0) × 0.052 × 5,000 | 1,040 psi |

## Run locally

Download the repository and open `index.html` in a browser. Nothing to install.

## Files

```
index.html    page structure, tabs and calculators
style.css     layout, phone and print styles
script.js     calculations, input checks, tabs and print sheet
favicon.svg   browser tab icon
preview.png   link preview image
```

## What I learned

- Keeping the formulas in small functions that only take numbers made them easy to check against hand calculations.
- Input checks matter. A zero depth or negative mud weight gives a number that looks real but isn't.
- Rounding kill mud weight up exposed a floating-point issue: 11.0 could round up to 11.1. I fixed it by rounding to 6 decimals first.
- Tabs need ARIA roles and arrow-key handling to work for keyboard and screen reader users.
- Print styles (`@media print`) let one page work on screen and on paper.
- Edge cases from real operations, like SIDPP = 0 and mud weight above the leak-off EMW, need their own handling.

---

Standard oilfield formulas, field units. Confirm against your rig's approved kill sheet.

Emmanuel Morris · [GitHub](https://github.com/emmanuel-morris)
