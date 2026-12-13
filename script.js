/* =========================================================
   Well Control Calculator: script
   ---------------------------------------------------------
   The file has five parts:
   PART 1: Calculation functions (pure maths: numbers in, result out).
           They never touch the page, so they are easy to test.
   PART 2: Helpers that check inputs, format numbers and show
           results or errors on the page.
   PART 3: The code that connects each calculator to its
           functions (reading inputs, button clicks).
   PART 4: The tabs (mouse and keyboard).
   PART 5: The printable kill sheet.
   ========================================================= */


/* =========================================================
   PART 1: CALCULATION FUNCTIONS
   ========================================================= */

// 0.052 converts a mud weight in ppg into a pressure gradient in psi/ft.
const PSI_PER_FT_PER_PPG = 0.052;

// Conversion factors used by the unit converter.
const PPG_PER_SG = 8.33;     // fresh water weighs 8.33 ppg (SG = 1.00)
const PSI_PER_BAR = 14.5038; // 1 bar = 14.5038 psi
const M_PER_FT = 0.3048;     // 1 ft = 0.3048 m

// Pressure gradient of a mud (psi/ft): Gradient = 0.052 × MW
function pressureGradient(mudWeight) {
  return PSI_PER_FT_PER_PPG * mudWeight;
}

// Hydrostatic pressure (psi): P = 0.052 × MW × TVD
function hydrostaticPressure(mudWeight, tvd) {
  return PSI_PER_FT_PER_PPG * mudWeight * tvd;
}

// Formation pressure (psi): Pf = SIDPP + 0.052 × OMW × TVD
function formationPressure(sidpp, originalMudWeight, tvd) {
  return sidpp + hydrostaticPressure(originalMudWeight, tvd);
}

// Kill mud weight (ppg): KMW = OMW + SIDPP ÷ (0.052 × TVD)
function killMudWeight(originalMudWeight, sidpp, tvd) {
  return originalMudWeight + sidpp / (PSI_PER_FT_PER_PPG * tvd);
}

// Rounds a mud weight UP to the next 0.1 ppg (e.g. 11.32 becomes 11.4).
// Computers store decimals slightly imprecisely (11.0 might be held as
// 11.0000000001), so we tidy the number with toFixed(6) first. Without
// that, 11.0 could wrongly round up to 11.1.
function roundUpToTenth(value) {
  const tenths = Number((value * 10).toFixed(6));
  return Math.ceil(tenths) / 10;
}

// Initial circulating pressure (psi): ICP = SCRP + SIDPP
function initialCirculatingPressure(scrp, sidpp) {
  return scrp + sidpp;
}

// Final circulating pressure (psi): FCP = SCRP × KMW ÷ OMW
function finalCirculatingPressure(scrp, killMud, originalMudWeight) {
  return scrp * killMud / originalMudWeight;
}

// Equivalent mud weight (ppg): EMW = P ÷ (0.052 × TVD)
function equivalentMudWeight(pressure, tvd) {
  return pressure / (PSI_PER_FT_PER_PPG * tvd);
}

// Unit conversions: each one is a single multiplication or division.
function ppgToSg(ppg) { return ppg / PPG_PER_SG; }
function sgToPpg(sg)  { return sg * PPG_PER_SG; }
function psiToBar(psi) { return psi / PSI_PER_BAR; }
function barToPsi(bar) { return bar * PSI_PER_BAR; }
function ftToM(ft) { return ft * M_PER_FT; }
function mToFt(m)  { return m / M_PER_FT; }

// Maximum allowable annular surface pressure (psi):
// MAASP = (LOT EMW − MW) × 0.052 × Shoe TVD
function maasp(leakOffEmw, mudWeight, shoeTvd) {
  return (leakOffEmw - mudWeight) * PSI_PER_FT_PER_PPG * shoeTvd;
}


/* =========================================================
   PART 2: HELPERS
   ========================================================= */

// Checks one input value. Returns an error message, or "" if it is fine.
//   text      : what the user typed (always a string)
//   name      : friendly name used in the message, e.g. "TVD"
//   allowZero : true if 0 is acceptable (e.g. SIDPP can be 0)
//   optional  : true if the box may be left blank (e.g. SCRP)
function checkValue(text, name, allowZero, optional) {
  if (text.trim() === "") {
    return optional ? "" : "Please enter " + name + ".";
  }
  // Same name with a capital first letter, for the start of a sentence
  const Name = name.charAt(0).toUpperCase() + name.slice(1);
  const number = Number(text);
  if (!Number.isFinite(number)) {
    return Name + " must be a number.";
  }
  if (number < 0) {
    return Name + " cannot be negative.";
  }
  if (number === 0 && !allowZero) {
    return Name + " must be greater than zero.";
  }
  return "";
}

