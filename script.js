// ==============================
// ELEMENTE
// ==============================
const form = document.getElementById("quiz-form");
const fragenBox = document.getElementById("fragen");
const message = document.getElementById("message");
const button = document.getElementById("absenden");
const fortschrittText = document.getElementById("fortschritt-text");
const fortschrittBalken = document.getElementById("fortschritt-balken");
const ergebnis = document.getElementById("ergebnis");

const BUTTON_TEXT = "Quiz auswerten";
let fragen = [];

// ==============================
// FRAGEN AUS DER DATENBANK LADEN
// ==============================
async function ladeFragen() {
    try {
        const antwort = await fetch("fragen.php");
        const daten = await antwort.json();
        if (!antwort.ok || !daten.ok) throw new Error(daten.meldung);
        fragen = daten.fragen;
        zeigeFragen();
    } catch (fehler) {
        fragenBox.textContent = "";
        zeigeMeldung("Die Fragen konnten nicht geladen werden. Starte das Quiz mit start.bat (nicht index.html doppelklicken).", "error");
        button.disabled = true;
    }
}

// Baut pro Frage ein fieldset (nur mit textContent, kein innerHTML).
function zeigeFragen() {
    fragenBox.textContent = "";
    fragen.forEach((frage, index) => {
        const fieldset = document.createElement("fieldset");
        fieldset.className = "question";
        fieldset.dataset.feld = "f" + frage.frageID;

        const legend = document.createElement("legend");
        const meta = document.createElement("span");
        meta.className = "question__meta";
        meta.textContent = `Frage ${index + 1} · ${frage.thema}` + (frage.typ === "regler" ? " · Regler" : "");
        const stern = document.createElement("span");
        stern.className = "required";
        stern.setAttribute("aria-hidden", "true");
        stern.textContent = " *";
        legend.append(meta, document.createElement("br"), frage.text, stern);
        fieldset.append(legend);

        if (frage.typ === "regler") {
            fieldset.append(baueRegler(frage));
        } else {
            fieldset.append(baueAuswahl(frage));
        }
        fragenBox.append(fieldset);
    });
    aktualisiereFortschritt();
}

function baueAuswahl(frage) {
    const optionen = document.createElement("div");
    optionen.className = "options";
    frage.antworten.forEach((a, i) => {
        const label = document.createElement("label");
        label.className = "option";
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "f" + frage.frageID;
        input.value = a.antwortID;
        if (i === 0) input.required = true;
        label.append(input, a.text);
        optionen.append(label);
    });
    return optionen;
}

function baueRegler(frage) {
    const box = document.createElement("div");
    box.className = "slider";
    const input = document.createElement("input");
    input.type = "range";
    input.name = "f" + frage.frageID;
    input.id = "f" + frage.frageID;
    input.min = frage.regler_min;
    input.max = frage.regler_max;
    input.step = 1;
    input.value = Math.round((Number(frage.regler_min) + Number(frage.regler_max)) / 2);
    input.required = true;
    input.setAttribute("aria-label", frage.text);
    const output = document.createElement("output");
    output.htmlFor = input.id;
    output.textContent = "–";
    const skala = document.createElement("div");
    skala.className = "slider__scale";
    const min = document.createElement("span");
    min.textContent = frage.regler_min;
    const max = document.createElement("span");
    max.textContent = frage.regler_max;
    skala.append(min, max);
    box.append(input, output, skala);
    return box;
}

// ==============================
// REGLER: erst gültig, wenn man ihn bewegt hat
// ==============================
function istEingestellt(regler) {
    return regler.dataset.eingestellt === "1";
}

form.addEventListener("input", (event) => {
    const regler = event.target;
    if (regler.type !== "range") return;
    regler.dataset.eingestellt = "1";
    regler.closest(".slider").classList.add("is-set");
    regler.nextElementSibling.textContent = regler.value;
});

function setzeReglerZurueck() {
    form.querySelectorAll('input[type="range"]').forEach((regler) => {
        delete regler.dataset.eingestellt;
        regler.closest(".slider").classList.remove("is-set");
        regler.nextElementSibling.textContent = "–";
    });
}

