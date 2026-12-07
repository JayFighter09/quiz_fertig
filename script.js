// ==============================
// ELEMENTE
// ==============================
const form = document.getElementById("quiz-form");
const fragenBox = document.getElementById("fragen");
const message = document.getElementById("message");
const button = document.getElementById("absenden");
const fortschrittText = document.getElementById("fortschritt-text");
const fortschrittBalken = document.getElementById("fortschritt-balken");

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
        zeigeMeldung("Die Fragen konnten nicht geladen werden. Läuft der PHP-Server (php -S localhost:8000)?", "error");
        button.disabled = true;
    }
}

// Baut pro Frage ein fieldset mit Radio-Buttons (nur mit textContent, kein innerHTML).
function zeigeFragen() {
    fragenBox.textContent = "";
    fragen.forEach((frage, index) => {
        const fieldset = document.createElement("fieldset");
        fieldset.className = "question";
        fieldset.dataset.feld = "f" + frage.frageID;

        const legend = document.createElement("legend");
        const meta = document.createElement("span");
        meta.className = "question__meta";
        meta.textContent = `Frage ${index + 1} · ${frage.thema}`;
        const stern = document.createElement("span");
        stern.className = "required";
        stern.setAttribute("aria-hidden", "true");
        stern.textContent = " *";
        legend.append(meta, document.createElement("br"), frage.text, stern);
        fieldset.append(legend);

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
        fieldset.append(optionen);
        fragenBox.append(fieldset);
    });
    aktualisiereFortschritt();
}

// ==============================
// FORTSCHRITT
// ==============================
function aktualisiereFortschritt() {
    const beantwortet = fragen.filter((f) => form.elements["f" + f.frageID]?.value).length;
    fortschrittText.textContent = `${beantwortet} von ${fragen.length} beantwortet`;
    fortschrittBalken.style.width = fragen.length ? (beantwortet / fragen.length) * 100 + "%" : "0";
}

form.addEventListener("change", (event) => {
    aktualisiereFortschritt();
    // Markierung entfernen, sobald das Feld korrigiert wird
    const gruppe = event.target.closest("[aria-invalid]");
    gruppe?.removeAttribute("aria-invalid");
    event.target.removeAttribute("aria-invalid");
});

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
    const element = feld.startsWith("f")
        ? form.querySelector(`fieldset[data-feld="${feld}"]`)
        : form.elements[feld];
    element?.setAttribute("aria-invalid", "true");
}

function entferneMarkierungen() {
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    form.querySelectorAll(".is-correct, .is-wrong").forEach((el) => el.classList.remove("is-correct", "is-wrong"));
}

// ==============================
// PRÜFUNG IM BROWSER (Komfort, PHP prüft trotzdem alles)
// ==============================
function pruefeImBrowser() {
    const fehler = {};
    const { name, vorname, mail, lehrjahr } = form.elements;
    if (!vorname.checkValidity()) fehler.vorname = "Der Vorname darf höchstens 100 Zeichen haben.";
    if (!name.checkValidity()) fehler.name = "Der Name darf höchstens 100 Zeichen haben.";
    if (!mail.checkValidity()) fehler.mail = "Bitte gib eine gültige E-Mail-Adresse ein.";
    if (!lehrjahr.value) fehler.lehrjahr = "Bitte wähle dein Lehrjahr (1 bis 4).";
    fragen.forEach((f, i) => {
        if (!form.elements["f" + f.frageID].value) fehler["f" + f.frageID] = `Bitte beantworte Frage ${i + 1}.`;
    });
    return fehler;
}

// ==============================
// LÖSUNG ANZEIGEN
// ==============================
function zeigeLoesung(loesung) {
    fragen.forEach((f) => {
        const richtig = String(loesung[f.frageID]);
        form.querySelectorAll(`input[name="f${f.frageID}"]`).forEach((input) => {
            const label = input.closest(".option");
            if (input.value === richtig) label.classList.add("is-correct");
            else if (input.checked) label.classList.add("is-wrong");
        });
    });
}

// ==============================
// ABSENDEN: Formular → fetch POST → anfrage.php → JSON zurück
// ==============================
form.addEventListener("submit", async (event) => {
    event.preventDefault();
    entferneMarkierungen();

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
            body: new FormData(form),
        });
        const daten = await antwort.json();
        console.log(daten);

        if (antwort.ok && daten.ok) {
            zeigeLoesung(daten.loesung);
            zeigeMeldung(daten.meldung, "success");
            message.scrollIntoView({ behavior: "smooth", block: "center" });
            // Persönliche Angaben leeren, Antworten bleiben zur Kontrolle sichtbar
            form.elements.mail.value = "";
            form.elements.lehrjahr.value = "";
            button.textContent = "Nochmals spielen";
            button.dataset.neustart = "1";
        } else if (daten.fehler) {
            zeigeFehler(daten.fehler, daten.meldung);
        } else {
            zeigeMeldung(daten.meldung || "Etwas ist schiefgelaufen.", "error");
        }
    } catch (fehler) {
        zeigeMeldung("Keine Verbindung zum Server. Bitte versuche es nochmals.", "error");
    } finally {
        button.disabled = false;
        if (!button.dataset.neustart) button.textContent = BUTTON_TEXT;
    }
});

// «Nochmals spielen» setzt alles zurück
button.addEventListener("click", (event) => {
    if (!button.dataset.neustart) return;
    event.preventDefault();
    delete button.dataset.neustart;
    form.reset();
    entferneMarkierungen();
    message.hidden = true;
    button.textContent = BUTTON_TEXT;
    aktualisiereFortschritt();
    window.scrollTo({ top: 0, behavior: "smooth" });
});

ladeFragen();