// Formats a number with thousands separators and a set number of decimals.
// format(5720, 0) gives "5,720"; format(0.52, 2, 3) gives "0.52".
function format(value, minDecimals, maxDecimals) {
  if (maxDecimals === undefined) {
    maxDecimals = minDecimals;
  }
  return value.toLocaleString("en-US", {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals
  });
}

// Builds one row of a results table: Quantity | Value | Unit.
//   isKey : true to show the row in red (kill mud weight to mix, MAASP)
function row(quantity, value, unit, isKey) {
  return (
    "<tr" + (isKey ? ' class="key"' : "") + ">" +
      "<td>" + quantity + "</td>" +
      '<td class="num">' + value + "</td>" +
      "<td>" + unit + "</td>" +
    "</tr>"
  );
}

// Builds a full results table from rows made with row().
function table(rowsHtml) {
  return (
    '<table class="result-table">' +
      "<thead><tr>" +
        '<th scope="col">Quantity</th>' +
        '<th scope="col" class="num">Value</th>' +
        '<th scope="col">Unit</th>' +
      "</tr></thead>" +
      "<tbody>" + rowsHtml + "</tbody>" +
    "</table>"
  );
}

// Shows a results table plus a short note (and an optional red warning).
function showResult(panel, rowsHtml, note, warning) {
  let html = table(rowsHtml);
  if (note) {
    html += '<p class="result-note">' + note + "</p>";
  }
  if (warning) {
    html += '<p class="warning">' + warning + "</p>";
  }
  panel.innerHTML = html;
}

// Shows the "no results" message in a result panel.
function resetResult(panel, message) {
  panel.innerHTML = '<p class="empty">' + message + "</p>";
}

// Validates a list of fields. Shows friendly red messages under the form
// and marks bad boxes. Returns true only if every field is fine.
//   fields: [{ input, name, allowZero, optional }, ...]
function validate(fields, errorBox) {
  const messages = [];

  fields.forEach(function (field) {
    const message = checkValue(field.input.value, field.name, field.allowZero, field.optional);
    if (message) {
      messages.push(message);
      field.input.setAttribute("aria-invalid", "true");
    } else {
      field.input.removeAttribute("aria-invalid");
    }
  });

  if (messages.length > 0) {
    errorBox.innerHTML = "<ul><li>" + messages.join("</li><li>") + "</li></ul>";
    return false;
  }

  errorBox.innerHTML = "";
  return true;
}

// Removes all error messages and red borders from a form.
function clearErrors(form, errorBox) {
  errorBox.innerHTML = "";
  form.querySelectorAll("input").forEach(function (input) {
    input.removeAttribute("aria-invalid");
  });
}

// Short way to find an element by its id.
function byId(id) {
  return document.getElementById(id);
}

const NO_RESULTS = "No results yet.";
const FIX_INPUTS = "Fix the inputs above to see results.";


/* =========================================================
   PART 3: CONNECTING EACH CALCULATOR TO THE PAGE
   ========================================================= */

/* ---------- Hydrostatic pressure ---------- */
const hydroForm = byId("hydro-form");
const hydroMw = byId("hydro-mw");
const hydroTvd = byId("hydro-tvd");
const hydroError = byId("hydro-error");
const hydroResult = byId("hydro-result");

function calculateHydrostatic() {
  const ok = validate([
    { input: hydroMw, name: "mud weight (MW)", allowZero: false },
    { input: hydroTvd, name: "TVD", allowZero: false }
  ], hydroError);

  if (!ok) {
    resetResult(hydroResult, FIX_INPUTS);
    return;
  }

  const mw = Number(hydroMw.value);
  const tvd = Number(hydroTvd.value);
  const pressure = hydrostaticPressure(mw, tvd);
  const gradient = pressureGradient(mw);

  showResult(
    hydroResult,
    row("Hydrostatic pressure", format(pressure, 0), "psi") +
    row("Pressure gradient", format(gradient, 2, 4), "psi/ft"),
    "Hydrostatic pressure: " + format(pressure, 0) + " psi at " + format(tvd, 0) + " ft TVD."
  );
}

hydroForm.addEventListener("submit", function (event) {
  event.preventDefault(); // stop the page from reloading
  calculateHydrostatic();
});

byId("hydro-example").addEventListener("click", function () {
  hydroMw.value = 10;
  hydroTvd.value = 10000;
  calculateHydrostatic();
});

