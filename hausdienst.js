// ============================================================
// HAUSDIENST – gemeinsames Programm für alle Hausdienst-Seiten
// Änderungen hier gelten für ALLE Seiten.
// Was je Seite anders ist (LISTEN_NAME, PIXELBILD, PIXELFARBEN, MEDIEN),
// steht unten in der jeweiligen HTML-Datei.
// ============================================================

// Vorlese-Knöpfe anzeigen? (true = ja, false = nein)
var VORLESEN_AN = true;

// Vorlese-Symbol (Lautsprecher)
var VORLESE_SYMBOL = '<svg viewBox="0 0 24 24"><path fill="#000" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z"/></svg>';

// ============================================================
// AB HIER: Programm (normalerweise nichts ändern)
// ============================================================

var datumFeld   = document.getElementById("datum");
var nameFeld    = document.getElementById("name");
var nameFeld2   = document.getElementById("name2");
nameFeld2.innerHTML = nameFeld.innerHTML;   // 2. Name: dieselben Namen wie beim 1. Namen
var weiterKnopf = document.getElementById("weiter");
var kaestchen   = document.querySelectorAll(".aufgabe input");
var grossbild   = document.getElementById("grossbild");
var feld        = document.getElementById("feld");
var stift       = feld.getContext("2d");
var zeichnet = false;         // gerade wird gezeichnet
var unterschrieben = false;   // es wurde etwas unterschrieben
var aufnahme = new Audio();   // spielt die Sprachaufnahmen ab

// --- Kleine Hilfsfunktionen ---
function zeige(id, sichtbar) {
  document.getElementById(id).style.display = sichtbar ? "block" : "none";
}
function zweistellig(zahl) {
  return String(zahl).padStart(2, "0");
}
// Speichern im Browser (funktioniert auch, wenn der Speicher blockiert ist)
function lesen(schluessel) {
  try { return localStorage.getItem(schluessel); } catch (e) { return null; }
}
function schreiben(schluessel, wert) {
  try { localStorage.setItem(schluessel, wert); } catch (e) {}
}

// --- Pixelbild zeichnen ---
var pixel = "";
PIXELBILD.forEach(function (zeile, y) {
  for (var x = 0; x < zeile.length; x++) {
    var farbe = PIXELFARBEN[zeile[x]];
    if (farbe) pixel += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + farbe + '"/>';
  }
});
document.getElementById("piktogramm").innerHTML =
  '<svg viewBox="0 0 ' + PIXELBILD[0].length + ' ' + PIXELBILD.length + '" shape-rendering="crispEdges">' + pixel + '</svg>';

// --- Datum (heute eintragen; leeres Feld wird wieder auf heute gesetzt) ---
var autoDatum;   // das zuletzt automatisch eingetragene Datum
function heuteText() {
  var heute = new Date();
  return heute.getFullYear() + "-" + zweistellig(heute.getMonth() + 1) + "-" + zweistellig(heute.getDate());
}
function setzeHeute() {
  autoDatum = heuteText();
  datumFeld.value = autoDatum;
}
setzeHeute();

// --- Häkchen: werden pro Tag gespeichert ---
function speicherName() {
  return LISTEN_NAME + "|" + datumFeld.value;
}
function ladeHaekchen() {
  var gespeichert = JSON.parse(lesen(speicherName()) || "[]");
  kaestchen.forEach(function (k, i) { k.checked = gespeichert[i] === true; });
  pruefe();
}
function speichereHaekchen() {
  var liste = [];
  kaestchen.forEach(function (k) { liste.push(k.checked); });
  schreiben(speicherName(), JSON.stringify(liste));
  pruefe();
}
// "Weiter" geht erst, wenn alles abgehakt ist
function pruefe() {
  var alleErledigt = document.querySelectorAll(".aufgabe input:not(:checked)").length === 0;
  weiterKnopf.disabled = !alleErledigt;
  zeige("fertig", alleErledigt);
}