// ==============================
// FORTSCHRITT
// ==============================
function istBeantwortet(frage) {
    const feld = form.elements["f" + frage.frageID];
    if (!feld) return false;
    return frage.typ === "regler" ? istEingestellt(feld) : Boolean(feld.value);
}

function aktualisiereFortschritt() {
    const beantwortet = fragen.filter(istBeantwortet).length;
    fortschrittText.textContent = `${beantwortet} von ${fragen.length} beantwortet`;
    fortschrittBalken.style.width = fragen.length ? (beantwortet / fragen.length) * 100 + "%" : "0";
}

["change", "input"].forEach((art) =>
    form.addEventListener(art, (event) => {
        aktualisiereFortschritt();
        // Markierung entfernen, sobald das Feld korrigiert wird
        event.target.closest("[aria-invalid]")?.removeAttribute("aria-invalid");
        event.target.removeAttribute("aria-invalid");
    })
);

// ==============================
// MELDUNGEN UND FEHLER
// ==============================
function zeigeMeldung(text, art) {
    message.hidden = false;
    message.textContent = text;
    message.className = "message message--" + art;
}

function zeigeFehler(fehler, titel = "Bitte prüfe deine Angaben:") {
    zeigeMeldung(titel, "error");
    const liste = document.createElement("ul");
    for (const [feld, text] of Object.entries(fehler)) {
        const punkt = document.createElement("li");
        punkt.textContent = text;
        liste.append(punkt);
        markiere(feld);
    }
    message.append(liste);
    message.scrollIntoView({ behavior: "smooth", block: "center" });
}

// Fragen werden als ganzes fieldset markiert, sonst das einzelne Feld.
function markiere(feld) {
    const element = /^f\d+$/.test(feld)
        ? form.querySelector(`fieldset[data-feld="${feld}"]`)
        : form.elements[feld];
    element?.setAttribute("aria-invalid", "true");
}

function entferneMarkierungen() {
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
}

// ==============================
// PRÜFUNG IM BROWSER (Komfort, PHP prüft trotzdem alles)
// ==============================
function pruefeImBrowser() {
    const fehler = {};
    const { name, vorname, mail, lehrjahr, selbsteinschaetzung } = form.elements;
    if (!vorname.checkValidity()) fehler.vorname = "Der Vorname darf höchstens 100 Zeichen haben.";
    if (!name.checkValidity()) fehler.name = "Der Name darf höchstens 100 Zeichen haben.";
    if (!mail.checkValidity()) fehler.mail = "Bitte gib eine gültige E-Mail-Adresse ein.";
    if (!lehrjahr.value) fehler.lehrjahr = "Bitte wähle dein Lehrjahr (1 bis 4).";
    if (!istEingestellt(selbsteinschaetzung)) {
        fehler.selbsteinschaetzung = "Bitte schätze mit dem Regler ein, wie gut du dich auskennst (1 bis 10).";
    }
    fragen.forEach((f, i) => {
        if (istBeantwortet(f)) return;
        fehler["f" + f.frageID] = f.typ === "regler"
            ? `Bitte stell bei Frage ${i + 1} den Regler ein (${f.regler_min} bis ${f.regler_max}).`
            : `Bitte beantworte Frage ${i + 1}.`;
    });
    return fehler;
}

// Regler, die man nicht bewegt hat, werden nicht mitgeschickt.
function sammleDaten() {
    const daten = new FormData(form);
    form.querySelectorAll('input[type="range"]').forEach((regler) => {
        if (!istEingestellt(regler)) daten.delete(regler.name);
    });
    return daten;
}

// ==============================
// ERGEBNIS ANZEIGEN (und drucken)
// ==============================
function bewertung(prozent) {
    if (prozent >= 90) return "Mediamatik-Profi!";
    if (prozent >= 70) return "Stark gemacht!";
    if (prozent >= 50) return "Gut, da geht noch mehr.";
    return "Weiter üben, du schaffst das.";
}