hydroForm.addEventListener("reset", function () {
  clearErrors(hydroForm, hydroError);
  resetResult(hydroResult, NO_RESULTS);
});


/* ---------- Kick analysis and kill sheet ---------- */
const kickForm = byId("kick-form");
const kickTvd = byId("kick-tvd");
const kickOmw = byId("kick-omw");
const kickSidpp = byId("kick-sidpp");
const kickScrp = byId("kick-scrp");
const kickError = byId("kick-error");
const kickResult = byId("kick-result");

const SIDPP_ZERO_MESSAGE =
  "SIDPP is zero: current mud balances the formation; no weight-up required. " +
  "If SICP > 0, the influx was likely swabbed in; circulate it out at the current mud weight.";

// Works out the kick results and shows them.
// Returns an object with every input and result (used by the printed
// kill sheet), or null if the inputs are not valid.
function calculateKick() {
  const ok = validate([
    { input: kickTvd, name: "TVD", allowZero: false },
    { input: kickOmw, name: "original mud weight (OMW)", allowZero: false },
    { input: kickSidpp, name: "SIDPP", allowZero: true },
    { input: kickScrp, name: "SCRP", allowZero: false, optional: true }
  ], kickError);

  if (!ok) {
    resetResult(kickResult, FIX_INPUTS);
    return null;
  }

  // Collect everything in one object so the print sheet can reuse it.
  const kick = {
    tvd: Number(kickTvd.value),
    omw: Number(kickOmw.value),
    sidpp: Number(kickSidpp.value),
    hasScrp: kickScrp.value.trim() !== "",
    scrp: Number(kickScrp.value)
  };

  kick.pf = formationPressure(kick.sidpp, kick.omw, kick.tvd);
  kick.rows = row("Formation pressure (Pf)", format(kick.pf, 0), "psi");

  // Special case: SIDPP = 0 means the mud already balances the formation,
  // so there is no kill mud weight to mix.
  if (kick.sidpp === 0) {
    kick.note = "";
    kick.warning = SIDPP_ZERO_MESSAGE;
    showResult(kickResult, kick.rows, kick.note, kick.warning);
    return kick;
  }

  kick.kmwExact = killMudWeight(kick.omw, kick.sidpp, kick.tvd);
  kick.kmwMix = roundUpToTenth(kick.kmwExact);

  kick.rows +=
    row("Kill mud weight (calculated)", format(kick.kmwExact, 2), "ppg") +
    row("Kill mud weight (mix)", format(kick.kmwMix, 1), "ppg", true);

  kick.note = "Kill mud weight: " + format(kick.kmwMix, 1) + " ppg (mix weight, rounded up).";

  if (kick.hasScrp) {
    kick.icp = initialCirculatingPressure(kick.scrp, kick.sidpp);
    kick.fcp = finalCirculatingPressure(kick.scrp, kick.kmwMix, kick.omw);
    kick.rows +=
      row("Initial circulating pressure (ICP)", format(kick.icp, 0), "psi") +
      row("Final circulating pressure (FCP)", format(kick.fcp, 0), "psi");
    kick.note += " ICP " + format(kick.icp, 0) + " psi, FCP " + format(kick.fcp, 0) + " psi.";
  } else {
    kick.note += " Enter SCRP to calculate ICP and FCP.";
  }

  kick.warning = "";
  showResult(kickResult, kick.rows, kick.note, kick.warning);
  return kick;
}

kickForm.addEventListener("submit", function (event) {
  event.preventDefault();
  calculateKick();
});

byId("kick-example").addEventListener("click", function () {
  kickTvd.value = 10000;
  kickOmw.value = 10;
  kickSidpp.value = 520;
  kickScrp.value = 600;
  calculateKick();
});

kickForm.addEventListener("reset", function () {
  clearErrors(kickForm, kickError);
  resetResult(kickResult, NO_RESULTS);
});


/* ---------- Equivalent mud weight ---------- */
const emwForm = byId("emw-form");
const emwP = byId("emw-p");
const emwTvd = byId("emw-tvd");
const emwError = byId("emw-error");
const emwResult = byId("emw-result");

function calculateEmw() {
  const ok = validate([
    { input: emwP, name: "pressure (P)", allowZero: false },
    { input: emwTvd, name: "TVD", allowZero: false }
  ], emwError);

  if (!ok) {
    resetResult(emwResult, FIX_INPUTS);
    return;
  }

  const pressure = Number(emwP.value);
  const tvd = Number(emwTvd.value);
  const emw = equivalentMudWeight(pressure, tvd);

  showResult(
    emwResult,
    row("Equivalent mud weight (EMW)", format(emw, 1, 2), "ppg"),
    "EMW: " + format(emw, 1, 2) + " ppg at " + format(tvd, 0) + " ft TVD."
  );
}