ladeHaekchen();
kaestchen.forEach(function (k) { k.addEventListener("change", speichereHaekchen); });
datumFeld.addEventListener("change", function () {
  if (!datumFeld.value) setzeHeute();
  ladeHaekchen();
});
// Neuer Tag (z. B. iPad über Nacht offen): auf heute umstellen,
// außer jemand hat absichtlich ein anderes Datum gewählt
function pruefeNeuenTag() {
  if (datumFeld.value === autoDatum && heuteText() !== autoDatum) {
    setzeHeute();
    ladeHaekchen();
  }
}
setInterval(pruefeNeuenTag, 60000);   // jede Minute
document.addEventListener("visibilitychange", pruefeNeuenTag);

// --- Name merken ---
nameFeld.value = lesen(LISTEN_NAME + "|name") || "";
nameFeld.addEventListener("change", function () { schreiben(LISTEN_NAME + "|name", nameFeld.value); });
nameFeld2.value = lesen(LISTEN_NAME + "|name2") || "";
nameFeld2.addEventListener("change", function () { schreiben(LISTEN_NAME + "|name2", nameFeld2.value); });

// Beide Namen für die Lehrer-Liste, z. B. "Angel + David"
function namenText() {
  var namen = [nameFeld.value, nameFeld2.value].filter(function (n) { return n; });
  return namen.join(" + ") || "-";
}

// --- Vorlesen: Aufnahme abspielen, sonst Computerstimme ---
function sprich(text) {
  if (!window.speechSynthesis) return;
  var sprache = new SpeechSynthesisUtterance(text);
  sprache.lang = "de-DE";
  sprache.rate = 0.9;   // etwas langsamer sprechen
  speechSynthesis.speak(sprache);
}
document.querySelectorAll(".vorlesen").forEach(function (knopf) {
  if (!VORLESEN_AN) { knopf.style.display = "none"; return; }
  knopf.innerHTML = VORLESE_SYMBOL;
  knopf.addEventListener("click", function (e) {
    e.stopPropagation();   // bei Fragen: nur vorlesen, kein Bild öffnen
    aufnahme.pause();
    if (window.speechSynthesis) speechSynthesis.cancel();

    var text = knopf.parentElement.querySelector(".text").innerText;
    var ton = MEDIEN[knopf.dataset.ton];
    if (!ton) { sprich(text); return; }
    aufnahme.src = ton;
    aufnahme.play().catch(function (fehler) {
      // Aufnahme fehlt oder lädt nicht: Computerstimme liest vor
      // (AbortError = nur unterbrochen, weil ein anderer Knopf gedrückt wurde)
      if (fehler.name !== "AbortError") sprich(text);
    });
  });
});

// --- Hilfe-Bilder groß anzeigen; Tippen schließt ---
document.querySelectorAll(".frage").forEach(function (frage) {
  frage.addEventListener("click", function () {
    var bild = MEDIEN[frage.dataset.bild];
    if (!bild) return;
    grossbild.querySelector("img").src = bild;
    zeige("grossbild", true);
  });
});
grossbild.addEventListener("click", function () { zeige("grossbild", false); });

// --- Unterschrift ---
// Leert das Feld und passt es an die Bildschirmgröße an
function leereFeld() {
  feld.width = feld.offsetWidth;
  feld.height = feld.offsetHeight;
  stift.lineWidth = 3;
  stift.lineCap = "round";
  unterschrieben = false;
  zeige("gespeichert", false);
}

feld.addEventListener("pointerdown", function (e) {
  zeichnet = true;
  stift.beginPath();
  stift.moveTo(e.offsetX, e.offsetY);
});
feld.addEventListener("pointermove", function (e) {
  if (!zeichnet) return;
  stift.lineTo(e.offsetX, e.offsetY);
  stift.stroke();
  unterschrieben = true;
});
feld.addEventListener("pointerup",    function () { zeichnet = false; });
feld.addEventListener("pointerleave", function () { zeichnet = false; });
window.addEventListener("resize", function () {   // z. B. iPad gedreht
  if (feld.offsetWidth && feld.offsetWidth !== feld.width) leereFeld();
});

// --- Knöpfe ---
weiterKnopf.addEventListener("click", function () {
  zeige("listen-seite", false);
  zeige("unterschrift-seite", true);
  leereFeld();
});