function gewaehlterText(frage) {
    const feld = form.elements["f" + frage.frageID];
    if (frage.typ === "regler") return feld.value;
    const antwort = frage.antworten.find((a) => String(a.antwortID) === feld.value);
    return antwort ? antwort.text : "–";
}

function richtigerText(frage, loesung) {
    if (frage.typ === "regler") return String(loesung);
    const antwort = frage.antworten.find((a) => a.antwortID === loesung);
    return antwort ? antwort.text : "–";
}

function zeigeErgebnis(daten) {
    const vorname = form.elements.vorname.value.trim();
    const name = form.elements.name.value.trim();
    const person = [vorname, name].filter(Boolean).join(" ") || "Ohne Namen";
    const datum = new Date().toLocaleString("de-CH", { dateStyle: "medium", timeStyle: "short" });
    const prozent = Math.round((daten.punkte / daten.max) * 100);
    const selbst = Number(form.elements.selbsteinschaetzung.value);

    document.getElementById("ergebnis-person").textContent =
        `${person} · ${form.elements.lehrjahr.value}. Lehrjahr · ${datum}`;
    document.getElementById("ergebnis-meldung").textContent = daten.meldung;
    document.getElementById("ergebnis-punkte").textContent = `${daten.punkte} / ${daten.max}`;
    document.getElementById("ergebnis-text").textContent = `${prozent} % · ${bewertung(prozent)}`;
    document.getElementById("ergebnis-balken").style.width = prozent + "%";
    document.getElementById("ergebnis-vergleich").textContent =
        `Deine Einschätzung: ${selbst} von 10. Erreicht: ${Math.round(prozent / 10)} von 10.`;

    const liste = document.getElementById("ergebnis-liste");
    liste.textContent = "";
    fragen.forEach((frage) => {
        const loesung = daten.loesung[frage.frageID];
        const deine = gewaehlterText(frage);
        const richtig = richtigerText(frage, loesung);
        const ok = deine === richtig;

        const punkt = document.createElement("li");
        punkt.className = ok ? "is-correct" : "is-wrong";
        const frageText = document.createElement("strong");
        frageText.textContent = frage.text;
        const zeile = document.createElement("span");
        zeile.textContent = ok ? `✓ ${deine}` : `✕ ${deine} · richtig: ${richtig}`;
        punkt.append(frageText, document.createElement("br"), zeile);
        liste.append(punkt);
    });

    form.hidden = true;
    ergebnis.hidden = false;
    ergebnis.scrollIntoView({ behavior: "smooth", block: "start" });
}

document.getElementById("drucken").addEventListener("click", () => window.print());

document.getElementById("nochmals").addEventListener("click", () => {
    form.reset();
    setzeReglerZurueck();
    entferneMarkierungen();
    message.hidden = true;
    ergebnis.hidden = true;
    form.hidden = false;
    aktualisiereFortschritt();
    window.scrollTo({ top: 0, behavior: "smooth" });
});

// ==============================
// ABSENDEN: Formular → fetch POST → anfrage.php → JSON zurück
// ==============================
form.addEventListener("submit", async (event) => {
    event.preventDefault();
    entferneMarkierungen();
    message.hidden = true;

    const fehlerBrowser = pruefeImBrowser();
    if (Object.keys(fehlerBrowser).length > 0) {
        zeigeFehler(fehlerBrowser);
        return; // kein Request
    }

    button.disabled = true;
    button.textContent = "Wird gesendet …";

    try {
        const antwort = await fetch("anfrage.php", {
            method: "POST",
            body: sammleDaten(),
        });
        const daten = await antwort.json();
        console.log(daten);

        if (antwort.ok && daten.ok) {
            zeigeErgebnis(daten);
        } else if (daten.fehler) {
            zeigeFehler(daten.fehler, daten.meldung);
        } else {
            zeigeMeldung(daten.meldung || "Etwas ist schiefgelaufen.", "error");
        }
    } catch (fehler) {
        zeigeMeldung("Keine Verbindung zum Server. Bitte versuche es nochmals.", "error");
    } finally {
        button.disabled = false;
        button.textContent = BUTTON_TEXT;
    }
});

ladeFragen();