emwForm.addEventListener("submit", function (event) {
  event.preventDefault();
  calculateEmw();
});

byId("emw-example").addEventListener("click", function () {
  emwP.value = 5720;
  emwTvd.value = 10000;
  calculateEmw();
});

emwForm.addEventListener("reset", function () {
  clearErrors(emwForm, emwError);
  resetResult(emwResult, NO_RESULTS);
});


/* ---------- MAASP ---------- */
const maaspForm = byId("maasp-form");
const maaspLot = byId("maasp-lot");
const maaspMw = byId("maasp-mw");
const maaspShoe = byId("maasp-shoe");
const maaspError = byId("maasp-error");
const maaspResult = byId("maasp-result");

function calculateMaasp() {
  const ok = validate([
    { input: maaspLot, name: "LOT EMW", allowZero: false },
    { input: maaspMw, name: "mud weight (MW)", allowZero: false },
    { input: maaspShoe, name: "shoe TVD", allowZero: false }
  ], maaspError);

  if (!ok) {
    resetResult(maaspResult, FIX_INPUTS);
    return;
  }

  const lot = Number(maaspLot.value);
  const mw = Number(maaspMw.value);
  const shoe = Number(maaspShoe.value);
  const margin = lot - mw; // how far the mud is below the leak-off EMW (ppg)

  // If the mud is already at or above the leak-off EMW, there is no
  // allowable surface pressure: the shoe is at its fracture limit.
  if (mw >= lot) {
    showResult(
      maaspResult,
      row("Margin to leak-off (LOT EMW − MW)", format(margin, 1, 2), "ppg"),
      "",
      "Warning: mud weight (" + format(mw, 1, 2) + " ppg) is at or above the leak-off EMW (" +
      format(lot, 1, 2) + " ppg). The mud is at or above the fracture limit at the shoe."
    );
    return;
  }

  const result = maasp(lot, mw, shoe);

  showResult(
    maaspResult,
    row("MAASP", format(result, 0), "psi", true) +
    row("Margin to leak-off (LOT EMW − MW)", format(margin, 1, 2), "ppg"),
    "MAASP: " + format(result, 0) + " psi with " + format(mw, 1, 2) + " ppg mud, shoe at " +
    format(shoe, 0) + " ft TVD."
  );
}

maaspForm.addEventListener("submit", function (event) {
  event.preventDefault();
  calculateMaasp();
});

byId("maasp-example").addEventListener("click", function () {
  maaspLot.value = 14.0;
  maaspMw.value = 10.0;
  maaspShoe.value = 5000;
  calculateMaasp();
});

maaspForm.addEventListener("reset", function () {
  clearErrors(maaspForm, maaspError);
  resetResult(maaspResult, NO_RESULTS);
});


/* ---------- Unit converter (updates live as you type) ---------- */
const convForm = byId("conv-form");
const convError = byId("conv-error");

// Each pair: the two boxes, the two conversion functions,
// and how many decimals to show in each box.
const pairs = [
  { a: byId("conv-ppg"), b: byId("conv-sg"),  aToB: ppgToSg,  bToA: sgToPpg,  aDecimals: 2, bDecimals: 3, aName: "ppg", bName: "SG" },
  { a: byId("conv-psi"), b: byId("conv-bar"), aToB: psiToBar, bToA: barToPsi, aDecimals: 1, bDecimals: 2, aName: "psi", bName: "bar" },
  { a: byId("conv-ft"),  b: byId("conv-m"),   aToB: ftToM,    bToA: mToFt,    aDecimals: 2, bDecimals: 2, aName: "ft",  bName: "m" }
];

// Converts from the box the user typed in ("from") to the other box ("to").
function convert(from, to, convertFn, decimals, name) {
  const message = checkValue(from.value, name, true, true);

  if (from.value.trim() === "" || message) {
    to.value = ""; // nothing valid to convert, so empty the other box
  } else {
    // Number(...) removes trailing zeros, so 3048.00 shows as 3048
    to.value = Number(convertFn(Number(from.value)).toFixed(decimals));
  }

  if (message) {
    from.setAttribute("aria-invalid", "true");
    convError.textContent = message;
  } else {
    from.removeAttribute("aria-invalid");
    to.removeAttribute("aria-invalid");
    convError.textContent = "";
  }
}