document.getElementById("zurueck").addEventListener("click", function () {
  zeige("unterschrift-seite", false);
  zeige("listen-seite", true);
});

document.getElementById("loeschen").addEventListener("click", leereFeld);

// --- Lehrer-Liste: alle gespeicherten Einträge (bleiben auf diesem iPad) ---
function ladeEintraege() {
  return JSON.parse(lesen(LISTEN_NAME + "|eintraege") || "[]");
}
// Kopfzeile: Datum, Uhrzeit, Name, Aufgabe 1, Aufgabe 2, …, Unterschrift
function kopfzeile() {
  var zeile = ["Datum", "Uhrzeit", "Name"];
  kaestchen.forEach(function (k, i) { zeile.push("Aufgabe " + (i + 1)); });
  zeile.push("Unterschrift");
  return zeile;
}

// "Speichern": neuen Eintrag an die Liste anhängen
// Sperrt die Knöpfe der Unterschrift-Seite (damit nicht doppelt gespeichert wird)
function sperreUnterschriftKnoepfe(gesperrt) {
  document.querySelectorAll("#unterschrift-seite .knopf").forEach(function (k) { k.disabled = gesperrt; });
}
document.getElementById("speichern").addEventListener("click", function () {
  sperreUnterschriftKnoepfe(true);
  var d = datumFeld.value.split("-");   // aus 2026-11-05 wird 05.11.2026
  var jetzt = new Date();
  var eintrag = [
    d[2] + "." + d[1] + "." + d[0],
    zweistellig(jetzt.getHours()) + ":" + zweistellig(jetzt.getMinutes()),
    namenText()
  ];
  kaestchen.forEach(function (k) { eintrag.push(k.checked ? "erledigt" : "offen"); });
  eintrag.push(unterschrieben ? "vorhanden" : "fehlt");

  var eintraege = ladeEintraege();
  eintraege.push(eintrag);
  schreiben(LISTEN_NAME + "|eintraege", JSON.stringify(eintraege));

  zeige("gespeichert", true);
  setTimeout(neueRunde, 2000);   // nach 2 Sekunden Liste leeren
});

// Lehrer-Liste als Tabelle anzeigen (neueste Einträge oben)
document.getElementById("lehrer-link").addEventListener("click", function () {
  var html = "<tr><th>" + kopfzeile().join("</th><th>") + "</th></tr>";
  ladeEintraege().reverse().forEach(function (zeile) {
    html += "<tr><td>" + zeile.join("</td><td>") + "</td></tr>";
  });
  document.getElementById("tabelle").innerHTML = html;
  zeige("listen-seite", false);
  zeige("lehrer-seite", true);
  zeige("kopiert", false);
});

// Kopiert alle Einträge so, dass man sie direkt in Excel einfügen kann
document.getElementById("kopieren").addEventListener("click", function () {
  var text = [kopfzeile()].concat(ladeEintraege())
    .map(function (zeile) { return zeile.join("\t"); })   // \t = Tabulator = neue Spalte in Excel
    .join("\n");
  navigator.clipboard.writeText(text).then(
    function () { document.getElementById("kopiert").textContent = "Kopiert ✓"; zeige("kopiert", true); },
    function () { document.getElementById("kopiert").textContent = "Kopieren nicht möglich"; zeige("kopiert", true); }
  );
});

document.getElementById("lehrer-zurueck").addEventListener("click", function () {
  zeige("lehrer-seite", false);
  zeige("listen-seite", true);
});

// Leert die Liste für die nächste Person und zeigt wieder die Aufgaben
function neueRunde() {
  kaestchen.forEach(function (k) { k.checked = false; });
  speichereHaekchen();
  nameFeld.value = "";
  schreiben(LISTEN_NAME + "|name", "");
  nameFeld2.value = "";
  schreiben(LISTEN_NAME + "|name2", "");
  leereFeld();
  sperreUnterschriftKnoepfe(false);
  zeige("unterschrift-seite", false);
  zeige("listen-seite", true);
  window.scrollTo(0, 0);
}
