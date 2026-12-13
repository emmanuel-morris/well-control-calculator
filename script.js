/* =========================================================
   Well Control Calculator: script
   ---------------------------------------------------------
   The file has three parts:
   PART 1: Calculation functions (pure maths: numbers in, result out).
           They never touch the page, so they are easy to test.
   PART 2: Helpers that check inputs, format numbers and show
           results or errors on the page.
   PART 3: The code that connects each calculator card to its
           functions (reading inputs, button clicks).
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

// Builds the HTML for one big number in a result panel.
//   isKey : true to highlight it in amber (used for kill mud weight)
function stat(label, value, unit, isKey) {
  return (
    '<div class="stat' + (isKey ? " stat-key" : "") + '">' +
      '<span class="stat-label">' + label + "</span>" +
      '<span class="stat-value">' + value + " <small>" + unit + "</small></span>" +
    "</div>"
  );
}

// Puts finished results into a result panel.
function showResult(panel, statsHtml, note) {
  panel.innerHTML =
    '<div class="result-grid">' + statsHtml + "</div>" +
    '<p class="result-note">' + note + "</p>";
}

// Shows the "waiting" message in a result panel.
function resetResult(panel, message) {
  panel.innerHTML = '<p class="result-empty">' + message + "</p>";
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


/* =========================================================
   PART 3: CONNECTING EACH CALCULATOR TO THE PAGE
   ========================================================= */

/* ---------- 01 Hydrostatic pressure ---------- */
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
    resetResult(hydroResult, "Fix the highlighted values to see a result.");
    return;
  }

  const mw = Number(hydroMw.value);
  const tvd = Number(hydroTvd.value);
  const pressure = hydrostaticPressure(mw, tvd);
  const gradient = pressureGradient(mw);

  showResult(
    hydroResult,
    stat("Hydrostatic pressure", format(pressure, 0), "psi") +
    stat("Pressure gradient", format(gradient, 2, 4), "psi/ft"),
    "A " + format(tvd, 0) + " ft column of " + format(mw, 1, 2) +
    " ppg mud pushes on the bottom of the hole with " + format(pressure, 0) +
    " psi. Every foot of depth adds " + format(gradient, 2, 4) + " psi."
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
  resetResult(hydroResult, "Enter values and press Calculate.");
});


/* ---------- 02 Kick analysis and kill sheet ---------- */
const kickForm = byId("kick-form");
const kickTvd = byId("kick-tvd");
const kickOmw = byId("kick-omw");
const kickSidpp = byId("kick-sidpp");
const kickScrp = byId("kick-scrp");
const kickError = byId("kick-error");
const kickResult = byId("kick-result");

function calculateKick() {
  const ok = validate([
    { input: kickTvd, name: "TVD", allowZero: false },
    { input: kickOmw, name: "original mud weight (OMW)", allowZero: false },
    { input: kickSidpp, name: "SIDPP", allowZero: true },
    { input: kickScrp, name: "SCRP", allowZero: false, optional: true }
  ], kickError);

  if (!ok) {
    resetResult(kickResult, "Fix the highlighted values to see a result.");
    return;
  }

  const tvd = Number(kickTvd.value);
  const omw = Number(kickOmw.value);
  const sidpp = Number(kickSidpp.value);
  const hasScrp = kickScrp.value.trim() !== "";

  const pf = formationPressure(sidpp, omw, tvd);
  const kmwExact = killMudWeight(omw, sidpp, tvd);
  const kmwRounded = roundUpToTenth(kmwExact);

  let stats =
    stat("Formation pressure (Pf)", format(pf, 0), "psi") +
    stat("Kill mud weight, exact", format(kmwExact, 1, 2), "ppg") +
    stat("Kill mud weight, to mix", format(kmwRounded, 1), "ppg", true);

  let note =
    "The formation is pushing with " + format(pf, 0) + " psi. Weighting the mud up to " +
    format(kmwRounded, 1) + " ppg lets the mud column alone hold it back.";

  if (hasScrp) {
    const scrp = Number(kickScrp.value);
    const icp = initialCirculatingPressure(scrp, sidpp);
    const fcp = finalCirculatingPressure(scrp, kmwRounded, omw);

    stats +=
      stat("Initial circulating (ICP)", format(icp, 0), "psi") +
      stat("Final circulating (FCP)", format(fcp, 0), "psi");

    note +=
      " Start the kill at " + format(icp, 0) + " psi, and let the pump pressure fall to " +
      format(fcp, 0) + " psi as kill mud reaches the bit.";
  } else {
    note += " Add SCRP to get the initial and final circulating pressures.";
  }

  showResult(kickResult, stats, note);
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
  resetResult(kickResult, "Enter the shut-in readings and press Calculate.");
});


/* ---------- 03 Equivalent mud weight ---------- */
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
    resetResult(emwResult, "Fix the highlighted values to see a result.");
    return;
  }

  const pressure = Number(emwP.value);
  const tvd = Number(emwTvd.value);
  const emw = equivalentMudWeight(pressure, tvd);

  showResult(
    emwResult,
    stat("Equivalent mud weight", format(emw, 1, 2), "ppg", true),
    format(pressure, 0) + " psi at " + format(tvd, 0) + " ft is the same pressure that a column of " +
    format(emw, 1, 2) + " ppg mud would create at that depth."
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
  resetResult(emwResult, "Enter values and press Calculate.");
});


/* ---------- 04 Unit converter (updates live as you type) ---------- */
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