// "input" fires on every key press, which makes it live.
pairs.forEach(function (pair) {
  pair.a.addEventListener("input", function () {
    convert(pair.a, pair.b, pair.aToB, pair.bDecimals, pair.aName);
  });
  pair.b.addEventListener("input", function () {
    convert(pair.b, pair.a, pair.bToA, pair.aDecimals, pair.bName);
  });
});

byId("conv-example").addEventListener("click", function () {
  const exampleValues = [11, 5720, 10000]; // kill mud weight, Pf and TVD from the worked example
  pairs.forEach(function (pair, index) {
    pair.a.value = exampleValues[index];
    convert(pair.a, pair.b, pair.aToB, pair.bDecimals, pair.aName);
  });
});

convForm.addEventListener("reset", function () {
  clearErrors(convForm, convError);
});

// Pressing Enter in a converter box should not reload the page.
convForm.addEventListener("submit", function (event) {
  event.preventDefault();
});


/* =========================================================
   PART 4: TABS
   One calculator is visible at a time. Click a tab, or use the
   Left/Right arrow keys (Home/End jump to the first/last tab).
   ========================================================= */

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));

// Shows one tab's panel and hides the others.
//   moveFocus : true when the keyboard was used, so focus follows the tab
function openTab(tab, moveFocus) {
  tabs.forEach(function (other) {
    const isOpen = other === tab;
    other.setAttribute("aria-selected", isOpen ? "true" : "false");
    other.tabIndex = isOpen ? 0 : -1; // only the open tab is reachable with Tab
    byId(other.getAttribute("aria-controls")).hidden = !isOpen;
  });
  if (moveFocus) {
    tab.focus();
  }
}

tabs.forEach(function (tab, index) {
  tab.addEventListener("click", function () {
    openTab(tab, false);
  });

  tab.addEventListener("keydown", function (event) {
    let next = null;
    if (event.key === "ArrowRight") {
      next = tabs[(index + 1) % tabs.length];               // wrap to the first tab
    } else if (event.key === "ArrowLeft") {
      next = tabs[(index - 1 + tabs.length) % tabs.length]; // wrap to the last tab
    } else if (event.key === "Home") {
      next = tabs[0];
    } else if (event.key === "End") {
      next = tabs[tabs.length - 1];
    }
    if (next) {
      event.preventDefault(); // stop the page from scrolling
      openTab(next, true);
    }
  });
});


/* =========================================================
   PART 5: PRINTABLE KILL SHEET
   Builds a one-page sheet from the kick results, then opens the
   browser's print dialog. The print styles in style.css hide
   everything else on the page.
   ========================================================= */

const printSheet = byId("print-sheet");

function buildPrintSheet(kick) {
  const printedAt = new Date().toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
  });

  const inputRows =
    row("True vertical depth (TVD)", format(kick.tvd, 0), "ft") +
    row("Original mud weight (OMW)", format(kick.omw, 1, 2), "ppg") +
    row("Shut-in drill pipe pressure (SIDPP)", format(kick.sidpp, 0), "psi") +
    row("Slow circulating rate pressure (SCRP)", kick.hasScrp ? format(kick.scrp, 0) : "not entered", kick.hasScrp ? "psi" : "");

  printSheet.innerHTML =
    "<h1>Kill Sheet</h1>" +
    '<p class="meta">Date and time: ' + printedAt + "</p>" +
    "<h3>Inputs</h3>" + table(inputRows) +
    "<h3>Formulas</h3>" +
    '<div class="formula">' +
      "<code>Pf = SIDPP + 0.052 × OMW × TVD</code>" +
      "<code>KMW = OMW + SIDPP ÷ (0.052 × TVD), rounded up to the next 0.1 ppg</code>" +
      "<code>ICP = SCRP + SIDPP</code>" +
      "<code>FCP = SCRP × KMW ÷ OMW</code>" +
    "</div>" +
    "<h3>Results</h3>" + table(kick.rows) +
    (kick.note ? '<p class="result-note">' + kick.note + "</p>" : "") +
    (kick.warning ? '<p class="warning">' + kick.warning + "</p>" : "") +
    '<p class="footer-line">Prepared with Well Control Calculator by Emmanuel Morris</p>';
}

byId("kick-print").addEventListener("click", function () {
  const kick = calculateKick(); // uses the current inputs
  if (kick === null) {
    return; // inputs are not valid; the red error message explains why
  }
  buildPrintSheet(kick);
  window.print();
});
