/*
 * Easy Notes – Notiz-Card für Home Assistant
 * Version 1.2.0
 *
 * Schnelle Notizen mit Markdown, Farben, Kategorien, Erinnerungen, Verschieben per Drag & Drop,
 * Editor mit Formatierungsleiste, Board-Ansicht (eine Zeile pro Kategorie, Notizen per Drag & Drop
 * zwischen Kategorien verschieben), Netzansicht (Kategorien und Notizen als verbundenes Netz)
 * und Markdown-Export/-Import.
 * Reine Dashboard-Card. Speicherort "shared" (Standard): frontend/get_system_data /
 * set_system_data (.storage/frontend.system_data). Alle Benutzer sehen dieselben Notizen,
 * ändern dürfen nur Administratoren. Benötigt eine Home-Assistant-Version mit diesen Befehlen.
 *
 * Speicherort "user": Die Notizen liegen im HA-User-Storage
 * (WebSocket "frontend/get_user_data" / "frontend/set_user_data"),
 * pro Benutzerkonto auf dem Server und damit geräteübergreifend.
 *
 * Einbindung: /config/www/easy-notes-card.js
 *   Einstellungen > Dashboards > Ressourcen > URL: /local/easy-notes-card.js (JavaScript-Modul)
 *
 * YAML (alles außer type ist optional):
 *   type: custom:easy-notes-card
 *   title: Easy Notes
 *   storage: shared                # shared = gemeinsam für alle Benutzer (Standard), user = pro Benutzer
 *   storage_key: easy_notes_data   # gleicher Schlüssel = gleiche Notizen
 *   note_visibility: false         # nur bei storage: shared – Admins legen pro Notiz fest, wer sie sieht
 *   default_view: notes            # notes | board | graph | kiosk (Diashow fürs Wandtablet)
 *   layout: tiles                  # tiles | masonry | compact | list (list ab 960 px Breite)
 *   sort_by: manual                # manual | created | updated | reminder | color | alpha
 *   show_search: true
 *   max_notes: 0                   # 0 = alle Notizen, sonst Anzahl sichtbarer Notizen
 *   show_filters: true             # Knopf für Sortierung und Filter neben der Suche
 *   show_categories: true          # Kategorie-Leiste über den Notizen
 *   show_count: false              # Anzahl der Notizen neben dem Titel
 *   note_title: false              # erste Zeile einer Notiz als Überschrift
 *   show_edited_by: true           # gemeinsame Notizen: Name bei „Zuletzt geändert“
 *   hashtags: true                 # #Schlagwörter im Text anklickbar machen
 *   checklist_tools: true          # Fortschritt, Ausblenden und Sortieren bei Checklisten
 *   sticky_look: false             # Haftnotiz-Optik (Handschrift, leicht schräg)
 *   board_wrap: false              # Board: Karten umbrechen statt seitlich scrollen
 *   trash_days: 30                 # Papierkorb: Tage bis zum endgültigen Löschen, 0 = ohne Papierkorb
 *   note_history: true             # die letzten 10 Stände jeder Notiz aufheben
 *   swipe_actions: false           # Touch: nach links wischen = archivieren, nach rechts = löschen
 *   shortcuts: true                # Tasten: N = neue Notiz, / = Suche
 *   note_color: random             # random | yellow | orange | pink | purple | blue | teal | green | grey
 *   reminders: true                # Erinnerungen pro Notiz
 *   sidebar_notification: false    # fällige Erinnerung zusätzlich als HA-Benachrichtigung (Seitenleiste)
 *   snooze_minutes: 10
 *   reminder_calendar: calendar.x  # Erinnerungen zusätzlich als Termin in diesen Kalender schreiben
 *   kiosk_seconds: 10              # Diashow: Sekunden pro Notiz
 *   kiosk_category: ""             # Diashow: nur Notizen dieser Kategorie
 *
 * Live-Werte im Notiztext: {{sensor.temperatur}} oder {{climate.bad.current_temperature}}
 * Aktionen im Notiztext:   [Licht an](action:light.turn_on:light.flur)
 *
 * Papierkorb, Versionsverlauf und eigene Vorlagen liegen am selben Speicherort unter eigenen
 * Schlüsseln (<storage_key>__trash, __history, __templates).
 *
 * Größe: Breite und Höhe legst du im HA-Layout der Card fest (Sections-Ansicht).
 * Mit automatischer Höhe wächst die Card mit den Notizen (oder bis max_notes),
 * mit fester Höhe scrollt die Notizliste innerhalb der Card.
 *
 * Wichtig: Erinnerungen werden im Browser geprüft. Sie lösen nur aus, solange
 * ein Dashboard mit dieser Card geöffnet ist (z. B. Wandtablet). Beim nächsten
 * Öffnen werden verpasste Erinnerungen sofort angezeigt.
 */

const EASY_NOTES_VERSION = "1.2.0";

// MDI-Pfade (@mdi/js)
const mdiPlus = "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z";
const mdiDelete = "M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z";
const mdiMagnify =
  "M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z";
const mdiBellOutline =
  "M10 21H14C14 22.1 13.1 23 12 23S10 22.1 10 21M21 19V20H3V19L5 17V11C5 7.9 7 5.2 10 4.3V4C10 2.9 10.9 2 12 2S14 2.9 14 4V4.3C17 5.2 19 7.9 19 11V17L21 19M17 11C17 8.2 14.8 6 12 6S7 8.2 7 11V18H17V11Z";
const mdiBell =
  "M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M14,21A2,2 0 0,1 12,23A2,2 0 0,1 10,21";
const mdiBellRing =
  "M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M14,21A2,2 0 0,1 12,23A2,2 0 0,1 10,21M19.75,3.19L18.33,4.61C20.04,6.3 21,8.6 21,11H23C23,8.07 21.84,5.25 19.75,3.19M1,11H3C3,8.6 3.96,6.3 5.67,4.61L4.25,3.19C2.16,5.25 1,8.07 1,11Z";
const mdiBellSleep =
  "M10,21H14A2,2 0 0,1 12,23A2,2 0 0,1 10,21M21,19V20H3V19L5,17V11C5,7.9 7.03,5.17 10,4.29C10,4.19 10,4.1 10,4A2,2 0 0,1 12,2A2,2 0 0,1 14,4C14,4.1 14,4.19 14,4.29C16.97,5.17 19,7.9 19,11V17L21,19M15,9H9V11H12.24L9,13.7V16H15V14H11.76L15,11.3V9Z";
const mdiPalette =
  "M17.5,12A1.5,1.5 0 0,1 16,10.5A1.5,1.5 0 0,1 17.5,9A1.5,1.5 0 0,1 19,10.5A1.5,1.5 0 0,1 17.5,12M14.5,8A1.5,1.5 0 0,1 13,6.5A1.5,1.5 0 0,1 14.5,5A1.5,1.5 0 0,1 16,6.5A1.5,1.5 0 0,1 14.5,8M9.5,8A1.5,1.5 0 0,1 8,6.5A1.5,1.5 0 0,1 9.5,5A1.5,1.5 0 0,1 11,6.5A1.5,1.5 0 0,1 9.5,8M6.5,12A1.5,1.5 0 0,1 5,10.5A1.5,1.5 0 0,1 6.5,9A1.5,1.5 0 0,1 8,10.5A1.5,1.5 0 0,1 6.5,12M12,3A9,9 0 0,0 3,12A9,9 0 0,0 12,21A1.5,1.5 0 0,0 13.5,19.5C13.5,19.11 13.35,18.76 13.11,18.5C12.88,18.23 12.73,17.88 12.73,17.5A1.5,1.5 0 0,1 14.23,16H16A5,5 0 0,0 21,11C21,6.58 16.97,3 12,3Z";
const mdiImageOutline =
  "M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M13.96,12.29L11.21,15.83L9.25,13.47L6.5,17H17.5L13.96,12.29Z";
const EASY_MAX_IMAGE_BYTES = 20 * 1024 * 1024; // Grenze des HA-Uploads
const EASY_IMG_FOLDER = "Easy Notes Pictures"; // Unterordner im HA-Medienordner
const EASY_HEX_RE = /^#[0-9a-f]{6}$/i; // eigene Farbe
const EASY_IMG_RE = /!\[([^\]\n]*)\]\(([^)\s]+)\)/g;

// Alle Bilder aus dem HA-Medienordner, die eine Notiz verwendet (/media/…)
function easyMediaImages(text) {
  const out = [];
  for (const m of String(text || "").matchAll(EASY_IMG_RE)) {
    if (/^\/media\//.test(m[2]) && !out.includes(m[2])) out.push(m[2]);
  }
  return out;
}
const mdiMenu = "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z";
const mdiDragVertical =
  "M9,3H11V5H9V3M13,3H15V5H13V3M9,7H11V9H9V7M13,7H15V9H13V7M9,11H11V13H9V11M13,11H15V13H13V11M9,15H11V17H9V15M13,15H15V17H13V15M9,19H11V21H9V19M13,19H15V21H13V19Z";
const mdiCheck = "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z";
const mdiNoteTextOutline =
  "M15 3H5A2 2 0 0 0 3 5V19A2 2 0 0 0 5 21H19A2 2 0 0 0 21 19V9L15 3M19 19H5V5H14V10H19M17 14H7V12H17M14 17H7V15H14";
const mdiTagOutline =
  "M21.41 11.58L12.41 2.58A2 2 0 0 0 11 2H4A2 2 0 0 0 2 4V11A2 2 0 0 0 2.59 12.42L11.59 21.42A2 2 0 0 0 13 22A2 2 0 0 0 14.41 21.41L21.41 14.41A2 2 0 0 0 22 13A2 2 0 0 0 21.41 11.58M13 20L4 11V4H11L20 13M6.5 5A1.5 1.5 0 1 1 5 6.5A1.5 1.5 0 0 1 6.5 5Z";
const mdiGraphOutline =
  "M19.5 17C19.36 17 19.24 17 19.11 17.04L17.5 13.8C17.95 13.35 18.25 12.71 18.25 12C18.25 10.62 17.13 9.5 15.75 9.5C15.61 9.5 15.5 9.5 15.35 9.54L13.74 6.3C14.21 5.84 14.5 5.21 14.5 4.5C14.5 3.12 13.38 2 12 2S9.5 3.12 9.5 4.5C9.5 5.2 9.79 5.84 10.26 6.29L8.65 9.54C8.5 9.5 8.39 9.5 8.25 9.5C6.87 9.5 5.75 10.62 5.75 12C5.75 12.71 6.04 13.34 6.5 13.79L4.89 17.04C4.76 17 4.64 17 4.5 17C3.12 17 2 18.12 2 19.5C2 20.88 3.12 22 4.5 22S7 20.88 7 19.5C7 18.8 6.71 18.16 6.24 17.71L7.86 14.46C8 14.5 8.12 14.5 8.25 14.5C8.38 14.5 8.5 14.5 8.63 14.46L10.26 17.71C9.79 18.16 9.5 18.8 9.5 19.5C9.5 20.88 10.62 22 12 22S14.5 20.88 14.5 19.5C14.5 18.12 13.38 17 12 17C11.87 17 11.74 17 11.61 17.04L10 13.8C10.45 13.35 10.75 12.71 10.75 12C10.75 11.3 10.46 10.67 10 10.21L11.61 6.96C11.74 7 11.87 7 12 7C12.13 7 12.26 7 12.39 6.96L14 10.21C13.54 10.66 13.25 11.3 13.25 12C13.25 13.38 14.37 14.5 15.75 14.5C15.88 14.5 16 14.5 16.13 14.46L17.76 17.71C17.29 18.16 17 18.8 17 19.5C17 20.88 18.12 22 19.5 22S22 20.88 22 19.5C22 18.12 20.88 17 19.5 17M4.5 20.5C3.95 20.5 3.5 20.05 3.5 19.5S3.95 18.5 4.5 18.5 5.5 18.95 5.5 19.5 5.05 20.5 4.5 20.5M13 19.5C13 20.05 12.55 20.5 12 20.5S11 20.05 11 19.5 11.45 18.5 12 18.5 13 18.95 13 19.5M7.25 12C7.25 11.45 7.7 11 8.25 11S9.25 11.45 9.25 12 8.8 13 8.25 13 7.25 12.55 7.25 12M11 4.5C11 3.95 11.45 3.5 12 3.5S13 3.95 13 4.5 12.55 5.5 12 5.5 11 5.05 11 4.5M14.75 12C14.75 11.45 15.2 11 15.75 11S16.75 11.45 16.75 12 16.3 13 15.75 13 14.75 12.55 14.75 12M19.5 20.5C18.95 20.5 18.5 20.05 18.5 19.5S18.95 18.5 19.5 18.5 20.5 18.95 20.5 19.5 20.05 20.5 19.5 20.5Z";
const mdiNoteMultipleOutline =
  "M3,6V22H21V24H3A2,2 0 0,1 1,22V6H3M16,9H21.5L16,3.5V9M7,2H17L23,8V18A2,2 0 0,1 21,20H7C5.89,20 5,19.1 5,18V4A2,2 0 0,1 7,2M7,4V18H21V11H14V4H7Z";
const mdiFileExportOutline =
  "M14 2H6C4.9 2 4 2.9 4 4V20C4 21.1 4.9 22 6 22H18C19.1 22 20 21.1 20 20V8L14 2M18 20H6V4H13V9H18V20M16 11V18.1L13.9 16L11.1 18.8L8.3 16L11.1 13.2L8.9 11H16Z";
const mdiContentCopy =
  "M19,21H8V7H19M19,5H8A2,2 0 0,0 6,7V21A2,2 0 0,0 8,23H19A2,2 0 0,0 21,21V7A2,2 0 0,0 19,5M16,1H4A2,2 0 0,0 2,3V17H4V3H16V1Z";
const mdiFileImportOutline =
  "M14 2H6C4.89 2 4 2.9 4 4V20C4 21.11 4.89 22 6 22H18C19.11 22 20 21.11 20 20V8L14 2M18 20H6V4H13V9H18V20M15 11.93V19H7.93L10.05 16.88L7.22 14.05L10.05 11.22L12.88 14.05L15 11.93Z";
const mdiClose =
  "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z";
const mdiMagnifyPlusOutline =
  "M15.5,14L20.5,19L19,20.5L14,15.5V14.71L13.73,14.43C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.43,13.73L14.71,14H15.5M9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14M12,10H10V12H9V10H7V9H9V7H10V9H12V10Z";
const mdiMagnifyMinusOutline =
  "M15.5,14H14.71L14.43,13.73C15.41,12.59 16,11.11 16,9.5A6.5,6.5 0 0,0 9.5,3A6.5,6.5 0 0,0 3,9.5A6.5,6.5 0 0,0 9.5,16C11.11,16 12.59,15.41 13.73,14.43L14,14.71V15.5L19,20.5L20.5,19L15.5,14M9.5,14C7,14 5,12 5,9.5C5,7 7,5 9.5,5C12,5 14,7 14,9.5C14,12 12,14 9.5,14M7,9H12V10H7V9Z";
const mdiFitToScreenOutline =
  "M17 4H20C21.1 4 22 4.9 22 6V8H20V6H17V4M4 8V6H7V4H4C2.9 4 2 4.9 2 6V8H4M20 16V18H17V20H20C21.1 20 22 19.1 22 18V16H20M7 18H4V16H2V18C2 19.1 2.9 20 4 20H7V18M16 10V14H8V10H16M18 8H6V16H18V8Z";

const mdiTextBoxEditOutline =
  "M10 21H5C3.89 21 3 20.11 3 19V5C3 3.89 3.89 3 5 3H19C20.11 3 21 3.89 21 5V10.33C20.7 10.21 20.37 10.14 20.04 10.14C19.67 10.14 19.32 10.22 19 10.37V5H5V19H10.11L10 19.11V21M7 9H17V7H7V9M7 17H12.11L14 15.12V15H7V17M7 13H16.12L17 12.12V11H7V13M21.7 13.58L20.42 12.3C20.21 12.09 19.86 12.09 19.65 12.3L18.65 13.3L20.7 15.35L21.7 14.35C21.91 14.14 21.91 13.79 21.7 13.58M12 22H14.06L20.11 15.93L18.06 13.88L12 19.94V22Z";
const mdiFormatHeader1 =
  "M3,4H5V10H9V4H11V18H9V12H5V18H3V4M14,18V16H16V6.31L13.5,7.75V5.44L16,4H18V16H20V18H14Z";
const mdiFormatHeader2 =
  "M3,4H5V10H9V4H11V18H9V12H5V18H3V4M21,18H15A2,2 0 0,1 13,16C13,15.47 13.2,15 13.54,14.64L18.41,9.41C18.78,9.05 19,8.55 19,8A2,2 0 0,0 17,6A2,2 0 0,0 15,8H13A4,4 0 0,1 17,4A4,4 0 0,1 21,8C21,9.1 20.55,10.1 19.83,10.83L15,16H21V18Z";
const mdiFormatHeader3 =
  "M3,4H5V10H9V4H11V18H9V12H5V18H3V4M15,4H19A2,2 0 0,1 21,6V16A2,2 0 0,1 19,18H15A2,2 0 0,1 13,16V15H15V16H19V12H15V10H19V6H15V7H13V6A2,2 0 0,1 15,4Z";
const mdiFormatText =
  "M18.5,4L19.66,8.35L18.7,8.61C18.25,7.74 17.79,6.87 17.26,6.43C16.73,6 16.11,6 15.5,6H13V16.5C13,17 13,17.5 13.33,17.75C13.67,18 14.33,18 15,18V19H9V18C9.67,18 10.33,18 10.67,17.75C11,17.5 11,17 11,16.5V6H8.5C7.89,6 7.27,6 6.74,6.43C6.21,6.87 5.75,7.74 5.3,8.61L4.34,8.35L5.5,4H18.5Z";
const mdiFormatBold =
  "M13.5,15.5H10V12.5H13.5A1.5,1.5 0 0,1 15,14A1.5,1.5 0 0,1 13.5,15.5M10,6.5H13A1.5,1.5 0 0,1 14.5,8A1.5,1.5 0 0,1 13,9.5H10M15.6,10.79C16.57,10.11 17.25,9 17.25,8C17.25,5.74 15.5,4 13.25,4H7V18H14.04C16.14,18 17.75,16.3 17.75,14.21C17.75,12.69 16.89,11.39 15.6,10.79Z";
const mdiFormatItalic =
  "M10,4V7H12.21L8.79,15H6V18H14V15H11.79L15.21,7H18V4H10Z";
const mdiFormatStrikethroughVariant =
  "M7.2 9.8C6 7.5 7.7 4.8 10.1 4.3C13.2 3.3 17.7 4.7 17.6 8.5H14.6C14.6 8.2 14.5 7.9 14.5 7.7C14.3 7.1 13.9 6.8 13.3 6.6C12.5 6.3 11.2 6.4 10.5 6.9C9 8.2 10.4 9.5 12 10H7.4C7.3 9.9 7.3 9.8 7.2 9.8M21 13V11H3V13H12.6C12.8 13.1 13 13.1 13.2 13.2C13.8 13.5 14.3 13.7 14.5 14.3C14.6 14.7 14.7 15.2 14.5 15.6C14.3 16.1 13.9 16.3 13.4 16.5C11.6 17 9.4 16.3 9.5 14.1H6.5C6.4 16.7 8.6 18.5 11 18.8C14.8 19.6 19.3 17.2 17.3 12.9L21 13Z";
const mdiFormatListBulleted =
  "M7,5H21V7H7V5M7,13V11H21V13H7M4,4.5A1.5,1.5 0 0,1 5.5,6A1.5,1.5 0 0,1 4,7.5A1.5,1.5 0 0,1 2.5,6A1.5,1.5 0 0,1 4,4.5M4,10.5A1.5,1.5 0 0,1 5.5,12A1.5,1.5 0 0,1 4,13.5A1.5,1.5 0 0,1 2.5,12A1.5,1.5 0 0,1 4,10.5M7,19V17H21V19H7M4,16.5A1.5,1.5 0 0,1 5.5,18A1.5,1.5 0 0,1 4,19.5A1.5,1.5 0 0,1 2.5,18A1.5,1.5 0 0,1 4,16.5Z";
const mdiFormatListNumbered =
  "M7,13V11H21V13H7M7,19V17H21V19H7M7,7V5H21V7H7M3,8V5H2V4H4V8H3M2,17V16H5V20H2V19H4V18.5H3V17.5H4V17H2M4.25,10A0.75,0.75 0 0,1 5,10.75C5,10.95 4.92,11.14 4.79,11.27L3.12,13H5V14H2V13.08L4,11H2V10H4.25Z";
const mdiFormatListChecks =
  "M3,5H9V11H3V5M5,7V9H7V7H5M11,7H21V9H11V7M11,15H21V17H11V15M5,20L1.5,16.5L2.91,15.09L5,17.17L9.59,12.59L11,14L5,20Z";
const mdiFormatQuoteClose =
  "M14,17H17L19,13V7H13V13H16M6,17H9L11,13V7H5V13H8L6,17Z";
const mdiCodeTags =
  "M14.6,16.6L19.2,12L14.6,7.4L16,6L22,12L16,18L14.6,16.6M9.4,16.6L4.8,12L9.4,7.4L8,6L2,12L8,18L9.4,16.6Z";
const mdiCodeBraces =
  "M8,3A2,2 0 0,0 6,5V9A2,2 0 0,1 4,11H3V13H4A2,2 0 0,1 6,15V19A2,2 0 0,0 8,21H10V19H8V14A2,2 0 0,0 6,12A2,2 0 0,0 8,10V5H10V3M16,3A2,2 0 0,1 18,5V9A2,2 0 0,0 20,11H21V13H20A2,2 0 0,0 18,15V19A2,2 0 0,1 16,21H14V19H16V14A2,2 0 0,1 18,12A2,2 0 0,1 16,10V5H14V3H16Z";
const mdiLinkVariant =
  "M10.59,13.41C11,13.8 11,14.44 10.59,14.83C10.2,15.22 9.56,15.22 9.17,14.83C7.22,12.88 7.22,9.71 9.17,7.76V7.76L12.71,4.22C14.66,2.27 17.83,2.27 19.78,4.22C21.73,6.17 21.73,9.34 19.78,11.29L18.29,12.78C18.3,11.96 18.17,11.14 17.89,10.36L18.36,9.88C19.54,8.71 19.54,6.81 18.36,5.64C17.19,4.46 15.29,4.46 14.12,5.64L10.59,9.17C9.41,10.34 9.41,12.24 10.59,13.41M13.41,9.17C13.8,8.78 14.44,8.78 14.83,9.17C16.78,11.12 16.78,14.29 14.83,16.24V16.24L11.29,19.78C9.34,21.73 6.17,21.73 4.22,19.78C2.27,17.83 2.27,14.66 4.22,12.71L5.71,11.22C5.7,12.04 5.83,12.86 6.11,13.65L5.64,14.12C4.46,15.29 4.46,17.19 5.64,18.36C6.81,19.54 8.71,19.54 9.88,18.36L13.41,14.83C14.59,13.66 14.59,11.76 13.41,10.59C13,10.2 13,9.56 13.41,9.17Z";
const mdiMinus =
  "M19,13H5V11H19V13Z";

const mdiChevronDown = "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z";
const mdiChevronLeft = "M15.41,16.58L10.83,12L15.41,7.41L14,6L8,12L14,18L15.41,16.58Z";
const mdiChevronRight = "M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z";
const mdiChevronUp = "M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z";

const mdiFolderUploadOutline =
  "M20 18H4V8H20M20 6H12L10 4H4A2 2 0 0 0 2 6V18A2 2 0 0 0 4 20H20A2 2 0 0 0 22 18V8A2 2 0 0 0 20 6M16 17H14V13H11L15 9L19 13H16Z";

const mdiViewGridOutline =
  "M3 11H11V3H3M5 5H9V9H5M13 21H21V13H13M15 15H19V19H15M3 21H11V13H3M5 15H9V19H5M13 3V11H21V3M19 9H15V5H19Z";
// Board: Zeilen mit Karten
const mdiViewBoard =
  "M3 3H21V5H3V3M4 7H10V11H4V7M12 7H18V11H12V7M3 13H21V15H3V13M4 17H10V21H4V17M12 17H16V21H12V17Z";
const mdiViewSplitVertical = "M13,5H21V19H13V5M3,5H11V7H3V5M3,11V9H11V11H3M3,19V17H11V19H3M3,15V13H11V15H3Z";

// Ab dieser Card-Breite (px) gibt es den Umschalter Kacheln / Liste
const EASY_WIDE_MIN = 960;

const mdiFolderZipOutline =
  "M20 6H12L10 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6M20 18H16V16H14V18H4V8H14V10H16V8H20V18M16 12V10H18V12H16M14 12H16V14H14V12M18 16H16V14H18V16Z";

const mdiAccountMultipleOutline =
  "M13.07 10.41A5 5 0 0 0 13.07 4.59A3.39 3.39 0 0 1 15 4A3.5 3.5 0 0 1 15 11A3.39 3.39 0 0 1 13.07 10.41M5.5 7.5A3.5 3.5 0 1 1 9 11A3.5 3.5 0 0 1 5.5 7.5M7.5 7.5A1.5 1.5 0 1 0 9 6A1.5 1.5 0 0 0 7.5 7.5M16 17V19H2V17S2 13 9 13 16 17 16 17M14 17C13.86 16.22 12.67 15 9 15S4.07 16.31 4 17M15.95 13A5.32 5.32 0 0 1 18 17V19H22V17S22 13.37 15.94 13Z";
const mdiLockOutline =
  "M12,17C10.89,17 10,16.1 10,15C10,13.89 10.89,13 12,13A2,2 0 0,1 14,15A2,2 0 0,1 12,17M18,20V10H6V20H18M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V10C4,8.89 4.89,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z";
const mdiPin =
  "M16,12V4H17V2H7V4H8V12L6,14V16H11.2V22H12.8V16H18V14L16,12Z";
const mdiPinOff =
  "M2,5.27L3.28,4L20,20.72L18.73,22L12.8,16.07V22H11.2V16H6V14L8,12V11.27L2,5.27M16,12L18,14V16H17.82L8,6.18V4H7V2H17V4H16V12Z";
const mdiPinOutline =
  "M16,12V4H17V2H7V4H8V12L6,14V16H11.2V22H12.8V16H18V14L16,12M8.8,14L10,12.8V4H14V12.8L15.2,14H8.8Z";
const mdiArchiveArrowDownOutline =
  "M20 21H4V10H6V19H18V10H20V21M3 3H21V9H3V3M5 5V7H19V5M10.5 11V14H8L12 18L16 14H13.5V11";
const mdiArchiveArrowUpOutline =
  "M20 21H4V10H6V19H18V10H20V21M3 3H21V9H3V3M5 5V7H19V5M10.5 17V14H8L12 10L16 14H13.5V17";
const mdiArchiveOutline =
  "M20 21H4V10H6V19H18V10H20V21M3 3H21V9H3V3M9.5 11H14.5C14.78 11 15 11.22 15 11.5V13H9V11.5C9 11.22 9.22 11 9.5 11M5 5V7H19V5H5Z";
const mdiDotsVertical =
  "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z";
const mdiHistory =
  "M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3";
const mdiPrinterOutline =
  "M19 8C20.66 8 22 9.34 22 11V17H18V21H6V17H2V11C2 9.34 3.34 8 5 8H6V3H18V8H19M8 5V8H16V5H8M16 19V15H8V19H16M18 15H20V11C20 10.45 19.55 10 19 10H5C4.45 10 4 10.45 4 11V15H6V13H18V15M19 11.5C19 12.05 18.55 12.5 18 12.5C17.45 12.5 17 12.05 17 11.5C17 10.95 17.45 10.5 18 10.5C18.55 10.5 19 10.95 19 11.5Z";
const mdiQrcode =
  "M3,11H5V13H3V11M11,5H13V9H11V5M9,11H13V15H11V13H9V11M15,11H17V13H19V11H21V13H19V15H21V19H19V21H17V19H13V21H11V17H15V15H17V13H15V11M19,19V15H17V19H19M15,3H21V9H15V3M17,5V7H19V5H17M3,3H9V9H3V3M5,5V7H7V5H5M3,15H9V21H3V15M5,17V19H7V17H5Z";
const mdiFullscreen =
  "M5,5H10V7H7V10H5V5M14,5H19V10H17V7H14V5M17,14H19V19H14V17H17V14M10,17V19H5V14H7V17H10Z";
const mdiCheckboxMultipleMarkedOutline =
  "M20,16V10H22V16A2,2 0 0,1 20,18H8C6.89,18 6,17.1 6,16V4C6,2.89 6.89,2 8,2H16V4H8V16H20M10.91,7.08L14,10.17L20.59,3.58L22,5L14,13L9.5,8.5L10.91,7.08M16,20V22H4A2,2 0 0,1 2,20V7H4V20H16Z";
const mdiFileDocumentPlusOutline =
  "M23 18H20V15H18V18H15V20H18V23H20V20H23M6 2C4.89 2 4 2.9 4 4V20C4 21.11 4.89 22 6 22H13.81C13.45 21.38 13.2 20.7 13.08 20H6V4H13V9H18V13.08C18.33 13.03 18.67 13 19 13C19.34 13 19.67 13.03 20 13.08V8L14 2M8 12V14H16V12M8 16V18H13V16Z";
const mdiDeleteRestore =
  "M14,14H16L12,10L8,14H10V18H14V14M6,7H18V19C18,19.5 17.8,20 17.39,20.39C17,20.8 16.5,21 16,21H8C7.5,21 7,20.8 6.61,20.39C6.2,20 6,19.5 6,19V7M19,4V6H5V4H8.5L9.5,3H14.5L15.5,4H19Z";
const mdiTrashCanOutline =
  "M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M7,6H17V19H7V6M9,8V17H11V8H9M13,8V17H15V8H13Z";
const mdiPlayBoxOutline =
  "M19,19H5V5H19M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M10,8V16L15,12L10,8Z";
const mdiPause =
  "M14,19H18V5H14M6,19H10V5H6V19Z";
const mdiPlay =
  "M8,5.14V19.14L19,12.14L8,5.14Z";
const mdiTuneVariant =
  "M8 13C6.14 13 4.59 14.28 4.14 16H2V18H4.14C4.59 19.72 6.14 21 8 21S11.41 19.72 11.86 18H22V16H11.86C11.41 14.28 9.86 13 8 13M8 19C6.9 19 6 18.1 6 17C6 15.9 6.9 15 8 15S10 15.9 10 17C10 18.1 9.1 19 8 19M19.86 6C19.41 4.28 17.86 3 16 3S12.59 4.28 12.14 6H2V8H12.14C12.59 9.72 14.14 11 16 11S19.41 9.72 19.86 8H22V6H19.86M16 9C14.9 9 14 8.1 14 7C14 5.9 14.9 5 16 5S18 5.9 18 7C18 8.1 17.1 9 16 9Z";
const mdiEyeOffOutline =
  "M2,5.27L3.28,4L20,20.72L18.73,22L15.65,18.92C14.5,19.3 13.28,19.5 12,19.5C7,19.5 2.73,16.39 1,12C1.69,10.24 2.79,8.69 4.19,7.46L2,5.27M12,9A3,3 0 0,1 15,12C15,12.35 14.94,12.69 14.83,13L11,9.17C11.31,9.06 11.65,9 12,9M12,4.5C17,4.5 21.27,7.61 23,12C22.18,14.08 20.79,15.88 19,17.19L17.58,15.76C18.94,14.82 20.06,13.54 20.82,12C19.17,8.64 15.76,6.5 12,6.5C10.91,6.5 9.84,6.68 8.84,7L7.3,5.47C8.74,4.85 10.33,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C12.69,17.5 13.37,17.43 14,17.29L11.72,15C10.29,14.85 9.15,13.71 9,12.28L5.6,8.87C4.61,9.72 3.78,10.78 3.18,12Z";
const mdiEyeOutline =
  "M12,9A3,3 0 0,1 15,12A3,3 0 0,1 12,15A3,3 0 0,1 9,12A3,3 0 0,1 12,9M12,4.5C17,4.5 21.27,7.61 23,12C21.27,16.39 17,19.5 12,19.5C7,19.5 2.73,16.39 1,12C2.73,7.61 7,4.5 12,4.5M3.18,12C4.83,15.36 8.24,17.5 12,17.5C15.76,17.5 19.17,15.36 20.82,12C19.17,8.64 15.76,6.5 12,6.5C8.24,6.5 4.83,8.64 3.18,12Z";
const mdiRepeat =
  "M17,17H7V14L3,18L7,22V19H19V13H17M7,7H17V10L21,6L17,2V5H5V11H7V7Z";
const mdiViewDashboardVariantOutline =
  "M2 5V19H22V5H2M20 12H16V7H20V12M14 10H10V7H14V10M10 12H14V17H10V12M4 7H8V17H4V7M16 17V14H20V17H16Z";
const mdiFormatListText =
  "M2 14H8V20H2M16 8H10V10H16M2 10H8V4H2M10 4V6H22V4M10 20H16V18H10M10 16H22V14H10";
const mdiPulse =
  "M3,13H5.79L10.1,4.79L11.28,13.75L14.5,9.66L17.83,13H21V15H17L14.67,12.67L9.92,18.73L8.94,11.31L7,15H3V13Z";
const mdiGestureTapButton =
  "M13 5C15.21 5 17 6.79 17 9C17 10.5 16.2 11.77 15 12.46V11.24C15.61 10.69 16 9.89 16 9C16 7.34 14.66 6 13 6S10 7.34 10 9C10 9.89 10.39 10.69 11 11.24V12.46C9.8 11.77 9 10.5 9 9C9 6.79 10.79 5 13 5M20 20.5C19.97 21.32 19.32 21.97 18.5 22H13C12.62 22 12.26 21.85 12 21.57L8 17.37L8.74 16.6C8.93 16.39 9.2 16.28 9.5 16.28H9.7L12 18V9C12 8.45 12.45 8 13 8S14 8.45 14 9V13.47L15.21 13.6L19.15 15.79C19.68 16.03 20 16.56 20 17.14V20.5M20 2H4C2.9 2 2 2.9 2 4V12C2 13.11 2.9 14 4 14H8V12L4 12L4 4H20L20 12H18V14H20V13.96L20.04 14C21.13 14 22 13.09 22 12V4C22 2.9 21.11 2 20 2Z";
const mdiCheckboxBlankOffOutline =
  "M22.11 21.46L2.39 1.73L1.11 3L3 4.9V19C3 20.11 3.9 21 5 21H19.1L20.84 22.73L22.11 21.46M5 19V6.89L17.11 19H5M8.2 5L6.2 3H19C20.1 3 21 3.89 21 5V17.8L19 15.8V5H8.2Z";
const mdiCartOutline =
  "M17,18A2,2 0 0,1 19,20A2,2 0 0,1 17,22C15.89,22 15,21.1 15,20C15,18.89 15.89,18 17,18M1,2H4.27L5.21,4H20A1,1 0 0,1 21,5C21,5.17 20.95,5.34 20.88,5.5L17.3,11.97C16.96,12.58 16.3,13 15.55,13H8.1L7.2,14.63L7.17,14.75A0.25,0.25 0 0,0 7.42,15H19V17H7C5.89,17 5,16.1 5,15C5,14.65 5.09,14.32 5.24,14.04L6.6,11.59L3,4H1V2M7,18A2,2 0 0,1 9,20A2,2 0 0,1 7,22C5.89,22 5,21.1 5,20C5,18.89 5.89,18 7,18M16,11L18.78,6H6.14L8.5,11H16Z";
const mdiCalendarWeekOutline =
  "M5 3H6V1H8V3H16V1H18V3H19C20.11 3 21 3.89 21 5V19C21 20.1 20.11 21 19 21H5C3.9 21 3 20.11 3 19V5C3 3.89 3.9 3 5 3M5 19H19V9H5V19M5 7H19V5H5V7M17 11V13H7V11H17";
const mdiWrenchOutline =
  "M22.61,19L13.53,9.91C14.46,7.57 14,4.81 12.09,2.91C9.79,0.61 6.21,0.4 3.66,2.26L7.5,6.11L6.08,7.5L2.25,3.69C0.39,6.23 0.6,9.82 2.9,12.11C4.76,13.97 7.47,14.46 9.79,13.59L18.9,22.7C19.29,23.09 19.92,23.09 20.31,22.7L22.61,20.4C23,20 23,19.39 22.61,19M19.61,20.59L10.15,11.13C9.54,11.58 8.86,11.85 8.15,11.95C6.79,12.15 5.36,11.74 4.32,10.7C3.37,9.76 2.93,8.5 3,7.26L6.09,10.35L10.33,6.11L7.24,3C8.5,2.95 9.73,3.39 10.68,4.33C11.76,5.41 12.17,6.9 11.92,8.29C11.8,9 11.5,9.66 11.04,10.25L20.5,19.7L19.61,20.59Z";
const mdiArrowCollapseDown =
  "M19.92,12.08L12,20L4.08,12.08L5.5,10.67L11,16.17V2H13V16.17L18.5,10.66L19.92,12.08M12,20H2V22H22V20H12Z";
const mdiNoteOutline =
  "M14,10H19.5L14,4.5V10M5,3H15L21,9V19A2,2 0 0,1 19,21H5C3.89,21 3,20.1 3,19V5C3,3.89 3.89,3 5,3M5,5V19H19V12H12V5H5Z";

const EASY_STORAGES = ["shared", "user"];

const EASY_DEFAULTS = {
  storage: "shared",
  storage_key: "easy_notes_data",
  default_view: "notes",
  show_search: true,
  show_categories: true,
  show_count: false,
  note_title: false,
  board_wrap: false,
  max_notes: 0,
  note_color: "random",
  reminders: true,
  sidebar_notification: false,
  note_visibility: false,
  snooze_minutes: 10,
  layout: "tiles",
  sort_by: "manual",
  show_filters: true,
  show_edited_by: true,
  hashtags: true,
  checklist_tools: true,
  sticky_look: false,
  trash_days: 30,
  note_history: true,
  swipe_actions: false,
  shortcuts: true,
  reminder_calendar: "",
  kiosk_seconds: 10,
  kiosk_category: "",
};

// Theme-Farben von HA, mit Fallback
const EASY_PALETTE = {
  yellow: "var(--yellow-color, #facc15)",
  orange: "var(--orange-color, #fb923c)",
  pink: "var(--pink-color, #f472b6)",
  purple: "var(--purple-color, #a78bfa)",
  blue: "var(--blue-color, #38bdf8)",
  teal: "var(--teal-color, #2dd4bf)",
  green: "var(--green-color, #4ade80)",
  grey: "var(--grey-color, #9ca3af)",
};
const EASY_COLOR_KEYS = Object.keys(EASY_PALETTE);
const EASY_VIEWS = ["notes", "board", "graph", "kiosk"];
const EASY_LAYOUTS = ["tiles", "masonry", "compact", "list"];
const EASY_SORTS = ["manual", "created", "updated", "reminder", "color", "alpha"];
const EASY_REPEATS = ["daily", "weekdays", "weekly", "biweekly", "monthly", "yearly"];
const EASY_BOOLEANS = [
  "show_search", "show_categories", "show_count", "note_title", "board_wrap", "reminders", "sidebar_notification",
  "note_visibility", "show_filters", "show_edited_by", "hashtags", "checklist_tools", "sticky_look", "note_history",
  "swipe_actions", "shortcuts",
];
// Weitere Eigenschaften einer Notiz, die Export und Import mitnehmen
const EASY_EXTRA_FIELDS = ["pinned", "archived", "created", "updated_by", "repeat", "repeat_day", "remind_base", "hide_done"];
const EASY_HISTORY_MAX = 10; // Stände pro Notiz
const EASY_HISTORY_GAP = 5 * 60000; // Änderungen innerhalb von 5 Minuten zählen als ein Stand
const EASY_KIOSK_RETURN = 120000; // Diashow als Startansicht: nach 2 Minuten ohne Bedienung zurück
const EASY_QR_MAX_BYTES = 1200;
// Aktionen, die im Notiztext erst nach einem zweiten Klick ausgeführt werden
const EASY_ACTION_CONFIRM = new Set(["lock", "alarm_control_panel", "homeassistant", "hassio", "cover", "valve", "shell_command", "recorder", "backup"]);

// {{sensor.temperatur}} oder {{climate.bad.current_temperature}}
const EASY_LIVE_RE = /\{\{\s*([a-z_][a-z0-9_]*\.[a-z0-9_]+)(?:\.([A-Za-z0-9_]+))?\s*\}\}/g;
// Höchstzahl festgelegter Kategorien (Board-Zeilen); pro Notiz bleiben es maximal 12
const EASY_MAX_CAT_LIST = 60;
const EASY_MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const EASY_MAX_ZIP_BYTES = 50 * 1024 * 1024;

const EASY_I18N = {
  de: {
    title: "Easy Notes",
    add: "Neu",
    search: "Notizen durchsuchen",
    placeholder: "Notiz schreiben",
    del: "Notiz löschen",
    color: "Farbe wählen",
    remind: "Erinnerung festlegen",
    remindRemove: "Erinnerung entfernen",
    in15: "In 15 Min",
    in1h: "In 1 Std",
    tomorrow: "Morgen 09:00",
    due: "Erinnerung fällig",
    snooze: "{n} Min später",
    done: "Erledigt",
    dueBadge: "{n} fällig",
    drag: "Verschieben (ziehen oder Pfeiltasten)",
    edited: "Bearbeitet",
    empty: "Noch keine Notizen. Mit „Neu“ legst du die erste an.",
    noResults: "Keine Treffer für „{q}“.",
    noInCat: "Keine Notizen in „{c}“.",
    emptyNote: "(leere Notiz)",
    notifyTitle: "Easy Notes: Erinnerung",
    notifyError: "Die Benachrichtigung konnte nicht erstellt werden.",
    loadError: "Die Notizen konnten nicht geladen werden. Lade die Seite neu.",
    readOnly: "Nur lesen",
    readOnlyHint: "Gemeinsame Notizen können nur Administratoren ändern.",
    sharedUnsupported:
      "Diese Home-Assistant-Version kennt den gemeinsamen Speicher noch nicht. Aktualisiere Home Assistant oder wähle im Card-Editor „Pro Benutzer“.",
    sharedNoAdmin: "Speichern im gemeinsamen Speicher ist nur für Administratoren erlaubt.",
    migrateText: "Der gemeinsame Speicher ist noch leer. Du hast {n} in deinem persönlichen Speicher.",
    migrateBtn: "In den gemeinsamen Speicher übernehmen",
    migrateDismiss: "Leer starten",
    migrated: "{n} übernommen. Deine persönlichen Notizen bleiben zusätzlich erhalten.",
    countFiltered: "{n} von {t} Notizen",
    migrateTextSome: "{n} aus deinem persönlichen Speicher fehlen im gemeinsamen Speicher.",
    migrateBtnSome: "Fehlende übernehmen",
    migrateHide: "Nicht mehr anzeigen",
    migrateRo:
      "Du hast {n} in deinem persönlichen Speicher. Sie sind nicht verloren: Sie erscheinen, wenn die Card auf „Pro Benutzer“ (storage: user) steht.",
    visibility: "Sichtbar für",
    visAll: "Alle Benutzer",
    visOnlyAdmins: "Nur Administratoren",
    visAdminsHint: "Administratoren sehen immer alle Notizen.",
    visNoUsers: "Es gibt keine Benutzer ohne Admin-Rechte.",
    visUsersError: "Die Benutzerliste konnte nicht geladen werden.",
    visLoading: "Benutzer werden geladen …",
    saveError: "Die Notizen konnten nicht gespeichert werden. Die nächste Änderung versucht es erneut.",
    // Kategorien
    cats: "Kategorien festlegen",
    catAdd: "Kategorie eingeben",
    catAddBtn: "Hinzufügen",
    catRemove: "Kategorie „{c}“ entfernen",
    catAll: "Alle",
    catFilter: "Nach Kategorie filtern",
    catShow: "Notizen in „{c}“ anzeigen",
    catPrev: "Kategorien nach links scrollen",
    catNext: "Kategorien nach rechts scrollen",
    catPick: "Vorhandene wählen …",
    catPickLabel: "Vorhandene Kategorie wählen",
    edCats: "Kategorien",
    // Board
    viewBoard: "Board-Ansicht",
    boardNone: "Ohne Kategorie",
    boardNewCat: "Neue Kategorie anlegen",
    boardNewCatBtn: "Kategorie anlegen",
    boardAddNote: "Neue Notiz in „{c}“",
    boardAddNoteNone: "Neue Notiz ohne Kategorie",
    boardUp: "Kategorie nach oben",
    boardDown: "Kategorie nach unten",
    boardDelete: "Leere Kategorie „{c}“ entfernen",
    boardDrop: "Notizen hierher ziehen",
    boardEmptyLane: "Keine Notizen",
    boardDrag: "Verschieben (ziehen; Pfeiltasten links/rechts = Reihenfolge, hoch/runter = Kategorie)",
    boardOpen: "Zum Bearbeiten öffnen",
    boardMenu: "Werkzeuge",
    imgAlt: "Screenshot",
    imgNote: "Bild",
    imgUploading: "Bild wird hochgeladen …",
    imgUploaded: "Bild eingefügt.",
    imgNoAdmin: "Bilder hochladen können nur Administratoren.",
    imgError: "Das Bild konnte nicht hochgeladen werden. Bilder werden im Medienordner von Home Assistant gespeichert (Medien > Lokale Medien).",
    imgTooBig: "Das Bild ist zu groß (höchstens 20 MB).",
    delImgs: "Die zugehörigen Bilder ({x}) werden auch aus dem Medienordner von Home Assistant gelöscht.",
    delImgsKeep: "Die zugehörigen Bilder ({x}) bleiben im Medienordner von Home Assistant („Easy Notes Pictures“) liegen – löschen können sie nur Administratoren.",
    imgsKept: "{x} Bild(er) der Notiz liegen weiter im Medienordner von Home Assistant („Easy Notes Pictures“). Löschen können sie nur Administratoren.",
    imgsDeleteFail: "{x} Bild(er) konnten nicht gelöscht werden und liegen weiter im Medienordner („Easy Notes Pictures“).",
    exportZipImg: "Mit Bildern exportieren (ZIP)",
    exportingImgs: "Bilder werden gesammelt …",
    exportedZipImg: "{n} exportiert, dazu {x} Bild(er).",
    exportImgFailed: "{x} Bild(er) konnten nicht gelesen werden und fehlen im Export.",
    importedImages: "{x} Bild(er) übernommen.",
    importImgSkipped: "{x} Bild(er) nicht übernommen – Bilder hochladen können nur Administratoren.",
    importImgFailed: "{x} Bild(er) konnten nicht hochgeladen werden.",
    menuDeleteQ: "Notiz wirklich löschen?",
    menuDeleteYes: "Löschen",
    boardHint: "Lege Kategorien an. Jede Kategorie wird eine Zeile, Notizen verschiebst du per Drag & Drop.",
    boardExists: "Die Kategorie „{c}“ gibt es schon.",
    // Ansichten
    viewGroup: "Ansicht",
    viewNotes: "Notizansicht",
    viewGraph: "Netzansicht",
    graphHint: "Gib Notizen Kategorien, dann verbinden sie sich im Netz.",
    openNote: "Notiz öffnen",
    showNotes: "Notizen anzeigen",
    layoutGroup: "Darstellung",
    layoutTiles: "Kachelansicht",
    layoutList: "Listenansicht",
    listLabel: "Notizen",
    dblNote: "Doppelklick öffnet die Notiz",
    dblCat: "Doppelklick zeigt die Notizen",
    close: "Schließen",
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    fit: "Alles einpassen",
    // Sichern
    backup: "Sichern und wiederherstellen",
    exportFile: "Als eine Markdown-Datei exportieren",
    exportZip: "Als einzelne Dateien exportieren (ZIP)",
    exportCopy: "Als Markdown kopieren",
    importFile: "Markdown-Dateien oder ZIP importieren",
    importDir: "Ordner importieren (.md)",
    importedFiles: "{f} Dateien gelesen.",
    importFailedFiles: "{x} Dateien konnten nicht gelesen werden.",
    importTooBigFiles: "{x} Dateien waren größer als 2 MB und wurden übersprungen.",
    exported: "{n} exportiert.",
    exportedZip: "{n} als einzelne Markdown-Dateien in einer ZIP-Datei exportiert.",
    copied: "{n} als Markdown in die Zwischenablage kopiert.",
    copyError: "Kopieren ist hier nicht möglich. Nutze den Export als Datei.",
    imported: "Import abgeschlossen: {a} neu, {u} aktualisiert.",
    importedSkipped: "{s} doppelt und übersprungen.",
    importEmpty: "In der Datei wurden keine Notizen gefunden.",
    importError: "Die Datei konnte nicht gelesen werden.",
    importTooBig: "Die Datei ist zu groß (maximal 2 MB).",
    mdExportedAt: "Exportiert am",
    mdHint: "Wiederherstellen: Easy Notes Card > Menü (⋮) > Markdown-Dateien importieren.",
    mdCategories: "Kategorien",
    mdColor: "Farbe",
    mdReminder: "Erinnerung",
    showMore: "{n} weitere anzeigen",
    showLess: "Weniger anzeigen",
    // Papierkorb, Archiv, Verlauf
    undo: "Rückgängig",
    trashed: "{n} in den Papierkorb gelegt.",
    trash: "Papierkorb",
    trashHint: "Gelöschte Notizen bleiben {d} Tage hier, danach werden sie endgültig gelöscht.",
    trashEmpty: "Der Papierkorb ist leer.",
    trashDaysLeft: ["noch 1 Tag", "noch {n} Tage"],
    trashDeletedOn: "Gelöscht: {d}",
    trashRestore: "Wiederherstellen",
    trashForever: "Endgültig löschen",
    trashClear: "Papierkorb leeren",
    trashClearQ: "Wirklich alles endgültig löschen? Auch die Bilder dieser Notizen werden gelöscht.",
    trashError: "Der Papierkorb ist nicht erreichbar. Es wurde nichts gelöscht.",
    restored: "{n} wiederhergestellt.",
    archive: "Archiv",
    archiveAdd: "Archivieren",
    archiveRemove: "Aus dem Archiv holen",
    archived: "{n} archiviert.",
    unarchived: "{n} aus dem Archiv geholt.",
    archiveMode: "Archiv: {n}",
    archiveBack: "Zurück zu den Notizen",
    archiveEmpty: "Das Archiv ist leer.",
    history: "Versionsverlauf",
    historyEmpty: "Noch keine früheren Stände. Ab jetzt merkt sich die Card die letzten 10.",
    historyRestore: "Diesen Stand wiederherstellen",
    historyRestored: "Früherer Stand wiederhergestellt. Der bisherige Text liegt im Verlauf.",
    historyError: "Der Versionsverlauf konnte nicht geladen werden.",
    by: "von {u}",
    editedTitle: "Zuletzt geändert: {d}",
    justNow: "gerade eben",
    // Notiz-Menü
    noteMenu: "Weitere Funktionen",
    pin: "Anheften",
    unpin: "Lösen",
    pinned: "Angeheftet",
    read: "Lesemodus",
    print: "Drucken / als PDF speichern",
    printAll: "Alle drucken / als PDF speichern",
    printApp: "Drucken geht in der Home-Assistant-App nicht. Öffne das Dashboard im Browser.",
    printError: "Die Druckansicht konnte nicht geöffnet werden.",
    qr: "QR-Code anzeigen",
    qrHint: "Mit der Kamera oder einer QR-Code-App scannen: Der Notiztext landet auf dem Handy.",
    qrCut: "Die Notiz ist für einen QR-Code zu lang. Er enthält nur den Anfang.",
    prev: "Vorherige Notiz",
    next: "Nächste Notiz",
    // Vorlagen
    templates: "Neue Notiz aus Vorlage",
    tplBlank: "Leere Notiz",
    tplSave: "Als Vorlage speichern",
    tplSaved: "Vorlage „{c}“ gespeichert. Du findest sie neben „Neu“.",
    tplOwn: "Eigene Vorlagen",
    tplDelete: "Vorlage „{c}“ löschen",
    tplError: "Die Vorlagen konnten nicht gespeichert werden.",
    // Checklisten
    taskProgress: "{d} von {t} erledigt",
    taskHide: "Erledigte ausblenden",
    taskShow: "Erledigte einblenden",
    taskSort: "Erledigte ans Ende sortieren",
    taskReset: "Alle Haken entfernen",
    taskDrag: "Punkt verschieben (ziehen oder Pfeiltasten)",
    // Sortieren und filtern
    filters: "Sortieren und filtern",
    sort: "Sortierung",
    sorts: { manual: "Eigene Reihenfolge", created: "Neueste zuerst", updated: "Zuletzt geändert", reminder: "Nach Erinnerung", color: "Nach Farbe", alpha: "Alphabetisch" },
    layoutPick: "Darstellung",
    layoutMasonry: "Gestapelt (lückenlos)",
    layoutCompact: "Kompakt (nur Titel)",
    fReminder: "Mit Erinnerung",
    fImages: "Mit Bildern",
    fOpen: "Offene Punkte",
    fPinned: "Angeheftet",
    fColor: "Farbe: {c}",
    fTag: "Schlagwort {c}",
    fReset: "Zurücksetzen",
    noFilterHits: "Keine Notiz passt zu diesem Filter.",
    // Mehrfachauswahl
    select: "Mehrere auswählen",
    selCount: "{n} ausgewählt",
    selAll: "Alle",
    selDone: "Fertig",
    selCat: "Kategorie …",
    selCatAdd: "Kategorie hinzufügen",
    selCatMove: "Verschieben nach (ersetzt andere)",
    selCatNone: "Ohne Kategorie",
    selColor: "Farbe …",
    selExport: "Als Markdown exportieren",
    // Live-Werte und Aktionen
    liveMissing: "Entität {e} nicht gefunden",
    actionRun: "Aktion ausführen: {a}",
    actionSure: "{l} – sicher?",
    actionDone: "Ausgeführt: {l}",
    actionError: "Die Aktion {a} konnte nicht ausgeführt werden.",
    insLive: "Live-Wert einer Entität einfügen",
    insAction: "Knopf für eine Aktion einfügen",
    insSearch: "Entität suchen (Name oder ID)",
    insNone: "Keine Entität gefunden.",
    insAttr: "Zustand",
    insLabel: "Beschriftung",
    insBtn: "Einfügen",
    // Wiederholung und Kalender
    repeat: "Wiederholen",
    repeats: { none: "Nicht wiederholen", daily: "Täglich", weekdays: "Montag bis Freitag", weekly: "Wöchentlich", biweekly: "Alle 2 Wochen", monthly: "Monatlich", yearly: "Jährlich" },
    nextRemind: "Nächste Erinnerung: {d}",
    calHint: "Wird auch in den Kalender „{c}“ eingetragen.",
    calError: "Der Termin konnte nicht in den Kalender eingetragen werden.",
    calDelError: "Der Termin konnte nicht aus dem Kalender entfernt werden. Lösche ihn dort bitte von Hand.",
    // Diashow
    kiosk: "Diashow",
    kioskEmpty: "Keine Notizen für die Diashow.",
    kioskPause: "Anhalten",
    kioskPlay: "Weiter abspielen",
    kioskExit: "Diashow beenden",
    menu: "Menü",
    menuNotes: "Notizen",
    // Markdown und Editor
    editInline: "Zum Bearbeiten tippen",
    openEditor: "Im Editor öffnen",
    editorTitle: "Notiz bearbeiten",
    write: "Schreiben",
    preview: "Vorschau",
    save: "Speichern",
    cancel: "Abbrechen",
    discardQ: "Ungespeicherte Änderungen verwerfen?",
    discard: "Verwerfen",
    keepEditing: "Weiter bearbeiten",
    previewEmpty: "Noch kein Text.",
    toolbar: "Formatierung",
    saveHint: "Strg+S speichert",
    linkText: "Linktext",
    codePh: "Code",
    textPh: "Text",
    fmt: {
      h1: "Überschrift 1",
      h2: "Überschrift 2",
      h3: "Überschrift 3",
      text: "Normaler Text",
      bold: "Fett (Strg+B)",
      italic: "Kursiv (Strg+I)",
      strike: "Durchgestrichen",
      code: "Code",
      ul: "Aufzählung",
      ol: "Nummerierte Liste",
      task: "Checkliste",
      quote: "Zitat",
      codeblock: "Codeblock",
      link: "Link (Strg+K)",
      hr: "Trennlinie",
      image: "Bild einfügen (oder Screenshot mit Strg+V einfügen)",
    },
    nNotes: ["1 Notiz", "{n} Notizen"],
    nCats: ["1 Kategorie", "{n} Kategorien"],
    colors: { yellow: "Gelb", orange: "Orange", pink: "Pink", purple: "Lila", blue: "Blau", teal: "Türkis", green: "Grün", grey: "Grau" },
    colorCustom: "Eigene Farbe",
  },
  en: {
    title: "Easy Notes",
    add: "New",
    search: "Search notes",
    placeholder: "Write a note",
    del: "Delete note",
    color: "Choose color",
    remind: "Set reminder",
    remindRemove: "Remove reminder",
    in15: "In 15 min",
    in1h: "In 1 hour",
    tomorrow: "Tomorrow 09:00",
    due: "Reminder due",
    snooze: "Snooze {n} min",
    done: "Done",
    dueBadge: "{n} due",
    drag: "Move (drag or arrow keys)",
    edited: "Edited",
    empty: "No notes yet. Select “New” to write your first one.",
    noResults: "No matches for “{q}”.",
    noInCat: "No notes in “{c}”.",
    emptyNote: "(empty note)",
    notifyTitle: "Easy Notes: reminder",
    notifyError: "The notification could not be created.",
    loadError: "The notes could not be loaded. Reload the page.",
    readOnly: "Read only",
    readOnlyHint: "Only administrators can change shared notes.",
    sharedUnsupported:
      "This Home Assistant version does not support shared storage yet. Update Home Assistant or choose “Per user” in the card editor.",
    sharedNoAdmin: "Only administrators can save to the shared storage.",
    migrateText: "The shared storage is still empty. You have {n} in your personal storage.",
    migrateBtn: "Copy to shared storage",
    migrateDismiss: "Start empty",
    migrated: "Copied {n}. Your personal notes are kept as well.",
    countFiltered: "{n} of {t} notes",
    migrateTextSome: "{n} from your personal storage are missing in the shared storage.",
    migrateBtnSome: "Copy missing notes",
    migrateHide: "Don't show again",
    migrateRo:
      "You have {n} in your personal storage. They are not lost: they show up when the card is set to “Per user” (storage: user).",
    visibility: "Visible to",
    visAll: "All users",
    visOnlyAdmins: "Administrators only",
    visAdminsHint: "Administrators always see all notes.",
    visNoUsers: "There are no users without admin rights.",
    visUsersError: "The user list could not be loaded.",
    visLoading: "Loading users …",
    saveError: "The notes could not be saved. The next change will try again.",
    cats: "Set categories",
    catAdd: "Type a category",
    catAddBtn: "Add",
    catRemove: "Remove category “{c}”",
    catAll: "All",
    catFilter: "Filter by category",
    catShow: "Show notes in “{c}”",
    catPrev: "Scroll categories left",
    catNext: "Scroll categories right",
    catPick: "Choose existing …",
    catPickLabel: "Choose an existing category",
    edCats: "Categories",
    viewBoard: "Board view",
    boardNone: "No category",
    boardNewCat: "Create a new category",
    boardNewCatBtn: "Create category",
    boardAddNote: "New note in “{c}”",
    boardAddNoteNone: "New note without category",
    boardUp: "Move category up",
    boardDown: "Move category down",
    boardDelete: "Remove empty category “{c}”",
    boardDrop: "Drag notes here",
    boardEmptyLane: "No notes",
    boardDrag: "Move (drag; left/right arrow keys = order, up/down = category)",
    boardOpen: "Open to edit",
    boardMenu: "Tools",
    imgAlt: "Screenshot",
    imgNote: "Image",
    imgUploading: "Uploading image …",
    imgUploaded: "Image inserted.",
    imgNoAdmin: "Only administrators can upload images.",
    imgError: "The image could not be uploaded. Images are stored in the Home Assistant media folder (Media > Local media).",
    imgTooBig: "The image is too large (max. 20 MB).",
    delImgs: "Its images ({x}) are deleted from the Home Assistant media folder as well.",
    delImgsKeep: "Its images ({x}) stay in the Home Assistant media folder (“Easy Notes Pictures”) – only administrators can delete them.",
    imgsKept: "{x} image(s) of the note stay in the Home Assistant media folder (“Easy Notes Pictures”). Only administrators can delete them.",
    imgsDeleteFail: "{x} image(s) could not be deleted and stay in the media folder (“Easy Notes Pictures”).",
    exportZipImg: "Export with images (ZIP)",
    exportingImgs: "Collecting images …",
    exportedZipImg: "Exported {n} and {x} image(s).",
    exportImgFailed: "{x} image(s) could not be read and are missing from the export.",
    importedImages: "{x} image(s) imported.",
    importImgSkipped: "{x} image(s) not imported – only administrators can upload images.",
    importImgFailed: "{x} image(s) could not be uploaded.",
    menuDeleteQ: "Delete this note?",
    menuDeleteYes: "Delete",
    boardHint: "Create categories. Every category becomes a row, and you move notes by drag & drop.",
    boardExists: "The category “{c}” already exists.",
    viewGroup: "View",
    viewNotes: "Notes view",
    viewGraph: "Graph view",
    graphHint: "Give notes categories to connect them in the graph.",
    openNote: "Open note",
    showNotes: "Show notes",
    layoutGroup: "Layout",
    layoutTiles: "Tile view",
    layoutList: "List view",
    listLabel: "Notes",
    dblNote: "Double-click opens the note",
    dblCat: "Double-click shows the notes",
    close: "Close",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Fit to view",
    backup: "Back up and restore",
    exportFile: "Export as one Markdown file",
    exportZip: "Export as separate files (ZIP)",
    exportCopy: "Copy as Markdown",
    importFile: "Import Markdown files or ZIP",
    importDir: "Import folder (.md)",
    importedFiles: "Read {f} files.",
    importFailedFiles: "{x} files could not be read.",
    importTooBigFiles: "{x} files were larger than 2 MB and were skipped.",
    exported: "Exported {n}.",
    exportedZip: "Exported {n} as separate Markdown files in a ZIP file.",
    copied: "Copied {n} to the clipboard as Markdown.",
    copyError: "Copying is not possible here. Use the file export instead.",
    imported: "Import finished: {a} new, {u} updated.",
    importedSkipped: "{s} duplicates skipped.",
    importEmpty: "No notes were found in the file.",
    importError: "The file could not be read.",
    importTooBig: "The file is too large (2 MB maximum).",
    mdExportedAt: "Exported on",
    mdHint: "Restore: Easy Notes card > Menu (⋮) > Import Markdown files.",
    mdCategories: "Categories",
    mdColor: "Color",
    mdReminder: "Reminder",
    showMore: "Show {n} more",
    showLess: "Show less",
    editInline: "Tap to edit",
    openEditor: "Open in editor",
    editorTitle: "Edit note",
    write: "Write",
    preview: "Preview",
    save: "Save",
    cancel: "Cancel",
    discardQ: "Discard unsaved changes?",
    discard: "Discard",
    keepEditing: "Keep editing",
    previewEmpty: "No text yet.",
    toolbar: "Formatting",
    saveHint: "Ctrl+S saves",
    linkText: "Link text",
    codePh: "code",
    textPh: "text",
    fmt: {
      h1: "Heading 1",
      h2: "Heading 2",
      h3: "Heading 3",
      text: "Normal text",
      bold: "Bold (Ctrl+B)",
      italic: "Italic (Ctrl+I)",
      strike: "Strikethrough",
      code: "Code",
      ul: "Bulleted list",
      ol: "Numbered list",
      task: "Checklist",
      quote: "Quote",
      codeblock: "Code block",
      link: "Link (Ctrl+K)",
      hr: "Divider",
      image: "Insert image (or paste a screenshot with Ctrl+V)",
    },
    // Trash, archive, history
    undo: "Undo",
    trashed: "{n} moved to trash.",
    trash: "Trash",
    trashHint: "Deleted notes stay here for {d} days, then they are removed for good.",
    trashEmpty: "The trash is empty.",
    trashDaysLeft: ["1 day left", "{n} days left"],
    trashDeletedOn: "Deleted: {d}",
    trashRestore: "Restore",
    trashForever: "Delete for good",
    trashClear: "Empty trash",
    trashClearQ: "Really delete everything for good? The images of these notes are deleted as well.",
    trashError: "The trash cannot be reached. Nothing was deleted.",
    restored: "{n} restored.",
    archive: "Archive",
    archiveAdd: "Archive",
    archiveRemove: "Move out of archive",
    archived: "{n} archived.",
    unarchived: "{n} moved out of the archive.",
    archiveMode: "Archive: {n}",
    archiveBack: "Back to the notes",
    archiveEmpty: "The archive is empty.",
    history: "Version history",
    historyEmpty: "No earlier versions yet. From now on the card remembers the last 10.",
    historyRestore: "Restore this version",
    historyRestored: "Earlier version restored. The previous text is in the history.",
    historyError: "The version history could not be loaded.",
    by: "by {u}",
    editedTitle: "Last changed: {d}",
    justNow: "just now",
    // Note menu
    noteMenu: "More options",
    pin: "Pin",
    unpin: "Unpin",
    pinned: "Pinned",
    read: "Reading mode",
    print: "Print / save as PDF",
    printAll: "Print all / save as PDF",
    printApp: "Printing is not possible in the Home Assistant app. Open the dashboard in a browser.",
    printError: "The print view could not be opened.",
    qr: "Show QR code",
    qrHint: "Scan it with the camera or a QR code app to get the note text on your phone.",
    qrCut: "The note is too long for a QR code. It only contains the beginning.",
    prev: "Previous note",
    next: "Next note",
    // Templates
    templates: "New note from template",
    tplBlank: "Blank note",
    tplSave: "Save as template",
    tplSaved: "Template “{c}” saved. You find it next to “New”.",
    tplOwn: "Your templates",
    tplDelete: "Delete template “{c}”",
    tplError: "The templates could not be saved.",
    // Checklists
    taskProgress: "{d} of {t} done",
    taskHide: "Hide completed",
    taskShow: "Show completed",
    taskSort: "Move completed to the end",
    taskReset: "Uncheck all",
    taskDrag: "Move item (drag or arrow keys)",
    // Sort and filter
    filters: "Sort and filter",
    sort: "Sort by",
    sorts: { manual: "My order", created: "Newest first", updated: "Last changed", reminder: "By reminder", color: "By color", alpha: "Alphabetical" },
    layoutPick: "Layout",
    layoutMasonry: "Stacked (no gaps)",
    layoutCompact: "Compact (titles only)",
    fReminder: "With reminder",
    fImages: "With images",
    fOpen: "Open items",
    fPinned: "Pinned",
    fColor: "Color: {c}",
    fTag: "Tag {c}",
    fReset: "Reset",
    noFilterHits: "No note matches this filter.",
    // Multi-select
    select: "Select several",
    selCount: "{n} selected",
    selAll: "All",
    selDone: "Done",
    selCat: "Category …",
    selCatAdd: "Add category",
    selCatMove: "Move to (replaces others)",
    selCatNone: "No category",
    selColor: "Color …",
    selExport: "Export as Markdown",
    // Live values and actions
    liveMissing: "Entity {e} not found",
    actionRun: "Run action: {a}",
    actionSure: "{l} – sure?",
    actionDone: "Done: {l}",
    actionError: "The action {a} could not be run.",
    insLive: "Insert live value of an entity",
    insAction: "Insert button for an action",
    insSearch: "Search entity (name or ID)",
    insNone: "No entity found.",
    insAttr: "State",
    insLabel: "Label",
    insBtn: "Insert",
    // Repeat and calendar
    repeat: "Repeat",
    repeats: { none: "Do not repeat", daily: "Daily", weekdays: "Monday to Friday", weekly: "Weekly", biweekly: "Every 2 weeks", monthly: "Monthly", yearly: "Yearly" },
    nextRemind: "Next reminder: {d}",
    calHint: "Also added to the calendar “{c}”.",
    calError: "The event could not be added to the calendar.",
    calDelError: "The event could not be removed from the calendar. Please delete it there.",
    // Slideshow
    kiosk: "Slideshow",
    kioskEmpty: "No notes for the slideshow.",
    kioskPause: "Pause",
    kioskPlay: "Resume",
    kioskExit: "End slideshow",
    menu: "Menu",
    menuNotes: "Notes",
    nNotes: ["1 note", "{n} notes"],
    nCats: ["1 category", "{n} categories"],
    colors: { yellow: "Yellow", orange: "Orange", pink: "Pink", purple: "Purple", blue: "Blue", teal: "Teal", green: "Green", grey: "Grey" },
    colorCustom: "Custom color",
  },
};

// Mitgelieferte Vorlagen
const EASY_TEMPLATES = {
  de: [
    { icon: "shopping", name: "Einkaufsliste", color: "green", text: "# Einkaufsliste\n\n- [ ] Brot\n- [ ] Milch\n- [ ] Obst und Gemüse\n- [ ] " },
    {
      icon: "week",
      name: "Wochenplan",
      color: "blue",
      text: "# Wochenplan KW {kw}\n\n| Tag | Was steht an? |\n|---|---|\n| Mo | |\n| Di | |\n| Mi | |\n| Do | |\n| Fr | |\n| Sa | |\n| So | |",
    },
    {
      icon: "service",
      name: "Wartungsprotokoll",
      color: "orange",
      text: "# Wartungsprotokoll\n\n**Gerät:** \n**Letzte Wartung:** {datum}\n\n- [ ] Filter reinigen\n- [ ] Sichtprüfung\n- [ ] Funktion testen\n\n**Bemerkung:** ",
    },
  ],
  en: [
    { icon: "shopping", name: "Shopping list", color: "green", text: "# Shopping list\n\n- [ ] Bread\n- [ ] Milk\n- [ ] Fruit and vegetables\n- [ ] " },
    {
      icon: "week",
      name: "Weekly plan",
      color: "blue",
      text: "# Weekly plan, week {week}\n\n| Day | What's on? |\n|---|---|\n| Mon | |\n| Tue | |\n| Wed | |\n| Thu | |\n| Fri | |\n| Sat | |\n| Sun | |",
    },
    {
      icon: "service",
      name: "Maintenance log",
      color: "orange",
      text: "# Maintenance log\n\n**Device:** \n**Last service:** {date}\n\n- [ ] Clean filter\n- [ ] Visual check\n- [ ] Test function\n\n**Remarks:** ",
    },
  ],
};

// Druckansicht (unabhängig vom Theme, immer dunkle Schrift auf Weiß)
const EASY_PRINT_COLORS = {
  yellow: "#facc15", orange: "#fb923c", pink: "#f472b6", purple: "#a78bfa",
  blue: "#38bdf8", teal: "#2dd4bf", green: "#4ade80", grey: "#9ca3af",
};
const EASY_PRINT_CSS = `
  @page { margin: 16mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font: 11.5pt/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #111; background: #fff; overflow-wrap: anywhere; }
  h1.doc { margin: 0 0 14px; font-size: 20pt; }
  article { margin: 0 0 18px; padding: 4px 0 6px 14px; border-left: 5px solid var(--c); }
  h1, h2, h3, h4, h5, h6, .note-title { margin: 6px 0; line-height: 1.25; break-after: avoid; }
  h1 { font-size: 17pt; } h2 { font-size: 14.5pt; } h3 { font-size: 12.5pt; }
  .note-title { font-size: 14.5pt; font-weight: 700; padding-bottom: 4px; border-bottom: 1px solid #ccc; }
  p, ul, ol, pre, blockquote, .table-wrap { margin: 0 0 8px; }
  ul, ol { padding-left: 22px; }
  li { break-inside: avoid; }
  li.task { list-style: none; margin-left: -20px; display: grid; grid-template-columns: auto 1fr; column-gap: 8px; }
  li.task > ul, li.task > ol { grid-column: 2; }
  li.task input { margin: 4px 0 0; }
  li.task.done > span { text-decoration: line-through; color: #666; }
  code { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: .9em; background: #f0f0f0; padding: 1px 4px; border-radius: 4px; }
  pre { padding: 8px 10px; background: #f4f4f4; border-radius: 6px; white-space: pre-wrap; } pre code { padding: 0; background: none; }
  blockquote { padding-left: 10px; border-left: 3px solid #bbb; color: #444; }
  table { border-collapse: collapse; width: 100%; } th, td { border: 1px solid #bbb; padding: 4px 8px; text-align: left; vertical-align: top; min-height: 1.6em; }
  hr { border: none; border-top: 1px solid #ccc; } a { color: inherit; }
  img { max-width: 100%; max-height: 200mm; break-inside: avoid; }
  button { font: inherit; color: inherit; background: none; border: none; padding: 0; } .live { font-weight: 600; }
  footer { margin-top: 6px; font-size: 9pt; color: #666; }
`;

function easyUid() {
  try {
    if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  } catch (_) {
    /* ignore */
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function easyToLocalInput(d) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

// Kategorien säubern: trimmen, Länge begrenzen, ohne Doppelte (Groß/Klein egal)
function easyCleanCats(list) {
  const out = [];
  const seen = new Set();
  for (const raw of Array.isArray(list) ? list : []) {
    const c = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    const k = c.toLowerCase();
    if (!c || seen.has(k)) continue;
    seen.add(k);
    out.push(c);
    if (out.length >= 12) break;
  }
  return out;
}

// Festgelegte Kategorien (Board-Zeilen): wie oben, aber Reihenfolge zählt und mehr erlaubt
function easyCleanCatList(list) {
  const out = [];
  const seen = new Set();
  for (const raw of Array.isArray(list) ? list : []) {
    const c = String(raw ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
    const k = c.toLowerCase();
    if (!c || seen.has(k)) continue;
    seen.add(k);
    out.push(c);
    if (out.length >= EASY_MAX_CAT_LIST) break;
  }
  return out;
}

// ---------- Zusammenführen (mehrere Geräte / Browser) ----------
// Vergleichbarer Text einer Notiz: feste Schlüsselreihenfolge, leere Werte weg
function easyNoteSig(n) {
  const out = {};
  for (const k of Object.keys(n || {}).sort()) {
    const v = n[k];
    if (v === undefined || v === null) continue;
    out[k] = v;
  }
  return JSON.stringify(out);
}

function easyClone(list) {
  return (list || []).map((n) => JSON.parse(JSON.stringify(n)));
}

// Reihenfolge zusammensetzen: Gerüst-Liste, fehlende Einträge hinter ihren Vorgänger
// aus ihrer eigenen Liste einsortieren (sonst an den Anfang)
function easyMergeOrder(skeleton, others, otherOrder) {
  const out = [...skeleton];
  for (const id of otherOrder) {
    if (!others.has(id) || out.includes(id)) continue;
    const idx = otherOrder.indexOf(id);
    let pos = 0;
    for (let i = idx - 1; i >= 0; i--) {
      const p = out.indexOf(otherOrder[i]);
      if (p >= 0) {
        pos = p + 1;
        break;
      }
    }
    out.splice(pos, 0, id);
  }
  return out;
}

// 3-Wege-Zusammenführung: base = zuletzt geladener/gespeicherter Stand,
// local = Stand in dieser Card, remote = aktueller Stand im Speicher.
// Lokale Änderungen gewinnen, Änderungen anderer Geräte bleiben erhalten.
function easyMergeNotes(base, local, remote) {
  const id = (n) => String(n.id);
  const B = new Map(base.map((n) => [id(n), n]));
  const L = new Map(local.map((n) => [id(n), n]));
  const R = new Map(remote.map((n) => [id(n), n]));
  const pick = new Map();
  for (const [k, n] of L) {
    const b = B.get(k);
    if (!b) {
      pick.set(k, n); // hier neu angelegt
    } else if (!R.has(k)) {
      // Woanders gelöscht: nur behalten, wenn hier inzwischen geändert
      if (easyNoteSig(n) !== easyNoteSig(b)) pick.set(k, n);
    } else if (easyNoteSig(n) === easyNoteSig(b)) {
      pick.set(k, R.get(k)); // hier unverändert: Stand des anderen Geräts übernehmen
    } else {
      pick.set(k, n); // hier geändert: lokaler Stand gewinnt
    }
  }
  // Woanders neu angelegte Notizen
  const added = new Set();
  for (const [k, n] of R) {
    if (!L.has(k) && !B.has(k)) {
      pick.set(k, n);
      added.add(k);
    }
  }
  // Reihenfolge: hat diese Card nicht umsortiert, gilt die Reihenfolge des Speichers
  const common = (list) => list.map(id).filter((k) => B.has(k) && L.has(k));
  const localMoved = common(local).join("\n") !== common(base).filter((k) => L.has(k)).join("\n");
  const localOrder = local.map(id).filter((k) => pick.has(k));
  const remoteOrder = remote.map(id).filter((k) => pick.has(k));
  let order;
  if (localMoved) {
    order = easyMergeOrder(localOrder, added, remote.map(id));
  } else {
    // Gerüst = Reihenfolge im Speicher; hier neue (oder woanders gelöschte, hier geänderte)
    // Notizen an ihre Stelle aus der lokalen Liste
    const localNew = new Set(localOrder.filter((k) => !B.has(k)));
    const skeleton = remoteOrder.filter((k) => !localNew.has(k));
    const rest = new Set(localOrder.filter((k) => !skeleton.includes(k)));
    order = easyMergeOrder(skeleton, rest, local.map(id));
  }
  return order.map((k) => pick.get(k));
}

// Festgelegte Kategorien zusammenführen (Groß-/Kleinschreibung egal)
function easyMergeCatList(base, local, remote) {
  const k = (c) => c.toLowerCase();
  const same = (a, b) => a.map(k).join("\n") === b.map(k).join("\n");
  if (same(local, base)) return [...remote];
  const baseSet = new Set(base.map(k));
  const remoteSet = new Set(remote.map(k));
  const localSet = new Set(local.map(k));
  // Lokale Liste, ohne woanders entfernte (falls hier nicht neu), plus woanders neue
  const out = local.filter((c) => !baseSet.has(k(c)) || remoteSet.has(k(c)));
  for (const c of remote) if (!baseSet.has(k(c)) && !localSet.has(k(c))) out.push(c);
  return easyCleanCatList(out);
}

// Markdown-Zeichen für kurze Beschriftungen entfernen
function easyPlain(line) {
  return String(line || "")
    .replace(/^\s{0,3}#{1,6}\s+/, "")
    .replace(/^(\s*>\s?)+/, "")
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // Bilder in Kurztexten weglassen
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__|~~|`/g, "")
    .trim();
}

// Lesbare Zeilen ohne Markdown-Zeichen (für Listenzeilen)
function easyPlainLines(text) {
  const out = [];
  let fence = false;
  for (const raw of String(text || "").split("\n")) {
    if (/^\s*(```|~~~)/.test(raw)) {
      fence = !fence;
      continue;
    }
    if (fence || /^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(raw)) continue;
    if (/^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(raw) && raw.includes("|")) continue;
    const p = easyPlain(raw).replace(/\|/g, " ").replace(/\s+/g, " ").trim();
    if (p) out.push(p);
  }
  return out;
}

function easyFirstLine(text, max = 28) {
  for (const raw of String(text || "").split("\n")) {
    if (/^\s*(```|~~~)/.test(raw)) continue;
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(raw)) continue;
    const p = easyPlain(raw);
    if (p) return p.length > max ? `${p.slice(0, max - 1)}…` : p;
  }
  return "";
}

// Einfacher YAML-Frontmatter-Leser für Wiki-Dateien (Obsidian, Wiki.js, Outline …)
function easyYamlScalar(v) {
  let s = String(v ?? "").trim();
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    try {
      return String(JSON.parse(s));
    } catch (_) {
      return s.slice(1, -1);
    }
  }
  if (s.length >= 2 && s.startsWith("'") && s.endsWith("'")) s = s.slice(1, -1).replace(/''/g, "'");
  return s;
}

function easyFrontmatter(src) {
  const m = /^---[ \t]*\n([\s\S]*?)\n(?:---|\.\.\.)[ \t]*(?:\n|$)/.exec(src);
  if (!m) return { meta: {}, body: src };
  const lines = m[1].split("\n");
  const KV = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/;
  const ITEM = /^\s*-\s+(.*)$/;
  // Nur echtes Frontmatter auswerten, nicht eine Trennlinie am Dateianfang
  const valid = lines.some((l) => KV.test(l)) && lines.every((l) => !l.trim() || KV.test(l) || ITEM.test(l) || /^\s+\S/.test(l) || l.trim().startsWith("#"));
  if (!valid) return { meta: {}, body: src };
  const meta = {};
  let key = null;
  for (const line of lines) {
    const kv = KV.exec(line);
    if (kv) {
      key = kv[1].toLowerCase();
      const v = kv[2].trim();
      if (!v) meta[key] = [];
      else if (/^\[.*\]$/.test(v)) meta[key] = v.slice(1, -1).split(",").map(easyYamlScalar).filter(Boolean);
      else meta[key] = easyYamlScalar(v);
      continue;
    }
    const item = ITEM.exec(line);
    if (item && key && Array.isArray(meta[key])) meta[key].push(easyYamlScalar(item[1]));
  }
  return { meta, body: src.slice(m[0].length) };
}

// Eine Markdown-Datei wird eine Notiz. Frontmatter liefert Titel, Kategorien und Datum.
function easyNoteFromFile(src, path = "") {
  const { meta, body } = easyFrontmatter(src);
  // Datei aus dem Easy-Notes-ZIP-Export: Text und Eigenschaften genau übernehmen
  if (typeof meta.easy_notes_id === "string" && meta.easy_notes_id) {
    const note = {
      id: meta.easy_notes_id,
      text: body.replace(/\n$/, ""),
      color: typeof meta.color === "string" ? meta.color : undefined,
      categories: Array.isArray(meta.tags) ? meta.tags : [],
      _exact: true,
    };
    if (typeof meta.reminder === "string" && meta.reminder) note.remind_at = meta.reminder;
    if (typeof meta.updated === "string" && meta.updated) note.updated = meta.updated;
    const pos = Number(meta.position);
    if (Number.isFinite(pos)) note._pos = pos;
    if (Array.isArray(meta.visible_to)) note.visible_to = meta.visible_to;
    for (const k of EASY_EXTRA_FIELDS) {
      const v = meta[k];
      if (typeof v === "string" && v) note[k] = v === "true" ? true : k === "repeat_day" ? Number(v) : v;
    }
    return note;
  }
  let text = body.replace(/^\s*\n/, "").replace(/\s+$/, "");
  const title = typeof meta.title === "string" ? meta.title.trim() : "";
  const firstLine = (text.split("\n").find((l) => l.trim()) || "").trim();
  if (title && !/^#{1,6}\s/.test(firstLine)) text = `# ${title}\n\n${text}`.trim();
  // Nur Trennlinien oder Leerzeilen: keine Notiz
  if (!text.replace(/^\s{0,3}([-*_])(\s*\1){2,}\s*$/gm, "").trim()) return null;

  let tags = meta.tags ?? meta.tag ?? meta.categories ?? meta.category ?? meta.kategorien ?? meta.kategorie ?? [];
  if (typeof tags === "string") tags = tags.includes(",") ? tags.split(",") : tags.split(/\s+/);
  const categories = (Array.isArray(tags) ? tags : []).map((t) => easyYamlScalar(t).replace(/^#/, "")).filter(Boolean);
  // Unterordner beim Ordner-Import als Kategorie (Ordner/Unterordner/Datei.md)
  const parts = String(path).split("/").filter(Boolean);
  if (parts.length >= 3) categories.push(parts[parts.length - 2]);

  const note = { text, categories };
  const when = meta.updated ?? meta.modified ?? meta.date ?? meta.created;
  if (typeof when === "string" && !isNaN(new Date(when).getTime())) note.updated = new Date(when).toISOString();
  return note;
}

// ==========================================
// ZIP: schreiben (unkomprimiert) und lesen (unkomprimiert oder Deflate), ohne Bibliothek
// ==========================================
const EASY_CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function easyCrc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = EASY_CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function easyConcat(parts) {
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

// files: [{ name, data: Uint8Array, date }] -> Uint8Array (ZIP)
function easyZip(files) {
  const enc = new TextEncoder();
  const parts = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = f.data;
    const crc = easyCrc32(data);
    const d = f.date instanceof Date && !isNaN(f.date) && f.date.getFullYear() >= 1980 ? f.date : new Date();
    const time = ((d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2)) & 0xffff;
    const day = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff;

    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // Dateinamen in UTF-8
    lv.setUint16(8, 0, true); // unkomprimiert
    lv.setUint16(10, time, true);
    lv.setUint16(12, day, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true);
    local.set(name, 30);

    const cen = new Uint8Array(46 + name.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, day, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    cen.set(name, 46);

    parts.push(local, data);
    central.push(cen);
    offset += local.length + data.length;
  }
  const cenSize = central.reduce((a, c) => a + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, cenSize, true);
  ev.setUint32(16, offset, true);
  return easyConcat([...parts, ...central, end]);
}

// ZIP lesen -> [{ name, method, raw, size, encrypted }]
function easyUnzip(buf) {
  const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Keine ZIP-Datei");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const out = [];
  for (let k = 0; k < count; k++) {
    if (p + 46 > u8.length || dv.getUint32(p, true) !== 0x02014b50) throw new Error("ZIP-Datei beschädigt");
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const usize = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true);
    const xlen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (name.endsWith("/")) continue;
    const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
    out.push({ name, method, raw: u8.subarray(start, start + csize), size: usize, encrypted: !!(flags & 1) });
  }
  return out;
}

async function easyInflateRaw(bytes) {
  if (typeof DecompressionStream === "undefined") throw new Error("Deflate wird von diesem Browser nicht unterstützt");
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  const reader = ds.readable.getReader();
  const chunks = [];
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  return easyConcat(chunks);
}

// Dateiname aus dem Notiztitel: lesbar, ohne verbotene Zeichen
function easyFileName(title, used) {
  let base = String(title || "")
    .replace(/[\\/:*?"<>|#\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60)
    .replace(/[. ]+$/, "");
  if (!base) base = "notiz";
  let name = `${base}.md`;
  let i = 2;
  while (used.has(name.toLowerCase())) name = `${base}-${i++}.md`;
  used.add(name.toLowerCase());
  return name;
}

// ==========================================
// MARKDOWN (sicher: baut DOM-Knoten, nie innerHTML mit Notiztext)
// ==========================================
const EASY_MD_SAFE_URL = /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i;
const MD_FENCE = /^\s{0,3}(`{3,}|~{3,})\s*([\w+#.-]*)/;
const MD_HEAD = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const MD_HR = /^\s{0,3}([-*_])(\s*\1){2,}\s*$/;
const MD_QUOTE = /^\s{0,3}>\s?(.*)$/;
const MD_LIST = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const MD_TSEP = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

function easyLink(url) {
  const a = document.createElement("a");
  a.href = url;
  if (/^https?:/i.test(url)) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  } else if (url.startsWith("/")) {
    // Interne HA-Pfade (z. B. /lovelace/0) ohne Neuladen öffnen
    a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return;
      e.preventDefault();
      history.pushState(null, "", url);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
    });
  }
  return a;
}

// Bild: Home-Assistant-Medien (/media/…) werden später mit signierter Adresse geladen,
// externe Bilder nur über http(s). Ein Klick öffnet das Bild in voller Größe.
function easyImage(alt, url) {
  const media = /^\/media\/[^?#]+$/.test(url) && !/(^|\/)\.\.(\/|$)/.test(url);
  if (!media && !/^https?:\/\//i.test(url)) return null;
  const a = document.createElement("a");
  a.className = "md-img-link";
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  const img = document.createElement("img");
  img.className = "md-img";
  img.alt = alt || "";
  img.loading = "lazy";
  img.decoding = "async";
  if (media) {
    img.dataset.mediaPath = url; // Adresse setzt die Card nach dem Signieren
  } else {
    img.src = url;
    img.referrerPolicy = "no-referrer";
    a.href = url;
  }
  a.appendChild(img);
  return a;
}

function easyMdInline(text, parent) {
  // 1 Escape, 2/3 Code, 4/5 Link, 6/7 Fett, 8 Durchgestrichen, 9/10 Kursiv, 11 URL, 12/13 Bild,
  // 14/15 Live-Wert, 16 Schlagwort
  const re =
    /\\([\\`*_{}[\]()#+\-.!~|>])|(`+)([^`]|[^`][\s\S]*?[^`])\2(?!`)|\[([^\]\n]+)\]\(([^)\s]+)\)|(\*\*|__)(?=\S)([\s\S]*?\S)\6|~~(?=\S)([\s\S]*?\S)~~|(\*|_)(?=\S)([\s\S]*?\S)\9|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"\]])|!\[([^\]\n]*)\]\(([^)\s]+)\)|\{\{\s*([a-z_][a-z0-9_]*\.[a-z0-9_]+)(?:\.([A-Za-z0-9_]+))?\s*\}\}|#([\p{L}_][\p{L}\p{N}_/-]{0,39})/gu;
  const push = (t) => {
    if (t) parent.appendChild(document.createTextNode(t));
  };
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    const start = m.index;
    const end = re.lastIndex;
    const marker = m[6] || m[9];
    // Unterstriche mitten im Wort (snake_case, entity_ids) nicht als Formatierung lesen
    if (marker && marker[0] === "_") {
      const before = text[start - 1];
      const after = text[end];
      if ((before && /\w/.test(before)) || (after && /\w/.test(after))) {
        re.lastIndex = start + 1;
        continue;
      }
    }
    // Schlagwort nur am Wortanfang, nicht in Links und nicht bei Farbwerten (#ff5722)
    if (m[16] !== undefined && ((start > 0 && !/[\s([,;:>"'*_~]/.test(text[start - 1])) || parent.closest("a") || !easyIsTag(m[16]))) {
      re.lastIndex = start + 1;
      continue;
    }
    push(text.slice(last, start));
    if (m[1] !== undefined) {
      push(m[1]);
    } else if (m[2]) {
      const c = document.createElement("code");
      const v = m[3];
      c.textContent = v.length > 2 && v.startsWith(" ") && v.endsWith(" ") ? v.slice(1, -1) : v;
      parent.appendChild(c);
    } else if (m[4] !== undefined) {
      const act = easyAction(m[5]);
      if (act) {
        // Knopf für eine HA-Aktion, ausgeführt von der Card (_runAction)
        const b = document.createElement("button");
        b.type = "button";
        b.className = "md-action";
        b.dataset.action = m[5];
        b.textContent = easyPlain(m[4]);
        parent.appendChild(b);
      } else if (EASY_MD_SAFE_URL.test(m[5])) {
        const a = easyLink(m[5]);
        easyMdInline(m[4], a);
        parent.appendChild(a);
      } else {
        easyMdInline(m[4], parent); // unsichere Adresse (z. B. javascript:) nur als Text
      }
    } else if (m[6]) {
      const b = document.createElement("strong");
      easyMdInline(m[7], b);
      parent.appendChild(b);
    } else if (m[8] !== undefined) {
      const d = document.createElement("del");
      easyMdInline(m[8], d);
      parent.appendChild(d);
    } else if (m[9]) {
      const i = document.createElement("em");
      easyMdInline(m[10], i);
      parent.appendChild(i);
    } else if (m[11]) {
      const a = easyLink(m[11]);
      a.textContent = m[11];
      parent.appendChild(a);
    } else if (m[13] !== undefined) {
      const im = easyImage(m[12], m[13]);
      if (im) parent.appendChild(im);
      else push(m[12]); // unsichere Adresse: nur der Alternativtext
    } else if (m[14] !== undefined) {
      // Live-Wert: den Zustand trägt die Card ein (_fillLive)
      const b = document.createElement("button");
      b.type = "button";
      b.className = "live";
      b.dataset.entity = m[14];
      if (m[15]) b.dataset.attr = m[15];
      b.textContent = m[14];
      parent.appendChild(b);
    } else if (m[16] !== undefined) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "md-tag";
      b.dataset.tag = m[16];
      b.textContent = `#${m[16]}`;
      parent.appendChild(b);
    }
    last = end;
  }
  push(text.slice(last));
}

function easyMdCells(line) {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const out = [];
  let cur = "";
  for (let k = 0; k < s.length; k++) {
    if (s[k] === "\\" && s[k + 1] === "|") {
      cur += "|";
      k++;
    } else if (s[k] === "|") {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += s[k];
    }
  }
  out.push(cur.trim());
  return out;
}

function easyMdIsTable(lines, i) {
  const next = lines[i + 1];
  return lines[i].includes("|") && next !== undefined && next.includes("|") && next.includes("-") && MD_TSEP.test(next);
}

function easyMdStartsBlock(lines, i) {
  const l = lines[i];
  return (
    MD_FENCE.test(l) || MD_HEAD.test(l) || MD_HR.test(l) || MD_QUOTE.test(l) || MD_LIST.test(l) || easyMdIsTable(lines, i)
  );
}

function easyMdTable(lines, i, parent) {
  const head = easyMdCells(lines[i]);
  const aligns = easyMdCells(lines[i + 1]).map((c) => {
    const l = c.startsWith(":");
    const r = c.endsWith(":");
    return l && r ? "center" : r ? "right" : l ? "left" : "";
  });
  const wrap = document.createElement("div");
  wrap.className = "table-wrap";
  const table = document.createElement("table");
  const thead = document.createElement("thead");
  const tr = document.createElement("tr");
  head.forEach((h, k) => {
    const th = document.createElement("th");
    if (aligns[k]) th.style.textAlign = aligns[k];
    easyMdInline(h, th);
    tr.appendChild(th);
  });
  thead.appendChild(tr);
  const tbody = document.createElement("tbody");
  i += 2;
  while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
    const cells = easyMdCells(lines[i]);
    const row = document.createElement("tr");
    head.forEach((_, k) => {
      const td = document.createElement("td");
      if (aligns[k]) td.style.textAlign = aligns[k];
      easyMdInline(cells[k] || "", td);
      row.appendChild(td);
    });
    tbody.appendChild(row);
    i++;
  }
  table.append(thead, tbody);
  wrap.appendChild(table);
  parent.appendChild(wrap);
  return i;
}

function easyMdList(lines, map, i, parent, opts) {
  const items = [];
  while (i < lines.length) {
    const l = lines[i];
    const m = MD_LIST.exec(l);
    if (m && !MD_HR.test(l)) {
      items.push({ indent: m[1].length, marker: m[2], text: m[3], line: map[i], extra: [] });
      i++;
      continue;
    }
    // Eingerückte Fortsetzungszeile gehört zum letzten Punkt
    if (items.length && l.trim() && /^\s{2,}/.test(l) && !MD_FENCE.test(l)) {
      items[items.length - 1].extra.push(l.trim());
      i++;
      continue;
    }
    break;
  }

  const newList = (ordered, marker, container) => {
    const list = document.createElement(ordered ? "ol" : "ul");
    const start = parseInt(marker, 10);
    if (ordered && start !== 1) list.start = start;
    container.appendChild(list);
    return list;
  };
  const stack = [];
  for (const it of items) {
    const ordered = /\d/.test(it.marker);
    while (stack.length && it.indent < stack[stack.length - 1].indent) stack.pop();
    let top = stack[stack.length - 1];
    if (!top || it.indent > top.indent) {
      const container = top && top.lastLi ? top.lastLi : parent;
      top = { indent: it.indent, ordered, container, list: newList(ordered, it.marker, container), lastLi: null };
      stack.push(top);
    } else if (top.ordered !== ordered) {
      top.ordered = ordered;
      top.list = newList(ordered, it.marker, top.container);
    }

    const li = document.createElement("li");
    const tm = /^\[([ xX])\](?:\s+(.*))?$/.exec(it.text);
    let target = li;
    if (tm) {
      const done = tm[1] !== " ";
      li.className = "task" + (done ? " done" : "");
      li.dataset.line = it.line + (opts.base || 0);
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = done;
      if (opts.onToggle) cb.addEventListener("change", () => opts.onToggle(it.line));
      else cb.disabled = true;
      target = document.createElement("span");
      li.append(cb, target);
      easyMdInline(tm[2] || "", target);
      if (opts.grip) li.insertBefore(opts.grip(), target.nextSibling); // Griff zum Umsortieren
    } else {
      easyMdInline(it.text, li);
    }
    for (const x of it.extra) {
      target.appendChild(document.createElement("br"));
      easyMdInline(x, target);
    }
    top.list.appendChild(li);
    top.lastLi = li;
  }
  return i;
}

function easyMdBlocks(lines, map, parent, opts) {
  const n = lines.length;
  let i = 0;
  while (i < n) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    let m;
    if ((m = MD_FENCE.exec(line))) {
      const close = new RegExp(`^\\s{0,3}${m[1][0] === "`" ? "`" : "~"}{${m[1].length},}\\s*$`);
      const buf = [];
      i++;
      while (i < n && !close.test(lines[i])) buf.push(lines[i++]);
      i++;
      const pre = document.createElement("pre");
      const code = document.createElement("code");
      if (m[2]) code.className = `language-${m[2]}`;
      code.textContent = buf.join("\n");
      pre.appendChild(code);
      parent.appendChild(pre);
      continue;
    }
    if ((m = MD_HEAD.exec(line))) {
      const h = document.createElement(`h${m[1].length}`);
      easyMdInline(m[2], h);
      parent.appendChild(h);
      i++;
      continue;
    }
    if (MD_HR.test(line)) {
      parent.appendChild(document.createElement("hr"));
      i++;
      continue;
    }
    if (MD_QUOTE.test(line)) {
      const sub = [];
      const subMap = [];
      while (i < n && (m = MD_QUOTE.exec(lines[i]))) {
        sub.push(m[1]);
        subMap.push(map[i]);
        i++;
      }
      const bq = document.createElement("blockquote");
      easyMdBlocks(sub, subMap, bq, opts);
      parent.appendChild(bq);
      continue;
    }
    if (easyMdIsTable(lines, i)) {
      i = easyMdTable(lines, i, parent);
      continue;
    }
    if (MD_LIST.test(line)) {
      i = easyMdList(lines, map, i, parent, opts);
      continue;
    }
    // Absatz: Zeilenumbrüche bleiben erhalten (wie man es von Notizen erwartet)
    const p = document.createElement("p");
    let first = true;
    while (i < n && lines[i].trim() && (first || !easyMdStartsBlock(lines, i))) {
      if (!first) p.appendChild(document.createElement("br"));
      easyMdInline(lines[i].trim(), p);
      first = false;
      i++;
    }
    parent.appendChild(p);
  }
}

// Erste Zeile als Überschrift (note_title): nicht bei Listen, Checklisten, Code, Tabellen,
// Zitaten, Trennlinien oder einer Zeile, die nur aus einem Bild besteht
function easyTitleLine(line) {
  const l = String(line || "");
  if (!l.trim()) return false;
  if (/^\s*(```|~~~)/.test(l)) return false;
  if (/^\s*([-*+]|\d+[.)])\s/.test(l)) return false;
  if (/^\s*[>|]/.test(l)) return false;
  if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) return false;
  if (/^\s*!\[[^\]]*\]\([^)]*\)\s*$/.test(l)) return false;
  return true;
}

// ---------- Checklisten, Schlagwörter, Wiederholung ----------
const EASY_TASK_RE = /^((?:\s*>\s?)*\s*(?:[-*+]|\d+[.)])\s+)\[( |x|X)\]/;
const EASY_FENCE_RE = /^\s{0,3}(?:```|~~~)/;

// Checklisten-Stand einer Notiz (ohne Codeblöcke)
function easyTasks(text) {
  let total = 0;
  let done = 0;
  let fence = false;
  for (const l of String(text || "").split("\n")) {
    if (EASY_FENCE_RE.test(l)) fence = !fence;
    const m = !fence && EASY_TASK_RE.exec(l);
    if (!m) continue;
    total++;
    if (m[2] !== " ") done++;
  }
  return { total, done, open: total - done };
}

// Ein Hex-Farbwert wie #ff5722 ist kein Schlagwort
function easyIsTag(t) {
  return !(/^[0-9a-f]{6}$/i.test(t) && /\d/.test(t));
}

// #Schlagwörter im Text (ohne Code, Links und Adressen)
function easyTags(text) {
  const src = String(text || "")
    .replace(/^\s{0,3}(```|~~~)[\s\S]*?(?:^\s{0,3}\1.*$|$(?![\s\S]))/gm, " ")
    .replace(/`[^`\n]*`/g, " ")
    .replace(/\]\([^)\s]*\)/g, "] ")
    .replace(/https?:\/\/\S+/g, " ");
  const out = new Map();
  for (const m of src.matchAll(/(?:^|[\s([,;:>"'*_~])#([\p{L}_][\p{L}\p{N}_/-]{0,39})/gu)) {
    const k = m[1].toLowerCase();
    if (easyIsTag(m[1]) && !out.has(k)) out.set(k, m[1]);
  }
  return [...out.values()];
}

// Punkte auf derselben Ebene derselben Liste: [{ start, end }] (end exklusiv, mit Unterpunkten)
function easyListBlocks(lines, line) {
  const flat = (i) => String(lines[i] ?? "").replace(/\t/g, "    ");
  const item = (i) => {
    const l = flat(i);
    const m = MD_LIST.exec(l);
    return m && !MD_HR.test(l) ? m[1].length : -1;
  };
  const indent = item(line);
  if (indent < 0) return [];
  const cont = (i) => !!flat(i).trim() && /^\s{2,}/.test(flat(i)) && !MD_FENCE.test(flat(i));
  let first = line;
  for (let i = line - 1; i >= 0; i--) {
    const ind = item(i);
    if (ind >= 0 && ind < indent) break;
    if (ind === indent) first = i;
    else if (ind < 0 && !cont(i)) break;
  }
  const out = [];
  let i = first;
  for (; i < lines.length; i++) {
    const ind = item(i);
    if (ind >= 0 && ind < indent) break;
    if (ind < 0 && !cont(i)) break;
    if (ind === indent) {
      if (out.length) out[out.length - 1].end = i;
      out.push({ start: i, end: i + 1 });
    }
  }
  if (out.length) out[out.length - 1].end = i;
  return out;
}

// Blöcke in neuer Reihenfolge zusammensetzen; Nummern nummerierter Listen bleiben an ihrem Platz
function easyJoinBlocks(chunks, order) {
  const NUM = /^(\s*)(\d{1,9})([.)])(?=\s)/;
  const nums = chunks.map((c) => NUM.exec(c[0]));
  return order.flatMap((from, to) => {
    const c = [...chunks[from]];
    if (nums[from] && nums[to]) c[0] = c[0].replace(NUM, (m, sp, n, d) => `${sp}${nums[to][2]}${d}`);
    return c;
  });
}

// Erledigte Punkte in jeder Liste (auch in Unterlisten) ans Ende stellen
function easySortDone(lines) {
  const out = [];
  let fence = false;
  let i = 0;
  while (i < lines.length) {
    if (EASY_FENCE_RE.test(lines[i])) fence = !fence;
    const blocks = fence ? [] : easyListBlocks(lines, i);
    if (!blocks.length || blocks[0].start !== i) {
      out.push(lines[i++]);
      continue;
    }
    const chunks = blocks.map((b) => [lines[b.start], ...easySortDone(lines.slice(b.start + 1, b.end))]);
    const done = (c) => {
      const m = EASY_TASK_RE.exec(c[0]);
      return !!m && m[2] !== " ";
    };
    const idx = chunks.map((_, k) => k);
    out.push(...easyJoinBlocks(chunks, [...idx.filter((k) => !done(chunks[k])), ...idx.filter((k) => done(chunks[k]))]));
    i = blocks[blocks.length - 1].end;
  }
  return out;
}

// Nächster Termin einer Wiederholung. day = gewünschter Monatstag (31. -> im Februar der letzte Tag)
function easyAddRepeat(d, repeat, day) {
  const n = new Date(d);
  const want = day || n.getDate();
  const inMonth = (y, m) => {
    n.setDate(1);
    n.setFullYear(y, m, Math.min(want, new Date(y, m + 1, 0).getDate()));
  };
  if (repeat === "daily") n.setDate(n.getDate() + 1);
  else if (repeat === "weekdays") {
    do n.setDate(n.getDate() + 1);
    while (n.getDay() === 0 || n.getDay() === 6);
  } else if (repeat === "weekly") n.setDate(n.getDate() + 7);
  else if (repeat === "biweekly") n.setDate(n.getDate() + 14);
  else if (repeat === "monthly") {
    const t = new Date(n.getFullYear(), n.getMonth() + 1, 1);
    inMonth(t.getFullYear(), t.getMonth());
  } else if (repeat === "yearly") inMonth(n.getFullYear() + 1, n.getMonth());
  else return null;
  return n;
}

function easyNextRemind(base, repeat, day, now = Date.now()) {
  let d = new Date(base);
  if (isNaN(d.getTime()) || !EASY_REPEATS.includes(repeat)) return null;
  for (let i = 0; i < 20000; i++) {
    d = easyAddRepeat(d, repeat, day);
    if (d.getTime() > now) return d;
  }
  return null;
}

// Wiederholung als Kalender-Regel (RFC 5545)
function easyRrule(repeat, day) {
  const mday = day > 28 ? `;BYMONTHDAY=${Array.from({ length: day - 27 }, (_, i) => 28 + i).join(",")};BYSETPOS=-1` : "";
  return {
    daily: "FREQ=DAILY",
    weekdays: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
    weekly: "FREQ=WEEKLY",
    biweekly: "FREQ=WEEKLY;INTERVAL=2",
    monthly: `FREQ=MONTHLY${mday}`,
    yearly: "FREQ=YEARLY",
  }[repeat];
}

// Aktion aus einem Notiz-Link: action:light.turn_on:light.flur?brightness_pct=50
function easyAction(url) {
  const m = /^action:([a-z_][a-z0-9_]*)\.([a-z0-9_]+)(?::([a-z0-9_.,]+))?(?:\?(.*))?$/.exec(String(url || ""));
  if (!m) return null;
  const data = {};
  for (const [k, v] of new URLSearchParams(m[4] || "")) {
    data[k] = /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : v === "true" ? true : v === "false" ? false : v;
  }
  const ids = (m[3] || "").split(",").filter(Boolean);
  return { domain: m[1], service: m[2], data, target: ids.length ? { entity_id: ids.length === 1 ? ids[0] : ids } : undefined };
}

// ==========================================
// QR-CODE: Byte-Modus, Fehlerkorrektur L, Versionen 1–25, ohne Bibliothek
// ==========================================
const EASY_QR_ECC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26];
const EASY_QR_BLOCKS = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12];

function easyQrRaw(v) {
  let r = (16 * v + 128) * v + 64;
  if (v >= 2) {
    const a = Math.floor(v / 7) + 2;
    r -= (25 * a - 10) * a - 55;
    if (v >= 7) r -= 36;
  }
  return r;
}

// bytes -> Matrix (true = dunkel) oder null, wenn zu lang
function easyQr(bytes) {
  let v = 1;
  let cap = 0;
  for (; v <= 25; v++) {
    cap = Math.floor(easyQrRaw(v) / 8) - EASY_QR_ECC[v] * EASY_QR_BLOCKS[v];
    if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= cap * 8) break;
  }
  if (v > 25) return null;

  // Datenstrom
  const bits = [];
  const put = (val, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, v < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, cap * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let pad = 0xec; data.length < cap; pad ^= 0xec ^ 0x11) data.push(pad);

  // Fehlerkorrektur (Reed-Solomon über GF(256))
  const mul = (x, y) => {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  };
  const eccLen = EASY_QR_ECC[v];
  const gen = new Array(eccLen).fill(0);
  gen[eccLen - 1] = 1;
  let root = 1;
  for (let i = 0; i < eccLen; i++) {
    for (let j = 0; j < eccLen; j++) {
      gen[j] = mul(gen[j], root);
      if (j + 1 < eccLen) gen[j] ^= gen[j + 1];
    }
    root = mul(root, 2);
  }
  const blocks = EASY_QR_BLOCKS[v];
  const raw = Math.floor(easyQrRaw(v) / 8);
  const shortLen = Math.floor(raw / blocks) - eccLen;
  const shortCount = blocks - (raw % blocks);
  const parts = [];
  for (let b = 0, k = 0; b < blocks; b++) {
    const dat = data.slice(k, k + shortLen + (b < shortCount ? 0 : 1));
    k += dat.length;
    const ecc = new Array(eccLen).fill(0);
    for (const x of dat) {
      const f = x ^ ecc.shift();
      ecc.push(0);
      gen.forEach((g, i) => (ecc[i] ^= mul(g, f)));
    }
    parts.push({ dat, ecc });
  }
  const words = [];
  for (let i = 0; i <= shortLen; i++) for (const p of parts) if (i < p.dat.length) words.push(p.dat[i]);
  for (let i = 0; i < eccLen; i++) for (const p of parts) words.push(p.ecc[i]);

  // Muster zeichnen
  const size = v * 4 + 17;
  const m = Array.from({ length: size }, () => new Array(size).fill(false));
  const fix = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (x, y, d) => {
    m[y][x] = !!d;
    fix[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
      }
    }
  }
  if (v > 1) {
    const n = Math.floor(v / 7) + 2;
    const step = Math.floor((v * 8 + n * 3 + 5) / (n * 4 - 4)) * 2;
    const pos = [6];
    for (let p = size - 7; pos.length < n; p -= step) pos.splice(1, 0, p);
    pos.forEach((ax, i) =>
      pos.forEach((ay, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === n - 1) || (i === n - 1 && j === 0)) return;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      })
    );
  }
  if (v >= 7) {
    let rem = v;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const ver = (v << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, (ver >>> i) & 1);
      set(b, a, (ver >>> i) & 1);
    }
  }
  const format = (mask) => {
    const d = (1 << 3) | mask; // Stufe L
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const f = ((d << 10) | rem) ^ 0x5412;
    const bit = (i) => (f >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, 1);
  };
  format(0);
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (fix[y][x] || k >= words.length * 8) continue;
        m[y][x] = !!((words[k >>> 3] >>> (7 - (k & 7))) & 1);
        k++;
      }
    }
  }

  // Beste Maske wählen
  const masks = [
    (x, y) => (x + y) % 2,
    (x, y) => y % 2,
    (x) => x % 3,
    (x, y) => (x + y) % 3,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
    (x, y) => ((x * y) % 2) + ((x * y) % 3),
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
  ];
  const apply = (f) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fix[y][x] && f(x, y) === 0) m[y][x] = !m[y][x];
  };
  const penalty = () => {
    let p = 0;
    let dark = 0;
    for (const get of [(a, b) => m[a][b], (a, b) => m[b][a]]) {
      for (let a = 0; a < size; a++) {
        let run = 0;
        let hist = 0;
        for (let b = 0; b < size; b++) {
          const c = get(a, b);
          run = b && c === get(a, b - 1) ? run + 1 : 1;
          if (run === 5) p += 3;
          else if (run > 5) p++;
          hist = ((hist << 1) | (c ? 1 : 0)) & 0x7ff;
          if (b >= 10 && (hist === 0x5d0 || hist === 0x05d)) p += 40;
        }
      }
    }
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (m[y][x]) dark++;
        if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) p += 3;
      }
    }
    return p + Math.floor(Math.abs((dark * 20) / (size * size) - 10)) * 10;
  };
  let best = 0;
  let min = Infinity;
  masks.forEach((f, i) => {
    apply(f);
    format(i);
    const p = penalty();
    if (p < min) {
      min = p;
      best = i;
    }
    apply(f);
  });
  apply(masks[best]);
  format(best);
  return m;
}

// opts.onToggle(zeile): macht Checklisten-Kästchen anklickbar
function easyMdRender(src, opts = {}) {
  const lines = String(src || "")
    .replace(/\r\n?/g, "\n")
    .replace(/\t/g, "    ")
    .split("\n");
  const frag = document.createDocumentFragment();
  easyMdBlocks(
    lines,
    lines.map((_, i) => i),
    frag,
    opts
  );
  return frag;
}

const EASY_SVG_NS = "http://www.w3.org/2000/svg";
function easySvg(tag, cls) {
  const el = document.createElementNS(EASY_SVG_NS, tag);
  if (cls) el.setAttribute("class", cls);
  return el;
}

// ==========================================
// 1. VISUELLER CARD-EDITOR
// ==========================================
const EASY_EDITOR_I18N = {
  de: {
    title: "Titel",
    storage: "Speicherort",
    storage_user: "Pro Benutzer",
    storage_shared: "Gemeinsam für alle Benutzer",
    helper_storage:
      "Gemeinsam: Alle Benutzer sehen dieselben Notizen auf allen Geräten (gespeichert in .storage/frontend.system_data, im Backup enthalten). Ändern können nur Administratoren, alle anderen nur lesen. Benötigt eine aktuelle Home-Assistant-Version. Pro Benutzer: Jedes HA-Konto hat eigene Notizen, auf allen Geräten.",
    storage_key: "Speicher-Schlüssel (gleicher Schlüssel = gleiche Notizen)",
    note_visibility: "Sichtbarkeit pro Notiz festlegen",
    helper_note_visibility:
      "Admins wählen an jeder Notiz, welche Benutzer sie sehen. Admins sehen immer alle Notizen. Hinweis: Notizen werden nur ausgeblendet. Technisch versierte Benutzer können den gemeinsamen Speicher trotzdem auslesen, für Privates „Pro Benutzer“ verwenden.",
    default_view: "Startansicht",
    show_search: "Suchfeld anzeigen",
    show_categories: "Kategorie-Leiste anzeigen",
    show_count: "Anzahl der Notizen anzeigen",
    note_title: "Erste Zeile als Überschrift",
    board_wrap: "Board: Karten umbrechen statt seitlich scrollen",
    show_all_notes: "Alle Notizen anzeigen",
    max_notes: "Anzahl sichtbarer Notizen",
    note_color: "Farbe neuer Notizen",
    custom_color: "Eigene Farbe …",
    note_color_custom: "Eigene Farbe für neue Notizen",
    reminders: "Erinnerungen aktivieren",
    sidebar_notification: "Fällige Erinnerung als Benachrichtigung in der HA-Seitenleiste",
    snooze_minutes: "Später erinnern nach (Minuten)",
    random: "Zufällig",
    notes: "Notizen",
    board: "Board",
    graph: "Netz",
    helper_sidebar_notification:
      "Die Benachrichtigung sehen alle HA-Benutzer. Sie wird nur erstellt, solange ein Dashboard mit dieser Card geöffnet ist.",
    helper_reminders: "Erinnerungen lösen nur aus, solange ein Dashboard mit dieser Card geöffnet ist.",
    helper_default_view: "Mit dieser Ansicht öffnet die Card. Der Umschalter in der Card wechselt nur vorübergehend.",
    helper_show_categories:
      "„Alle“ und die Kategorien über den Notizen. Ausgeblendet erscheint die Leiste nur, solange nach einer Kategorie gefiltert wird.",
    helper_show_all_notes:
      "Aus: Die Card zeigt nur die ersten Notizen. Die übrigen erreichst du über „weitere anzeigen“, die Suche, die Kategorien und die Netzansicht.",
    helper_max_notes: "Es zählen die ersten Notizen in deiner Reihenfolge. Neue Notizen stehen oben.",
    helper_show_count: "Zeigt die Summe aller Notizen neben dem Titel. Bei Suche oder Kategorie-Filter: gefundene / alle.",
    helper_note_title: "Die erste Zeile jeder Notiz erscheint als Überschrift mit Trennlinie. Sie bleibt beim Scrollen langer Notizen oben stehen.",
    kiosk: "Diashow (Wandtablet)",
    days: "Tage",
    g_view: "Ansicht",
    g_note: "Notizen",
    g_remind: "Erinnerungen",
    g_kiosk: "Diashow (Wandtablet)",
    g_use: "Bedienung",
    layout: "Darstellung der Notizen",
    sort_by: "Sortierung",
    show_filters: "Knopf „Sortieren und filtern“ anzeigen",
    sticky_look: "Haftnotiz-Optik",
    checklist_tools: "Checklisten: Fortschritt und Werkzeuge",
    hashtags: "#Schlagwörter anklickbar machen",
    show_edited_by: "Zeigen, wer zuletzt geändert hat",
    note_history: "Versionsverlauf pro Notiz",
    trash_days: "Papierkorb: gelöschte Notizen aufheben",
    reminder_calendar: "Erinnerungen in Kalender eintragen",
    kiosk_seconds: "Anzeigedauer pro Notiz",
    kiosk_category: "Nur Notizen dieser Kategorie",
    shortcuts: "Tastenkürzel (N = neue Notiz, / = Suche)",
    swipe_actions: "Wischen auf dem Touchscreen",
    helper_layout: "Gilt als Vorgabe. In der Card kann jeder Browser umschalten. Die Listenansicht gibt es nur auf breiten Cards.",
    helper_sort_by: "Angeheftete Notizen stehen immer oben. Verschieben per Drag & Drop geht nur in der eigenen Reihenfolge.",
    helper_sticky_look: "Handschrift, kräftigere Farben und leicht schräge Zettel. Welche Handschrift erscheint, hängt vom Gerät ab.",
    helper_checklist_tools: "Fortschrittsbalken, Erledigte ausblenden oder ans Ende sortieren, Punkte per Griff verschieben.",
    helper_note_history: "Die letzten 10 Stände jeder Notiz lassen sich im Menü der Notiz ansehen und zurückholen.",
    helper_trash_days: "0 = ohne Papierkorb, Notizen werden sofort endgültig gelöscht.",
    helper_reminder_calendar: "Legt zu jeder neuen Erinnerung einen Termin an (z. B. in „Lokaler Kalender“). Damit funktionieren auch Automationen ohne offenes Dashboard.",
    helper_kiosk_category: "Leer = alle Notizen. Die Diashow startest du über das Menü der Card oder mit der Startansicht „Diashow“.",
    helper_swipe_actions: "Nach links = archivieren, nach rechts = löschen. Beides lässt sich rückgängig machen (Löschen nur mit Papierkorb).",
    helper_board_wrap: "Alle Karten einer Kategorie stehen untereinander in mehreren Reihen – praktisch auf dem Handy.",
  },
  en: {
    title: "Title",
    storage: "Storage location",
    storage_user: "Per user",
    storage_shared: "Shared for all users",
    helper_storage:
      "Shared: all users see the same notes on all devices (stored in .storage/frontend.system_data, included in backups). Only administrators can change them, everyone else can read. Requires a recent Home Assistant version. Per user: every HA account has its own notes, on all devices.",
    storage_key: "Storage key (same key = same notes)",
    note_visibility: "Set visibility per note",
    helper_note_visibility:
      "Admins choose on each note which users can see it. Admins always see all notes. Note: notes are only hidden. Tech-savvy users can still read the shared storage; use “Per user” for private notes.",
    default_view: "Start view",
    show_search: "Show search field",
    show_categories: "Show category bar",
    show_count: "Show number of notes",
    note_title: "First line as heading",
    board_wrap: "Board: wrap cards instead of scrolling sideways",
    show_all_notes: "Show all notes",
    max_notes: "Number of visible notes",
    note_color: "Color of new notes",
    custom_color: "Custom color …",
    note_color_custom: "Custom color for new notes",
    reminders: "Enable reminders",
    sidebar_notification: "Show due reminders as notification in the HA sidebar",
    snooze_minutes: "Snooze for (minutes)",
    random: "Random",
    notes: "Notes",
    board: "Board",
    graph: "Graph",
    helper_sidebar_notification:
      "All HA users can see the notification. It is only created while a dashboard with this card is open.",
    helper_reminders: "Reminders only trigger while a dashboard with this card is open.",
    helper_default_view: "The card opens with this view. The switch in the card only changes it temporarily.",
    helper_show_categories: "“All” and the categories above the notes. When hidden, the bar only appears while a category filter is active.",
    helper_show_all_notes:
      "Off: the card only shows the first notes. Reach the others with “show more”, search, categories and the graph view.",
    helper_max_notes: "Counts the first notes in your order. New notes appear at the top.",
    helper_show_count: "Shows the total number of notes next to the title. While searching or filtering: found / all.",
    helper_note_title: "The first line of every note is shown as a heading with a divider. It stays on top while scrolling long notes.",
    kiosk: "Slideshow (wall tablet)",
    days: "days",
    g_view: "View",
    g_note: "Notes",
    g_remind: "Reminders",
    g_kiosk: "Slideshow (wall tablet)",
    g_use: "Operation",
    layout: "Layout of the notes",
    sort_by: "Sort by",
    show_filters: "Show “Sort and filter” button",
    sticky_look: "Sticky note look",
    checklist_tools: "Checklists: progress and tools",
    hashtags: "Make #hashtags clickable",
    show_edited_by: "Show who made the last change",
    note_history: "Version history per note",
    trash_days: "Trash: keep deleted notes for",
    reminder_calendar: "Add reminders to calendar",
    kiosk_seconds: "Display time per note",
    kiosk_category: "Only notes of this category",
    shortcuts: "Keyboard shortcuts (N = new note, / = search)",
    swipe_actions: "Swipe on touch screens",
    helper_layout: "This is the default. Every browser can switch in the card. The list view is only available on wide cards.",
    helper_sort_by: "Pinned notes are always on top. Moving by drag & drop only works in your own order.",
    helper_sticky_look: "Handwriting, stronger colors and slightly tilted notes. The handwriting font depends on the device.",
    helper_checklist_tools: "Progress bar, hide completed items or move them to the end, reorder items with a handle.",
    helper_note_history: "View and restore the last 10 versions of every note from the note menu.",
    helper_trash_days: "0 = no trash, notes are deleted for good right away.",
    helper_reminder_calendar: "Creates an event for every new reminder (e.g. in “Local calendar”). This also allows automations without an open dashboard.",
    helper_kiosk_category: "Empty = all notes. Start the slideshow from the card menu or with the start view “Slideshow”.",
    helper_swipe_actions: "Left = archive, right = delete. Both can be undone (deleting only with the trash enabled).",
    helper_board_wrap: "All cards of a category are shown in several rows – handy on a phone.",
  },
};

class EasyNotesCardEditor extends HTMLElement {
  constructor() {
    super();
    this._config = null;
    this._hass = null;
    this._form = null;
  }

  setConfig(config) {
    this._config = config;
    this._update();
  }

  set hass(hass) {
    this._hass = hass;
    this._update();
  }

  _lang() {
    const l = (this._hass && (this._hass.locale?.language || this._hass.language)) || "en";
    return String(l).toLowerCase().startsWith("de") ? "de" : "en";
  }

  _schema(data) {
    const t = EASY_EDITOR_I18N[this._lang()];
    const colors = EASY_I18N[this._lang()].colors;
    const limitFields = [{ name: "show_all_notes", selector: { boolean: {} } }];
    if (!data.show_all_notes) {
      limitFields.push({
        name: "max_notes",
        selector: { number: { min: 1, max: 200, step: 1, mode: "box" } },
      });
    }
    const tc = EASY_I18N[this._lang()];
    const bool = (name) => ({ name, selector: { boolean: {} } });
    const number = (name, min, max, unit) => ({ name, selector: { number: { min, max, step: 1, mode: "box", unit_of_measurement: unit } } });
    const choice = (name, opts) => ({
      name,
      selector: { select: { mode: "dropdown", options: opts.map(([value, label]) => ({ value, label })) } },
    });
    // Aufklappbare Gruppen; ohne Namen bleiben die Werte in der Konfiguration auf oberster Ebene
    const group = (title, iconPath, schema) => ({ type: "expandable", name: "", title: t[title], iconPath, schema });
    return [
      { name: "title", selector: { text: {} } },
      {
        name: "storage",
        selector: {
          select: {
            mode: "dropdown",
            options: EASY_STORAGES.map((v) => ({ value: v, label: t[`storage_${v}`] })),
          },
        },
      },
      { name: "storage_key", selector: { text: {} } },
      // Nur beim gemeinsamen Speicher sinnvoll, daher nur dann angeboten
      ...(data.storage === "shared" ? [{ name: "note_visibility", selector: { boolean: {} } }] : []),
      {
        name: "default_view",
        selector: {
          select: {
            mode: "dropdown",
            options: EASY_VIEWS.map((v) => ({ value: v, label: t[v] })),
          },
        },
      },
      group("g_view", mdiViewGridOutline, [
        choice("layout", EASY_LAYOUTS.map((v) => [v, { tiles: tc.layoutTiles, masonry: tc.layoutMasonry, compact: tc.layoutCompact, list: tc.layoutList }[v]])),
        choice("sort_by", EASY_SORTS.map((v) => [v, tc.sorts[v]])),
        ...limitFields,
        bool("show_search"),
        bool("show_filters"),
        bool("show_categories"),
        bool("show_count"),
        bool("board_wrap"),
        bool("sticky_look"),
      ]),
      group("g_note", mdiNoteTextOutline, [
        {
        name: "note_color",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              { value: "random", label: t.random },
              ...EASY_COLOR_KEYS.map((k) => ({ value: k, label: colors[k] })),
              { value: "custom", label: t.custom_color },
            ],
          },
        },
      },
      // Eigene Farbe: Farbfeld von Home Assistant, gespeichert als #rrggbb
        ...(data.note_color === "custom" ? [{ name: "note_color_custom", selector: { color_rgb: {} } }] : []),
        bool("note_title"),
        bool("checklist_tools"),
        bool("hashtags"),
        ...(data.storage === "shared" ? [bool("show_edited_by")] : []),
        bool("note_history"),
        number("trash_days", 0, 365, t.days),
      ]),
      group("g_remind", mdiBellOutline, [
        bool("reminders"),
        bool("sidebar_notification"),
        number("snooze_minutes", 1, 1440, "min"),
        { name: "reminder_calendar", selector: { entity: { filter: [{ domain: "calendar" }] } } },
      ]),
      group("g_kiosk", mdiPlayBoxOutline, [
        number("kiosk_seconds", 2, 600, "s"),
        { name: "kiosk_category", selector: { text: {} } },
      ]),
      group("g_use", mdiGestureTapButton, [bool("shortcuts"), bool("swipe_actions")]),
    ];
  }

  _update() {
    if (!this._config || !this._hass) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => this._valueChanged(ev));
      this.appendChild(this._form);
    }
    const t = EASY_EDITOR_I18N[this._lang()];
    const data = { ...EASY_DEFAULTS, ...this._config };
    // Hilfsfeld nur für den Editor, landet nicht in der Konfiguration
    data.show_all_notes = !(data.max_notes > 0);
    // Eigene Farbe (#rrggbb) im Editor als Auswahl "custom" mit Farbfeld zeigen
    if (EASY_HEX_RE.test(String(data.note_color))) {
      const h = data.note_color;
      data.note_color_custom = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      data.note_color = "custom";
    }
    if (data.max_notes > 0) this._lastMax = data.max_notes;
    this._form.hass = this._hass;
    this._form.data = data;
    this._form.schema = this._schema(data);
    this._form.computeLabel = (schema) => schema.title || t[schema.name] || schema.name;
    this._form.computeHelper = (schema) => t[`helper_${schema.name}`] || "";
  }

  _valueChanged(ev) {
    ev.stopPropagation();
    if (!this._config) return;
    if (!ev.detail || !ev.detail.value) return;
    const value = { ...ev.detail.value };
    const showAll = value.show_all_notes;
    delete value.show_all_notes;
    if (value.note_color === "custom") {
      const rgb = Array.isArray(value.note_color_custom) ? value.note_color_custom : [33, 150, 243];
      value.note_color = `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0))).toString(16).padStart(2, "0")).join("")}`;
    }
    delete value.note_color_custom;
    for (const k of ["reminder_calendar", "kiosk_category"]) if (!value[k]) value[k] = "";
    if (showAll === true) {
      value.max_notes = 0;
    } else if (showAll === false && !(value.max_notes > 0)) {
      value.max_notes = this._lastMax || 6;
    }
    if (value.max_notes > 0) this._lastMax = value.max_notes;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: { ...this._config, ...value } },
        bubbles: true,
        composed: true,
      })
    );
  }
}

// ==========================================
// 2. NETZANSICHT (Force-Layout in SVG, ohne externe Bibliotheken)
// ==========================================
const GRAPH_ALPHA_MIN = 0.003;
const GRAPH_ALPHA_DECAY = 0.0228;
const GRAPH_VELOCITY_DECAY = 0.6;

class EasyNotesGraph {
  constructor(card, host) {
    this.card = card;
    this.nodes = [];
    this.links = [];
    this.byId = new Map();
    this.pos = new Map(); // gemerkte Positionen über Neuaufbauten hinweg
    this.alpha = 0;
    this.alphaTarget = 0;
    this.view = { x: 0, y: 0, k: 1 };
    this.target = null;
    this.userMoved = false;
    this.selected = null;
    this.hover = null;
    this.query = "";
    this.pointers = new Map();
    this.drag = null;
    this.pan = null;
    this.pinch = null;
    this.raf = null;
    this.frameNo = 0;
    this.alive = true;
    this.w = 0;
    this.h = 0;

    this.wrap = document.createElement("div");
    this.wrap.className = "graph-wrap";

    this.svg = easySvg("svg", "graph-svg");
    this.svg.setAttribute("role", "img");
    this.viewport = easySvg("g", "viewport");
    this.gLinks = easySvg("g", "g-links");
    this.gNodes = easySvg("g", "g-nodes");
    this.viewport.append(this.gLinks, this.gNodes);
    this.svg.appendChild(this.viewport);

    this.stats = document.createElement("div");
    this.stats.className = "graph-stats";

    const tools = document.createElement("div");
    tools.className = "graph-tools";
    const mk = (icon, title, fn) => {
      const b = card._btn({ icon, title, size: "s" });
      b.addEventListener("click", fn);
      tools.appendChild(b);
      return b;
    };
    mk(mdiMagnifyPlusOutline, card._t("zoomIn"), () => this.zoomBy(1.35));
    mk(mdiMagnifyMinusOutline, card._t("zoomOut"), () => this.zoomBy(1 / 1.35));
    mk(mdiFitToScreenOutline, card._t("fit"), () => {
      this.userMoved = false;
      this.fit(true);
    });

    this.preview = document.createElement("div");
    this.preview.className = "graph-preview";

    this.empty = document.createElement("div");
    this.empty.className = "graph-empty";

    this.wrap.append(this.svg, this.stats, tools, this.preview, this.empty);
    host.appendChild(this.wrap);

    this._bindEvents();

    if (typeof ResizeObserver !== "undefined") {
      this.ro = new ResizeObserver(() => {
        this.measure();
        if (!this.userMoved) this.fit(false);
        this.kick();
      });
      this.ro.observe(this.wrap);
    }
  }

  pause() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  measure() {
    this.w = this.svg.clientWidth || this.wrap.clientWidth || 0;
    this.h = this.svg.clientHeight || this.wrap.clientHeight || 0;
  }

  // ---------- Daten ----------
  setData(notes) {
    for (const n of this.nodes) this.pos.set(n.id, { x: n.x, y: n.y });

    const prevKey = this.structureKey;
    const nodes = [];
    const links = [];
    const byId = new Map();
    const catNodes = new Map(); // lower -> node

    for (const note of notes) {
      for (const c of note.categories || []) {
        const k = c.toLowerCase();
        if (!catNodes.has(k)) {
          const node = { id: `c:${k}`, type: "cat", cat: c, count: 0, links: [] };
          catNodes.set(k, node);
        }
        catNodes.get(k).count++;
      }
    }
    const cats = [...catNodes.values()].sort((a, b) => a.cat.localeCompare(b.cat));
    cats.forEach((n, i) => {
      n.r = 10 + Math.min(10, Math.sqrt(n.count) * 2.4);
      const p = this.pos.get(n.id);
      if (p) {
        n.x = p.x;
        n.y = p.y;
      } else {
        const a = (i / Math.max(1, cats.length)) * Math.PI * 2;
        const rad = 60 + cats.length * 12;
        n.x = Math.cos(a) * rad;
        n.y = Math.sin(a) * rad;
      }
      n.vx = 0;
      n.vy = 0;
      nodes.push(n);
      byId.set(n.id, n);
    });

    for (const note of notes) {
      const id = `n:${note.id}`;
      const myCats = (note.categories || []).map((c) => catNodes.get(c.toLowerCase())).filter(Boolean);
      const node = { id, type: "note", note, r: myCats.length ? 6 : 5, links: [], deg: myCats.length };
      const p = this.pos.get(id);
      if (p) {
        node.x = p.x;
        node.y = p.y;
      } else if (myCats.length) {
        node.x = myCats[0].x + (Math.random() - 0.5) * 40;
        node.y = myCats[0].y + (Math.random() - 0.5) * 40;
      } else {
        const a = Math.random() * Math.PI * 2;
        node.x = Math.cos(a) * (120 + Math.random() * 60);
        node.y = Math.sin(a) * (120 + Math.random() * 60);
      }
      node.vx = 0;
      node.vy = 0;
      nodes.push(node);
      byId.set(id, node);
      for (const c of myCats) {
        const link = { s: node, t: c };
        links.push(link);
        node.links.push(link);
        c.links.push(link);
      }
    }

    this.nodes = nodes;
    this.links = links;
    this.byId = byId;
    for (const id of [...this.pos.keys()]) if (!byId.has(id)) this.pos.delete(id);
    this.structureKey = nodes.map((n) => n.id).join("|") + "#" + links.map((l) => l.s.id + ">" + l.t.id).join("|");

    if (this.selected && !byId.has(this.selected)) this.selected = null;
    if (this.hover && !byId.has(this.hover)) this.hover = null;

    this._buildDom();
    this._updateStats(notes.length, cats.length);
    this._renderPreview();
    this.applyQuery(this.query);

    if (prevKey !== this.structureKey) {
      this.alpha = prevKey === undefined ? 1 : Math.max(this.alpha, 0.6);
    }
    this.measure();
    if (!this.userMoved) this.fit(false, true);
    this.draw();
    this.kick();
  }

  _buildDom() {
    const card = this.card;
    this.gLinks.replaceChildren();
    this.gNodes.replaceChildren();
    for (const l of this.links) {
      l.el = easySvg("line", "g-link");
      this.gLinks.appendChild(l.el);
    }
    for (const n of this.nodes) {
      const g = easySvg("g", `g-node g-${n.type}`);
      g.dataset.id = n.id;
      const hit = easySvg("circle", "hit");
      hit.setAttribute("r", n.r + 9);
      g.appendChild(hit);
      if (n.type === "cat") {
        const halo = easySvg("circle", "halo");
        halo.setAttribute("r", n.r + 7);
        g.appendChild(halo);
      } else {
        const ring = easySvg("circle", "due-ring");
        ring.setAttribute("r", n.r + 4);
        g.appendChild(ring);
      }
      const core = easySvg("circle", "core");
      core.setAttribute("r", n.r);
      if (n.type === "note") core.style.fill = card._colorValue(n.note.color);
      g.appendChild(core);

      if (n.type === "cat") {
        const cnt = easySvg("text", "g-count");
        cnt.setAttribute("text-anchor", "middle");
        cnt.setAttribute("dominant-baseline", "central");
        cnt.setAttribute("font-size", Math.round(n.r * 0.95));
        cnt.textContent = n.count;
        g.appendChild(cnt);
      }
      const label = easySvg("text", "g-label");
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dominant-baseline", "hanging");
      label.setAttribute("y", n.r + 5);
      label.textContent =
        n.type === "cat" ? n.cat : easyFirstLine(card._txt(n.note.text)) || card._t("emptyNote");
      g.appendChild(label);

      const title = easySvg("title");
      title.textContent =
        n.type === "cat"
          ? `${n.cat} (${card._count(n.count, "nNotes")})\n${card._t("dblCat")}`
          : `${easyFirstLine(card._txt(n.note.text), 80) || card._t("emptyNote")}\n${card._t("dblNote")}`;
      g.appendChild(title);

      n.el = g;
      this.gNodes.appendChild(g);
    }
    this.refreshStates();
    this._applyHighlight();
  }

  _updateStats(nNotes, nCats) {
    const card = this.card;
    this.empty.textContent = nNotes ? "" : card._t("empty");
    this.empty.style.display = nNotes ? "none" : "flex";
    if (!nNotes) {
      this.stats.textContent = "";
      return;
    }
    this.stats.textContent = nCats
      ? `${card._count(nCats, "nCats")}, ${card._count(nNotes, "nNotes")}`
      : card._t("graphHint");
  }

  refreshStates() {
    for (const n of this.nodes) {
      if (n.type !== "note") continue;
      n.el.classList.toggle("due", this.card._isDue(n.note));
    }
  }

  applyQuery(q) {
    this.query = q || "";
    const s = this.query.trim().toLowerCase();
    const filtered = this.card._filtersActive();
    this.svg.classList.toggle("searching", !!s || filtered);
    for (const n of this.nodes) {
      let match = n.type === "cat" || !filtered || this.card._matchesFilters(n.note);
      if (s && match) {
        match =
          n.type === "cat"
            ? n.cat.toLowerCase().includes(s)
            : n.note.text.toLowerCase().includes(s) ||
              (n.note.categories || []).some((c) => c.toLowerCase().includes(s));
      }
      n.el.classList.toggle("dim", !match);
    }
  }

  // ---------- Simulation ----------
  kick() {
    if (!this.alive || this.raf) return;
    if (typeof requestAnimationFrame !== "function") return;
    this.raf = requestAnimationFrame(() => this._frame());
  }

  _frame() {
    this.raf = null;
    if (!this.alive) return;
    const dragging = !!(this.drag && this.drag.moved);
    const simActive = this.alpha >= GRAPH_ALPHA_MIN || dragging;
    if (simActive) {
      const steps = this.nodes.length > 250 ? 1 : 2;
      for (let i = 0; i < steps; i++) this.tick();
      if (!this.userMoved && this.frameNo++ % 3 === 0) this.fit(false);
    }
    if (this.target) {
      const t = this.target;
      const v = this.view;
      v.x += (t.x - v.x) * 0.2;
      v.y += (t.y - v.y) * 0.2;
      v.k += (t.k - v.k) * 0.2;
      if (Math.abs(t.x - v.x) < 0.5 && Math.abs(t.y - v.y) < 0.5 && Math.abs(t.k - v.k) < 0.002) {
        this.view = { ...t };
        this.target = null;
      }
    }
    this.draw();
    if (simActive || this.target) this.kick();
  }

  tick() {
    const nodes = this.nodes;
    const n = nodes.length;
    this.alpha += (this.alphaTarget - this.alpha) * GRAPH_ALPHA_DECAY;
    const alpha = this.alpha;

    // Abstoßung + Kollision (O(n²), für Notiz-Mengen problemlos)
    for (let i = 0; i < n; i++) {
      const a = nodes[i];
      const sa = a.type === "cat" ? -320 : -70;
      for (let j = i + 1; j < n; j++) {
        const b = nodes[j];
        const sb = b.type === "cat" ? -320 : -70;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 1e-6) {
          dx = (Math.random() - 0.5) * 1e-2;
          dy = (Math.random() - 0.5) * 1e-2;
          d2 = dx * dx + dy * dy;
        }
        if (d2 < 160000) {
          const d2c = Math.max(d2, 36);
          a.vx += (dx * sb * alpha) / d2c;
          a.vy += (dy * sb * alpha) / d2c;
          b.vx -= (dx * sa * alpha) / d2c;
          b.vy -= (dy * sa * alpha) / d2c;
        }
        const minD = a.r + b.r + 6;
        if (d2 < minD * minD) {
          const d = Math.sqrt(d2);
          const push = ((minD - d) / d) * 0.35;
          a.vx -= dx * push;
          a.vy -= dy * push;
          b.vx += dx * push;
          b.vy += dy * push;
        }
      }
    }

    // Federn zwischen Notiz und Kategorie
    for (const l of this.links) {
      const s = l.s;
      const t = l.t;
      const dist = 30 + t.r * 1.3;
      let dx = t.x + t.vx - s.x - s.vx;
      let dy = t.y + t.vy - s.y - s.vy;
      const len = Math.sqrt(dx * dx + dy * dy) || 1e-3;
      const strength = 0.7 / Math.max(1, s.deg);
      const f = ((len - dist) / len) * alpha * strength;
      dx *= f;
      dy *= f;
      // Notizen bewegen sich stärker als Kategorie-Knoten
      s.vx += dx * 0.85;
      s.vy += dy * 0.85;
      t.vx -= dx * 0.15;
      t.vy -= dy * 0.15;
    }

    // Leichter Zug zur Mitte
    for (const nd of nodes) {
      const g = nd.type === "cat" ? 0.03 : nd.links.length ? 0.012 : 0.07;
      nd.vx -= nd.x * g * alpha;
      nd.vy -= nd.y * g * alpha;
    }

    for (const nd of nodes) {
      if (nd.fx != null) {
        nd.x = nd.fx;
        nd.y = nd.fy;
        nd.vx = 0;
        nd.vy = 0;
        continue;
      }
      nd.vx *= GRAPH_VELOCITY_DECAY;
      nd.vy *= GRAPH_VELOCITY_DECAY;
      nd.x += nd.vx;
      nd.y += nd.vy;
    }
  }

  draw() {
    const v = this.view;
    this.viewport.setAttribute("transform", `translate(${v.x.toFixed(2)},${v.y.toFixed(2)}) scale(${v.k.toFixed(4)})`);
    // Schrift bleibt beim Herauszoomen lesbar
    this.svg.style.setProperty("--inv", Math.min(2.2, Math.max(0.85, 1 / v.k)).toFixed(3));
    this.svg.classList.toggle("labels", v.k >= 1.1 || this.nodes.length <= 24);
    for (const l of this.links) {
      l.el.setAttribute("x1", l.s.x.toFixed(1));
      l.el.setAttribute("y1", l.s.y.toFixed(1));
      l.el.setAttribute("x2", l.t.x.toFixed(1));
      l.el.setAttribute("y2", l.t.y.toFixed(1));
    }
    for (const n of this.nodes) {
      n.el.setAttribute("transform", `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`);
    }
  }

  // ---------- Kamera ----------
  fit(animate, immediate = false) {
    if (!this.nodes.length) return;
    this.measure();
    if (!this.w || !this.h) return;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    for (const n of this.nodes) {
      const pad = n.type === "cat" ? n.r + 30 : n.r + 14;
      x0 = Math.min(x0, n.x - pad);
      y0 = Math.min(y0, n.y - pad);
      x1 = Math.max(x1, n.x + pad);
      y1 = Math.max(y1, n.y + pad);
    }
    const bw = Math.max(x1 - x0, 60);
    const bh = Math.max(y1 - y0, 60);
    const k = Math.max(0.25, Math.min(1.6, Math.min((this.w - 24) / bw, (this.h - 24) / bh)));
    const t = { x: this.w / 2 - ((x0 + x1) / 2) * k, y: this.h / 2 - ((y0 + y1) / 2) * k, k };
    if (immediate) {
      this.view = t;
      this.target = null;
    } else {
      this.target = t;
      if (animate) this.kick();
    }
  }

  zoomBy(f, cx, cy) {
    this.measure();
    const v = this.target || this.view;
    const px = cx ?? this.w / 2;
    const py = cy ?? this.h / 2;
    const k = Math.max(0.2, Math.min(4, v.k * f));
    this.target = { x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k, k };
    this.userMoved = true;
    this.kick();
  }

  _local(e) {
    const r = this.svg.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  _toWorld(p) {
    return { x: (p.x - this.view.x) / this.view.k, y: (p.y - this.view.y) / this.view.k };
  }

  // ---------- Bedienung ----------
  _bindEvents() {
    const svg = this.svg;

    svg.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button > 0) return;
      const nodeEl = e.target && e.target.closest ? e.target.closest(".g-node") : null;
      try {
        svg.setPointerCapture(e.pointerId);
      } catch (_) {
        /* ignore */
      }
      this.pointers.set(e.pointerId, this._local(e));
      this.target = null;

      if (this.pointers.size === 2) {
        // Zwei Finger: Zoomen statt Ziehen
        if (this.drag) {
          this.drag.node.fx = null;
          this.drag.node.fy = null;
          this.drag = null;
          this.alphaTarget = 0;
        }
        const [p1, p2] = [...this.pointers.values()];
        this.pinch = {
          d: Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1,
          c: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 },
          v: { ...this.view },
        };
        this.pan = null;
        return;
      }

      const p = this._local(e);
      if (nodeEl) {
        const node = this.byId.get(nodeEl.dataset.id);
        if (!node) return;
        this.drag = { node, start: p, moved: false };
      } else {
        this.pan = { start: p, v: { ...this.view }, moved: false };
      }
    });

    svg.addEventListener("pointermove", (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const p = this._local(e);
      this.pointers.set(e.pointerId, p);

      if (this.pinch && this.pointers.size >= 2) {
        const [p1, p2] = [...this.pointers.values()];
        const d = Math.hypot(p2.x - p1.x, p2.y - p1.y) || 1;
        const c = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const s = this.pinch.v;
        const k = Math.max(0.2, Math.min(4, (s.k * d) / this.pinch.d));
        const wx = (this.pinch.c.x - s.x) / s.k;
        const wy = (this.pinch.c.y - s.y) / s.k;
        this.view = { x: c.x - wx * k, y: c.y - wy * k, k };
        this.userMoved = true;
        this.draw();
        return;
      }

      if (this.drag) {
        const dx = p.x - this.drag.start.x;
        const dy = p.y - this.drag.start.y;
        if (!this.drag.moved && dx * dx + dy * dy > 16) {
          this.drag.moved = true;
          this.alphaTarget = 0.25;
          if (this.alpha < 0.25) this.alpha = 0.25;
          this.drag.node.el.classList.add("grabbing");
        }
        if (this.drag.moved) {
          const w = this._toWorld(p);
          this.drag.node.fx = w.x;
          this.drag.node.fy = w.y;
          this.userMoved = true;
          this.kick();
        }
        return;
      }

      if (this.pan) {
        const dx = p.x - this.pan.start.x;
        const dy = p.y - this.pan.start.y;
        if (!this.pan.moved && dx * dx + dy * dy > 16) this.pan.moved = true;
        if (this.pan.moved) {
          this.view = { x: this.pan.v.x + dx, y: this.pan.v.y + dy, k: this.pan.v.k };
          this.userMoved = true;
          this.draw();
        }
      }
    });

    const end = (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.delete(e.pointerId);
      try {
        svg.releasePointerCapture(e.pointerId);
      } catch (_) {
        /* ignore */
      }
      if (this.pinch) {
        if (this.pointers.size < 2) this.pinch = null;
        return;
      }
      if (this.drag) {
        const { node, moved } = this.drag;
        node.fx = null;
        node.fy = null;
        node.el.classList.remove("grabbing");
        this.drag = null;
        this.alphaTarget = 0;
        if (!moved && e.type === "pointerup") {
          const now = Date.now();
          const last = this.lastTap;
          if (last && last.id === node.id && now - last.time < 450) {
            this.lastTap = null;
            this.activate(node);
            return;
          }
          this.lastTap = { id: node.id, time: now };
          this.select(node.id);
        }
        this.kick();
        return;
      }
      if (this.pan) {
        const moved = this.pan.moved;
        this.pan = null;
        if (!moved && e.type === "pointerup") this.select(null);
      }
    };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);

    svg.addEventListener("pointerover", (e) => {
      if (e.pointerType && e.pointerType !== "mouse") return;
      const el = e.target && e.target.closest ? e.target.closest(".g-node") : null;
      const id = el ? el.dataset.id : null;
      if (id !== this.hover) {
        this.hover = id;
        this._applyHighlight();
      }
    });
    svg.addEventListener("pointerleave", () => {
      if (this.hover) {
        this.hover = null;
        this._applyHighlight();
      }
    });

    svg.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const p = this._local(e);
        const f = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0018));
        const v = this.view;
        const k = Math.max(0.2, Math.min(4, v.k * f));
        this.view = { x: p.x - ((p.x - v.x) * k) / v.k, y: p.y - ((p.y - v.y) * k) / v.k, k };
        this.target = null;
        this.userMoved = true;
        this.draw();
      },
      { passive: false }
    );

    this.wrap.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.selected) {
        e.stopPropagation();
        this.select(null);
      }
    });
  }

  // Doppelklick: Notiz öffnen bzw. Notizen der Kategorie zeigen
  activate(node) {
    if (node.type === "note") this.card._openNote(node.note.id);
    else this.card._openCategory(node.cat);
  }

  select(id) {
    this.selected = id;
    this._applyHighlight();
    this._renderPreview();
  }

  _applyHighlight() {
    const focus = this.hover || this.selected;
    const node = focus ? this.byId.get(focus) : null;
    this.svg.classList.toggle("focus", !!node);
    const hl = new Set();
    if (node) {
      hl.add(node);
      for (const l of node.links) {
        hl.add(l.s);
        hl.add(l.t);
      }
    }
    for (const n of this.nodes) {
      n.el.classList.toggle("hl", hl.has(n));
      n.el.classList.toggle("selected", n.id === this.selected);
    }
    for (const l of this.links) {
      l.el.classList.toggle("hl", !!node && (l.s === node || l.t === node));
    }
  }

  _renderPreview() {
    const card = this.card;
    const p = this.preview;
    p.replaceChildren();
    const node = this.selected ? this.byId.get(this.selected) : null;
    p.classList.toggle("open", !!node);
    if (!node) return;

    const head = document.createElement("div");
    head.className = "pv-head";
    const body = document.createElement("div");
    body.className = "pv-body";
    const actions = document.createElement("div");
    actions.className = "pv-actions";

    const close = card._btn({ icon: mdiClose, title: card._t("close"), size: "s" });
    close.addEventListener("click", () => this.select(null));

    if (node.type === "note") {
      const note = node.note;
      p.style.setProperty("--c", card._colorValue(note.color));
      const tags = document.createElement("div");
      tags.className = "pv-tags";
      for (const c of note.categories || []) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cat-chip";
        b.textContent = `# ${c}`;
        b.title = card._t("catShow").replace("{c}", c);
        b.addEventListener("click", () => card._openCategory(c));
        tags.appendChild(b);
      }
      if (note.remind_at && card._remindersOn()) {
        const r = document.createElement("span");
        r.className = "chip show" + (card._isDue(note) ? " overdue" : "");
        r.append(card._icon(mdiBell));
        const s = document.createElement("span");
        s.textContent = card._fmtReminder(note.remind_at);
        r.appendChild(s);
        tags.appendChild(r);
      }
      head.append(tags, close);
      if (note.text.trim()) {
        body.classList.add("md");
        body.appendChild(card._mdNote(note.text));
      } else {
        body.textContent = card._t("emptyNote");
      }
      const open = card._btn({ label: card._t("openNote"), appearance: "filled", variant: "brand", size: "s" });
      open.addEventListener("click", () => card._openNote(note.id));
      actions.appendChild(open);
    } else {
      p.style.setProperty("--c", "var(--primary-color)");
      const h = document.createElement("div");
      h.className = "pv-title";
      h.textContent = node.cat;
      head.append(h, close);
      const list = node.links
        .map((l) => easyFirstLine(card._txt(l.s.note.text), 40) || card._t("emptyNote"))
        .slice(0, 6);
      body.textContent = `${card._count(node.count, "nNotes")}: ${list.join(", ")}${node.count > 6 ? ", …" : ""}`;
      const show = card._btn({ label: card._t("showNotes"), appearance: "filled", variant: "brand", size: "s" });
      show.addEventListener("click", () => card._openCategory(node.cat));
      actions.appendChild(show);
    }
    p.append(head, body, actions);
  }
}

// ==========================================
// 3. HAUPTKARTE
// ==========================================
class EasyNotesCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = { ...EASY_DEFAULTS };
    this._configured = false;
    this._storageKey = EASY_DEFAULTS.storage_key;
    this._storageMode = EASY_DEFAULTS.storage;
    this._notes = [];
    this._catList = []; // festgelegte Kategorien in Board-Reihenfolge (werden mitgespeichert)
    this._boardEls = null;
    this._query = "";
    this._catFilter = null;
    this._view = "notes";
    this._loaded = false;
    this._loading = false;
    this._dirty = false;
    this._saveTimer = null;
    this._saving = 0; // ausstehende Speichervorgänge
    this._saveChain = Promise.resolve();
    this._noteEls = new Map();
    this._dragging = false;
    this._tickTimer = null;
    this._notifying = new Set();
    this._notifyFailed = new Set();
    this._scheme = null;
    this._graph = null;
    this._msgTimer = null;
    this._archive = false; // true = es wird das Archiv angezeigt
    this._filters = this._noFilters();
    this._filtersOpen = false;
    this._sel = null; // Mehrfachauswahl: Set mit Notiz-IDs
    this._openCompact = new Set(); // aufgeklappte Notizen der kompakten Ansicht
    this._extraChain = Promise.resolve();
    this._trash = [];
    this._templates = null;
    this._histMark = new Map();
    this._sheets = 0;
    this._lastUse = 0;

    this._onVisibility = () => {
      if (document.visibilityState === "hidden") {
        this._flush();
      } else {
        this._load({ silent: true });
        this._tick();
      }
    };
    this._onPageHide = () => this._flush();
    this._onOutside = (e) => {
      const path = e.composedPath ? e.composedPath() : [];
      if (!path.includes(this._elMenuWrap) && !path.includes(this._elMenu)) this._toggleMenu(false);
    };
    this._onMove = () => {
      if (this._elMenu.classList.contains("open")) this._placePop(this._elMenu, this._elBackup);
    };
    this._onKey = (e) => this._shortcut(e);

    this._buildSkeleton();

    // Spaltenzahl folgt der Breite der Card
    if (typeof ResizeObserver !== "undefined") {
      this._ro = new ResizeObserver(() => {
        this._updateCatScroll();
        if (this._checkWide()) return; // hat neu gezeichnet
        if (this._view === "notes") {
          this._layout();
          this._updateListFade();
        }
      });
    }
  }

  connectedCallback() {
    document.addEventListener("visibilitychange", this._onVisibility);
    window.addEventListener("pagehide", this._onPageHide);
    window.addEventListener("keydown", this._onKey);
    window.addEventListener("scroll", this._onMove, { capture: true, passive: true });
    window.addEventListener("resize", this._onMove);
    if (this._view === "kiosk") this._kioskStart();
    if (this._ro) {
      this._ro.observe(this._elList);
      this._ro.observe(this);
    }
    clearInterval(this._tickTimer);
    this._tickTimer = setInterval(() => this._heartbeat(), 10000);
    if (this._graph && this._view === "graph") this._graph.kick();
    // Zurück auf der Dashboard-Ansicht: Änderungen anderer Geräte holen
    if (this._loaded) this._load({ silent: true });
  }

  disconnectedCallback() {
    this._closeBoardMenu({ focus: false, render: false });
    document.removeEventListener("visibilitychange", this._onVisibility);
    window.removeEventListener("pagehide", this._onPageHide);
    window.removeEventListener("keydown", this._onKey);
    window.removeEventListener("scroll", this._onMove, { capture: true });
    window.removeEventListener("resize", this._onMove);
    this._kioskStop();
    if (this._pop) this._pop.close();
    clearInterval(this._tickTimer);
    this._tickTimer = null;
    if (this._ro) this._ro.disconnect();
    this._toggleMenu(false);
    if (this._graph) this._graph.pause();
    this._flush();
  }

  // ---------- HA-Schnittstelle ----------
  setConfig(config) {
    if (!config || typeof config !== "object") {
      throw new Error("Ungültige Konfiguration");
    }
    if (
      config.storage_key !== undefined &&
      (typeof config.storage_key !== "string" || !config.storage_key.trim())
    ) {
      throw new Error("storage_key muss ein nicht-leerer Text sein");
    }
    if (
      config.max_notes !== undefined &&
      (typeof config.max_notes !== "number" || !Number.isInteger(config.max_notes) || config.max_notes < 0)
    ) {
      throw new Error("max_notes muss eine ganze Zahl >= 0 sein (0 = alle Notizen)");
    }
    if (config.default_view !== undefined && !EASY_VIEWS.includes(config.default_view)) {
      throw new Error(`default_view muss ${EASY_VIEWS.join(" oder ")} sein`);
    }
    if (
      config.note_color !== undefined &&
      config.note_color !== "random" &&
      !EASY_COLOR_KEYS.includes(config.note_color) &&
      !EASY_HEX_RE.test(String(config.note_color))
    ) {
      throw new Error(`note_color muss random, #rrggbb oder eines von ${EASY_COLOR_KEYS.join(", ")} sein`);
    }
    for (const [k, list] of [["layout", EASY_LAYOUTS], ["sort_by", EASY_SORTS]]) {
      if (config[k] !== undefined && !list.includes(config[k])) throw new Error(`${k} muss ${list.join(" oder ")} sein`);
    }
    if (config.trash_days !== undefined && (!Number.isInteger(config.trash_days) || config.trash_days < 0)) {
      throw new Error("trash_days muss eine ganze Zahl >= 0 sein (0 = ohne Papierkorb)");
    }
    if (config.kiosk_seconds !== undefined && (typeof config.kiosk_seconds !== "number" || config.kiosk_seconds < 2)) {
      throw new Error("kiosk_seconds muss eine Zahl >= 2 sein");
    }
    if (config.reminder_calendar && !/^calendar\.[a-z0-9_]+$/.test(String(config.reminder_calendar))) {
      throw new Error("reminder_calendar muss eine Kalender-Entität sein (calendar.…)");
    }
    if (config.kiosk_category !== undefined && config.kiosk_category !== null && typeof config.kiosk_category !== "string") {
      throw new Error("kiosk_category muss ein Text sein");
    }
    for (const k of EASY_BOOLEANS) {
      if (config[k] !== undefined && typeof config[k] !== "boolean") {
        throw new Error(`${k} muss true oder false sein`);
      }
    }
    if (
      config.snooze_minutes !== undefined &&
      (typeof config.snooze_minutes !== "number" || config.snooze_minutes < 1)
    ) {
      throw new Error("snooze_minutes muss eine Zahl >= 1 sein");
    }

    if (config.storage !== undefined && !EASY_STORAGES.includes(config.storage)) {
      throw new Error(`storage muss ${EASY_STORAGES.join(" oder ")} sein`);
    }

    const oldKey = this._storageKey;
    const oldMode = this._storageMode || EASY_DEFAULTS.storage;
    const oldVis = this._config.note_visibility;
    const oldDefault = this._config.default_view;
    const oldLayout = this._config.layout;
    const oldSort = this._config.sort_by;
    const first = !this._configured;
    this._config = { ...EASY_DEFAULTS, ...config };
    this._configured = true;
    const newKey = this._config.storage_key.trim();

    // Startansicht kommt immer aus default_view. Der Umschalter in der Card wechselt
    // nur bis zum nächsten Laden; eine Änderung im Editor gilt sofort.
    if (first || newKey !== oldKey || oldDefault !== this._config.default_view) {
      this._view = this._config.default_view;
    }
    // Darstellung und Sortierung: Wahl dieses Browsers, sonst die Einstellung aus dem Editor.
    // Wer sie im Editor ändert, will sie sehen: dann gilt die Browser-Wahl nicht mehr.
    if (!first && newKey === oldKey && oldLayout !== this._config.layout) this._setLocal("layout", null);
    if (!first && newKey === oldKey && oldSort !== this._config.sort_by) this._setLocal("sort", null);
    this._layoutMode = this._getLocal("layout", EASY_LAYOUTS, newKey);
    this._sort = this._getLocal("sort", EASY_SORTS, newKey);

    this._applyConfig();

    const newMode = this._config.storage;
    const visChanged = !first && oldVis !== this._config.note_visibility;
    if (newKey !== oldKey || newMode !== oldMode || (visChanged && this._readOnly())) {
      const flushing = this._flush(); // speichert noch am alten Ort
      this._storageKey = newKey;
      this._storageMode = newMode;
      this._hideMigrate();
      this._loaded = false;
      this._archive = false;
      this._filters = this._noFilters();
      this._sel = null;
      this._trash = [];
      this._templates = null;
      this._histMark.clear();
      this._notes = [];
      this._base = null;
      this._catFilter = null;
      this._catList = [];
      this._render();
      if (this._hass) flushing.then(() => this._load());
    } else {
      this._render();
    }
  }

  set hass(hass) {
    const first = !this._hass;
    const oldStates = this._hass && this._hass.states;
    const langChanged = this._hass && this._hass.language !== hass.language;
    this._hass = hass;

    const scheme = hass.themes && hass.themes.darkMode ? "dark" : "light";
    if (scheme !== this._scheme) {
      this._scheme = scheme;
      this.style.colorScheme = scheme; // passt den Datums-Picker an Hell/Dunkel an
    }

    if (first) {
      this._applyConfig();
      this._applyReadOnly();
      this._load();
      this._ensureUsers();
    } else if (langChanged) {
      this._applyConfig();
      this._render();
    } else if (oldStates !== hass.states) {
      this._updateLive(oldStates);
    }
  }

  getCardSize() {
    return 6;
  }

  // Höhe "auto": die Card ist so hoch wie ihr Inhalt. Wer im HA-Layout eine
  // feste Höhe einstellt, bekommt eine scrollende Notizliste ohne sichtbaren Balken.
  getGridOptions() {
    return { columns: 12, rows: "auto", min_columns: 6, min_rows: 3 };
  }

  static getConfigElement() {
    return document.createElement("easy-notes-card-editor");
  }

  static getStubConfig() {
    return { ...EASY_DEFAULTS };
  }

  // ---------- Helfer ----------
  _lang() {
    const l = (this._hass && (this._hass.locale?.language || this._hass.language)) || "en";
    return String(l).toLowerCase().startsWith("de") ? "de" : "en";
  }

  _t(key) {
    return EASY_I18N[this._lang()][key];
  }

  _count(n, key) {
    const [one, many] = this._t(key);
    return n === 1 ? one : many.replace("{n}", n);
  }

  _locale() {
    return (this._hass && (this._hass.locale?.language || this._hass.language)) || undefined;
  }

  _remindersOn() {
    return this._config.reminders !== false;
  }

  _isFiltering() {
    return !!this._query.trim() || !!this._catFilter || this._filtersActive();
  }

  _noFilters() {
    return { color: null, tag: null, reminder: false, images: false, open: false, pinned: false };
  }

  _filtersActive() {
    return Object.values(this._filters).some(Boolean);
  }

  // Selbst sortieren geht nur in der eigenen Reihenfolge und ohne Filter
  _canReorder() {
    return !this._isFiltering() && this._sortMode() === "manual" && !this._sel;
  }

  _byId(id) {
    return this._notes.find((n) => String(n.id) === String(id));
  }

  // Notizen, um die es gerade geht: die normalen oder die im Archiv
  _pool() {
    return this._notes.filter((n) => !!n.archived === this._archive);
  }

  _sortMode() {
    return this._sort || this._config.sort_by || "manual";
  }

  // Angeheftete zuerst, danach nach der gewählten Sortierung
  _sorted(list) {
    const mode = this._sortMode();
    const time = (v) => (v ? new Date(v).getTime() || 0 : 0);
    const color = (n) => {
      const i = EASY_COLOR_KEYS.indexOf(n.color);
      return i < 0 ? EASY_COLOR_KEYS.length : i;
    };
    const cmp = {
      manual: () => 0,
      created: (a, b) => time(b.created || b.updated) - time(a.created || a.updated),
      updated: (a, b) => time(b.updated) - time(a.updated),
      reminder: (a, b) => (time(a.remind_at) || Infinity) - (time(b.remind_at) || Infinity) || 0,
      color: (a, b) => color(a) - color(b) || String(a.color).localeCompare(String(b.color)),
      alpha: (a, b) =>
        easyFirstLine(a.text, 200).localeCompare(easyFirstLine(b.text, 200), this._locale(), { numeric: true, sensitivity: "base" }),
    }[mode];
    return [...list].sort((a, b) => !!b.pinned - !!a.pinned || cmp(a, b));
  }

  // Text einer Notiz geändert: Zeitpunkt und (bei gemeinsamen Notizen) Benutzer merken
  _touch(note) {
    note.updated = new Date().toISOString();
    const u = this._hass && this._hass.user;
    if (this._storageMode === "shared" && u && u.name) note.updated_by = u.name;
  }

  _fmtAgo(iso) {
    const t = new Date(iso).getTime();
    if (isNaN(t)) return "";
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 45) return this._t("justNow");
    const steps = [[3600, 60, "minute"], [86400, 3600, "hour"], [7 * 86400, 86400, "day"]];
    for (const [max, div, unit] of steps) {
      if (s >= max) continue;
      try {
        return new Intl.RelativeTimeFormat(this._locale(), { style: "short" }).format(-Math.max(1, Math.floor(s / div)), unit);
      } catch (_) {
        break;
      }
    }
    return "";
  }

  // "Jan, vor 5 Min." bzw. "Bearbeitet vor 5 Min." – ältere Änderungen mit Datum
  _editedText(note) {
    const when = (note.updated && this._fmtAgo(note.updated)) || this._fmtEdited(note);
    if (!when) return "";
    const by = this._editedBy(note);
    return by ? `${by}, ${when}` : `${this._t("edited")} ${when}`;
  }

  _editedBy(note) {
    return this._config.show_edited_by !== false && this._storageMode === "shared" && note.updated_by ? note.updated_by : "";
  }

  _editedTitle(note) {
    const d = this._fmtEdited(note);
    if (!d) return "";
    const by = this._editedBy(note);
    return `${this._t("editedTitle").replace("{d}", d)}${by ? ` ${this._t("by").replace("{u}", by)}` : ""}`;
  }

  // Auswahl, die sich nur dieser Browser merkt (Darstellung, Sortierung)
  _getLocal(name, allowed, key = this._storageKey) {
    try {
      const v = window.localStorage.getItem(`easy-notes:${name}:${key}`);
      return allowed.includes(v) ? v : null;
    } catch (_) {
      return null;
    }
  }

  _setLocal(name, value) {
    try {
      const k = `easy-notes:${name}:${this._storageKey}`;
      if (value === null) window.localStorage.removeItem(k);
      else window.localStorage.setItem(k, value);
    } catch (_) {
      /* Speicher nicht verfügbar: gilt bis zum Neuladen */
    }
  }

  _fmtEdited(note) {
    if (note.updated) {
      try {
        return new Date(note.updated).toLocaleString(this._locale(), {
          day: "2-digit",
          month: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
        });
      } catch (_) {
        /* fall through */
      }
    }
    return note.time || "";
  }

  _fmtReminder(iso) {
    const d = new Date(iso);
    const loc = this._locale();
    const time = d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
    const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((startOf(d) - startOf(new Date())) / 86400000);
    if (diff >= -1 && diff <= 1) {
      try {
        const w = new Intl.RelativeTimeFormat(loc, { numeric: "auto" }).format(diff, "day");
        return `${w.charAt(0).toUpperCase()}${w.slice(1)}, ${time}`;
      } catch (_) {
        /* fall through */
      }
    }
    return d.toLocaleString(loc, {
      weekday: "short",
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  _colorValue(color) {
    return EASY_PALETTE[color] || color || EASY_PALETTE.blue;
  }

  _isDue(n) {
    return this._remindersOn() && !n.archived && !!n.remind_at && new Date(n.remind_at).getTime() <= Date.now();
  }

  _normalize(n) {
    const out = {
      id: n && n.id !== undefined && n.id !== null && n.id !== "" ? n.id : easyUid(),
      text: String((n && n.text) ?? ""),
      color: (n && n.color) || "blue",
      categories: easyCleanCats(
        n && Array.isArray(n.categories) ? n.categories : n && typeof n.category === "string" ? [n.category] : []
      ),
      updated: n && n.updated ? n.updated : undefined,
      time: n && n.time ? n.time : undefined,
    };
    if (n && n.remind_at && !isNaN(new Date(n.remind_at).getTime())) out.remind_at = n.remind_at;
    if (n && n.notified && out.remind_at) out.notified = true;
    if (n && out.remind_at && EASY_REPEATS.includes(n.repeat)) {
      out.repeat = n.repeat;
      if (Number.isInteger(n.repeat_day) && n.repeat_day > 28 && n.repeat_day <= 31) out.repeat_day = n.repeat_day;
      if (n.remind_base && !isNaN(new Date(n.remind_base).getTime())) out.remind_base = n.remind_base;
    }
    if (n && n.cal && typeof n.cal === "object" && typeof n.cal.e === "string") out.cal = { ...n.cal };
    if (n && n.pinned) out.pinned = true;
    if (n && n.archived) out.archived = typeof n.archived === "string" ? n.archived : new Date().toISOString();
    if (n && n.hide_done) out.hide_done = true;
    if (n && n.created && !isNaN(new Date(n.created).getTime())) out.created = n.created;
    if (n && typeof n.updated_by === "string" && n.updated_by) out.updated_by = n.updated_by.slice(0, 80);
    // visible_to fehlt = alle Benutzer; Liste (auch leer) = nur diese Benutzer (+ Admins)
    if (n && Array.isArray(n.visible_to)) out.visible_to = [...new Set(n.visible_to.map(String).filter(Boolean))];
    return out;
  }

  _visibilityOn() {
    return this._config.note_visibility === true && this._storageMode === "shared";
  }

  // Nicht-Admins sehen nur Notizen, die für sie freigegeben sind
  _filterVisible(notes) {
    if (!this._visibilityOn() || !this._readOnly()) return notes;
    const uid = this._hass && this._hass.user && this._hass.user.id;
    return notes.filter((n) => !Array.isArray(n.visible_to) || (uid && n.visible_to.includes(uid)));
  }

  // Benutzerliste (nur für Admins abrufbar), ohne System-Benutzer und ohne Admins
  _ensureUsers() {
    if (!this._visibilityOn() || this._readOnly() || !this._hass || this._usersLoading || this._users) return;
    const u = this._hass.user;
    if (u && u.is_admin === false) return;
    this._usersLoading = true;
    Promise.resolve(this._hass.callWS({ type: "config/auth/list" }))
      .then((list) => {
        const all = (Array.isArray(list) ? list : []).filter((x) => x && !x.system_generated);
        this._userNames = new Map(all.map((x) => [String(x.id), x.name || x.username || String(x.id)]));
        this._users = all
          .filter((x) => x.is_active !== false && !x.is_owner && !(x.group_ids || []).includes("system-admin"))
          .map((x) => ({ id: String(x.id), name: x.name || x.username || String(x.id) }))
          .sort((a, b) => a.name.localeCompare(b.name, this._locale()));
        this._usersError = false;
      })
      .catch((e) => {
        console.warn("Easy Notes: Benutzerliste nicht verfügbar", e);
        this._users = [];
        this._userNames = new Map();
        this._usersError = true;
      })
      .finally(() => {
        this._usersLoading = false;
        if (this._loaded) this._renderSoon();
      });
  }

  // Kurztext für den Hinweis an der Notiz (nur Admins sehen ihn)
  _visLabel(note) {
    if (!Array.isArray(note.visible_to)) return "";
    if (!note.visible_to.length) return this._t("visOnlyAdmins");
    const names = note.visible_to.map((id) => (this._userNames && this._userNames.get(id)) || "?");
    return names.length > 2 ? `${names.slice(0, 2).join(", ")} +${names.length - 2}` : names.join(", ");
  }

  // Alle Kategorien mit Anzahl, alphabetisch
  _allCategories() {
    const map = new Map();
    for (const n of this._pool()) {
      for (const c of n.categories || []) {
        const k = c.toLowerCase();
        if (!map.has(k)) map.set(k, { name: c, count: 0 });
        map.get(k).count++;
      }
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, this._locale()));
  }

  // Beim Tippen eine passende vorhandene Kategorie ergänzen (markierter Rest, Enter/Tab übernimmt).
  // Die Schreibweise der vorhandenen Kategorie wird übernommen ("mom" -> "Momentan in Arbeit").
  _catAutocomplete(input, getKnown) {
    input.setAttribute("autocomplete", "off");
    input.addEventListener("input", (e) => {
      if (e.inputType && !e.inputType.startsWith("insert")) return; // beim Löschen nicht ergänzen
      const v = input.value;
      if (input.selectionStart !== v.length) return;
      const seg = v.slice(v.lastIndexOf(",") + 1).replace(/^\s+/, "");
      if (!seg) return;
      const low = seg.toLowerCase();
      const hit = getKnown().find((c) => c.length > seg.length && c.toLowerCase().startsWith(low));
      if (!hit) return;
      input.value = v.slice(0, v.length - seg.length) + hit;
      try {
        input.setSelectionRange(v.length, input.value.length);
      } catch (_) {
        /* ignore */
      }
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Tab" && !e.shiftKey && input.selectionEnd > input.selectionStart) {
        // Tab übernimmt den Vorschlag, statt das Feld zu verlassen
        e.preventDefault();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
  }

  // Auswahlfeld mit vorhandenen Kategorien
  _catSelect(known, onPick) {
    const select = document.createElement("select");
    select.className = "cat-select";
    select.setAttribute("aria-label", this._t("catPickLabel"));
    select.title = this._t("catPickLabel");
    const ph = document.createElement("option");
    ph.value = "";
    ph.textContent = this._t("catPick");
    ph.disabled = true;
    ph.selected = true;
    select.appendChild(ph);
    for (const c of known) {
      const o = document.createElement("option");
      o.value = c;
      o.textContent = c;
      select.appendChild(o);
    }
    select.addEventListener("change", () => {
      if (select.value) onPick(select.value);
    });
    return select;
  }

  // Alle bekannten Kategorien in Board-Reihenfolge: erst die festgelegten,
  // dann die nur an Notizen vergebenen (alphabetisch)
  _knownCategories() {
    const out = [...this._catList];
    const seen = new Set(out.map((c) => c.toLowerCase()));
    for (const c of this._allCategories()) {
      const k = c.name.toLowerCase();
      if (!seen.has(k)) {
        seen.add(k);
        out.push(c.name);
      }
    }
    return out;
  }

  // Schreibweise einer vorhandenen Kategorie übernehmen ("prio a" -> "Prio A")
  _canonicalCat(name) {
    const k = String(name || "").replace(/\s+/g, " ").trim().toLowerCase();
    return this._knownCategories().find((c) => c.toLowerCase() === k) || String(name || "").replace(/\s+/g, " ").trim();
  }

  // Neue Kategorien in die festgelegte Liste aufnehmen. true = Liste hat sich geändert.
  // Dabei werden auch die bisher nur an Notizen vergebenen Kategorien fest übernommen,
  // damit ihre Zeile im Board stehen bleibt, wenn die letzte Notiz verschoben wird.
  _rememberCats(names) {
    const known = this._knownCategories();
    const had = new Set(known.map((c) => c.toLowerCase()));
    const fresh = (names || []).map((c) => String(c || "").replace(/\s+/g, " ").trim()).filter((c) => c && !had.has(c.toLowerCase()));
    if (!fresh.length) return false;
    this._catList = easyCleanCatList([...known, ...fresh]);
    return true;
  }

  _matchesQuery(n) {
    if (!this._matchesFilters(n)) return false;
    const q = this._query.trim().toLowerCase();
    return !q || n.text.toLowerCase().includes(q) || (n.categories || []).some((c) => c.toLowerCase().includes(q));
  }

  _matchesFilters(n) {
    const f = this._filters;
    return (
      (!f.color || (n.color || "blue") === f.color) &&
      (!f.tag || easyTags(n.text).some((t) => t.toLowerCase() === f.tag.toLowerCase())) &&
      (!f.reminder || !!n.remind_at) &&
      (!f.images || new RegExp(EASY_IMG_RE.source).test(n.text)) &&
      (!f.open || easyTasks(n.text).open > 0) &&
      (!f.pinned || !!n.pinned)
    );
  }

  _matches(n) {
    if (!this._matchesQuery(n)) return false;
    if (this._catFilter) {
      const f = this._catFilter.toLowerCase();
      if (!(n.categories || []).some((c) => c.toLowerCase() === f)) return false;
    }
    return true;
  }

  _icon(path) {
    const i = document.createElement("ha-svg-icon");
    i.path = path;
    return i;
  }

  // ha-button immer mit explizitem appearance/variant/size (siehe HA-Frontend-Richtlinien)
  _btn({ icon, label, title, appearance = "plain", variant = "neutral", size = "s", cls = "" }) {
    const b = document.createElement("ha-button");
    b.setAttribute("appearance", appearance);
    b.setAttribute("variant", variant);
    b.setAttribute("size", size);
    if (cls) b.className = cls;
    if (title) {
      b.title = title;
      b.setAttribute("aria-label", title);
    }
    if (icon) b.appendChild(this._icon(icon));
    if (label) {
      const s = document.createElement("span");
      s.textContent = label;
      b.appendChild(s);
    }
    return b;
  }

  _autosize(ta) {
    ta.style.height = "auto";
    const h = ta.scrollHeight;
    ta.style.height = h > 0 ? `${Math.min(h + 2, 260)}px` : "";
  }

  // ---------- Aufbau ----------
  _buildSkeleton() {
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; height: 100%; }
        ha-card {
          height: 100%;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .content {
          flex: 1 1 auto;
          min-height: 0;
          height: 100%;
          box-sizing: border-box;
          padding: var(--ha-space-4, 16px);
          display: flex;
          flex-direction: column;
          gap: var(--ha-space-3, 12px);
        }
        /* Nur Notizliste und Netz geben bei fester Höhe nach */
        .content > :not(.notes-list):not(.graph-host) { flex-shrink: 0; }
        .header {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: var(--ha-space-2, 8px);
        }
        .controls {
          display: flex;
          align-items: center;
          gap: var(--ha-space-2, 8px);
          margin-inline-start: auto;
        }
        .ro {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          flex-shrink: 0;
          padding: 3px 9px 3px 7px;
          border-radius: 999px;
          background: var(--secondary-background-color);
          color: var(--secondary-text-color);
          font-size: 12px;
          font-weight: 500;
        }
        .ro[hidden] { display: none; }
        .ro ha-svg-icon { --mdc-icon-size: 14px; }
        .migrate {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          padding: 10px 12px 10px 14px;
          border-radius: 12px;
          border-inline-start: 4px solid var(--info-color, var(--primary-color));
          background: color-mix(in srgb, var(--info-color, var(--primary-color)) 14%, transparent);
          font-size: 14px;
        }
        .migrate[hidden] { display: none; }
        .migrate-text { flex: 1 1 220px; }
        .title-wrap {
          flex: 1 1 120px;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .count {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-width: 28px;
          height: 26px;
          box-sizing: border-box;
          padding: 0 9px;
          border-radius: 999px;
          background: color-mix(in srgb, var(--primary-color) 14%, transparent);
          color: var(--primary-color);
          font-size: 13px;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          line-height: 1;
          white-space: nowrap;
        }
        .count[hidden] { display: none; }
        .count .count-all { opacity: 0.65; font-weight: 500; }
        .title {
          flex: 0 1 auto;
          min-width: 0;
          margin: 0;
          font-size: 20px;
          font-weight: 600;
          letter-spacing: -0.01em;
          color: var(--primary-text-color);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .badge {
          display: none;
          align-items: center;
          gap: 4px;
          padding: 4px 9px 4px 7px;
          border: 1px solid var(--warning-color, #ffa600);
          border-radius: 999px;
          background: var(--secondary-background-color);
          background: color-mix(in srgb, var(--warning-color, #ffa600) 22%, var(--card-background-color));
          color: var(--primary-text-color);
          font: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
        }
        .badge ha-svg-icon { --mdc-icon-size: 16px; }
        #add-btn ha-svg-icon { --mdc-icon-size: 18px; margin-inline-end: 4px; }

        /* Ansicht umschalten */
        .seg {
          display: inline-flex;
          padding: 3px;
          gap: 2px;
          border-radius: 999px;
          background: var(--secondary-background-color);
          flex-shrink: 0;
        }
        .seg-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 34px;
          height: 30px;
          padding: 0;
          border: none;
          border-radius: 999px;
          background: transparent;
          color: var(--secondary-text-color);
          cursor: pointer;
          transition: background-color 0.15s, color 0.15s;
        }
        .seg-btn ha-svg-icon { --mdc-icon-size: 19px; }
        .seg-btn:hover { color: var(--primary-text-color); }
        .seg-btn[aria-pressed="true"] {
          background: var(--card-background-color);
          color: var(--primary-color);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
        }
        .seg-btn:focus-visible, .menu-item:focus-visible, .fchip:focus-visible, .cat-chip:focus-visible {
          outline: 2px solid var(--primary-color);
          outline-offset: 2px;
        }

        /* Menü Sichern/Wiederherstellen */
        .menu-wrap { position: relative; flex-shrink: 0; }
        .menu {
          position: fixed;
          z-index: 9998;
          display: none;
          flex-direction: column;
          min-width: 240px;
          max-height: calc(100vh - 16px);
          box-sizing: border-box;
          overflow-y: auto;
          color: var(--primary-text-color);
          padding: 6px;
          border-radius: 14px;
          background: var(--card-background-color);
          border: 1px solid var(--divider-color);
          box-shadow: var(--ha-box-shadow-l, 0 12px 28px rgba(0, 0, 0, 0.35));
        }
        .menu.open { display: flex; }
        .menu-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border: none;
          border-radius: 10px;
          background: transparent;
          color: var(--primary-text-color);
          font: inherit;
          font-size: 14px;
          text-align: start;
          white-space: nowrap;
          cursor: pointer;
        }
        .menu-item:hover { background: var(--secondary-background-color); }
        .menu-item ha-svg-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); }

        .search-box { position: relative; }
        .search-icon {
          position: absolute;
          inset-inline-start: 12px;
          top: 50%;
          transform: translateY(-50%);
          color: var(--secondary-text-color);
          pointer-events: none;
          --mdc-icon-size: 20px;
        }
        .search-input {
          width: 100%;
          box-sizing: border-box;
          padding: 9px 12px;
          padding-inline-start: 40px;
          background: var(--secondary-background-color);
          border: 1px solid transparent;
          border-radius: 12px;
          color: var(--primary-text-color);
          font: inherit;
          font-size: 14px;
          outline: none;
        }
        .search-input:focus { border-color: var(--primary-color); }
        ha-alert { display: block; }

        /* Kategorie-Filter */
        .catbar {
          display: flex;
          gap: 6px;
          overflow-x: auto;
          scrollbar-width: none;
          margin: -2px 0;
          padding: 2px 0;
        }
        .catbar::-webkit-scrollbar { display: none; }
        .catbar[hidden] { display: none; }
        /* Kategorie-Leiste: seitlich scrollbar per Pfeil, Mausrad, Ziehen oder Wischen */
        .catwrap { position: relative; }
        .catwrap[hidden] { display: none; }
        .catwrap.can-scroll .catbar { cursor: grab; }
        .catbar.dragging { cursor: grabbing; user-select: none; -webkit-user-select: none; }
        .catbar.dragging .fchip { pointer-events: none; }
        .catwrap.can-next .catbar {
          -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 64px), transparent calc(100% - 12px));
          mask-image: linear-gradient(to right, #000 calc(100% - 64px), transparent calc(100% - 12px));
        }
        .catwrap.can-prev .catbar {
          -webkit-mask-image: linear-gradient(to left, #000 calc(100% - 64px), transparent calc(100% - 12px));
          mask-image: linear-gradient(to left, #000 calc(100% - 64px), transparent calc(100% - 12px));
        }
        .catwrap.can-prev.can-next .catbar {
          -webkit-mask-image: linear-gradient(to right, transparent 12px, #000 64px, #000 calc(100% - 64px), transparent calc(100% - 12px));
          mask-image: linear-gradient(to right, transparent 12px, #000 64px, #000 calc(100% - 64px), transparent calc(100% - 12px));
        }
        .cb-arrow {
          position: absolute;
          top: 50%;
          z-index: 1;
          display: none;
          align-items: center;
          justify-content: center;
          width: 30px;
          height: 30px;
          padding: 0;
          border: 1px solid var(--divider-color);
          border-radius: 50%;
          background: var(--card-background-color);
          color: var(--primary-text-color);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
          transform: translateY(-50%);
          cursor: pointer;
        }
        .cb-arrow:hover { background: var(--secondary-background-color); }
        .cb-arrow ha-svg-icon { --mdc-icon-size: 20px; }
        .cb-arrow.prev { left: 0; }
        .cb-arrow.next { right: 0; }
        .catwrap.can-prev .cb-arrow.prev, .catwrap.can-next .cb-arrow.next { display: inline-flex; }
        .fchip {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 999px;
          border: 1px solid var(--divider-color);
          background: transparent;
          color: var(--primary-text-color);
          font: inherit;
          font-size: 13px;
          cursor: pointer;
          white-space: nowrap;
        }
        .fchip .cnt { color: var(--secondary-text-color); font-size: 12px; }
        .fchip.active {
          border-color: var(--primary-color);
          color: var(--primary-color);
          font-weight: 600;
        }
        .fchip.active .cnt { color: inherit; opacity: 0.75; }

        /* Spalten-Layout: jede Spalte stapelt unabhängig */
        .notes-list {
          flex: 1 1 auto;
          min-height: 0;
          display: flex;
          align-items: flex-start;
          gap: var(--ha-space-3, 12px);
          overflow-y: auto;
          padding: 6px;
          margin: -6px;
        }
        /* Kein sichtbarer Scrollbalken in der Card; ein weicher Rand zeigt, dass es weitergeht */
        .notes-list, .note-md, .note-textarea, .pv-body, .md pre, .md .table-wrap {
          scrollbar-width: none;
        }
        .notes-list::-webkit-scrollbar, .note-md::-webkit-scrollbar, .note-textarea::-webkit-scrollbar,
        .pv-body::-webkit-scrollbar, .md pre::-webkit-scrollbar, .md .table-wrap::-webkit-scrollbar {
          display: none;
        }
        .notes-list.fade-bottom {
          -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 32px), transparent);
          mask-image: linear-gradient(to bottom, #000 calc(100% - 32px), transparent);
        }
        .notes-list.fade-top {
          -webkit-mask-image: linear-gradient(to top, #000 calc(100% - 32px), transparent);
          mask-image: linear-gradient(to top, #000 calc(100% - 32px), transparent);
        }
        .notes-list.fade-top.fade-bottom {
          -webkit-mask-image: linear-gradient(to bottom, transparent, #000 32px, #000 calc(100% - 32px), transparent);
          mask-image: linear-gradient(to bottom, transparent, #000 32px, #000 calc(100% - 32px), transparent);
        }
        .col {
          flex: 1 1 0;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: var(--ha-space-3, 12px);
        }

        .note {
          --c: var(--blue-color, #38bdf8);
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 8px 10px 10px;
          border-radius: 16px;
          background: var(--secondary-background-color);
          background: color-mix(in srgb, var(--c) 14%, var(--card-background-color));
          border: 1px solid var(--divider-color);
          border: 1px solid color-mix(in srgb, var(--c) 36%, transparent);
        }
        .note::before {
          content: "";
          position: absolute;
          inset: 0 0 auto 0;
          height: 4px;
          background: var(--c);
        }
        .note.dragging {
          z-index: 5;
          cursor: grabbing;
          opacity: 0.96;
          box-shadow: var(--ha-box-shadow-l, 0 12px 28px rgba(0, 0, 0, 0.3));
        }
        .note.flash { animation: flash 1.4s ease-out 1; }
        @keyframes flash {
          0% { box-shadow: 0 0 0 0 var(--c); }
          30% { box-shadow: 0 0 0 4px var(--c); }
          100% { box-shadow: 0 0 0 0 transparent; }
        }
        .note.due { animation: due-pulse 2.4s ease-in-out infinite; }
        @keyframes due-pulse {
          0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--warning-color, #ffa600) 55%, transparent); }
          50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--warning-color, #ffa600) 0%, transparent); }
        }

        .note-top { display: flex; align-items: center; gap: 0; margin-top: 4px; }
        .spacer { flex: 1; }
        .handle {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 26px;
          height: 32px;
          padding: 0;
          border: none;
          border-radius: 8px;
          background: transparent;
          color: var(--secondary-text-color);
          cursor: grab;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
        }
        .handle:hover, .handle:focus-visible { background: rgba(127, 127, 127, 0.18); outline: none; }
        .handle ha-svg-icon { --mdc-icon-size: 20px; }
        .filtering .handle { display: none; }
        .act ha-svg-icon { --mdc-icon-size: 19px; }
        .del-icon {
          color: color-mix(in srgb, var(--error-color, #db4437) 50%, var(--secondary-text-color));
          transition: color 0.15s;
        }
        .del-btn:hover .del-icon, .del-btn:focus-visible .del-icon { color: var(--error-color, #db4437); }

        .due-bar {
          display: none;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px;
          padding: 4px 6px 4px 10px;
          border-radius: 12px;
          background: color-mix(in srgb, var(--warning-color, #ffa600) 24%, transparent);
          font-size: 13px;
          font-weight: 600;
          color: var(--primary-text-color);
        }
        .note.due .due-bar { display: flex; }
        .due-bar .grow { flex: 1; min-width: 110px; display: flex; align-items: center; gap: 6px; }
        .due-bar .grow ha-svg-icon { --mdc-icon-size: 18px; }

        .note-textarea {
          width: 100%;
          box-sizing: border-box;
          min-height: 52px;
          max-height: 260px;
          padding: 2px 2px;
          background: transparent;
          border: none;
          outline: none;
          color: var(--primary-text-color);
          font: inherit;
          font-size: 15px;
          line-height: 1.45;
          resize: none;
          overflow-y: auto;
        }
        .note-textarea::placeholder { color: var(--secondary-text-color); }
        .note-body { min-height: 44px; }
        .note-md {
          min-height: 40px;
          max-height: 380px;
          overflow-y: auto;
          padding: 2px;
          border-radius: 8px;
          cursor: text;
          outline: none;
        }
        .note-md:focus-visible { box-shadow: 0 0 0 2px var(--primary-color); }
        /* Erste Zeile als Überschrift (note_title) */
        .note-title {
          margin: 0 0 8px;
          padding-bottom: 6px;
          border-bottom: 1px solid color-mix(in srgb, var(--c, var(--primary-color)) 40%, var(--divider-color));
          font-size: 1.12em;
          font-weight: 700;
          line-height: 1.3;
          overflow-wrap: anywhere;
        }
        .note-title a { font-weight: inherit; }
        .note-title.solo { margin-bottom: 0; padding-bottom: 0; border-bottom: none; }
        /* In der Kachel bleibt sie beim Scrollen oben stehen */
        .note-md .note-title {
          position: sticky;
          top: -2px;
          z-index: 1;
          padding-top: 2px;
          background: var(--card-background-color);
          background: color-mix(in srgb, var(--c) 14%, var(--card-background-color));
        }
        .md-placeholder { color: var(--secondary-text-color); font-size: 15px; }
        .editor-btn { margin: -6px -6px -6px -2px; }

        /* Markdown */
        .md {
          font-size: 15px;
          line-height: 1.5;
          color: var(--primary-text-color);
          overflow-wrap: anywhere;
        }
        .md-img-link { display: inline-block; max-width: 100%; line-height: 0; }
        .md-img {
          display: block;
          max-width: 100%;
          height: auto;
          max-height: 420px;
          margin: 4px 0;
          border-radius: 8px;
          border: 1px solid var(--divider-color);
          object-fit: contain;
          background: color-mix(in srgb, var(--primary-text-color) 5%, transparent);
        }
        .md-img:not([src]) { min-width: 120px; min-height: 60px; }
        .md-img-missing { opacity: 0.5; }
        .md > :first-child { margin-top: 0; }
        .md > :last-child { margin-bottom: 0; }
        .md p { margin: 0 0 8px; }
        .md h1, .md h2, .md h3, .md h4, .md h5, .md h6 { margin: 6px 0 6px; line-height: 1.25; }
        .md h1 { font-size: 20px; font-weight: 700; letter-spacing: -0.01em; }
        .md h2 { font-size: 17px; font-weight: 650; }
        .md h3 { font-size: 15.5px; font-weight: 650; }
        .md h4, .md h5, .md h6 { font-size: 14px; font-weight: 650; color: var(--secondary-text-color); }
        .md ul, .md ol { margin: 0 0 8px; padding-inline-start: 22px; }
        .md li { margin: 2px 0; }
        .md li > ul, .md li > ol { margin: 2px 0 0; }
        .md li.task {
          list-style: none;
          margin-inline-start: -22px;
          display: grid;
          grid-template-columns: auto 1fr;
          column-gap: 8px;
          align-items: start;
        }
        .md li.task > ul, .md li.task > ol { grid-column: 2; }
        .md li.task input {
          width: 16px;
          height: 16px;
          margin: 3px 0 0;
          accent-color: var(--c, var(--primary-color));
          cursor: pointer;
        }
        .md li.task.done > span { text-decoration: line-through; color: var(--secondary-text-color); }
        .md code {
          font-family: var(--code-font-family, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
          font-size: 0.87em;
          padding: 1px 5px;
          border-radius: 6px;
          background: color-mix(in srgb, var(--primary-text-color) 11%, transparent);
        }
        .md pre {
          margin: 0 0 8px;
          padding: 10px 12px;
          border-radius: 10px;
          background: color-mix(in srgb, #000 30%, transparent);
          overflow-x: auto;
        }
        .md pre code { padding: 0; background: none; font-size: 13px; line-height: 1.5; white-space: pre; }
        .md blockquote {
          margin: 0 0 8px;
          padding: 2px 0 2px 12px;
          border-inline-start: 3px solid var(--c, var(--primary-color));
          color: var(--secondary-text-color);
        }
        .md hr { border: none; border-top: 1px solid var(--divider-color); margin: 10px 0; }
        .md a { color: var(--primary-color); text-decoration: underline; text-underline-offset: 2px; }
        .md .table-wrap { overflow-x: auto; margin: 0 0 8px; }
        .md table { border-collapse: collapse; font-size: 13px; width: 100%; }
        .md th, .md td { border: 1px solid var(--divider-color); padding: 4px 8px; text-align: start; vertical-align: top; }
        .md th { font-weight: 600; background: color-mix(in srgb, var(--primary-text-color) 6%, transparent); }

        .panel {
          position: relative;
          display: none;
          flex-direction: column;
          gap: 8px;
          margin-top: 4px;
          padding: 8px;
          border-radius: 12px;
          background: color-mix(in srgb, var(--card-background-color) 65%, transparent);
          border: 1px solid var(--divider-color);
        }
        .panel.open { display: flex; }
        /* Kleiner Pfeil zum gedrückten Button */
        .panel::before {
          content: "";
          position: absolute;
          top: -6px;
          left: calc(var(--arrow-x, 50%) - 5px);
          width: 10px;
          height: 10px;
          background: var(--card-background-color);
          background: color-mix(in srgb, var(--c) 14%, var(--card-background-color));
          border-top: 1px solid var(--divider-color);
          border-left: 1px solid var(--divider-color);
          transform: rotate(45deg);
          clip-path: polygon(0 0, 100% 0, 0 100%);
        }
        .act.on ha-svg-icon, .act.on .del-icon { color: var(--primary-color); }
        .swatches, .chips { display: flex; flex-wrap: wrap; gap: 8px; }
        .swatch {
          width: 28px;
          height: 28px;
          padding: 0;
          border-radius: 50%;
          border: 2px solid transparent;
          box-shadow: inset 0 0 0 2px var(--card-background-color);
          cursor: pointer;
        }
        .swatch.sel { border-color: var(--primary-text-color); }
        .swatch-custom {
          position: relative;
          box-sizing: border-box;
          background: conic-gradient(#f44336, #ffeb3b, #4caf50, #00bcd4, #2196f3, #9c27b0, #f44336);
          cursor: pointer;
          overflow: hidden;
        }
        .swatch-custom input {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          opacity: 0;
          border: none;
          padding: 0;
          cursor: pointer;
        }
        .swatch-custom:focus-within { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .swatch:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .dt, .cat-input {
          width: 100%;
          box-sizing: border-box;
          padding: 8px 10px;
          border-radius: 10px;
          border: 1px solid var(--divider-color);
          background: var(--secondary-background-color);
          color: var(--primary-text-color);
          font: inherit;
          font-size: 14px;
          outline: none;
        }
        .dt:focus, .cat-input:focus, .cat-select:focus { border-color: var(--primary-color); }
        .chips { gap: 6px; }
        .cat-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
        .cat-row .cat-input { flex: 1 1 120px; min-width: 0; }
        .cat-select {
          flex: 1 1 100%;
          min-width: 0;
          max-width: 100%;
          box-sizing: border-box;
          padding: 8px 6px;
          border-radius: 10px;
          border: 1px solid var(--divider-color);
          background: var(--secondary-background-color);
          color: var(--primary-text-color);
          font: inherit;
          font-size: 14px;
          outline: none;
          cursor: pointer;
        }

        .cats { display: flex; flex-wrap: wrap; gap: 6px; }
        .cats:empty { display: none; }
        .cat-chip {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          max-width: 100%;
          padding: 2px 9px;
          border: none;
          border-radius: 999px;
          background: color-mix(in srgb, var(--c, var(--primary-color)) 24%, transparent);
          color: var(--primary-text-color);
          font: inherit;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .cat-chip.removable { padding-inline-end: 4px; }
        .cat-chip .x { --mdc-icon-size: 14px; opacity: 0.7; }
        .cat-chip.suggest {
          background: transparent;
          border: 1px dashed var(--divider-color);
          color: var(--secondary-text-color);
        }

        .note-foot {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px;
          min-height: 20px;
          font-size: 12px;
          color: var(--secondary-text-color);
        }
        .foot-spacer { flex: 1; }
        .chip {
          display: none;
          align-items: center;
          gap: 4px;
          padding: 2px 8px;
          border-radius: 999px;
          background: color-mix(in srgb, var(--c) 24%, transparent);
          color: var(--primary-text-color);
          font-size: 12px;
          font-weight: 500;
        }
        .chip.show { display: inline-flex; }
        .vis-chip {
          display: none;
          align-items: center;
          gap: 4px;
          max-width: 100%;
          padding: 2px 8px;
          border-radius: 999px;
          background: color-mix(in srgb, var(--primary-text-color) 9%, transparent);
          color: var(--primary-text-color);
          font-size: 12px;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .vis-chip.show { display: inline-flex; }
        .vis-chip ha-svg-icon { --mdc-icon-size: 14px; flex-shrink: 0; }
        .vis-list { display: flex; flex-direction: column; gap: 2px; }
        .vis-row {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 5px 4px;
          border-radius: 8px;
          font-size: 14px;
          color: var(--primary-text-color);
          cursor: pointer;
        }
        .vis-row:hover { background: color-mix(in srgb, var(--primary-text-color) 6%, transparent); }
        .vis-row input { width: 16px; height: 16px; margin: 0; accent-color: var(--primary-color); cursor: pointer; }
        .vis-row.vis-all { font-weight: 600; border-bottom: 1px solid var(--divider-color); border-radius: 8px 8px 0 0; margin-bottom: 2px; }
        .vis-hint { font-size: 12px; color: var(--secondary-text-color); padding: 4px 4px 0; }
        .chip.overdue { background: color-mix(in srgb, var(--warning-color, #ffa600) 38%, transparent); }
        .chip ha-svg-icon { --mdc-icon-size: 14px; }

        .more { display: flex; justify-content: center; margin-top: -4px; }
        .more[hidden] { display: none; }
        .more ha-svg-icon { --mdc-icon-size: 18px; }
        .empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          padding: 28px 12px;
          text-align: center;
          color: var(--secondary-text-color);
          font-size: 14px;
        }
        .empty ha-svg-icon { --mdc-icon-size: 40px; opacity: 0.6; }

        /* Listenansicht (nur breite Cards) */
        .seg[hidden] { display: none; }
        .notes-list.list-mode { display: block; }
        .list-mode .handle { display: none; }
        .lv {
          display: grid;
          grid-template-columns: minmax(260px, 340px) minmax(0, 1fr);
          gap: 16px;
          align-items: start;
        }
        .lv-rows {
          display: flex;
          flex-direction: column;
          gap: 2px;
          max-height: min(78vh, 960px);
          overflow-y: auto;
          scrollbar-width: none;
          padding: 2px;
        }
        .lv-rows::-webkit-scrollbar { display: none; }
        .lv-row {
          display: grid;
          grid-template-columns: 4px minmax(0, 1fr) auto;
          column-gap: 10px;
          width: 100%;
          padding: 9px 10px 9px 0;
          border: none;
          border-radius: 12px;
          background: transparent;
          color: var(--primary-text-color);
          font: inherit;
          text-align: start;
          cursor: pointer;
        }
        .lv-row:hover { background: var(--secondary-background-color); }
        .lv-row[aria-current="true"] { background: color-mix(in srgb, var(--c) 16%, var(--card-background-color)); }
        .lv-row:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
        .lv-bar { grid-row: 1 / span 3; border-radius: 4px; background: var(--c); }
        .lv-title {
          font-size: 14.5px;
          font-weight: 600;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .lv-date {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 12px;
          color: var(--secondary-text-color);
          white-space: nowrap;
        }
        .lv-date ha-svg-icon { --mdc-icon-size: 13px; }
        .lv-row.due .lv-date { color: var(--warning-color, #ffa600); font-weight: 600; }
        .lv-snip, .lv-meta {
          grid-column: 2 / span 2;
          font-size: 13px;
          color: var(--secondary-text-color);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .lv-snip:empty { display: none; }
        .lv-meta { font-size: 12px; margin-top: 2px; }
        .lv-meta:empty { display: none; }
        .lv-detail { min-width: 0; }
        .lv-detail .note-md { max-height: none; }
        .lv-detail .md { font-size: 15.5px; }

        /* Board-Ansicht: eine Zeile pro Kategorie */
        .notes-list.board-mode { display: block; }
        .board { display: flex; flex-direction: column; gap: 4px; }
        .board-hint { padding: 8px 2px 4px; font-size: 14px; color: var(--secondary-text-color); }
        .bl {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 8px 6px 10px;
          border-radius: 0;
          border-bottom: 1px solid var(--divider-color);
          transition: background-color 0.15s;
        }
        .bl.over { background: color-mix(in srgb, var(--primary-color) 9%, transparent); }
        .bl-head { display: flex; align-items: center; gap: 6px; min-height: 32px; }
        .bl-name {
          min-width: 0;
          font-size: 15px;
          font-weight: 600;
          color: var(--primary-text-color);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .bl-none .bl-name { color: var(--secondary-text-color); font-weight: 500; }
        .bl-cnt {
          flex-shrink: 0;
          min-width: 20px;
          padding: 1px 7px;
          border-radius: 999px;
          background: var(--secondary-background-color);
          color: var(--secondary-text-color);
          font-size: 12px;
          text-align: center;
        }
        .bl-head .act { flex-shrink: 0; }
        .bl-track {
          display: flex;
          align-items: stretch;
          gap: 10px;
          min-height: 64px;
          overflow-x: auto;
          padding: 4px 2px 6px;
          scrollbar-width: thin;
          scroll-snap-type: x proximity;
        }
        .bl-empty {
          flex: 1 0 160px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px dashed var(--divider-color);
          border-radius: 12px;
          font-size: 13px;
          color: var(--secondary-text-color);
        }
        .bl-track .bc ~ .bl-empty { display: none; }
        /* Umbruch (board_wrap): alle Karten einer Kategorie in mehreren Reihen */
        .board.wrap .bl-track {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--easy-board-card-width, 190px)), 1fr));
          overflow-x: visible;
          scroll-snap-type: none;
        }
        .board.wrap .bc { min-width: 0; }
        .board.wrap .bc-title { -webkit-line-clamp: 3; }
        .board.wrap .bl-empty { grid-column: 1 / -1; }
        .bc {
          --c: var(--blue-color, #38bdf8);
          position: relative;
          flex: 0 0 var(--easy-board-card-width, 210px);
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          gap: 4px;
          min-height: 64px;
          padding: 9px 8px 9px 12px;
          overflow: hidden;
          border-radius: 12px;
          background: var(--secondary-background-color);
          background: color-mix(in srgb, var(--c) 14%, var(--card-background-color));
          border: 1px solid color-mix(in srgb, var(--c) 40%, transparent);
          color: var(--primary-text-color);
          cursor: pointer;
          scroll-snap-align: start;
          user-select: none;
          -webkit-user-select: none;
        }
        .bc::before {
          content: "";
          position: absolute;
          inset: 0 auto 0 0;
          width: 4px;
          background: var(--c);
        }
        .bc:hover { border-color: var(--c); }
        .bc:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .bc.due { animation: due-pulse 2.4s ease-in-out infinite; }
        .bc-top { display: flex; align-items: flex-start; gap: 4px; }
        .bc-title {
          flex: 1;
          min-width: 0;
          font-size: 14px;
          font-weight: 600;
          line-height: 1.3;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          overflow-wrap: break-word;
          hyphens: auto;
          -webkit-hyphens: auto;
        }
        .bc-handle {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          margin: -3px -3px 0 0;
          padding: 0;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--secondary-text-color);
          cursor: grab;
          touch-action: none;
        }
        .bc-handle:hover, .bc-handle:focus-visible { background: rgba(127, 127, 127, 0.18); outline: none; }
        .bc-handle ha-svg-icon, .bc-menu ha-svg-icon { --mdc-icon-size: 18px; }
        .bc-menu {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          margin: -3px 0 0;
          padding: 0;
          border: none;
          border-radius: 6px;
          background: transparent;
          color: var(--secondary-text-color);
          cursor: pointer;
        }
        .bc-menu:hover, .bc-menu:focus-visible, .bc-menu[aria-expanded="true"] {
          background: rgba(127, 127, 127, 0.18);
          color: var(--primary-text-color);
          outline: none;
        }
        .bc-pop {
          position: fixed;
          z-index: 9998;
          box-sizing: border-box;
          width: min(300px, calc(100vw - 16px));
          max-height: min(80vh, 640px);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          gap: 2px;
          padding: 6px;
          border-radius: 14px;
          border: 1px solid var(--divider-color);
          background: var(--card-background-color, #fff);
          color: var(--primary-text-color);
          box-shadow: var(--ha-box-shadow-l, 0 10px 28px rgba(0, 0, 0, 0.3));
          font-size: 14px;
        }
        .bc-pop-item {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          min-height: 38px;
          padding: 6px 10px;
          border: none;
          border-radius: 10px;
          background: transparent;
          color: inherit;
          font: inherit;
          text-align: start;
          cursor: pointer;
        }
        .bc-pop-item ha-svg-icon { --mdc-icon-size: 20px; color: var(--secondary-text-color); flex-shrink: 0; }
        .bc-pop-item:hover, .bc-pop-item:focus-visible { background: color-mix(in srgb, var(--primary-text-color) 7%, transparent); outline: none; }
        .bc-pop-item.on { background: color-mix(in srgb, var(--primary-color) 12%, transparent); }
        .bc-pop-item.on ha-svg-icon { color: var(--primary-color); }
        .bc-pop-item.danger, .bc-pop-item.danger ha-svg-icon { color: var(--error-color, #db4437); }
        .bc-pop-sub {
          margin-inline-start: auto;
          font-size: 12px;
          color: var(--secondary-text-color);
          white-space: nowrap;
        }
        .bc-pop-panel {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin: 2px 4px 6px;
          padding: 8px;
          border-radius: 10px;
          border: 1px solid var(--divider-color);
          background: color-mix(in srgb, var(--c) 8%, var(--card-background-color, #fff));
        }
        .del-confirm { display: flex; flex-direction: column; gap: 6px; }
        .del-q { font-weight: 600; }
        .del-hint { font-size: 13px; color: var(--secondary-text-color); }
        .del-row { display: flex; flex-wrap: wrap; gap: 6px; justify-content: flex-end; }
        .bc-thumb {
          display: block;
          width: 100%;
          height: 84px;
          object-fit: cover;
          border-radius: 8px;
          border: 1px solid var(--divider-color);
          background: color-mix(in srgb, var(--primary-text-color) 5%, transparent);
          pointer-events: none;
        }
        .bc-snip {
          font-size: 12.5px;
          line-height: 1.35;
          color: var(--secondary-text-color);
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
          overflow-wrap: anywhere;
        }
        .bc-meta { display: flex; flex-wrap: wrap; gap: 4px; margin-top: auto; padding-top: 2px; }
        .bc-tag {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          max-width: 100%;
          padding: 1px 7px;
          border-radius: 999px;
          background: color-mix(in srgb, var(--c) 24%, transparent);
          font-size: 11.5px;
          font-weight: 500;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .bc-tag ha-svg-icon { --mdc-icon-size: 13px; flex-shrink: 0; }
        .bc-tag.ok { background: color-mix(in srgb, var(--success-color, #43a047) 26%, transparent); }
        .bc.due .bc-tag.rem { background: color-mix(in srgb, var(--warning-color, #ffa600) 40%, transparent); }
        .bc-tag.cat { background: transparent; border: 1px solid var(--divider-color); color: var(--secondary-text-color); }
        .bc.bc-placeholder {
          opacity: 0.35;
          border-style: dashed;
          animation: none;
        }
        .bc-ghost {
          position: fixed;
          z-index: 9999;
          margin: 0;
          pointer-events: none;
          cursor: grabbing;
          transform: rotate(1.5deg) scale(1.03);
          box-shadow: var(--ha-box-shadow-l, 0 12px 28px rgba(0, 0, 0, 0.35));
          background: color-mix(in srgb, var(--c) 18%, var(--card-background-color, #fff));
        }
        :host(.board-dragging) { cursor: grabbing; user-select: none; -webkit-user-select: none; }
        .board-add { margin-top: 8px; padding: 0 6px; }
        @media (max-width: 600px) {
          .bc { flex-basis: var(--easy-board-card-width, 170px); }
          .board.wrap .bl-track {
            grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--easy-board-card-width, 145px)), 1fr));
          }
        }

        /* Netzansicht */
        .graph-host { display: none; }
        .graph-host.show {
          display: block;
          position: relative;
          flex: 1 1 auto;
          min-height: var(--easy-graph-h, 380px);
        }
        .graph-wrap {
          position: absolute;
          inset: 0;
          border-radius: 16px;
          overflow: hidden;
          background:
            radial-gradient(circle at 50% 42%,
              color-mix(in srgb, var(--primary-color) 10%, var(--secondary-background-color)) 0%,
              var(--secondary-background-color) 72%);
          border: 1px solid var(--divider-color);
        }
        .graph-wrap::before {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          background-image: radial-gradient(color-mix(in srgb, var(--primary-text-color) 9%, transparent) 1px, transparent 1.2px);
          background-size: 22px 22px;
        }
        .graph-svg {
          position: relative;
          display: block;
          width: 100%;
          height: 100%;
          cursor: grab;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
        }
        .graph-svg:active { cursor: grabbing; }
        .g-link {
          stroke: var(--secondary-text-color);
          stroke-opacity: 0.3;
          stroke-width: 1.2;
          vector-effect: non-scaling-stroke;
          transition: stroke-opacity 0.15s;
        }
        .g-node { cursor: pointer; transition: opacity 0.15s; }
        .g-node .hit { fill: transparent; }
        .g-node .core { stroke: var(--secondary-background-color); stroke-width: 1.5; }
        .g-cat .core { fill: var(--primary-color); stroke-width: 2.5; }
        .g-cat .halo { fill: var(--primary-color); opacity: 0.16; }
        .g-note .due-ring { fill: none; stroke: transparent; stroke-width: 2; }
        .g-note.due .due-ring { stroke: var(--warning-color, #ffa600); animation: ring 1.8s ease-in-out infinite; }
        @keyframes ring { 0%, 100% { stroke-opacity: 0.95; } 50% { stroke-opacity: 0.2; } }
        .g-label {
          fill: var(--primary-text-color);
          font-size: calc(11px * var(--inv, 1));
          paint-order: stroke;
          stroke: var(--secondary-background-color);
          stroke-width: calc(3px * var(--inv, 1));
          stroke-linejoin: round;
          pointer-events: none;
          opacity: 0;
          transition: opacity 0.15s;
        }
        .g-cat .g-label { opacity: 1; font-size: calc(12.5px * var(--inv, 1)); font-weight: 600; }
        .g-count {
          fill: var(--text-primary-color, #fff);
          font-weight: 700;
          pointer-events: none;
        }
        .graph-svg.labels .g-note .g-label { opacity: 0.8; }
        .graph-svg.focus .g-node { opacity: 0.2; }
        .graph-svg.focus .g-link { stroke-opacity: 0.07; }
        .graph-svg.focus .g-node.hl { opacity: 1; }
        .graph-svg.focus .g-node.hl .g-label { opacity: 1; }
        .graph-svg.focus .g-link.hl { stroke: var(--primary-color); stroke-opacity: 0.85; stroke-width: 1.8; }
        .graph-svg.searching .g-node.dim { opacity: 0.14; }
        .g-node.selected .core { stroke: var(--primary-text-color); stroke-width: 2.5; }
        .g-node.grabbing { cursor: grabbing; }

        .graph-stats {
          position: absolute;
          top: 12px;
          inset-inline-start: 14px;
          inset-inline-end: 140px;
          font-size: 12px;
          color: var(--secondary-text-color);
          pointer-events: none;
        }
        .graph-tools {
          position: absolute;
          top: 6px;
          inset-inline-end: 6px;
          display: flex;
          gap: 0;
          border-radius: 999px;
          background: color-mix(in srgb, var(--card-background-color) 80%, transparent);
        }
        .graph-tools ha-svg-icon { --mdc-icon-size: 19px; }
        .graph-empty {
          position: absolute;
          inset: 0;
          display: none;
          align-items: center;
          justify-content: center;
          padding: 24px;
          text-align: center;
          color: var(--secondary-text-color);
          font-size: 14px;
          pointer-events: none;
        }
        .graph-preview {
          --c: var(--primary-color);
          position: absolute;
          left: 10px;
          right: 10px;
          bottom: 10px;
          max-width: 440px;
          margin-inline: auto;
          display: none;
          flex-direction: column;
          gap: 8px;
          padding: 10px 10px 10px 14px;
          border-radius: 14px;
          background: var(--card-background-color);
          border: 1px solid var(--divider-color);
          border-top: 4px solid var(--c);
          box-shadow: var(--ha-box-shadow-l, 0 12px 28px rgba(0, 0, 0, 0.35));
        }
        .graph-preview.open { display: flex; }
        .pv-head { display: flex; align-items: center; gap: 8px; }
        .pv-head > :first-child { flex: 1; min-width: 0; }
        .pv-tags { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
        .pv-title { font-size: 16px; font-weight: 600; color: var(--primary-text-color); }
        .pv-body {
          font-size: 14px;
          line-height: 1.45;
          color: var(--primary-text-color);
          overflow-wrap: anywhere;
          max-height: 9.5em;
          overflow-y: auto;
        }
        .pv-body.md { font-size: 14px; }
        .pv-actions { display: flex; justify-content: flex-end; }

        /* Editor */
        dialog.editor {
          --c: var(--primary-color);
          box-sizing: border-box;
          width: min(940px, calc(100vw - 24px));
          max-width: none;
          max-height: calc(100vh - 32px);
          max-height: calc(100dvh - 32px);
          padding: 0;
          border: none;
          border-radius: 20px;
          background: var(--card-background-color);
          color: var(--primary-text-color);
          box-shadow: 0 24px 64px rgba(0, 0, 0, 0.45);
          overflow: hidden;
        }
        dialog.editor:not([open]) { display: none; }
        dialog.editor::backdrop { background: rgba(0, 0, 0, 0.55); }
        .ed {
          display: flex;
          flex-direction: column;
          max-height: calc(100vh - 32px);
          max-height: calc(100dvh - 32px);
          border-top: 5px solid var(--c);
        }
        .ed-head { display: flex; align-items: center; gap: 10px; padding: 12px 10px 4px 20px; }
        .ed-title { flex: 1; min-width: 0; margin: 0; font-size: 18px; font-weight: 600; }
        .ed-tabs {
          display: inline-flex;
          padding: 3px;
          gap: 2px;
          border-radius: 999px;
          background: var(--secondary-background-color);
        }
        .ed-tab {
          padding: 5px 12px;
          border: none;
          border-radius: 999px;
          background: transparent;
          color: var(--secondary-text-color);
          font: inherit;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
        }
        .ed-tab[aria-selected="true"] {
          background: var(--card-background-color);
          color: var(--primary-text-color);
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
        }
        .ed-tab:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 1px; }
        .ed-tools {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          padding: 2px 12px 8px;
          border-bottom: 1px solid var(--divider-color);
        }
        .ed-tools ha-svg-icon { --mdc-icon-size: 20px; }
        .ed-sep { width: 1px; height: 20px; margin: 0 6px; background: var(--divider-color); }
        .ed-panes { display: grid; grid-template-columns: 1fr; min-height: 0; flex: 1; }
        .ed-ta, .ed-preview {
          box-sizing: border-box;
          width: 100%;
          height: min(54vh, 500px);
          min-height: 200px;
          padding: 16px 20px;
        }
        .ed-ta {
          border: none;
          outline: none;
          resize: none;
          background: transparent;
          color: var(--primary-text-color);
          font-family: var(--code-font-family, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
          font-size: 14px;
          line-height: 1.6;
          tab-size: 2;
        }
        .ed-preview { overflow-y: auto; }
        .ed-preview.md-placeholder { font-size: 14px; }
        .ed-hint.err { color: var(--error-color, #db4437); }
        .ed[data-mode="write"] .ed-preview { display: none; }
        .ed[data-mode="preview"] .ed-insert { display: none; }
        .ed[data-mode="preview"] .ed-ta, .ed[data-mode="preview"] .ed-tools { display: none; }
        @media (min-width: 900px) {
          /* Am PC: großes Popup, Text und Vorschau füllen die Höhe */
          dialog.editor {
            width: min(1480px, calc(100vw - 48px));
            height: min(1040px, calc(100vh - 48px));
            height: min(1040px, calc(100dvh - 48px));
          }
          .ed { height: 100%; max-height: none; }
          .ed-panes { flex: 1 1 auto; min-height: 0; }
          .ed-ta, .ed-preview { height: 100%; min-height: 0; }
          .ed-ta { font-size: 14.5px; }
          .ed-tabs { display: none; }
          .ed-panes { grid-template-columns: 1fr 1fr; }
          .ed[data-mode] .ed-ta, .ed[data-mode] .ed-preview { display: block; }
          .ed[data-mode] .ed-tools { display: flex; }
          .ed-preview {
            border-inline-start: 1px solid var(--divider-color);
            background: color-mix(in srgb, var(--secondary-background-color) 45%, transparent);
          }
        }
        @media (max-width: 600px) {
          dialog.editor {
            width: 100vw;
            margin: auto 0 0;
            border-radius: 18px 18px 0 0;
          }
          .ed-head { padding-inline-start: 16px; gap: 6px; }
          .ed-title { font-size: 16px; }
          .ed-tab { padding: 5px 10px; }
        }
        .ed-title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .ed-cats {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          padding: 8px 16px 8px 20px;
          border-top: 1px solid var(--divider-color);
        }
        .ed-cats-label {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          margin-inline-end: 4px;
          font-size: 13px;
          font-weight: 500;
          color: var(--secondary-text-color);
        }
        .ed-cats-label ha-svg-icon { --mdc-icon-size: 16px; }
        .ed-cats .cat-chip { font-size: 13px; padding-block: 4px; }
        .ed-cats .cat-input { flex: 1 1 160px; width: auto; min-width: 120px; padding: 6px 10px; }
        .ed-cats .cat-select { flex: 0 1 200px; padding: 6px; }
        .ed-confirm {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          padding: 10px 16px 10px 20px;
          background: color-mix(in srgb, var(--warning-color, #ffa600) 18%, transparent);
          font-size: 14px;
          font-weight: 500;
        }
        .ed-confirm[hidden] { display: none; }
        .ed-confirm-text { flex: 1; min-width: 160px; }
        .ed-foot {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px 12px 20px;
          border-top: 1px solid var(--divider-color);
        }
        .ed-hint { flex: 1; font-size: 12px; color: var(--secondary-text-color); }

        /* Menüs: Überschriften, Vorlagen */
        .menu-head {
          padding: 8px 12px 4px;
          font-size: 12px;
          font-weight: 600;
          color: var(--secondary-text-color);
        }
        .menu-head:not(:first-child) { margin-top: 4px; padding-top: 10px; border-top: 1px solid var(--divider-color); }
        .menu-cnt { margin-inline-start: auto; font-size: 12px; color: var(--secondary-text-color); }
        .bc-pop-item.sep:not(:first-child) { margin-top: 5px; }
        .bc-pop-item.sep:not(:first-child)::before {
          content: "";
          position: absolute;
          top: -3px;
          left: 8px;
          right: 8px;
          border-top: 1px solid var(--divider-color);
        }
        .bc-pop-item { position: relative; }
        .tpl-btn, .filter-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          padding: 0;
          border: none;
          background: transparent;
          color: var(--secondary-text-color);
          cursor: pointer;
        }
        .tpl-btn { width: 26px; height: 36px; margin-inline-start: -4px; border-radius: 10px; }
        .tpl-btn ha-svg-icon { --mdc-icon-size: 20px; }
        .filter-btn { width: 40px; height: 40px; border-radius: 12px; background: var(--secondary-background-color); }
        .filter-btn ha-svg-icon { --mdc-icon-size: 20px; }
        .tpl-btn:hover, .filter-btn:hover { color: var(--primary-text-color); }
        .filter-btn.on, .filter-btn[aria-expanded="true"] { color: var(--primary-color); }
        .filter-btn.on { background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
        .tpl-btn:focus-visible, .filter-btn:focus-visible, .pin-chip:focus-visible, .prog-btn:focus-visible,
        .task-grip:focus-visible, .cv-row:focus-visible, .hist-item:focus-visible, .ins-hit:focus-visible,
        .live:focus-visible, .md-tag:focus-visible, .md-action:focus-visible {
          outline: 2px solid var(--primary-color);
          outline-offset: 1px;
        }
        .tpl-row { display: flex; align-items: center; }
        .tpl-row .bc-pop-item { flex: 1; min-width: 0; }
        .tpl-row .bc-pop-item span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        /* Suche, Filter, Archiv, Mehrfachauswahl */
        .search-row { display: flex; gap: 8px; justify-content: flex-end; }
        .search-row .search-box { flex: 1; min-width: 0; }
        .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
        .filters[hidden], .arch-bar[hidden], .selbar[hidden], .kiosk[hidden], .ed-insert[hidden] { display: none; }
        .f-select { flex: 0 1 auto; width: auto; padding: 5px 6px; border-radius: 999px; font-size: 13px; }
        .f-color { width: 26px; height: 26px; padding: 0; justify-content: center; border: 2px solid transparent; background: var(--c); }
        .f-color.active { border-color: var(--primary-text-color); box-shadow: inset 0 0 0 2px var(--card-background-color); }
        .f-reset ha-svg-icon { --mdc-icon-size: 15px; }
        .arch-bar, .selbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
          padding: 6px 8px 6px 12px;
          border-radius: 12px;
          background: color-mix(in srgb, var(--primary-color) 12%, transparent);
          font-size: 14px;
        }
        .arch-bar span { flex: 1; font-weight: 500; }
        .arch-bar > ha-svg-icon { --mdc-icon-size: 20px; }
        .arch-bar ha-button span { flex: none; }
        .selbar .cat-select { flex: 0 1 150px; width: auto; padding: 5px 6px; }
        .sel-cnt { margin-inline-end: auto; font-weight: 600; white-space: nowrap; }
        .selbar .act { margin: 0 -4px; }
        .selecting [data-id] { cursor: pointer; }
        .selecting .note *, .selecting .bc *, .selecting .cv-item > .note { pointer-events: none; }
        .selecting .note, .selecting .bc, .selecting .lv-row, .selecting .cv-item { user-select: none; -webkit-user-select: none; }
        .notes-list.selecting .note.sel, .notes-list.selecting .bc.sel, .notes-list.selecting .lv-row.sel, .notes-list.selecting .cv-item.sel {
          outline: 3px solid var(--primary-color);
          outline-offset: -1px;
        }

        /* Notiz: Anheften, Fortschritt, Schlagwörter, Live-Werte, Aktionen */
        .pin-chip { display: none; padding: 0; border: none; background: none; color: var(--primary-color); line-height: 0; border-radius: 6px; }
        .pin-chip.show { display: inline-flex; }
        button.pin-chip { cursor: pointer; }
        .pin-chip ha-svg-icon { --mdc-icon-size: 17px; }
        .pin-ico { --mdc-icon-size: 15px; color: var(--primary-color); vertical-align: -2px; margin-inline-end: 3px; }
        .foot-btns { display: inline-flex; margin-inline-start: auto; }
        .more-btn { margin: -6px -8px -6px -2px; }
        .prog { display: none; align-items: center; gap: 6px; font-size: 12px; color: var(--secondary-text-color); }
        .prog.show { display: flex; }
        .prog-bar { flex: 1; height: 6px; border-radius: 3px; overflow: hidden; background: color-mix(in srgb, var(--primary-text-color) 12%, transparent); }
        .prog-bar span { display: block; height: 100%; border-radius: 3px; background: var(--c); transition: width 0.25s; }
        .prog-bar.full span { background: var(--success-color, #43a047); }
        .prog-n { font-variant-numeric: tabular-nums; }
        .prog-btn {
          display: inline-flex;
          padding: 4px;
          border: none;
          border-radius: 8px;
          background: none;
          color: var(--secondary-text-color);
          cursor: pointer;
        }
        .prog-btn:hover { background: rgba(127, 127, 127, 0.18); color: var(--primary-text-color); }
        .prog-btn ha-svg-icon { --mdc-icon-size: 17px; }
        .hide-done li.task.done:not(:has(li.task:not(.done))) { display: none; }
        .md li.task:has(> .task-grip) { grid-template-columns: auto 1fr auto; }
        .task-grip {
          display: inline-flex;
          align-self: start;
          padding: 1px;
          border: none;
          border-radius: 6px;
          background: none;
          color: var(--secondary-text-color);
          opacity: 0;
          cursor: grab;
          touch-action: none;
        }
        .task-grip ha-svg-icon { --mdc-icon-size: 18px; }
        li.task:hover > .task-grip, .task-grip:focus-visible { opacity: 0.8; }
        @media (hover: none) { .task-grip { opacity: 0.5; padding: 1px 4px; } }
        li.task-drag { border-radius: 8px; background: color-mix(in srgb, var(--c) 26%, transparent); }
        .live, .md-tag {
          padding: 0 3px;
          border: none;
          border-radius: 6px;
          background: color-mix(in srgb, var(--c, var(--primary-color)) 18%, transparent);
          color: inherit;
          font: inherit;
          cursor: pointer;
        }
        .live { font-weight: 600; font-variant-numeric: tabular-nums; }
        .live.missing { color: var(--error-color, #db4437); }
        .md-tag { background: none; padding: 0; color: var(--primary-color); font-weight: 500; }
        .md-tag:hover { text-decoration: underline; }
        .md-action {
          margin: 1px 0;
          padding: 3px 12px;
          border: 1px solid color-mix(in srgb, var(--primary-color) 45%, transparent);
          border-radius: 999px;
          background: color-mix(in srgb, var(--primary-color) 14%, transparent);
          color: var(--primary-text-color);
          font: inherit;
          font-size: 0.92em;
          font-weight: 500;
          cursor: pointer;
        }
        .md-action:hover { background: color-mix(in srgb, var(--primary-color) 24%, transparent); }
        .md-action.sure { border-color: var(--warning-color, #ffa600); background: color-mix(in srgb, var(--warning-color, #ffa600) 30%, transparent); }
        .md-action.busy { opacity: 0.6; }

        /* Kompakte Ansicht */
        .notes-list.compact-mode { display: block; }
        .compact-mode .handle { display: none; }
        .cv { display: flex; flex-direction: column; gap: 4px; }
        .cv-item { border-radius: 12px; }
        .cv-row {
          display: flex;
          align-items: center;
          gap: 10px;
          width: 100%;
          min-height: 42px;
          padding: 6px 8px 6px 0;
          border: none;
          border-radius: 12px;
          background: color-mix(in srgb, var(--c) 12%, var(--card-background-color));
          color: var(--primary-text-color);
          font: inherit;
          text-align: start;
          cursor: pointer;
          overflow: hidden;
        }
        .cv-row .lv-bar { align-self: stretch; margin: -6px 0; width: 5px; flex-shrink: 0; border-radius: 0; }
        .cv-title { flex: 1; min-width: 0; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .cv-info { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: var(--secondary-text-color); }
        .cv-info ha-svg-icon { --mdc-icon-size: 15px; margin: 0; }
        .cv-row.due .cv-info { color: var(--warning-color, #ffa600); }
        .cv-arrow { --mdc-icon-size: 20px; color: var(--secondary-text-color); transition: transform 0.15s; }
        .cv-item.open .cv-arrow { transform: rotate(180deg); }
        .cv-item.open > .note { margin-top: 4px; }

        /* Wischen */
        .swipe-on .note { touch-action: pan-y; }
        .note.swiping { overflow: visible; z-index: 4; }
        .swipe-hint {
          position: absolute;
          top: 0;
          bottom: 0;
          display: flex;
          align-items: center;
          padding: 0 18px;
          color: var(--secondary-text-color);
        }
        .swipe-hint ha-svg-icon { --mdc-icon-size: 26px; }
        .swipe-hint.left { inset-inline-start: 100%; }
        .swipe-hint.right { inset-inline-end: 100%; }
        .swipe-hint.left.ready { color: var(--primary-color); }
        .swipe-hint.right.ready { color: var(--error-color, #db4437); }

        /* Haftnotiz-Optik */
        .sticky-look .note, .sticky-look .bc {
          border: none;
          border-radius: 3px 3px 14px 3px;
          background: color-mix(in srgb, var(--c) 34%, var(--card-background-color));
          box-shadow: 0 6px 14px -4px rgba(0, 0, 0, 0.38);
        }
        .sticky-look .note::before { height: 14px; background: color-mix(in srgb, var(--c) 55%, transparent); }
        .sticky-look .note-md .note-title { background: color-mix(in srgb, var(--c) 34%, var(--card-background-color)); }
        .sticky-look .note-md, .sticky-look .note-textarea, .sticky-look .bc-title, .sticky-look .bc-snip,
        .sticky-look .cv-title, .sticky-look .kiosk-body {
          font-family: var(--easy-notes-hand-font, "Segoe Print", "Bradley Hand", "Noteworthy", "Comic Sans MS", cursive);
        }
        .sticky-look .col .note { transform: rotate(-0.8deg); }
        .sticky-look .col .note:nth-child(2n) { transform: rotate(0.9deg); }
        .sticky-look .col .note:nth-child(3n) { transform: rotate(-0.3deg); }
        .sticky-look .note:focus-within { transform: none; }

        /* Diashow */
        .content.kiosk-on > :not(.kiosk):not(ha-alert) { display: none; }
        .kiosk {
          flex: 1 1 auto;
          min-height: 0;
          container-type: inline-size;
          height: var(--easy-kiosk-h, var(--easy-graph-h, 380px));
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .content > .kiosk { flex-shrink: 1; }
        .kiosk-body.md {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          scrollbar-width: none;
          padding: 20px 24px;
          border-radius: 18px;
          border-inline-start: 8px solid var(--c);
          background: color-mix(in srgb, var(--c) 16%, var(--card-background-color));
          font-size: var(--easy-kiosk-font-size, clamp(20px, 6cqw, 34px));
          line-height: 1.4;
        }
        .kiosk-body.md h1 { font-size: 1.35em; }
        .kiosk-body.md h2 { font-size: 1.2em; }
        .kiosk-body.md h3, .kiosk-body.md h4 { font-size: 1.05em; }
        .kiosk-body.md table { font-size: 0.85em; }
        .kiosk-body.md li.task { column-gap: 0.5em; }
        .kiosk-body.md li.task input { font-size: inherit; width: 0.85em; height: 0.85em; margin-top: 0.3em; }
        .kiosk-body::-webkit-scrollbar { display: none; }
        .kiosk-bar { display: flex; align-items: center; color: var(--secondary-text-color); font-size: 13px; }
        .kiosk-due {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px;
          padding: 8px 14px;
          border-radius: 14px;
          background: color-mix(in srgb, var(--warning-color, #ffa600) 26%, transparent);
          font-size: 17px;
          font-weight: 600;
        }
        .kiosk-due > span { flex: 1; }

        /* Dialoge: Papierkorb, Verlauf, Lesemodus, QR-Code */
        dialog.editor.sheet { width: min(620px, calc(100vw - 24px)); height: fit-content; margin: auto; border-radius: 20px; }
        dialog.editor.sheet.wide { width: min(900px, calc(100vw - 24px)); }
        dialog.sheet .ed { height: auto; max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px); }
        .sheet-tools { display: flex; }
        .sheet-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: 8px 20px 16px; font-size: 14px; }
        .sheet-foot { justify-content: flex-end; }
        .sheet-foot:empty { display: none; }
        .sheet-hint { color: var(--secondary-text-color); padding: 2px 0 10px; }
        .sheet-hint.warn { color: var(--warning-color, #ffa600); }
        .sheet-row {
          display: flex;
          align-items: center;
          gap: 4px;
          margin-bottom: 6px;
          padding: 8px 4px 8px 12px;
          border-radius: 12px;
          border-inline-start: 5px solid var(--c);
          background: color-mix(in srgb, var(--c) 10%, var(--card-background-color));
        }
        .sheet-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; overflow-wrap: anywhere; }
        .sheet-txt small, .hist-item small, .ins-hit small { color: var(--secondary-text-color); font-size: 12px; }
        .sheet-body.hist { display: grid; grid-template-columns: minmax(130px, 200px) minmax(0, 1fr); gap: 16px; }
        .hist-list { display: flex; flex-direction: column; gap: 4px; }
        .hist-item, .ins-hit {
          display: flex;
          flex-direction: column;
          gap: 1px;
          padding: 7px 10px;
          border: none;
          border-radius: 10px;
          background: none;
          color: inherit;
          font: inherit;
          text-align: start;
          cursor: pointer;
        }
        .hist-item:hover, .ins-hit:hover { background: var(--secondary-background-color); }
        .hist-item[aria-current="true"] { background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
        .hist-view { padding: 10px 14px; border-radius: 12px; border: 1px solid var(--divider-color); }
        dialog.editor.sheet.reader { width: min(1000px, 100vw); height: 100dvh; max-height: 100dvh; margin: auto; border-radius: 0; }
        dialog.reader .ed { height: 100%; max-height: none; }
        dialog.reader .sheet-body { background: color-mix(in srgb, var(--c) 8%, var(--card-background-color)); }
        dialog.reader .ed-title { font-size: 14px; font-weight: 500; color: var(--secondary-text-color); }
        .reader-md.md { font-size: 20px; line-height: 1.6; max-width: 46em; margin: 12px auto; }
        .reader-md.md h1 { font-size: 1.5em; }
        .reader-md.md h2 { font-size: 1.25em; }
        .reader-md.md h3 { font-size: 1.1em; }
        .reader-md.md table { font-size: 0.85em; }
        .reader-md.md li.task input { width: 19px; height: 19px; margin-top: 6px; }
        .reader-md + .prog { max-width: 920px; margin: 0 auto; font-size: 14px; }
        dialog.editor.qr-sheet { width: min(420px, calc(100vw - 24px)); }
        .qr { display: block; width: 100%; height: auto; margin-bottom: 12px; border-radius: 10px; }
        .print-frame { position: fixed; right: 0; bottom: 0; width: 0; height: 0; border: 0; }

        /* Editor: Live-Wert oder Aktion einfügen */
        .ed-insert { display: flex; flex-direction: column; gap: 6px; padding: 8px 16px 10px 20px; border-bottom: 1px solid var(--divider-color); }
        .ins-hits { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 2px; max-height: 180px; overflow-y: auto; font-size: 14px; }
        .ins-hit { min-width: 0; }
        .ins-hit span, .ins-hit small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ins-form { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
        .ins-form:empty, .ins-hits:empty { display: none; }
        .ins-form .cat-select, .ins-form .cat-input { flex: 1 1 180px; width: auto; }
        .ed-tools .on ha-svg-icon { color: var(--primary-color); }
        @media (max-width: 600px) {
          .sheet-body.hist { grid-template-columns: 1fr; }
          .hist-list { flex-direction: row; overflow-x: auto; }
          .hist-item { flex-shrink: 0; }
          .kiosk-body.md { padding: 14px 16px; }
        }

        @media (prefers-reduced-motion: reduce) {
          .cv-arrow, .prog-bar span { transition: none; }
          .note.due, .note.flash, .g-note.due .due-ring, .bc.due { animation: none; }
        }
      </style>
      <ha-card>
        <div class="content">
          <div class="header">
            <div class="title-wrap" id="title-wrap">
              <h2 class="title" id="title"></h2>
              <span class="count" id="count" hidden></span>
            </div>
            <span class="ro" id="ro" hidden><ha-svg-icon id="ro-icon"></ha-svg-icon><span id="ro-text"></span></span>
            <div class="controls">
            <div class="seg" id="seg-layout" role="group" hidden>
              <button type="button" class="seg-btn" data-layout="tiles"><ha-svg-icon id="seg-tiles"></ha-svg-icon></button>
              <button type="button" class="seg-btn" data-layout="masonry"><ha-svg-icon id="seg-masonry"></ha-svg-icon></button>
              <button type="button" class="seg-btn" data-layout="compact"><ha-svg-icon id="seg-compact"></ha-svg-icon></button>
              <button type="button" class="seg-btn" data-layout="list"><ha-svg-icon id="seg-list"></ha-svg-icon></button>
            </div>
            <button class="badge" id="badge" type="button"><ha-svg-icon id="badge-icon"></ha-svg-icon><span id="badge-text"></span></button>
            <div class="seg" id="seg" role="group">
              <button type="button" class="seg-btn" data-view="notes"><ha-svg-icon id="seg-notes"></ha-svg-icon></button>
              <button type="button" class="seg-btn" data-view="board"><ha-svg-icon id="seg-board"></ha-svg-icon></button>
              <button type="button" class="seg-btn" data-view="graph"><ha-svg-icon id="seg-graph"></ha-svg-icon></button>
            </div>
            <div class="menu-wrap" id="menu-wrap">
              <ha-button appearance="plain" variant="neutral" size="m" id="backup-btn" aria-haspopup="menu">
                <ha-svg-icon id="backup-icon"></ha-svg-icon>
              </ha-button>
              <input type="file" id="file" accept=".md,.markdown,.txt,.zip,text/markdown,text/plain,application/zip" multiple hidden />
              <input type="file" id="dir" webkitdirectory directory multiple hidden />
            </div>
            <ha-button appearance="filled" variant="brand" size="m" id="add-btn">
              <ha-svg-icon id="add-icon"></ha-svg-icon><span id="add-label"></span>
            </ha-button>
            <button type="button" class="tpl-btn" id="tpl-btn" aria-haspopup="menu"><ha-svg-icon id="tpl-icon"></ha-svg-icon></button>
            </div>
          </div>
          <ha-alert alert-type="error" id="alert" style="display:none"></ha-alert>
          <ha-alert alert-type="success" id="msg" style="display:none"></ha-alert>
          <div class="migrate" id="migrate" hidden></div>
          <div class="arch-bar" id="arch-bar" hidden></div>
          <div class="search-row" id="search-row">
            <div class="search-box" id="search-box">
              <ha-svg-icon class="search-icon" id="search-icon"></ha-svg-icon>
              <input type="search" class="search-input" id="search" />
            </div>
            <button type="button" class="filter-btn" id="filter-btn" aria-expanded="false"><ha-svg-icon id="filter-icon"></ha-svg-icon></button>
          </div>
          <div class="filters" id="filters" hidden></div>
          <div class="catwrap" id="catwrap">
            <button type="button" class="cb-arrow prev" id="cb-prev" tabindex="-1"><ha-svg-icon id="cb-prev-icon"></ha-svg-icon></button>
            <div class="catbar" id="catbar" role="group"></div>
            <button type="button" class="cb-arrow next" id="cb-next" tabindex="-1"><ha-svg-icon id="cb-next-icon"></ha-svg-icon></button>
          </div>
          <div class="selbar" id="selbar" role="toolbar" hidden></div>
          <div class="notes-list" id="list"></div>
          <div class="more" id="more" hidden></div>
          <div class="graph-host" id="graph-host"></div>
          <div class="kiosk" id="kiosk" hidden></div>
        </div>
      </ha-card>
      <div class="menu" id="menu" role="menu">
        <div class="menu-head" id="mh-notes"></div>
        <button type="button" class="menu-item" role="menuitem" data-act="select"><ha-svg-icon id="mi-select"></ha-svg-icon><span id="ml-select"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="kiosk"><ha-svg-icon id="mi-kiosk"></ha-svg-icon><span id="ml-kiosk"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="print"><ha-svg-icon id="mi-print"></ha-svg-icon><span id="ml-print"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="archive"><ha-svg-icon id="mi-archive"></ha-svg-icon><span id="ml-archive"></span><span class="menu-cnt" id="mc-archive"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="trash"><ha-svg-icon id="mi-trash"></ha-svg-icon><span id="ml-trash"></span></button>
        <div class="menu-head" id="mh-backup"></div>
        <button type="button" class="menu-item" role="menuitem" data-act="export"><ha-svg-icon id="mi-export"></ha-svg-icon><span id="ml-export"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="export-zip"><ha-svg-icon id="mi-export-zip"></ha-svg-icon><span id="ml-export-zip"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="export-zip-img"><ha-svg-icon id="mi-export-zip-img"></ha-svg-icon><span id="ml-export-zip-img"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="copy"><ha-svg-icon id="mi-copy"></ha-svg-icon><span id="ml-copy"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="import"><ha-svg-icon id="mi-import"></ha-svg-icon><span id="ml-import"></span></button>
        <button type="button" class="menu-item" role="menuitem" data-act="import-dir"><ha-svg-icon id="mi-import-dir"></ha-svg-icon><span id="ml-import-dir"></span></button>
      </div>
    `;
    const $ = (id) => this.shadowRoot.getElementById(id);
    this._elTitle = $("title");
    this._elTitleWrap = $("title-wrap");
    this._elCount = $("count");
    this._elAddLabel = $("add-label");
    this._elAlert = $("alert");
    this._elMsg = $("msg");
    this._elRo = $("ro");
    this._elMigrate = $("migrate");
    $("ro-icon").path = mdiLockOutline;
    this._elSearchBox = $("search-box");
    this._elSearch = $("search");
    this._elList = $("list");
    this._elCatbar = $("catbar");
    this._elCatwrap = $("catwrap");
    $("cb-prev-icon").path = mdiChevronLeft;
    $("cb-next-icon").path = mdiChevronRight;
    this._bindCatbarScroll($("cb-prev"), $("cb-next"));
    this._elMore = $("more");
    this._elGraphHost = $("graph-host");
    this._elBadge = $("badge");
    this._elBadgeText = $("badge-text");
    this._elSeg = $("seg");
    this._elSegLayout = $("seg-layout");
    this._elMenuWrap = $("menu-wrap");
    this._elMenu = $("menu");
    this._elBackup = $("backup-btn");
    this._elFile = $("file");
    this._elContent = this.shadowRoot.querySelector(".content");
    this._elArchBar = $("arch-bar");
    this._elSearchRow = $("search-row");
    this._elFilterBtn = $("filter-btn");
    this._elFilters = $("filters");
    this._elSelBar = $("selbar");
    this._elKiosk = $("kiosk");
    this._elTpl = $("tpl-btn");
    this._elDir = $("dir");

    // Icon-Pfade als Property setzen (innerHTML kann keine Property-Bindings)
    $("add-icon").path = mdiPlus;
    $("search-icon").path = mdiMagnify;
    $("badge-icon").path = mdiBellRing;
    $("seg-notes").path = mdiNoteMultipleOutline;
    $("seg-graph").path = mdiGraphOutline;
    $("seg-board").path = mdiViewBoard;
    $("seg-tiles").path = mdiViewGridOutline;
    $("seg-list").path = mdiViewSplitVertical;
    $("seg-masonry").path = mdiViewDashboardVariantOutline;
    $("seg-compact").path = mdiFormatListText;
    $("backup-icon").path = mdiDotsVertical;
    $("tpl-icon").path = mdiChevronDown;
    $("filter-icon").path = mdiTuneVariant;
    $("mi-select").path = mdiCheckboxMultipleMarkedOutline;
    $("mi-kiosk").path = mdiPlayBoxOutline;
    $("mi-print").path = mdiPrinterOutline;
    $("mi-archive").path = mdiArchiveOutline;
    $("mi-trash").path = mdiTrashCanOutline;
    $("mi-export").path = mdiFileExportOutline;
    $("mi-export-zip").path = mdiFolderZipOutline;
    $("mi-export-zip-img").path = mdiImageOutline;
    $("mi-copy").path = mdiContentCopy;
    $("mi-import").path = mdiFileImportOutline;
    $("mi-import-dir").path = mdiFolderUploadOutline;

    $("add-btn").addEventListener("click", () => this._addNote());
    this._elTpl.addEventListener("click", () => this._openTemplates(this._elTpl));
    this._elFilterBtn.addEventListener("click", () => {
      this._filtersOpen = !this._filtersOpen;
      this._renderFilters();
    });
    this._bindContent();
    this._bindSelect();
    this._elList.addEventListener("scroll", () => this._updateListFade(), { passive: true });
    this._elSearch.addEventListener("input", () => {
      this._query = this._elSearch.value;
      if (this._view === "graph" && this._graph) this._graph.applyQuery(this._query);
      else this._render();
    });
    // Verhindert, dass HA-Shortcuts beim Tippen im Shadow DOM auslösen
    this._elSearch.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Escape") this._elSearch.blur();
    });

    this._elBadge.addEventListener("click", () => {
      this._query = "";
      this._elSearch.value = "";
      this._catFilter = null;
      this._filters = this._noFilters();
      this._archive = false;
      const dueNote = this._sorted(this._pool()).find((n) => this._isDue(n));
      this._revealNote(dueNote);
      if (dueNote) this._listSel = String(dueNote.id);
      this._setView("notes");
      const first = this._elList.querySelector(".note.due");
      if (first && first.scrollIntoView) first.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });

    for (const b of this._elSeg.querySelectorAll(".seg-btn")) {
      b.addEventListener("click", () => this._setView(b.dataset.view));
    }
    for (const b of this._elSegLayout.querySelectorAll(".seg-btn")) {
      b.addEventListener("click", () => this._setLayout(b.dataset.layout));
    }

    // Fokus nur bei Tastatur ins Menü setzen (Klick per Tastatur hat detail 0)
    this._elBackup.addEventListener("click", (e) => this._toggleMenu(undefined, e.detail === 0));
    this._elMenu.addEventListener("click", (e) => {
      const item = e.target && e.target.closest ? e.target.closest(".menu-item") : null;
      if (!item) return;
      this._toggleMenu(false);
      const act = item.dataset.act;
      if (act === "select") this._setSelect(true);
      else if (act === "kiosk") this._setView("kiosk");
      else if (act === "print") this._print(this._view === "notes" ? this._shown() : this._sorted(this._pool()));
      else if (act === "archive") this._setArchive(!this._archive);
      else if (act === "trash") this._openTrash();
      else if (act === "export") this._exportFile();
      else if (act === "export-zip") this._exportZip();
      else if (act === "export-zip-img") this._exportZip({ images: true });
      else if (act === "copy") this._exportClipboard();
      else if (act === "import") this._elFile.click();
      else if (act === "import-dir") this._elDir.click();
    });
    for (const el of [this._elMenuWrap, this._elMenu]) {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && this._elMenu.classList.contains("open")) {
          e.stopPropagation();
          this._toggleMenu(false);
          this._elBackup.focus();
        }
      });
    }
    for (const input of [this._elFile, this._elDir]) {
      input.addEventListener("change", () => {
        const files = [...(input.files || [])];
        input.value = "";
        if (files.length) this._importFiles(files);
      });
    }
  }

  // Gemeinsamer Speicher + kein Admin = nur lesen
  _readOnly() {
    const u = this._hass && this._hass.user;
    return this._storageMode === "shared" && !!u && u.is_admin === false;
  }

  _applyReadOnly() {
    const ro = this._readOnly();
    this._elRo.hidden = !ro;
    this._elRo.title = this._t("readOnlyHint");
    this.shadowRoot.getElementById("ro-text").textContent = this._t("readOnly");
    this.shadowRoot.getElementById("add-btn").style.display = ro || this._archive ? "none" : "";
    this._elTpl.style.display = ro || this._archive ? "none" : "";
    if (ro) this._sel = null;
    const hideTrash = ro || !this._trashDays();
    this._elMenu.querySelector('.menu-item[data-act="trash"]').style.display = hideTrash ? "none" : "";
    for (const act of ["import", "import-dir", "select"]) {
      const item = this._elMenu.querySelector(`.menu-item[data-act="${act}"]`);
      if (item) item.style.display = ro ? "none" : "";
    }
  }

  _applyConfig() {
    const c = this._config;
    this._elTitle.textContent = c.title !== undefined ? c.title : this._t("title");
    this._elTitle.style.display = this._elTitle.textContent ? "" : "none";
    this._updateCount();
    this._elAddLabel.textContent = this._t("add");
    this._elSearch.placeholder = this._t("search");
    this._elSearch.setAttribute("aria-label", this._t("search"));
    this._elSearchBox.style.display = c.show_search === false ? "none" : "";
    this._elFilterBtn.style.display = c.show_filters === false ? "none" : "";
    this._elFilterBtn.title = this._t("filters");
    this._elFilterBtn.setAttribute("aria-label", this._t("filters"));
    if (c.show_filters === false) this._filtersOpen = false;
    this._elTpl.title = this._t("templates");
    this._elTpl.setAttribute("aria-label", this._t("templates"));
    this._elContent.classList.toggle("sticky-look", c.sticky_look === true);
    this._elContent.classList.toggle("swipe-on", c.swipe_actions === true);
    this._elSeg.setAttribute("aria-label", this._t("viewGroup"));
    this._elCatbar.setAttribute("aria-label", this._t("catFilter"));
    for (const [id, key] of [["cb-prev", "catPrev"], ["cb-next", "catNext"]]) {
      const b = this.shadowRoot.getElementById(id);
      b.title = this._t(key);
      b.setAttribute("aria-label", this._t(key));
    }
    for (const b of this._elSeg.querySelectorAll(".seg-btn")) {
      const v = b.dataset.view;
      const label = this._t(v === "graph" ? "viewGraph" : v === "board" ? "viewBoard" : "viewNotes");
      b.title = label;
      b.setAttribute("aria-label", label);
    }
    this._elSegLayout.setAttribute("aria-label", this._t("layoutGroup"));
    for (const b of this._elSegLayout.querySelectorAll(".seg-btn")) {
      const label = this._layoutLabel(b.dataset.layout);
      b.title = label;
      b.setAttribute("aria-label", label);
    }
    this._elBackup.title = this._t("menu");
    this._elBackup.setAttribute("aria-label", this._t("menu"));
    for (const [id, key] of [
      ["mh-notes", "menuNotes"], ["mh-backup", "backup"], ["ml-select", "select"], ["ml-kiosk", "kiosk"],
      ["ml-print", "printAll"], ["ml-archive", "archive"], ["ml-trash", "trash"],
    ]) {
      this.shadowRoot.getElementById(id).textContent = this._t(key);
    }
    this.shadowRoot.getElementById("ml-export").textContent = this._t("exportFile");
    this.shadowRoot.getElementById("ml-export-zip").textContent = this._t("exportZip");
    this.shadowRoot.getElementById("ml-export-zip-img").textContent = this._t("exportZipImg");
    this.shadowRoot.getElementById("ml-copy").textContent = this._t("exportCopy");
    this.shadowRoot.getElementById("ml-import").textContent = this._t("importFile");
    this.shadowRoot.getElementById("ml-import-dir").textContent = this._t("importDir");
    if (c.show_search === false && this._query) {
      this._query = "";
      this._elSearch.value = "";
    }
  }

  _setError(msg) {
    if (msg) {
      this._elAlert.textContent = msg;
      this._elAlert.style.display = "block";
    } else {
      this._elAlert.style.display = "none";
    }
  }

  _setMessage(msg) {
    clearTimeout(this._msgTimer);
    if (!msg) {
      this._elMsg.style.display = "none";
      return;
    }
    this._elMsg.textContent = msg;
    this._elMsg.style.display = "block";
    this._msgTimer = setTimeout(() => (this._elMsg.style.display = "none"), 6000);
  }

  _toggleMenu(force, focusFirst = false) {
    const open = force !== undefined ? force : !this._elMenu.classList.contains("open");
    this._elMenu.classList.toggle("open", open);
    this._elBackup.setAttribute("aria-expanded", String(open));
    window.removeEventListener("pointerdown", this._onOutside, true);
    if (open) {
      const n = this._notes.filter((x) => x.archived).length;
      this.shadowRoot.getElementById("mc-archive").textContent = n || "";
      this.shadowRoot.getElementById("ml-archive").textContent = this._t(this._archive ? "archiveBack" : "archive");
      this._placePop(this._elMenu, this._elBackup);
      window.addEventListener("pointerdown", this._onOutside, true);
      const first = this._elMenu.querySelector(".menu-item");
      if (first && focusFirst) first.focus();
    }
  }

  // Anzahl der Notizen neben dem Titel (show_count). Bei Suche/Filter: gefunden / alle
  _updateCount() {
    const el = this._elCount;
    if (!el) return;
    const on = this._config.show_count === true && this._loaded;
    el.hidden = !on;
    this._elTitleWrap.style.display = on || this._elTitle.textContent ? "" : "none";
    if (!on) return;
    const pool = this._pool();
    const total = pool.length;
    const shown = pool.filter((n) => (this._view === "notes" ? this._matches(n) : this._matchesQuery(n))).length;
    el.replaceChildren();
    let label;
    if (shown !== total) {
      const all = document.createElement("span");
      all.className = "count-all";
      all.textContent = `\u202f/\u202f${total}`;
      el.append(document.createTextNode(String(shown)), all);
      label = this._t("countFiltered").replace("{n}", shown).replace("{t}", total);
    } else {
      el.textContent = String(total);
      label = this._count(total, "nNotes");
    }
    el.title = label;
    el.setAttribute("aria-label", label);
  }

  _updateBadge() {
    this._updateCount();
    const n = this._remindersOn() ? this._notes.filter((x) => this._isDue(x)).length : 0;
    if (n > 0) {
      const label = this._t("dueBadge").replace("{n}", n);
      this._elBadgeText.textContent = n;
      this._elBadge.title = label;
      this._elBadge.setAttribute("aria-label", label);
      this._elBadge.style.display = "inline-flex";
    } else {
      this._elBadge.style.display = "none";
    }
  }

  // ---------- Ansichten ----------
  _setView(view) {
    if (!EASY_VIEWS.includes(view)) return;
    if ((view === "graph" || view === "kiosk") && this._view !== view) {
      const h = this._elList.getBoundingClientRect().height;
      if (h > 0) this.style.setProperty("--easy-graph-h", `${Math.round(Math.min(700, Math.max(280, h)))}px`);
    }
    if (view === "kiosk" || view === "graph") this._sel = null;
    this._view = view;
    this._render();
  }

  // Darstellung der Notizansicht (Liste nur bei breiter Card). Die Wahl merkt sich jeder Browser.
  _setLayout(mode) {
    this._layoutMode = EASY_LAYOUTS.includes(mode) ? mode : null;
    this._setLocal("layout", this._layoutMode);
    this._render();
  }

  _layoutNow() {
    const m = this._layoutMode || this._config.layout || "tiles";
    return m === "list" && !this._wide ? "tiles" : m;
  }

  _layoutLabel(mode) {
    return this._t({ tiles: "layoutTiles", masonry: "layoutMasonry", compact: "layoutCompact", list: "layoutList" }[mode]);
  }

  // true, wenn sich "breit" geändert und neu gezeichnet wurde
  _checkWide() {
    const w = this.clientWidth || (this.getBoundingClientRect ? this.getBoundingClientRect().width : 0);
    if (!w) return false;
    const wide = w >= EASY_WIDE_MIN;
    if (wide === !!this._wide) return false;
    this._wide = wide;
    this._render();
    return true;
  }

  _isListMode() {
    return this._view === "notes" && this._layoutNow() === "list";
  }

  _render() {
    const graph = this._view === "graph";
    const board = this._view === "board";
    const kiosk = this._view === "kiosk";
    this._applyReadOnly();
    this._elContent.classList.toggle("kiosk-on", kiosk);
    this._elKiosk.hidden = !kiosk;
    this._renderArchBar();
    this._renderFilters();
    this._renderSelBar();
    if (kiosk) {
      this._closeBoardMenu({ focus: false, render: false });
      this._boardEls = null;
      this._rowEls = null;
      this._noteEls.clear();
      this._elList.replaceChildren();
      this._elMore.hidden = true;
      if (this._graph) this._graph.pause();
      this._elGraphHost.classList.remove("show");
      this._renderKiosk();
      this._updateBadge();
      return;
    }
    this._kioskStop();
    for (const b of this._elSeg.querySelectorAll(".seg-btn")) {
      b.setAttribute("aria-pressed", String(b.dataset.view === this._view));
    }
    this._elSegLayout.hidden = this._view !== "notes" || !this._wide;
    for (const b of this._elSegLayout.querySelectorAll(".seg-btn")) {
      b.setAttribute("aria-pressed", String(b.dataset.layout === this._layoutNow()));
    }
    this._elList.style.display = graph ? "none" : "";
    // Im Board sind die Kategorien die Zeilen, die Filter-Leiste entfällt
    this._elCatbar.style.display = graph || board ? "none" : "";
    this._elCatwrap.style.display = graph || board ? "none" : "";
    if (graph || board) this._elMore.hidden = true;
    if (!board) {
      this._closeBoardMenu({ focus: false, render: false });
      this._boardEls = null;
      this._elList.classList.remove("board-mode");
    }
    this._elGraphHost.classList.toggle("show", graph);
    if (graph) {
      this._noteEls.clear();
      this._elList.replaceChildren();
      if (!this._graph) this._graph = new EasyNotesGraph(this, this._elGraphHost);
      if (this._loaded) this._graph.setData(this._pool());
      this._graph.applyQuery(this._query);
      this._updateBadge();
    } else if (board) {
      if (this._graph) this._graph.pause();
      this._renderBoard();
    } else {
      if (this._graph) this._graph.pause();
      this._renderNotes();
    }
  }

  _renderCatbar() {
    const bar = this._elCatbar;
    const keepScroll = bar.scrollLeft;
    bar.replaceChildren();
    const cats = this._allCategories();
    if (this._catFilter && !cats.some((c) => c.name.toLowerCase() === this._catFilter.toLowerCase())) {
      this._catFilter = null;
    }
    // Ausgeblendet: nur sichtbar, solange ein Filter aktiv ist (zum Zurücksetzen über "Alle")
    const show = this._config.show_categories !== false || !!this._catFilter;
    bar.hidden = !show;
    this._elCatwrap.hidden = !show || !this._loaded || !cats.length;
    if (!this._loaded || !cats.length || !show) {
      this._updateCatScroll();
      return;
    }
    const mk = (label, count, value) => {
      const b = document.createElement("button");
      b.type = "button";
      const active = value === null ? !this._catFilter : this._catFilter && this._catFilter.toLowerCase() === value.toLowerCase();
      b.className = "fchip" + (active ? " active" : "");
      b.setAttribute("aria-pressed", String(!!active));
      const l = document.createElement("span");
      l.textContent = label;
      const c = document.createElement("span");
      c.className = "cnt";
      c.textContent = count;
      b.append(l, c);
      b.addEventListener("click", () => {
        this._catFilter = value;
        this._render();
      });
      bar.appendChild(b);
    };
    mk(this._t("catAll"), this._pool().length, null);
    for (const c of cats) mk(c.name, c.count, c.name);
    // Position halten und den aktiven Filter sichtbar machen
    bar.scrollLeft = keepScroll;
    const active = bar.querySelector(".fchip.active");
    if (active && this._catFilter && active.scrollIntoView) active.scrollIntoView({ block: "nearest", inline: "nearest" });
    this._updateCatScroll();
    requestAnimationFrame(() => this._updateCatScroll());
  }

  _updateCatScroll() {
    const bar = this._elCatbar;
    const wrap = this._elCatwrap;
    if (!wrap) return;
    const max = bar.scrollWidth - bar.clientWidth;
    const can = max > 1;
    wrap.classList.toggle("can-scroll", can);
    wrap.classList.toggle("can-prev", can && bar.scrollLeft > 2);
    wrap.classList.toggle("can-next", can && bar.scrollLeft < max - 2);
  }

  _scrollCatbar(dir) {
    const bar = this._elCatbar;
    const step = Math.max(120, bar.clientWidth * 0.7) * dir;
    if (typeof bar.scrollBy === "function") bar.scrollBy({ left: step, behavior: "smooth" });
    else bar.scrollLeft += step;
    this._updateCatScroll();
  }

  _bindCatbarScroll(prev, next) {
    const bar = this._elCatbar;
    prev.addEventListener("click", () => this._scrollCatbar(-1));
    next.addEventListener("click", () => this._scrollCatbar(1));
    bar.addEventListener("scroll", () => this._updateCatScroll(), { passive: true });

    // Mausrad scrollt die Leiste seitlich (nur solange es in dieser Richtung weitergeht)
    bar.addEventListener(
      "wheel",
      (e) => {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; // Trackpad wischt schon seitlich
        const max = bar.scrollWidth - bar.clientWidth;
        if (max <= 1) return;
        const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
        if ((d < 0 && bar.scrollLeft <= 0) || (d > 0 && bar.scrollLeft >= max - 1)) return;
        e.preventDefault();
        bar.scrollLeft = Math.max(0, Math.min(max, bar.scrollLeft + d));
        this._updateCatScroll();
      },
      { passive: false }
    );

    // Mit der Maus ziehen (Touch scrollt ohnehin nativ)
    let drag = null;
    let suppressClick = false;
    const onMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) {
        drag.moved = true;
        bar.classList.add("dragging");
      }
      if (drag.moved) {
        bar.scrollLeft = drag.left - dx;
        this._updateCatScroll();
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (!drag) return;
      suppressClick = drag.moved;
      drag = null;
      bar.classList.remove("dragging");
      // Ein Ziehen soll keinen Filter auswählen
      if (suppressClick) setTimeout(() => (suppressClick = false), 0);
    };
    bar.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (bar.scrollWidth - bar.clientWidth <= 1) return;
      drag = { x: e.clientX, left: bar.scrollLeft, moved: false };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    });
    bar.addEventListener(
      "click",
      (e) => {
        if (!suppressClick) return;
        e.stopPropagation();
        e.preventDefault();
        suppressClick = false;
      },
      true
    );
  }

  _renderNotes() {
    const list = this._elList;
    list.replaceChildren();
    this._noteEls.clear();
    this._visibleEls = [];
    this._cols = 0;
    this._rowEls = null;
    this._visItems = [];
    this._renderCatbar();
    const mode = this._layoutNow();
    list.classList.toggle("filtering", !this._canReorder());
    list.classList.toggle("list-mode", mode === "list");
    list.classList.toggle("compact-mode", mode === "compact");
    this._updateMore(0);
    if (!this._loaded) {
      this._updateBadge();
      return;
    }

    let items = this._shown();
    // Begrenzung gilt für die normale Ansicht. Suche und Kategorie-Filter zeigen alle Treffer.
    const max = this._config.max_notes;
    // Die Listenansicht zeigt immer alles: die Zeilen links scrollen ohnehin
    const limited = max > 0 && !this._isFiltering() && !this._isListMode();
    if (limited && !this._expanded && items.length > max) {
      const hidden = items.length - max;
      items = items.slice(0, max);
      this._updateMore(hidden);
    } else if (limited && this._expanded && items.length > max) {
      this._updateMore(-1);
    }
    if (!items.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.appendChild(this._icon(mdiNoteTextOutline));
      const msg = document.createElement("span");
      if (!this._pool().length) msg.textContent = this._t(this._archive ? "archiveEmpty" : "empty");
      else if (this._query.trim()) msg.textContent = this._t("noResults").replace("{q}", this._query.trim());
      else if (this._filtersActive()) msg.textContent = this._t("noFilterHits");
      else msg.textContent = this._t("noInCat").replace("{c}", this._catFilter);
      empty.appendChild(msg);
      list.appendChild(empty);
      this._updateBadge();
      return;
    }
    if (this._isListMode()) {
      this._renderListMode(items);
      this._markSelected();
      this._tick();
      this._updateListFade();
      return;
    }
    this._visItems = items;
    if (mode === "compact") {
      this._renderCompact(items);
    } else {
      this._visibleEls = items.map((note) => this._noteEl(note));
      this._layout(true);
    }
    this._markSelected();
    this._tick();
    this._updateListFade();
  }

  // Notizen der Notizansicht in angezeigter Reihenfolge (ohne Begrenzung durch max_notes)
  _shown() {
    return this._sorted(this._pool().filter((n) => this._matches(n)));
  }

  // ---------- Board-Ansicht ----------
  // Eine Zeile pro Kategorie (Reihenfolge = festgelegte Kategorien), darin die Notizen
  // als kompakte Karten. Verschieben per Drag & Drop innerhalb der Zeile (Reihenfolge)
  // und in andere Zeilen (Kategorie wechseln). Notizen ohne Kategorie stehen ganz unten.
  _laneKey(cat) {
    // Kategorien sind getrimmt, ein führendes Leerzeichen kann also nicht vorkommen
    return cat === null ? " none" : cat.toLowerCase();
  }

  _inLane(n, cat) {
    const cats = n.categories || [];
    if (cat === null) return !cats.length;
    const k = cat.toLowerCase();
    return cats.some((c) => c.toLowerCase() === k);
  }

  _renderBoard() {
    const list = this._elList;
    const keepTop = list.scrollTop;
    const keepLeft = new Map();
    for (const tr of list.querySelectorAll(".bl")) keepLeft.set(tr.dataset.key, tr.querySelector(".bl-track").scrollLeft);
    list.replaceChildren();
    this._noteEls.clear();
    this._visibleEls = [];
    this._cols = 0;
    this._rowEls = null;
    this._boardEls = new Map();
    list.classList.remove("list-mode", "compact-mode", "filtering");
    list.classList.add("board-mode");
    this._updateMore(0);
    if (!this._loaded) {
      this._updateBadge();
      return;
    }
    const ro = this._readOnly();
    const pool = this._pool();
    const items = this._sorted(pool.filter((n) => this._matchesQuery(n)));
    const listed = new Set(this._catList.map((c) => c.toLowerCase()));
    const lanes = [...this._knownCategories(), null];
    const board = document.createElement("div");
    const wrap = this._config.board_wrap === true;
    board.className = "board" + (wrap ? " wrap" : "");
    board.lang = this._locale(); // für Silbentrennung in schmalen Karten

    if (lanes.length === 1 && !pool.length) {
      const hint = document.createElement("div");
      hint.className = "board-hint";
      hint.textContent = this._t("boardHint");
      board.appendChild(hint);
    }

    lanes.forEach((cat, li) => {
      const laneNotes = items.filter((n) => this._inLane(n, cat));
      // "Ohne Kategorie" nur zeigen, wenn dort etwas liegt oder man hineinziehen kann
      if (cat === null && ro && !laneNotes.length) return;
      const lane = document.createElement("section");
      lane.className = "bl" + (cat === null ? " bl-none" : "");
      lane.dataset.key = this._laneKey(cat);
      lane._cat = cat;

      const head = document.createElement("div");
      head.className = "bl-head";
      const name = document.createElement("span");
      name.className = "bl-name";
      name.textContent = cat === null ? this._t("boardNone") : cat;
      const cnt = document.createElement("span");
      cnt.className = "bl-cnt";
      cnt.textContent = laneNotes.length;
      const sp = document.createElement("span");
      sp.className = "spacer";
      head.append(name, cnt, sp);
      lane.setAttribute("aria-label", name.textContent);

      if (!ro) {
        const add = this._btn({
          icon: mdiPlus,
          title: cat === null ? this._t("boardAddNoteNone") : this._t("boardAddNote").replace("{c}", cat),
          cls: "act",
        });
        add.addEventListener("click", () => this._addNote({ category: cat }));
        head.appendChild(add);
        if (cat !== null) {
          const last = lanes.length - 2; // ohne die Zeile "Ohne Kategorie"
          const up = this._btn({ icon: mdiChevronUp, title: this._t("boardUp"), cls: "act" });
          const down = this._btn({ icon: mdiChevronDown, title: this._t("boardDown"), cls: "act" });
          if (li === 0) up.setAttribute("disabled", "");
          if (li === last) down.setAttribute("disabled", "");
          up.addEventListener("click", () => this._moveLane(cat, -1));
          down.addEventListener("click", () => this._moveLane(cat, 1));
          head.append(up, down);
          // Entfernen nur, wenn wirklich keine Notiz (auch keine ausgefilterte) darin liegt
          if (listed.has(cat.toLowerCase()) && !pool.some((n) => this._inLane(n, cat))) {
            const del = this._btn({ icon: mdiDelete, title: this._t("boardDelete").replace("{c}", cat), cls: "act del-btn" });
            del.querySelector("ha-svg-icon").classList.add("del-icon");
            del.addEventListener("click", () => this._removeLane(cat));
            head.appendChild(del);
          }
        }
      }

      const track = document.createElement("div");
      track.className = "bl-track";
      for (const n of laneNotes) track.appendChild(this._boardCard(n, cat));
      const empty = document.createElement("div");
      empty.className = "bl-empty";
      empty.textContent = ro ? this._t("boardEmptyLane") : this._t("boardDrop");
      track.appendChild(empty);
      lane.append(head, track);
      board.appendChild(lane);
    });

    // Neue Kategorie anlegen (auch ohne Notiz)
    if (!ro) {
      const row = document.createElement("div");
      row.className = "board-add cat-row";
      const input = document.createElement("input");
      input.type = "text";
      input.className = "cat-input";
      input.placeholder = this._t("boardNewCat");
      input.setAttribute("aria-label", this._t("boardNewCat"));
      input.maxLength = 40;
      const btn = this._btn({ icon: mdiPlus, label: this._t("boardNewCatBtn"), appearance: "outlined", size: "s" });
      const commit = () => {
        const v = input.value.replace(/\s+/g, " ").trim();
        if (!v) return;
        if (this._knownCategories().some((c) => c.toLowerCase() === v.toLowerCase())) {
          this._setMessage(this._t("boardExists").replace("{c}", this._canonicalCat(v)));
          input.select();
          return;
        }
        this._rememberCats([v]);
        this._scheduleSave();
        this._render();
        const again = this._elList.querySelector(".board-add .cat-input");
        if (again) again.focus();
      };
      input.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Enter") {
          e.preventDefault();
          commit();
        }
      });
      btn.addEventListener("click", commit);
      row.append(input, btn);
      board.appendChild(row);
    }

    list.appendChild(board);
    list.scrollTop = keepTop;
    if (this._boardMenu) {
      if (this._notes.includes(this._boardMenu.note) && this._boardMenuBtn()) this._placeBoardMenu();
      else this._closeBoardMenu({ focus: false, render: false });
    }
    // Seitliche Scroll-Position der Zeilen erst im Dokument setzen (vorher wirkt sie nicht)
    for (const lane of board.querySelectorAll(".bl")) {
      if (keepLeft.has(lane.dataset.key)) lane.querySelector(".bl-track").scrollLeft = keepLeft.get(lane.dataset.key);
    }
    this._markSelected();
    this._tick();
    this._updateListFade();
  }

  // Kompakte Karte im Board
  _boardCard(note, cat) {
    const id = String(note.id);
    const ro = this._readOnly();
    const card = document.createElement("div");
    card.className = "bc";
    card.dataset.id = id;
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.title = ro ? this._t("openNote") : this._t("boardOpen");

    const fill = () => {
      const lines = easyPlainLines(this._txt(note.text));
      card.style.setProperty("--c", this._colorValue(note.color));
      card.classList.toggle("due", this._isDue(note));
      const top = document.createElement("div");
      top.className = "bc-top";
      const title = document.createElement("span");
      title.className = "bc-title";
      title.textContent = lines[0] || this._t("emptyNote");
      if (note.pinned) title.prepend(this._pinIcon());
      top.appendChild(title);
      if (!ro) {
        const menuBtn = document.createElement("button");
        menuBtn.type = "button";
        menuBtn.className = "bc-menu";
        menuBtn.title = this._t("boardMenu");
        menuBtn.setAttribute("aria-label", this._t("boardMenu"));
        menuBtn.setAttribute("aria-haspopup", "menu");
        menuBtn.setAttribute("aria-expanded", String(!!(this._boardMenu && this._boardMenu.note === note)));
        menuBtn.appendChild(this._icon(mdiMenu));
        menuBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this._openBoardMenu(note, menuBtn);
        });
        menuBtn.addEventListener("keydown", (e) => e.stopPropagation());
        top.appendChild(menuBtn);
        const handle = document.createElement("button");
        handle.type = "button";
        handle.className = "bc-handle";
        handle.title = this._t("boardDrag");
        handle.setAttribute("aria-label", this._t("boardDrag"));
        handle.appendChild(this._icon(mdiDragVertical));
        handle.addEventListener("keydown", (e) => this._boardKey(e, note, cat));
        top.appendChild(handle);
      }
      if (!lines.length && /!\[[^\]]*\]\([^)\s]+\)/.test(note.text)) title.textContent = this._t("imgNote");
      const snip = document.createElement("div");
      snip.className = "bc-snip";
      snip.textContent = lines.slice(1, 4).join(" ").slice(0, 200);
      // Erstes Bild der Notiz als kleine Vorschau (z. B. Screenshot zur Aufgabe)
      const im = /!\[([^\]\n]*)\]\(([^)\s]+)\)/.exec(note.text);
      const thumbLink = im && easyImage(im[1], im[2]);
      const thumb = thumbLink && thumbLink.querySelector("img");
      if (thumb) {
        thumb.className = "bc-thumb";
        if (thumb.dataset.mediaPath) this._resolveMedia(thumbLink);
      }
      const meta = document.createElement("div");
      meta.className = "bc-meta";
      // Checklisten-Fortschritt
      const tasks = easyTasks(note.text);
      if (tasks.total) {
        const tc = document.createElement("span");
        tc.className = "bc-tag" + (tasks.open ? "" : " ok");
        tc.append(this._icon(mdiCheck), document.createTextNode(`${tasks.done}/${tasks.total}`));
        meta.appendChild(tc);
      }
      if (this._remindersOn() && note.remind_at) {
        const rc = document.createElement("span");
        rc.className = "bc-tag rem";
        rc.append(this._icon(this._isDue(note) ? mdiBellRing : note.repeat ? mdiRepeat : mdiBell), document.createTextNode(this._fmtReminder(note.remind_at)));
        meta.appendChild(rc);
      }
      // Weitere Kategorien der Notiz (die eigene Zeile steht schon im Kopf)
      for (const c of note.categories || []) {
        if (cat !== null && c.toLowerCase() === cat.toLowerCase()) continue;
        const cc = document.createElement("span");
        cc.className = "bc-tag cat";
        cc.textContent = `# ${c}`;
        meta.appendChild(cc);
      }
      card.replaceChildren(top);
      if (thumb) card.appendChild(thumb);
      if (snip.textContent) card.appendChild(snip);
      if (meta.childNodes.length) card.appendChild(meta);
    };
    fill();

    const open = () => {
      if (ro) this._openNote(id);
      else this._openEditor(note);
    };
    card.addEventListener("click", (e) => {
      if (card._dragged) {
        card._dragged = false;
        return;
      }
      if (e.target.closest && e.target.closest(".bc-handle, .bc-menu")) return;
      open();
    });
    card.addEventListener("keydown", (e) => {
      if (e.target !== card) return;
      if (e.key === "Enter" || e.key === " " || e.key === "F2") {
        e.preventDefault();
        e.stopPropagation();
        open();
      }
    });
    if (!ro) card.addEventListener("pointerdown", (e) => this._boardPointerDown(e, card, note, cat));

    if (!this._boardEls.has(id)) this._boardEls.set(id, []);
    this._boardEls.get(id).push({ el: card, fill });
    return card;
  }

  // ---------- Board: Werkzeug-Menü einer Karte ----------
  // Gleiche Werkzeuge wie an der Notiz-Kachel (Kategorien, Erinnerung, Farbe, Sichtbarkeit,
  // Löschen), als schwebendes Menü an der Karte, damit man nicht die Ansicht wechseln muss.
  // tile: Menü der Notiz-Kachel – ohne die Werkzeuge, die dort schon oben stehen
  _openBoardMenu(note, btn, { tile = false } = {}) {
    const same = this._boardMenu && this._boardMenu.note === note;
    this._closeBoardMenu({ focus: false });
    if (same) return; // zweiter Klick auf denselben Knopf schließt nur

    const pop = document.createElement("div");
    pop.className = "bc-pop";
    pop.setAttribute("role", "menu");
    pop.setAttribute("aria-label", this._t("boardMenu"));
    pop.style.setProperty("--c", this._colorValue(note.color));
    const menu = { note, pop, btn, open: null, confirm: false, layoutDirty: false };
    this._boardMenu = menu;
    btn.setAttribute("aria-expanded", "true");

    const tools = [
      { type: "cats", icon: mdiTagOutline, label: this._t("cats") },
      this._remindersOn() ? { type: "reminder", icon: mdiBellOutline, label: this._t("remind") } : null,
      { type: "color", icon: mdiPalette, label: this._t("color") },
      this._visibilityOn() ? { type: "visibility", icon: mdiAccountMultipleOutline, label: this._t("visibility") } : null,
    ].filter(Boolean);
    const items = [
      ...(tile ? [] : tools),
      ...this._noteActions(note),
      ...(tile ? [] : [{ type: "delete", icon: mdiDelete, label: this._t("del"), cls: "danger" }]),
    ];
    if (this._visibilityOn()) this._ensureUsers();

    // Karte(n) dieser Notiz im Board aktualisieren, ohne das Board neu zu zeichnen
    const refreshCards = () => {
      for (const bc of (this._boardEls && this._boardEls.get(String(note.id))) || []) bc.fill();
      this._boardMenuBtn(); // neuer Knopf nach dem Aktualisieren
      pop.style.setProperty("--c", this._colorValue(note.color));
      this._updateBadge();
    };

    const render = () => {
      const focusType = this.shadowRoot.activeElement && this.shadowRoot.activeElement.dataset
        ? this.shadowRoot.activeElement.dataset.menu
        : null;
      pop.replaceChildren();
      for (const it of items) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "bc-pop-item" + (it.cls ? ` ${it.cls}` : "") + (menu.open === it.type ? " on" : "");
        b.dataset.menu = it.type;
        b.setAttribute("role", "menuitem");
        if (it.type !== "delete" && !it.run) b.setAttribute("aria-expanded", String(menu.open === it.type));
        if (it.sep) b.classList.add("sep");
        const ic = this._icon(it.icon);
        const lb = document.createElement("span");
        lb.textContent = it.label;
        b.append(ic, lb);
        if (it.type === "reminder" && note.remind_at) {
          const sub = document.createElement("span");
          sub.className = "bc-pop-sub";
          sub.textContent = this._fmtReminder(note.remind_at);
          b.appendChild(sub);
        }
        b.addEventListener("click", () => {
          if (it.run) {
            this._closeBoardMenu({ focus: false });
            it.run();
            return;
          }
          if (it.type === "delete" && this._trashDays()) {
            this._deleteNotes([note]); // Papierkorb: keine Nachfrage nötig
            return;
          }
          if (it.type === "delete") {
            menu.confirm = !menu.confirm;
            menu.open = null;
          } else {
            menu.open = menu.open === it.type ? null : it.type;
            menu.confirm = false;
          }
          render();
          const inp = menu.open === "cats" && pop.querySelector(".cat-input");
          if (inp) inp.focus();
        });
        pop.appendChild(b);

        if (menu.open === it.type) {
          const panel = document.createElement("div");
          panel.className = "bc-pop-panel";
          if (it.type === "color") {
            panel.appendChild(this._panelColor(note, () => {
              refreshCards();
              render();
            }));
          } else if (it.type === "reminder") {
            panel.appendChild(this._panelReminder(note, () => {
              menu.open = null;
              refreshCards();
              render();
            }));
          } else if (it.type === "visibility") {
            panel.appendChild(this._panelVis(note, () => {
              refreshCards();
              render();
            }));
          } else if (it.type === "cats") {
            panel.appendChild(this._panelCats(note, ({ focus }) => {
              // Die Karte wechselt evtl. die Zeile: Board erst nach dem Schließen neu zeichnen
              menu.layoutDirty = true;
              refreshCards();
              render();
              const inp = focus && pop.querySelector(".cat-input");
              if (inp) inp.focus();
            }));
          }
          pop.appendChild(panel);
        }
        if (it.type === "delete" && menu.confirm) {
          const box = this._panelDelete(note, () => {
            menu.confirm = false;
            render();
          });
          box.classList.add("bc-pop-panel");
          pop.appendChild(box);
        }
      }
      if (focusType) {
        const again = pop.querySelector(`[data-menu="${focusType}"]`);
        if (again) again.focus();
      }
      this._placeBoardMenu();
    };

    // Escape schließt (auch aus Eingabefeldern, daher in der Capture-Phase)
    pop.addEventListener(
      "keydown",
      (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        e.stopPropagation();
        this._closeBoardMenu();
      },
      true
    );
    // Pfeile wandern durch die Einträge, keine HA-Tastenkürzel auslösen
    pop.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && e.target.classList.contains("bc-pop-item")) {
        e.preventDefault();
        const all = [...pop.querySelectorAll(".bc-pop-item")];
        const i = all.indexOf(e.target);
        const next = all[(i + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length];
        if (next) next.focus();
      }
    });
    // Klick außerhalb schließt
    menu.outside = (e) => {
      const path = e.composedPath ? e.composedPath() : [];
      if (path.includes(pop) || path.includes(menu.btn)) return;
      this._closeBoardMenu({ focus: false });
    };
    window.addEventListener("pointerdown", menu.outside, true);
    // Position nachführen, wenn die Karte wandert (Scrollen im Dashboard, in der Liste oder Zeile)
    let last = "";
    const follow = () => {
      if (this._boardMenu !== menu) return;
      const b = this._boardMenuBtn();
      if (!b) {
        this._closeBoardMenu({ focus: false });
        return;
      }
      const r = b.getBoundingClientRect();
      const key = `${r.left},${r.top},${window.innerWidth},${window.innerHeight},${pop.offsetHeight}`;
      if (key !== last) {
        last = key;
        this._placeBoardMenu();
      }
      menu.raf = requestAnimationFrame(follow);
    };

    this.shadowRoot.appendChild(pop);
    render();
    menu.raf = requestAnimationFrame(follow);
    const first = pop.querySelector(".bc-pop-item");
    if (first) first.focus();
  }

  // Aktueller Menü-Knopf der Notiz (Karten bauen ihn beim Aktualisieren neu)
  _boardMenuBtn() {
    const m = this._boardMenu;
    if (!m) return null;
    if (m.btn && m.btn.isConnected) return m.btn;
    const cards = this._boardEls && this._boardEls.get(String(m.note.id));
    const rec = this._noteEls.get(String(m.note.id));
    const b =
      (cards && cards.map((c) => c.el.querySelector(".bc-menu")).find((x) => x && x.isConnected)) ||
      (rec && rec.el.querySelector(".more-btn"));
    if (b) {
      m.btn = b;
      b.setAttribute("aria-expanded", "true");
    }
    return b || null;
  }

  // Menü an den Knopf heften (unter, sonst über der Karte), im sichtbaren Bereich halten
  _placeBoardMenu() {
    const m = this._boardMenu;
    if (!m) return;
    const { pop } = m;
    const btn = this._boardMenuBtn();
    if (!btn) {
      this._closeBoardMenu({ focus: false });
      return;
    }
    this._placePop(pop, btn);
  }

  // Schwebendes Menü an einen Knopf heften und im sichtbaren Bereich halten
  _placePop(pop, btn) {
    pop.style.left = "0px";
    pop.style.top = "0px";
    // Versatz ausgleichen, falls ein Vorfahre fixed-Positionierung verschiebt
    const o = pop.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = o.width;
    const h = o.height;
    let x = Math.min(Math.max(8, r.right - w), vw - w - 8);
    let y = r.bottom + 6;
    if (y + h > vh - 8 && r.top - 6 - h >= 8) y = r.top - 6 - h;
    y = Math.max(8, Math.min(y, vh - h - 8));
    x = Math.max(8, x);
    pop.style.left = `${Math.round(x - o.left)}px`;
    pop.style.top = `${Math.round(y - o.top)}px`;
  }

  _closeBoardMenu({ focus = true, render = true } = {}) {
    const m = this._boardMenu;
    if (!m) return;
    this._boardMenu = null;
    window.removeEventListener("pointerdown", m.outside, true);
    if (m.raf) cancelAnimationFrame(m.raf);
    m.pop.remove();
    if (m.btn.isConnected) m.btn.setAttribute("aria-expanded", "false");
    if (render && (m.layoutDirty || this._needsRender)) {
      this._needsRender = false;
      this._render();
    }
    if (focus) {
      // Fokus zurück zum Menü-Knopf (nach dem Neuzeichnen ggf. in der neuen Zeile)
      const cards = this._boardEls && this._boardEls.get(String(m.note.id));
      const rec = this._noteEls.get(String(m.note.id));
      const b = (cards && cards[0] && cards[0].el.querySelector(".bc-menu")) || (rec && rec.el.querySelector(".more-btn"));
      if (b && b.focus) b.focus();
    }
  }

  // Maus: ganze Karte ziehbar. Touch/Stift: nur am Griff (sonst wischt man die Zeile)
  _boardPointerDown(e, card, note, cat) {
    if (e.button !== undefined && e.button > 0) return;
    if (e.target.closest && e.target.closest(".bc-menu")) return;
    const onHandle = !!(e.target.closest && e.target.closest(".bc-handle"));
    if (e.pointerType !== "mouse" && !onHandle) return;
    if (onHandle) e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const pre = (ev) => {
      if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 6) return;
      stop();
      this._boardDrag(ev, card, note, cat, { x: sx, y: sy });
    };
    const stop = () => {
      window.removeEventListener("pointermove", pre);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
    window.addEventListener("pointermove", pre);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
  }

  _boardDrag(ev0, card, note, fromCat, start) {
    this._closeBoardMenu({ focus: false });
    const list = this._elList;
    const r0 = card.getBoundingClientRect();
    const grab = { x: start.x - r0.left, y: start.y - r0.top };
    this._dragging = true;
    card._dragged = true;

    // Schwebende Kopie unter dem Zeiger, die Karte selbst bleibt als Platzhalter im Board
    const ghost = card.cloneNode(true);
    ghost.classList.add("bc-ghost");
    ghost.style.width = `${r0.width}px`;
    ghost.style.left = "0px";
    ghost.style.top = "0px";
    this.shadowRoot.appendChild(ghost);
    // Versatz ausgleichen, falls ein Vorfahre fixed-Positionierung verschiebt
    const g0 = ghost.getBoundingClientRect();
    const off = { x: g0.left, y: g0.top };
    card.classList.add("bc-placeholder");
    this.shadowRoot.host.classList.add("board-dragging");

    let overLane = null;
    const move = (ev) => {
      ghost.style.left = `${ev.clientX - grab.x - off.x}px`;
      ghost.style.top = `${ev.clientY - grab.y - off.y}px`;
      const hit = this.shadowRoot.elementFromPoint ? this.shadowRoot.elementFromPoint(ev.clientX, ev.clientY) : null;
      const lane = hit && hit.closest ? hit.closest(".bl") : null;
      if (lane !== overLane) {
        if (overLane) overLane.classList.remove("over");
        overLane = lane;
        if (lane) lane.classList.add("over");
      }
      if (lane) {
        const track = lane.querySelector(".bl-track");
        const cards = [...track.querySelectorAll(".bc")].filter((c) => c !== card);
        const wrapped = track.parentNode && track.closest(".board.wrap");
        const before = cards.find((c) => {
          const r = c.getBoundingClientRect();
          // Mehrere Reihen: Karten in einer tieferen Reihe stehen hinter dem Zeiger
          if (wrapped) return ev.clientY < r.top || (ev.clientY <= r.bottom && ev.clientX < r.left + r.width / 2);
          return ev.clientX < r.left + r.width / 2;
        });
        const ref = before || track.querySelector(".bl-empty");
        if (card.parentNode !== track || card.nextSibling !== ref) track.insertBefore(card, ref);
        // Zeile seitlich mitscrollen
        if (!wrapped) {
          const tr = track.getBoundingClientRect();
          if (ev.clientX < tr.left + 40) track.scrollLeft -= 14;
          else if (ev.clientX > tr.right - 40) track.scrollLeft += 14;
        }
      }
      if (list.scrollHeight > list.clientHeight) {
        const lr = list.getBoundingClientRect();
        if (ev.clientY < lr.top + 40) list.scrollTop -= 12;
        else if (ev.clientY > lr.bottom - 40) list.scrollTop += 12;
      }
    };
    const end = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      ghost.remove();
      card.classList.remove("bc-placeholder");
      this.shadowRoot.host.classList.remove("board-dragging");
      if (overLane) overLane.classList.remove("over");
      this._dragging = false;
      // Klick nach dem Loslassen nicht als "Öffnen" werten
      setTimeout(() => (card._dragged = false), 0);
      const lane = card.closest(".bl");
      if (!ev || ev.type === "pointercancel" || !lane) {
        this._render();
        return;
      }
      let next = card.nextElementSibling;
      while (next && !next.classList.contains("bc")) next = next.nextElementSibling;
      this._boardMove(note, fromCat, lane._cat, next ? next.dataset.id : null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    move(ev0);
  }

  // Notiz in Zeile toCat vor die Notiz beforeId setzen (null = ans Ende der Zeile)
  _boardMove(note, fromCat, toCat, beforeId, focus = false) {
    const k = (c) => (c === null ? null : c.toLowerCase());
    if (k(fromCat) !== k(toCat)) {
      if (toCat === null) {
        note.categories = [];
      } else {
        const cats = (note.categories || []).filter((c) => fromCat === null || c.toLowerCase() !== k(fromCat));
        // Ist die Notiz schon voll (12), ersetzt die neue Kategorie die letzte
        if (cats.length >= 12) cats.length = 11;
        cats.push(toCat);
        note.categories = easyCleanCats(cats);
      }
    }
    const from = this._notes.indexOf(note);
    if (from >= 0) this._notes.splice(from, 1);
    let idx = beforeId !== null && beforeId !== undefined ? this._notes.findIndex((n) => String(n.id) === String(beforeId)) : -1;
    if (idx < 0) {
      let last = -1;
      this._notes.forEach((n, i) => {
        if (this._inLane(n, toCat)) last = i;
      });
      idx = last >= 0 ? last + 1 : Math.max(0, Math.min(from, this._notes.length));
    }
    this._notes.splice(idx, 0, note);
    this._scheduleSave();
    this._render();
    if (focus) {
      const sel = `.bl[data-key="${CSS.escape(this._laneKey(toCat))}"] .bc[data-id="${CSS.escape(String(note.id))}"] .bc-handle`;
      const h = this._elList.querySelector(sel);
      if (h) {
        h.focus();
        const c = h.closest(".bc");
        if (c && c.scrollIntoView) c.scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
  }

  // Tastatur am Griff: links/rechts = Reihenfolge, hoch/runter = andere Kategorie
  _boardKey(e, note, cat) {
    e.stopPropagation();
    const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const laneIds = [...this._elList.querySelectorAll(`.bl[data-key="${CSS.escape(this._laneKey(cat))}"] .bc`)].map((c) => c.dataset.id);
    const i = laneIds.indexOf(String(note.id));
    if (e.key === "ArrowLeft") {
      if (i <= 0) return;
      this._boardMove(note, cat, cat, laneIds[i - 1], true);
    } else if (e.key === "ArrowRight") {
      if (i < 0 || i >= laneIds.length - 1) return;
      this._boardMove(note, cat, cat, laneIds[i + 2] ?? null, true);
    } else {
      const lanes = [...this._elList.querySelectorAll(".bl")].map((l) => l._cat);
      const li = lanes.findIndex((c) => this._laneKey(c) === this._laneKey(cat));
      const to = lanes[li + (e.key === "ArrowUp" ? -1 : 1)];
      if (to === undefined) return;
      this._boardMove(note, cat, to, null, true);
    }
  }

  _moveLane(cat, dir) {
    const order = this._knownCategories();
    const i = order.findIndex((c) => c.toLowerCase() === cat.toLowerCase());
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    this._catList = easyCleanCatList(order);
    this._scheduleSave();
    this._render();
  }

  _removeLane(cat) {
    if (this._pool().some((n) => this._inLane(n, cat))) return;
    this._catList = this._catList.filter((c) => c.toLowerCase() !== cat.toLowerCase());
    this._scheduleSave();
    this._render();
  }

  // Listenansicht: links kompakte Zeilen, rechts die ausgewählte Notiz mit allen Funktionen
  _renderListMode(items) {
    const list = this._elList;
    if (!items.some((n) => String(n.id) === this._listSel)) this._listSel = String(items[0].id);
    const wrap = document.createElement("div");
    wrap.className = "lv";
    const rows = document.createElement("div");
    rows.className = "lv-rows";
    rows.setAttribute("role", "list");
    rows.setAttribute("aria-label", this._t("listLabel"));
    const detail = document.createElement("div");
    detail.className = "lv-detail";
    this._rowEls = new Map();

    const showDetail = () => {
      this._noteEls.clear();
      const note = this._notes.find((n) => String(n.id) === this._listSel);
      detail.replaceChildren(note ? this._noteEl(note) : "");
      for (const [id, row] of this._rowEls) row.setAttribute("aria-current", String(id === this._listSel));
    };
    const select = (id, focus = false) => {
      if (id === this._listSel && detail.firstChild) return;
      this._flush();
      this._listSel = id;
      showDetail();
      const row = this._rowEls.get(id);
      if (row) {
        if (focus) row.focus();
        if (row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
      }
    };

    for (const note of items) {
      const id = String(note.id);
      const row = document.createElement("button");
      row.type = "button";
      row.className = "lv-row";
      row.setAttribute("role", "listitem");
      row.dataset.id = id;
      this._fillRow(row, note);
      row.addEventListener("click", () => select(id));
      row.addEventListener("keydown", (e) => {
        e.stopPropagation();
        const ids = [...this._rowEls.keys()];
        const i = ids.indexOf(id);
        let next = null;
        if (e.key === "ArrowDown") next = ids[i + 1];
        else if (e.key === "ArrowUp") next = ids[i - 1];
        else if (e.key === "Home") next = ids[0];
        else if (e.key === "End") next = ids[ids.length - 1];
        else if (e.key === "Enter" || e.key === "F2") {
          e.preventDefault();
          const rec = this._noteEls.get(id);
          if (rec && rec.edit) rec.edit();
          return;
        }
        if (next !== null && next !== undefined) {
          e.preventDefault();
          select(next, true);
        }
      });
      this._rowEls.set(id, row);
      rows.appendChild(row);
    }
    wrap.append(rows, detail);
    list.appendChild(wrap);
    showDetail();
  }

  _fillRow(row, note) {
    const lines = easyPlainLines(this._txt(note.text));
    row.style.setProperty("--c", this._colorValue(note.color));
    row.classList.toggle("due", this._isDue(note));
    const bar = document.createElement("span");
    bar.className = "lv-bar";
    const title = document.createElement("span");
    title.className = "lv-title";
    title.textContent = lines[0] || this._t("emptyNote");
    if (note.pinned) title.prepend(this._pinIcon());
    const date = document.createElement("span");
    date.className = "lv-date";
    if (note.remind_at && this._remindersOn()) date.appendChild(this._icon(note.repeat ? mdiRepeat : mdiBell));
    date.appendChild(document.createTextNode(this._fmtEdited(note)));
    const snip = document.createElement("span");
    snip.className = "lv-snip";
    snip.textContent = lines.slice(1, 3).join(" ").slice(0, 160);
    const meta = document.createElement("span");
    meta.className = "lv-meta";
    meta.textContent = (note.categories || []).map((c) => `# ${c}`).join("  ");
    row.replaceChildren(bar, title, date, snip, meta);
  }

  // Zeile in der Listenansicht aktualisieren, wenn sich die Notiz ändert
  _syncRow(note) {
    if (!this._rowEls) return;
    const row = this._rowEls.get(String(note.id));
    if (!row) return;
    if (row.classList.contains("cv-row")) this._fillCompact(row, note);
    else this._fillRow(row, note);
  }

  _updateListFade() {
    const l = this._elList;
    const can = l.scrollHeight > l.clientHeight + 1;
    l.classList.toggle("fade-top", can && l.scrollTop > 2);
    l.classList.toggle("fade-bottom", can && l.scrollTop + l.clientHeight < l.scrollHeight - 2);
  }

  // Notiz i landet in Spalte (i % Spaltenzahl). So bleibt jede Notiz in ihrer Spalte,
  // auch wenn eine Nachbarnotiz höher wird (Erinnerung, längerer Text).
  _layout(force = false) {
    const list = this._elList;
    const els = this._visibleEls || [];
    if (!els.length) return;
    const w = list.clientWidth;
    let cols = this._cols || 1;
    if (w > 0) {
      const cs = getComputedStyle(list);
      const gap = parseFloat(cs.columnGap) || 12;
      const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      const minW = parseFloat(getComputedStyle(this).getPropertyValue("--easy-notes-min-width")) || 220;
      cols = Math.max(1, Math.floor((w - pad + gap) / (minW + gap)));
    }
    if (!force && cols === this._cols) return;
    this._cols = cols;
    const masonry = this._layoutNow() === "masonry" && cols > 1;

    for (const c of [...list.children]) if (!c.classList.contains("col")) c.remove();
    const colEls = [...list.children];
    while (colEls.length < cols) {
      const c = document.createElement("div");
      c.className = "col";
      list.appendChild(c);
      colEls.push(c);
    }
    while (colEls.length > cols) colEls.pop().remove();

    const fill = (colOf) =>
      colEls.forEach((col, j) => {
        const want = els.filter((_, i) => colOf[i] === j);
        const have = [...col.children];
        if (want.length === have.length && want.every((e, k) => e === have[k])) return;
        col.replaceChildren(...want);
      });
    const plain = els.map((_, i) => i % cols);
    if (!masonry) {
      fill(plain);
      return;
    }
    // Gestapelt: jede Notiz kommt in die gerade kürzeste Spalte. Dafür müssen die Höhen
    // bekannt sein, die Notizen also schon in einer (gleich breiten) Spalte stehen
    if (els.some((e) => !e.parentNode || !e.parentNode.classList || !e.parentNode.classList.contains("col"))) fill(plain);
    const heights = new Array(cols).fill(0);
    fill(
      els.map((e) => {
        const j = heights.indexOf(Math.min(...heights));
        heights[j] += e.offsetHeight + 12;
        return j;
      })
    );
  }

  // Nach dem Laden von Bildern stimmen die Höhen nicht mehr: neu stapeln
  _relayoutSoon() {
    if (this._view !== "notes" || this._layoutNow() !== "masonry") return;
    clearTimeout(this._relayoutTimer);
    this._relayoutTimer = setTimeout(() => {
      if (!this._busy()) this._layout(true);
    }, 150);
  }

  // to = Platz in der angezeigten Reihenfolge
  _moveNote(note, to) {
    const vis = this._visItems || [];
    const from = vis.indexOf(note);
    const target = vis[to];
    if (from < 0 || !target || from === to || !this._canReorder()) return false;
    if (!!target.pinned !== !!note.pinned) return false; // Angeheftete bleiben oben
    vis.splice(from, 1);
    vis.splice(to, 0, note);
    this._notes.splice(this._notes.indexOf(note), 1);
    this._notes.splice(this._notes.indexOf(target) + (to > from ? 1 : 0), 0, note);
    this._visibleEls = vis.map((n) => this._noteEls.get(String(n.id))).filter(Boolean).map((r) => r.el);
    this._layout(true);
    this._scheduleSave();
    return true;
  }

  // Knopf unter der Liste: n > 0 = so viele versteckt, -1 = aufgeklappt, 0 = ausblenden
  _updateMore(n) {
    const more = this._elMore;
    if (!n) {
      more.hidden = true;
      more.replaceChildren();
      return;
    }
    const expanded = n < 0;
    const btn = this._btn({
      icon: expanded ? mdiChevronUp : mdiChevronDown,
      label: expanded ? this._t("showLess") : this._t("showMore").replace("{n}", n),
      size: "s",
    });
    btn.setAttribute("aria-expanded", String(expanded));
    btn.addEventListener("click", () => {
      this._expanded = !expanded;
      this._render();
    });
    more.replaceChildren(btn);
    more.hidden = false;
  }

  // Versteckte Notiz sichtbar machen (Erinnerung, Öffnen aus dem Netz)
  _revealNote(note) {
    if (!note) return;
    const max = this._config.max_notes;
    if (max > 0 && this._sorted(this._pool()).indexOf(note) >= max) this._expanded = true;
    this._openCompact.add(String(note.id));
  }

  _openNote(id) {
    const note = this._byId(id);
    this._query = "";
    this._elSearch.value = "";
    this._catFilter = null;
    this._filters = this._noFilters();
    if (note) this._archive = !!note.archived;
    this._revealNote(note);
    this._listSel = String(id);
    this._setView("notes");
    this._flash(id);
    const rec = this._noteEls.get(String(id));
    const view = rec && rec.el.querySelector(".note-md");
    if (view) view.focus({ preventScroll: true });
  }

  _flash(id) {
    const rec = this._noteEls.get(String(id));
    if (!rec) return;
    if (rec.el.scrollIntoView) rec.el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    rec.el.classList.remove("flash");
    void rec.el.offsetWidth;
    rec.el.classList.add("flash");
  }

  _openCategory(name) {
    this._query = "";
    this._elSearch.value = "";
    this._catFilter = name;
    this._filters = this._noFilters();
    this._setView("notes");
  }

  _noteEl(note) {
    const id = String(note.id);
    const el = document.createElement("div");
    el.className = "note";
    el.dataset.id = id;
    let panelType = null;
    const remindOn = this._remindersOn();

    // --- Kopfzeile ---
    const top = document.createElement("div");
    top.className = "note-top";

    const handle = document.createElement("button");
    handle.type = "button";
    handle.className = "handle";
    handle.title = this._t("drag");
    handle.setAttribute("aria-label", this._t("drag"));
    handle.appendChild(this._icon(mdiDragVertical));

    const spacer = document.createElement("span");
    spacer.className = "spacer";

    const tagBtn = this._btn({ icon: mdiTagOutline, title: this._t("cats"), cls: "act" });
    const visOn = this._visibilityOn() && !this._readOnly();
    if (visOn) this._ensureUsers();
    const visBtn = visOn ? this._btn({ icon: mdiAccountMultipleOutline, title: this._t("visibility"), cls: "act" }) : null;
    const bellBtn = remindOn ? this._btn({ icon: mdiBellOutline, title: this._t("remind"), cls: "act" }) : null;
    const palBtn = this._btn({ icon: mdiPalette, title: this._t("color"), cls: "act" });
    const delBtn = this._btn({ icon: mdiDelete, title: this._t("del"), cls: "act del-btn" });
    delBtn.querySelector("ha-svg-icon").classList.add("del-icon");
    const readOnly = this._readOnly();
    if (readOnly) {
      top.style.display = "none";
    } else {
      top.append(handle, spacer);
      if (visBtn) top.append(visBtn);
      top.append(tagBtn);
      if (bellBtn) top.append(bellBtn);
      top.append(palBtn, delBtn);
    }

    // --- Fälligkeits-Hinweis ---
    const dueBar = document.createElement("div");
    dueBar.className = "due-bar";
    const dueText = document.createElement("span");
    dueText.className = "grow";
    const dueLabel = document.createElement("span");
    dueText.append(this._icon(mdiBellRing), dueLabel);
    const snoozeMin = this._config.snooze_minutes;
    const snoozeBtn = this._btn({
      icon: mdiBellSleep,
      label: this._t("snooze").replace("{n}", snoozeMin),
    });
    const doneBtn = this._btn({ icon: mdiCheck, label: this._t("done"), variant: "success" });
    dueBar.append(dueText);
    if (!readOnly) dueBar.append(snoozeBtn, doneBtn);

    // --- Text: Markdown-Ansicht, Tippen schaltet in die Bearbeitung ---
    const body = document.createElement("div");
    body.className = "note-body";
    const view = document.createElement("div");
    view.className = "md note-md";
    view.tabIndex = 0;
    view.title = this._readOnly() ? this._t("readOnlyHint") : this._t("editInline");
    let ta = null;

    // --- Panel (Farbe / Erinnerung / Kategorien) ---
    const panel = document.createElement("div");
    panel.className = "panel";

    // --- Kategorien ---
    const cats = document.createElement("div");
    cats.className = "cats";

    // --- Fußzeile ---
    const foot = document.createElement("div");
    foot.className = "note-foot";
    const edited = document.createElement("span");
    const footSpacer = document.createElement("span");
    footSpacer.className = "foot-spacer";
    const visChip = document.createElement("span");
    visChip.className = "vis-chip";
    visChip.appendChild(this._icon(mdiAccountMultipleOutline));
    const visChipText = document.createElement("span");
    visChip.appendChild(visChipText);
    const chip = document.createElement("span");
    chip.className = "chip";
    const chipText = document.createElement("span");
    chip.append(this._icon(mdiBell), chipText);
    const editorBtn = this._btn({ icon: mdiTextBoxEditOutline, title: this._t("openEditor"), cls: "act editor-btn" });
    const bellIcon = chip.querySelector("ha-svg-icon");
    // Angeheftet: kleiner Knopf zum Lösen
    const pinChip = document.createElement(readOnly ? "span" : "button");
    pinChip.className = "pin-chip";
    pinChip.appendChild(this._icon(mdiPin));
    pinChip.title = this._t(readOnly ? "pinned" : "unpin");
    pinChip.setAttribute("aria-label", pinChip.title);
    if (!readOnly) {
      pinChip.type = "button";
      pinChip.addEventListener("click", () => this._togglePin(note));
    }
    const moreBtn = this._btn({ icon: mdiDotsVertical, title: this._t("noteMenu"), cls: "act more-btn" });
    moreBtn.setAttribute("aria-haspopup", "menu");
    moreBtn.addEventListener("click", () => this._openBoardMenu(note, moreBtn, { tile: true }));
    const footBtns = document.createElement("span");
    footBtns.className = "foot-btns";
    footBtns.append(moreBtn);
    if (!readOnly) footBtns.append(editorBtn);
    foot.append(pinChip, edited, footSpacer, visChip, chip, footBtns);

    // --- Checklisten-Fortschritt ---
    const prog = document.createElement("div");
    prog.className = "prog";

    el.append(top, panel, dueBar, body, prog, cats, foot);

    const rec = { el, due: false, refresh: null, edit: null, renderView: null, ago: null, fresh: false };
    this._noteEls.set(id, rec);
    const showEdited = () => {
      edited.textContent = this._editedText(note);
      edited.title = this._editedTitle(note);
    };
    rec.ago = showEdited;

    const renderView = () => {
      view.replaceChildren();
      if (note.text.trim()) {
        view.classList.remove("md-placeholder");
        view.appendChild(this._mdNote(note.text, this._taskOpts(note, () => afterTask())));
      } else {
        view.classList.add("md-placeholder");
        view.textContent = this._t("placeholder");
      }
      view.classList.toggle("hide-done", !!note.hide_done);
      if (body.firstChild !== view) body.replaceChildren(view);
      this._fillProgress(prog, note, () => afterTask());
      this._syncRow(note);
    };

    // Checkliste geändert (abgehakt, sortiert, verschoben)
    const afterTask = () => {
      showEdited();
      renderView();
    };
    if (!readOnly) this._bindTaskDrag(view, note, () => afterTask());

    const exitEdit = () => {
      if (!ta) return;
      ta = null;
      // Per Tastenkürzel angelegt und leer geblieben: wieder entfernen
      if (rec.fresh && !note.text.trim() && this._notes.includes(note)) {
        this._notes = this._notes.filter((n) => n !== note);
        this._scheduleSave();
        this._render();
        return;
      }
      rec.fresh = false;
      renderView();
      this._calTouch(note);
      this._flush();
    };

    const enterEdit = () => {
      if (readOnly) return;
      if (ta) {
        ta.focus();
        return;
      }
      ta = document.createElement("textarea");
      ta.className = "note-textarea";
      ta.rows = 2;
      ta.placeholder = this._t("placeholder");
      ta.setAttribute("aria-label", this._t("placeholder"));
      ta.value = note.text; // .value statt innerHTML: kein Escaping-Problem
      ta.addEventListener("input", () => {
        note.text = ta.value;
        this._touch(note);
        showEdited();
        this._autosize(ta);
        this._scheduleSave();
        this._syncRow(note);
      });
      ta.addEventListener("keydown", (e) => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.ctrlKey || e.metaKey))) {
          e.preventDefault();
          ta.blur();
        }
      });
      ta.addEventListener("blur", exitEdit);
      ta.addEventListener("paste", (e) => this._pasteImages(e, insertImage));
      body.replaceChildren(ta);
      this._autosize(ta);
      ta.focus();
      try {
        ta.setSelectionRange(ta.value.length, ta.value.length);
      } catch (_) {
        /* ignore */
      }
    };
    rec.edit = enterEdit;
    rec.renderView = renderView;

    // Hochgeladenes Bild einfügen: ins offene Textfeld, sonst ans Ende der Notiz
    const insertImage = (md) => {
      if (ta && ta.isConnected) {
        const v = ta.value;
        const s0 = ta.selectionStart;
        const e0 = ta.selectionEnd;
        const pre = s0 > 0 && v[s0 - 1] !== "\n" ? "\n" : "";
        const post = e0 < v.length && v[e0] !== "\n" ? "\n" : "";
        ta.setRangeText(`${pre}${md}${post}`, s0, e0, "end");
        ta.dispatchEvent(new Event("input"));
      } else {
        note.text = note.text.replace(/\s+$/, "") + (note.text.trim() ? "\n\n" : "") + md;
        this._touch(note);
        renderView();
        this._scheduleSave();
      }
    };

    view.addEventListener("click", (e) => {
      const t = e.target;
      if (t && t.closest && t.closest("a, input, button")) return; // Links und Kästchen bedienen, nicht bearbeiten
      const sel = window.getSelection ? window.getSelection() : null;
      if (sel && !sel.isCollapsed && String(sel).trim()) return; // Text markieren ist kein Bearbeiten
      enterEdit();
    });
    view.addEventListener("keydown", (e) => {
      if (e.target !== view) return;
      if (e.key === "Enter" || e.key === "F2") {
        e.preventDefault();
        e.stopPropagation();
        enterEdit();
      }
    });
    renderView();

    const renderCats = () => {
      cats.replaceChildren();
      for (const c of note.categories || []) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cat-chip";
        b.textContent = `# ${c}`;
        b.title = this._t("catShow").replace("{c}", c);
        b.addEventListener("click", () => this._openCategory(c));
        cats.appendChild(b);
      }
    };

    // --- Zustand zeichnen ---
    const refresh = () => {
      el.style.setProperty("--c", this._colorValue(note.color));
      const has = remindOn && !!note.remind_at;
      const due = this._isDue(note);
      rec.due = due;
      el.classList.toggle("due", due);
      if (bellBtn) {
        const ic = bellBtn.querySelector("ha-svg-icon");
        if (ic) ic.path = has ? mdiBell : mdiBellOutline;
      }
      chip.classList.toggle("show", has);
      chip.classList.toggle("overdue", due);
      chipText.textContent = has ? this._fmtReminder(note.remind_at) : "";
      bellIcon.path = has && note.repeat ? mdiRepeat : mdiBell;
      chip.title = has && note.repeat ? this._t("repeats")[note.repeat] : "";
      dueLabel.textContent = this._t("due");
      pinChip.classList.toggle("show", !!note.pinned);
      showEdited();
      renderCats();
      const vl = visOn ? this._visLabel(note) : "";
      visChipText.textContent = vl;
      visChip.classList.toggle("show", !!vl);
      visChip.title = vl ? `${this._t("visibility")}: ${vl}` : "";
      this._updateBadge();
      this._syncRow(note);
    };
    rec.refresh = refresh;

    // --- Panel zeichnen ---
    const panelBtns = { visibility: visBtn, cats: tagBtn, color: palBtn, reminder: bellBtn, delete: delBtn };
    const renderPanel = () => {
      panel.replaceChildren();
      panel.classList.toggle("open", !!panelType);
      cats.style.display = panelType === "cats" ? "none" : "";
      for (const [type, b] of Object.entries(panelBtns)) {
        if (!b) continue;
        b.classList.toggle("on", panelType === type);
        b.setAttribute("aria-expanded", String(panelType === type));
      }
      // Die Panels selbst sind gemeinsame Methoden (auch für das Board-Menü)
      if (panelType === "color") {
        panel.appendChild(this._panelColor(note, () => {
          refresh();
          renderPanel();
        }));
      } else if (panelType === "reminder") {
        panel.appendChild(this._panelReminder(note, () => {
          panelType = null;
          renderPanel();
          refresh();
        }));
      } else if (panelType === "visibility") {
        panel.appendChild(this._panelVis(note, () => {
          refresh();
          renderPanel();
        }));
      } else if (panelType === "delete") {
        panel.appendChild(this._panelDelete(note, () => {
          panelType = null;
          renderPanel();
        }));
      } else if (panelType === "cats") {
        panel.appendChild(this._panelCats(note, ({ focus }) => {
          refresh();
          this._renderCatbar();
          renderPanel();
          const inp = focus && panel.querySelector(".cat-input");
          if (inp) inp.focus();
        }));
      }
    };

    const togglePanel = (type) => {
      panelType = panelType === type ? null : type;
      renderPanel();
      const btn = panelBtns[type];
      if (panelType && btn) {
        const x = btn.offsetLeft + btn.offsetWidth / 2 - panel.offsetLeft;
        if (x > 0) panel.style.setProperty("--arrow-x", `${Math.round(x)}px`);
      }
      if (panelType === "cats") {
        const inp = panel.querySelector(".cat-input");
        if (inp) inp.focus();
      }
    };

    // --- Ereignisse ---
    editorBtn.addEventListener("click", () => this._openEditor(note));

    tagBtn.addEventListener("click", () => togglePanel("cats"));
    if (visBtn) visBtn.addEventListener("click", () => togglePanel("visibility"));
    palBtn.addEventListener("click", () => togglePanel("color"));
    if (bellBtn) bellBtn.addEventListener("click", () => togglePanel("reminder"));
    snoozeBtn.addEventListener("click", () => {
      this._snooze(note);
      refresh();
    });
    doneBtn.addEventListener("click", () => {
      this._doneReminder(note);
      refresh();
    });

    delBtn.addEventListener("click", () => {
      // Mit Papierkorb ohne Nachfrage (Rückgängig ist möglich). Ohne Papierkorb bei Notizen
      // mit Bildern erst nachfragen (sie werden mit gelöscht bzw. bleiben liegen)
      if (!this._trashDays() && this._ownImagesOf(note).length) togglePanel("delete");
      else this._deleteNotes([note]);
    });

    handle.addEventListener("pointerdown", (e) => this._startDrag(e, el, note));
    handle.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (!this._canReorder()) return;
      const back = e.key === "ArrowUp" || e.key === "ArrowLeft";
      const fwd = e.key === "ArrowDown" || e.key === "ArrowRight";
      if (!back && !fwd) return;
      e.preventDefault();
      const idx = this._visItems.indexOf(note);
      if (!this._moveNote(note, back ? idx - 1 : idx + 1)) return;
      handle.focus();
      if (el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
    });

    if (!readOnly && this._config.swipe_actions === true) this._bindSwipe(el, note);
    refresh();
    return el;
  }

  // ---------- Bilder (Screenshots) ----------
  // Markdown rendern und Bilder aus dem HA-Medienordner mit signierter Adresse laden
  _md(text, opts) {
    const el = easyMdRender(text, opts);
    this._resolveMedia(el);
    this._fillLive(el);
    if (this._config.hashtags === false) for (const b of el.querySelectorAll(".md-tag")) b.replaceWith(b.textContent);
    return el;
  }

  // Notiztext darstellen: mit note_title wird die erste Zeile zur Überschrift,
  // der Rest normal als Markdown (Zeilennummern fürs Abhaken bleiben korrekt)
  _mdNote(text, opts = {}) {
    if (this._config.note_title !== true) return this._md(text, opts);
    const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
    const i = lines.findIndex((l) => l.trim());
    if (i < 0 || !easyTitleLine(lines[i])) return this._md(text, opts);
    const frag = document.createDocumentFragment();
    const h = document.createElement("div");
    h.className = "note-title";
    h.setAttribute("role", "heading");
    h.setAttribute("aria-level", "3");
    // Markdown-Überschriftzeichen ("## ") weglassen, Fett/Links usw. bleiben erhalten
    easyMdInline(lines[i].replace(/^\s*#{1,6}\s+/, "").replace(/\s+#+\s*$/, "").trim(), h);
    this._resolveMedia(h);
    this._fillLive(h);
    if (this._config.hashtags === false) for (const b of h.querySelectorAll(".md-tag")) b.replaceWith(b.textContent);
    frag.appendChild(h);
    const rest = lines.slice(i + 1);
    if (rest.join("").trim()) {
      const off = i + 1;
      const o = { ...opts, base: off };
      if (opts.onToggle) o.onToggle = (line) => opts.onToggle(line + off);
      frag.appendChild(this._md(rest.join("\n"), o));
    } else {
      h.classList.add("solo"); // nur die Überschrift: keine Trennlinie ohne Text darunter
    }
    return frag;
  }

  _resolveMedia(root) {
    if (!root || !this._hass) return;
    for (const img of root.querySelectorAll("img[data-media-path]")) {
      const path = img.dataset.mediaPath;
      this._signMedia(path)
        .then((url) => {
          img.src = url;
          const a = img.closest("a");
          if (a) a.href = url;
        })
        .catch(() => {
          img.classList.add("md-img-missing");
          img.title = path;
        });
    }
  }

  // Signierte Adresse für /media/… (gilt 24 h, wird zwischengespeichert)
  _signMedia(path) {
    this._mediaUrls = this._mediaUrls || new Map();
    const hit = this._mediaUrls.get(path);
    if (hit && hit.until > Date.now()) return hit.p;
    const p = Promise.resolve(this._hass.callWS({ type: "auth/sign_path", path, expires: 86400 })).then((r) => {
      if (!r || !r.path) throw new Error("sign_path");
      return this._hass.hassUrl ? this._hass.hassUrl(r.path) : r.path;
    });
    this._mediaUrls.set(path, { p, until: Date.now() + 23 * 3600 * 1000 });
    p.catch(() => this._mediaUrls.delete(path));
    return p;
  }

  // Bild in den HA-Medienordner hochladen (nur Admins). Liefert den Pfad /media/…
  async _uploadImage(file, fixedName = null) {
    const hass = this._hass;
    const ext = ((file.type || "").split("/")[1] || "png").replace("jpeg", "jpg").replace(/[^a-z0-9]/gi, "") || "png";
    const d = new Date();
    const p2 = (n) => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
    const name = fixedName || `easy-notes-${stamp}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const send = async (target) => {
      const fd = new FormData();
      fd.append("media_content_id", target);
      fd.append("file", file, name);
      const url = "/api/media_source/local_source/upload";
      const res =
        typeof hass.fetchWithAuth === "function"
          ? await hass.fetchWithAuth(url, { method: "POST", body: fd })
          : await fetch(hass.hassUrl ? hass.hassUrl(url) : url, {
              method: "POST",
              body: fd,
              headers: { Authorization: `Bearer ${hass.auth && hass.auth.data && hass.auth.data.access_token}` },
            });
      if (!res.ok) {
        const err = new Error(`Upload ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return (await res.json()).media_content_id;
    };
    let id;
    try {
      // Eigener Unterordner; ältere HA-Versionen legen ihn nicht an, dann ins Hauptverzeichnis
      id = await send(`media-source://media_source/local/${EASY_IMG_FOLDER}`);
    } catch (e) {
      if (e.status === 401 || e.status === 403) throw e;
      id = await send("media-source://media_source/local");
    }
    const m = /^media-source:\/\/media_source\/(.+)$/.exec(String(id || ""));
    if (!m) throw new Error("Unerwartete Antwort");
    return `/media/${m[1].split("/").map(encodeURIComponent).join("/")}`;
  }

  // Von Easy Notes hochgeladenes Bild? (nur solche werden beim Löschen mit entfernt)
  _isOwnImage(path) {
    let p;
    try {
      p = decodeURIComponent(path);
    } catch (_) {
      return false;
    }
    return (
      p.startsWith(`/media/local/${EASY_IMG_FOLDER}/`) ||
      p.startsWith("/media/local/easy_notes/") ||
      /^\/media\/local\/easy-notes-[^/]+$/.test(p)
    );
  }

  // Eigene Bilder einer Notiz (oder mehrerer), die sonst nirgends mehr verwendet werden –
  // weder in anderen Notizen noch im Papierkorb noch in eigenen Vorlagen
  _ownImagesOf(notes) {
    const list = Array.isArray(notes) ? notes : [notes];
    const ids = new Set(list.map((n) => String(n.id)));
    const others = new Set();
    for (const n of [...this._notes, ...this._trash]) {
      if (!ids.has(String(n.id))) for (const im of easyMediaImages(n.text)) others.add(im);
    }
    for (const t of this._templates || []) for (const im of easyMediaImages(t.text)) others.add(im);
    return [...new Set(list.flatMap((n) => easyMediaImages(n.text)))].filter((p) => this._isOwnImage(p) && !others.has(p));
  }

  _isAdmin() {
    return !(this._hass && this._hass.user && this._hass.user.is_admin === false);
  }

  // Bilder aus dem HA-Medienordner löschen (nur Admins). Fehlt eine Datei schon, ist das in Ordnung
  async _removeImages(paths) {
    if (!paths.length) return;
    if (!this._isAdmin()) {
      this._setError(this._t("imgsKept").replace("{x}", paths.length));
      return;
    }
    let failed = 0;
    for (const path of paths) {
      try {
        const id = `media-source://media_source/${decodeURIComponent(path.slice("/media/".length))}`;
        await this._hass.callWS({ type: "media_source/local_source/remove", media_content_id: id });
        if (this._mediaUrls) this._mediaUrls.delete(path);
      } catch (e) {
        if (e && e.code === "not_found") continue;
        console.warn("Easy Notes: Bild konnte nicht gelöscht werden", path, e);
        failed++;
      }
    }
    if (failed) this._setError(this._t("imgsDeleteFail").replace("{x}", failed));
  }

  // Rückfrage vor dem Löschen (mit Hinweis auf die Bilder). cancel() schließt sie
  _panelDelete(note, cancel) {
    const box = document.createElement("div");
    box.className = "del-confirm";
    const q = document.createElement("div");
    q.className = "del-q";
    q.textContent = this._t("menuDeleteQ");
    box.appendChild(q);
    const imgs = this._ownImagesOf(note);
    if (imgs.length) {
      const hint = document.createElement("div");
      hint.className = "del-hint";
      hint.textContent = this._t(this._isAdmin() ? "delImgs" : "delImgsKeep").replace("{x}", imgs.length);
      box.appendChild(hint);
    }
    const row = document.createElement("div");
    row.className = "del-row";
    const no = this._btn({ label: this._t("cancel"), size: "s" });
    no.addEventListener("click", cancel);
    const yes = this._btn({ label: this._t("menuDeleteYes"), appearance: "filled", variant: "danger", size: "s" });
    yes.addEventListener("click", () => this._deleteNotes([note]));
    row.append(no, yes);
    box.appendChild(row);
    return box;
  }

  // Bilder hochladen und als Markdown einfügen
  async _insertImages(files, insert) {
    const list = [...(files || [])].filter((f) => f && /^image\//.test(f.type || ""));
    if (!list.length) return;
    if (this._readOnly() || (this._hass && this._hass.user && this._hass.user.is_admin === false)) {
      this._imgStatus(this._t("imgNoAdmin"), true);
      return;
    }
    for (const f of list) {
      if (f.size > EASY_MAX_IMAGE_BYTES) {
        this._imgStatus(this._t("imgTooBig"), true);
        continue;
      }
      this._imgStatus(this._t("imgUploading"));
      try {
        const path = await this._uploadImage(f);
        insert(`![${this._t("imgAlt")}](${path})`);
        this._imgStatus(this._t("imgUploaded"));
      } catch (e) {
        console.warn("Easy Notes: Bild-Upload fehlgeschlagen", e);
        this._imgStatus(this._t(e && (e.status === 401 || e.status === 403) ? "imgNoAdmin" : "imgError"), true);
      }
    }
  }

  // Rückmeldung zum Upload: im offenen Editor in dessen Fußzeile, sonst in der Card
  _imgStatus(msg, error = false) {
    const ed = this._ed;
    if (ed && ed.note) {
      const hint = ed.dlg.querySelector(".ed-hint");
      hint.textContent = msg;
      hint.classList.toggle("err", error);
      clearTimeout(ed.hintTimer);
      ed.hintTimer = setTimeout(() => {
        hint.textContent = this._t("saveHint");
        hint.classList.remove("err");
      }, error ? 9000 : 4000);
      return;
    }
    if (error) {
      this._setMessage(null);
      this._setError(msg);
    } else {
      this._setMessage(msg);
    }
  }

  // Einfügen (Strg+V): nur reagieren, wenn ein Bild in der Zwischenablage ist
  _pasteImages(e, insert) {
    const items = [...((e.clipboardData && e.clipboardData.items) || [])];
    const files = items
      .filter((i) => i.kind === "file" && /^image\//.test(i.type))
      .map((i) => i.getAsFile())
      .filter(Boolean);
    if (!files.length) return;
    e.preventDefault();
    this._insertImages(files, insert);
  }

  // Editor: Bilddatei auswählen (z. B. Screenshot aus der Galerie am Handy)
  _edPickImage() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.multiple = true;
    input.style.display = "none";
    input.addEventListener("change", () => {
      this._insertImages(input.files, (md) => this._edInsertBlock(md));
      input.remove();
    });
    this.shadowRoot.appendChild(input);
    input.click();
  }

  // Editor: Text als eigene Zeile an der Cursor-Position einfügen
  _edInsertBlock(md) {
    const ed = this._ed;
    if (!ed || !ed.note) return;
    const ta = ed.ta;
    const v = ta.value;
    const s0 = ta.selectionStart;
    const e0 = ta.selectionEnd;
    const pre = s0 > 0 && v[s0 - 1] !== "\n" ? "\n" : "";
    const post = e0 < v.length && v[e0] !== "\n" ? "\n" : "";
    const text = `${pre}${md}${post}`;
    const pos = s0 + text.length;
    this._edReplace(s0, e0, text, pos, pos);
  }

  // ---------- Werkzeuge einer Notiz (Notiz-Kachel und Board-Menü) ----------
  _setReminder(note, d, { repeat } = {}) {
    this._dismissSidebar(note);
    note.remind_at = d.toISOString();
    delete note.notified;
    delete note.remind_base;
    if (repeat !== undefined) {
      if (repeat) note.repeat = repeat;
      else delete note.repeat;
    }
    // Monatsende merken: 31. bleibt der 31., auch wenn ein kurzer Monat dazwischenliegt
    if (note.repeat && d.getDate() > 28) note.repeat_day = d.getDate();
    else delete note.repeat_day;
    this._notifyFailed.delete(String(note.id));
    this._scheduleSave();
    this._calSync(note);
    this._tick();
  }

  _clearReminder(note, { keepEvent = false } = {}) {
    this._dismissSidebar(note);
    for (const k of ["remind_at", "notified", "repeat", "repeat_day", "remind_base"]) delete note[k];
    this._notifyFailed.delete(String(note.id));
    this._scheduleSave();
    if (keepEvent) delete note.cal;
    else this._calSync(note);
  }

  // Später erinnern: bei einer Wiederholung zählt weiter der ursprüngliche Termin
  _snooze(note) {
    this._dismissSidebar(note);
    if (note.repeat && !note.remind_base) note.remind_base = note.remind_at;
    note.remind_at = new Date(Date.now() + this._config.snooze_minutes * 60000).toISOString();
    delete note.notified;
    this._notifyFailed.delete(String(note.id));
    this._scheduleSave();
    this._tick();
  }

  // Erledigt: wiederkehrende Erinnerung springt auf den nächsten Termin, sonst ist sie weg
  _doneReminder(note) {
    const next = note.repeat && easyNextRemind(note.remind_base || note.remind_at, note.repeat, note.repeat_day);
    if (!next) {
      this._clearReminder(note, { keepEvent: true });
      return;
    }
    this._dismissSidebar(note);
    note.remind_at = next.toISOString();
    delete note.remind_base;
    delete note.notified;
    this._notifyFailed.delete(String(note.id));
    this._scheduleSave();
    this._tick();
    this._toast(this._t("nextRemind").replace("{d}", this._fmtReminder(note.remind_at)));
  }

  // Kategorien hinzufügen (kommagetrennt). true = geändert
  _addNoteCats(note, raw) {
    const parts = String(raw || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => this._canonicalCat(x)); // vorhandene Schreibweise, keine Doppelten
    if (!parts.length) return false;
    const next = easyCleanCats([...(note.categories || []), ...parts]);
    if (next.length === (note.categories || []).length) return false;
    this._rememberCats(next); // vor dem Zuweisen: neue Kategorien stehen danach überall zur Auswahl
    note.categories = next;
    this._scheduleSave();
    return true;
  }

  // Farbe wählen. done() nach jeder Änderung
  _panelColor(note, done) {
    const wrap = document.createElement("div");
    wrap.className = "swatches";
    const names = this._t("colors");
    for (const key of EASY_COLOR_KEYS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "swatch" + (note.color === key ? " sel" : "");
      b.style.background = this._colorValue(key);
      b.title = names[key];
      b.setAttribute("aria-label", names[key]);
      b.addEventListener("click", () => {
        note.color = key;
        this._scheduleSave();
        done();
      });
      wrap.appendChild(b);
    }
    // Eigene Farbe über das Farbfeld des Browsers (keine Code-Eingabe nötig)
    const own = EASY_HEX_RE.test(String(note.color));
    const label = document.createElement("label");
    label.className = "swatch swatch-custom" + (own ? " sel" : "");
    label.title = this._t("colorCustom");
    if (own) label.style.background = note.color;
    const input = document.createElement("input");
    input.type = "color";
    input.value = own ? note.color : "#2196f3";
    input.setAttribute("aria-label", this._t("colorCustom"));
    input.addEventListener("change", () => {
      note.color = input.value;
      this._scheduleSave();
      done();
    });
    label.appendChild(input);
    wrap.appendChild(label);
    return wrap;
  }

  // Erinnerung setzen/entfernen. done() danach (Panel schließen)
  _panelReminder(note, done) {
    const frag = document.createDocumentFragment();
    const input = document.createElement("input");
    input.type = "datetime-local";
    input.className = "dt";
    input.min = easyToLocalInput(new Date());
    input.setAttribute("aria-label", this._t("remind"));
    if (note.remind_at) input.value = easyToLocalInput(new Date(note.remind_at));
    // Wiederholung: gilt für den gewählten Termin (oder sofort, wenn schon einer gesetzt ist)
    const rep = document.createElement("select");
    rep.className = "cat-select";
    rep.setAttribute("aria-label", this._t("repeat"));
    rep.title = this._t("repeat");
    for (const [k, label] of Object.entries(this._t("repeats"))) rep.appendChild(new Option(label, k === "none" ? "" : k));
    rep.value = note.repeat || "";
    rep.addEventListener("keydown", (e) => e.stopPropagation());
    rep.addEventListener("change", () => {
      if (!note.remind_at) return;
      this._setReminder(note, new Date(note.remind_base || note.remind_at), { repeat: rep.value });
      done();
    });
    input.addEventListener("change", () => {
      const d = new Date(input.value);
      if (input.value && !isNaN(d.getTime())) {
        this._setReminder(note, d, { repeat: rep.value });
        done();
      }
    });
    input.addEventListener("keydown", (e) => e.stopPropagation());
    frag.append(input, rep);

    const chips = document.createElement("div");
    chips.className = "chips";
    const presets = [
      ["in15", () => new Date(Date.now() + 15 * 60000)],
      ["in1h", () => new Date(Date.now() + 60 * 60000)],
      [
        "tomorrow",
        () => {
          const d = new Date();
          d.setDate(d.getDate() + 1);
          d.setHours(9, 0, 0, 0);
          return d;
        },
      ],
    ];
    for (const [key, make] of presets) {
      const b = this._btn({ label: this._t(key), appearance: "outlined", size: "xs" });
      b.addEventListener("click", () => {
        this._setReminder(note, make(), { repeat: rep.value });
        done();
      });
      chips.appendChild(b);
    }
    if (note.remind_at) {
      const rm = this._btn({ label: this._t("remindRemove"), variant: "danger", size: "xs" });
      rm.addEventListener("click", () => {
        this._clearReminder(note);
        done();
      });
      chips.appendChild(rm);
    }
    frag.appendChild(chips);
    const cal = this._calEntity();
    if (cal) {
      const hint = document.createElement("div");
      hint.className = "vis-hint";
      const st = this._hass && this._hass.states && this._hass.states[cal];
      hint.textContent = this._t("calHint").replace("{c}", (st && st.attributes && st.attributes.friendly_name) || cal);
      frag.appendChild(hint);
    }
    return frag;
  }

  // Sichtbarkeit pro Notiz. done() nach jeder Änderung
  _panelVis(note, done) {
    const box = document.createElement("div");
    box.className = "vis-list";
    const users = this._users;
    if (!users) {
      box.textContent = this._t("visLoading");
      return box;
    }
    const restricted = Array.isArray(note.visible_to);
    const row = (label, checked, onChange, cls = "") => {
      const l = document.createElement("label");
      l.className = `vis-row ${cls}`.trim();
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = checked;
      cb.addEventListener("change", () => onChange(cb.checked));
      const span = document.createElement("span");
      span.textContent = label;
      l.append(cb, span);
      box.appendChild(l);
    };
    const apply = (list) => {
      if (list === null) delete note.visible_to;
      else note.visible_to = list;
      this._scheduleSave();
      done();
    };
    row(this._t("visAll"), !restricted, (on) => apply(on ? null : []), "vis-all");
    for (const u of users) {
      const sel = restricted && note.visible_to.includes(u.id);
      row(u.name, sel, (on) => {
        const cur = Array.isArray(note.visible_to) ? note.visible_to : [];
        apply(on ? [...cur, u.id] : cur.filter((x) => x !== u.id));
      });
    }
    const hint = document.createElement("div");
    hint.className = "vis-hint";
    hint.textContent = this._usersError
      ? this._t("visUsersError")
      : !users.length
        ? `${this._t("visNoUsers")} ${this._t("visAdminsHint")}`
        : restricted && !note.visible_to.length
          ? `${this._t("visOnlyAdmins")}. ${this._t("visAdminsHint")}`
          : this._t("visAdminsHint");
    box.appendChild(hint);
    return box;
  }

  // Kategorien: zugewiesene (entfernbar), Eingabe mit Autovervollständigung, Auswahl, Vorschläge.
  // done({ focus }) nach jeder Änderung; focus = Eingabefeld danach wieder fokussieren
  _panelCats(note, done) {
    const frag = document.createDocumentFragment();
    if ((note.categories || []).length) {
      const current = document.createElement("div");
      current.className = "chips";
      for (const c of note.categories) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cat-chip removable";
        const label = this._t("catRemove").replace("{c}", c);
        b.title = label;
        b.setAttribute("aria-label", label);
        const sp = document.createElement("span");
        sp.textContent = `# ${c}`;
        const x = this._icon(mdiClose);
        x.classList.add("x");
        b.append(sp, x);
        b.addEventListener("click", () => {
          note.categories = note.categories.filter((v) => v !== c);
          this._scheduleSave();
          done({ focus: true });
        });
        current.appendChild(b);
      }
      frag.appendChild(current);
    }

    const have = new Set((note.categories || []).map((c) => c.toLowerCase()));
    const known = this._knownCategories().filter((c) => !have.has(c.toLowerCase()));
    const row = document.createElement("div");
    row.className = "cat-row";
    const input = document.createElement("input");
    input.type = "text";
    input.className = "cat-input";
    input.placeholder = this._t("catAdd");
    input.setAttribute("aria-label", this._t("catAdd"));
    input.maxLength = 120;
    const addBtn = this._btn({ label: this._t("catAddBtn"), appearance: "outlined", size: "s" });
    const commit = () => {
      if (this._addNoteCats(note, input.value)) done({ focus: true });
      else input.value = "";
    };
    this._catAutocomplete(input, () => known);
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      }
    });
    addBtn.addEventListener("click", commit);
    row.append(input, addBtn);
    if (known.length) {
      const select = this._catSelect(known, (v) => {
        this._addNoteCats(note, v);
        done({ focus: true });
      });
      select.addEventListener("keydown", (e) => e.stopPropagation());
      row.appendChild(select);
    }
    frag.appendChild(row);

    const sugg = known.slice(0, 10);
    if (sugg.length) {
      const wrap = document.createElement("div");
      wrap.className = "chips";
      for (const c of sugg) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cat-chip suggest";
        b.textContent = `+ ${c}`;
        b.addEventListener("click", () => {
          this._addNoteCats(note, c);
          done({ focus: false });
        });
        wrap.appendChild(b);
      }
      frag.appendChild(wrap);
    }
    return frag;
  }

  // Notizen löschen: in den Papierkorb (mit Rückgängig) oder – ohne Papierkorb – endgültig,
  // dann samt ihren eigenen Bildern im Medienordner
  async _deleteNotes(list) {
    const notes = list.map((n) => this._byId(n.id)).filter(Boolean);
    if (!notes.length || this._readOnly()) return;
    if (this._boardMenu && notes.includes(this._boardMenu.note)) this._closeBoardMenu({ focus: false, render: false });
    const days = this._trashDays();
    const imgs = days ? [] : this._ownImagesOf(notes);
    const now = new Date().toISOString();
    const items = easyClone(notes).map((n, i) => ({ ...n, deleted: now, pos: this._notes.indexOf(notes[i]) }));
    for (const n of notes) {
      this._dismissSidebar(n);
      if (n.cal) this._calRemove(n.cal, n.id);
      if (this._sel) this._sel.delete(String(n.id));
    }
    for (const n of items) delete n.cal;
    this._notes = this._notes.filter((n) => !notes.includes(n));
    if (this._sel && !this._sel.size) this._sel = null;
    this._render();
    if (!days) {
      this._scheduleSave();
      this._dropHistory(items.map((n) => n.id));
      if (imgs.length) this._removeImages(imgs);
      return;
    }
    // Erst in den Papierkorb schreiben, dann aus den Notizen entfernen: geht dabei etwas
    // schief, ist die Notiz höchstens doppelt vorhanden, aber nie weg
    const ids = new Set(items.map((n) => String(n.id)));
    this._saving++;
    let ok = false;
    try {
      const v = await this._extraUpdate("trash", (cur) => ({
        items: [...items, ...(cur.items || []).filter((x) => !ids.has(String(x.id)))],
      }));
      this._trash = v.items;
      ok = true;
    } catch (e) {
      console.error("Easy Notes: Papierkorb nicht erreichbar", e);
    } finally {
      this._saving = Math.max(0, this._saving - 1);
    }
    if (!ok) {
      this._putBack(items);
      this._setError(this._t("trashError"));
      return;
    }
    this._scheduleSave();
    this._toast(this._t("trashed").replace("{n}", this._count(items.length, "nNotes")), () => this._restore([...ids]));
  }

  // Notizen an ihren alten Platz zurücklegen (schon vorhandene bleiben unberührt)
  _putBack(items) {
    let n = 0;
    for (const it of [...items].sort((a, b) => (a.pos || 0) - (b.pos || 0))) {
      if (this._byId(it.id)) continue;
      this._notes.splice(Math.min(it.pos ?? 0, this._notes.length), 0, this._normalize(it));
      n++;
    }
    this._render();
    return n;
  }

  // Aus dem Papierkorb zurückholen
  async _restore(ids) {
    const want = new Set(ids.map(String));
    try {
      await this._extraChain;
      const cur = await this._extraGet("trash");
      const items = (cur.items || []).filter((x) => want.has(String(x.id)));
      if (!items.length) return;
      this._putBack(items);
      for (const it of items) {
        const n = this._byId(it.id);
        if (n && n.remind_at) this._calSync(n);
      }
      this._dirty = true;
      await this._flush();
      if (this._dirty) return; // Speichern fehlgeschlagen: im Papierkorb lassen
      const v = await this._extraUpdate("trash", (c) => ({ items: (c.items || []).filter((x) => !want.has(String(x.id))) }));
      this._trash = v.items;
      this._toast(this._t("restored").replace("{n}", this._count(items.length, "nNotes")));
    } catch (e) {
      console.error("Easy Notes: Wiederherstellen fehlgeschlagen", e);
      this._setError(this._t("saveError"));
    }
  }

  // ---------- Verschieben (Maus und Touch) ----------
  _startDrag(e, el, note) {
    if (!this._canReorder()) return;
    if (e.button !== undefined && e.button > 0) return;
    e.preventDefault();
    const list = this._elList;
    const handle = e.currentTarget;
    this._dragging = true;
    try {
      handle.setPointerCapture(e.pointerId);
    } catch (_) {
      /* nicht überall verfügbar */
    }
    const r0 = el.getBoundingClientRect();
    const grab = { x: e.clientX - r0.left, y: e.clientY - r0.top };
    el.classList.add("dragging");

    // Setzt die Karte unter den Zeiger und liefert ihren Platz im Layout
    const place = (ev) => {
      el.style.transform = "none";
      const base = el.getBoundingClientRect();
      const dx = ev.clientX - grab.x - base.left;
      const dy = ev.clientY - grab.y - base.top;
      el.style.transform = `translate(${dx}px, ${dy}px) scale(1.02)`;
      return base;
    };

    const onMove = (ev) => {
      const base = place(ev);
      const px = ev.clientX;
      const py = ev.clientY;
      const inside = (r) => px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
      if (!inside(base)) {
        const target = (this._visibleEls || []).find((c) => c !== el && inside(c.getBoundingClientRect()));
        const tNote = target && this._byId(target.dataset.id);
        if (tNote && this._moveNote(note, this._visItems.indexOf(tNote))) place(ev);
      }
      if (list.scrollHeight > list.clientHeight) {
        const lr = list.getBoundingClientRect();
        if (py < lr.top + 40) list.scrollTop -= 12;
        else if (py > lr.bottom - 40) list.scrollTop += 12;
      }
    };

    const end = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      try {
        handle.releasePointerCapture(e.pointerId);
      } catch (_) {
        /* ignore */
      }
      el.classList.remove("dragging");
      el.style.transform = "";
      this._dragging = false;
      this._tick();
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  // ---------- Aktionen ----------
  // category: aus einer Board-Zeile (null = ohne Kategorie, undefined = wie bisher)
  // template: { text, color, categories }, fresh: leer gebliebene Notiz wieder entfernen
  _addNote({ category, template, fresh = false } = {}) {
    if (!this._loaded || this._readOnly() || this._archive) return; // nicht über ungeladene Daten schreiben
    const key =
      this._config.note_color === "random"
        ? EASY_COLOR_KEYS[Math.floor(Math.random() * EASY_COLOR_KEYS.length)]
        : this._config.note_color;
    const board = this._view === "board";
    // Bei aktivem Kategorie-Filter landet die neue Notiz direkt in dieser Kategorie
    const categories =
      category !== undefined
        ? easyCleanCats(category === null ? [] : [category])
        : !board && this._catFilter
          ? easyCleanCats([this._catFilter])
          : [];
    const newId = easyUid();
    this._listSel = String(newId);
    const note = {
      id: newId,
      text: template ? this._tplText(template.text) : "",
      color: (template && template.color) || key,
      categories: template ? easyCleanCats([...(template.categories || []), ...categories]) : categories,
      created: new Date().toISOString(),
    };
    this._touch(note);
    if (template) this._rememberCats(note.categories);
    this._notes.unshift(note);
    this._query = "";
    this._elSearch.value = "";
    this._filters = this._noFilters();
    this._sel = null;
    this._openCompact.add(String(newId));
    if (template) {
      this._scheduleSave();
      if (board) {
        this._render();
        this._focusBoardCard(note);
      } else {
        this._setView("notes");
        this._flash(newId);
      }
      return;
    }
    if (board) {
      // Im Board direkt im Editor-Popup schreiben
      this._render();
      this._scheduleSave();
      this._openEditor(note, { fresh: true });
      return;
    }
    if (this._view !== "notes") this._setView("notes");
    else this._render();
    this._scheduleSave();
    const rec = this._noteEls.get(String(newId));
    if (rec && rec.edit) {
      rec.fresh = fresh;
      rec.edit();
    } else if (!rec) {
      // Durch Sortierung und Begrenzung nicht sichtbar: im Editor schreiben
      this._openEditor(note, { fresh: true });
    }
  }

  // ---------- Editor-Popup ----------
  _ensureEditor() {
    if (this._ed) return this._ed;
    const t = (k) => this._t(k);
    const fmt = this._t("fmt");
    const dlg = document.createElement("dialog");
    dlg.className = "editor";
    dlg.setAttribute("aria-labelledby", "ed-title");
    // Nur feste Struktur, Texte kommen per textContent dazu
    dlg.innerHTML = `
      <div class="ed" data-mode="write">
        <div class="ed-head">
          <h3 class="ed-title" id="ed-title"></h3>
          <div class="ed-tabs" role="tablist">
            <button type="button" class="ed-tab" role="tab" data-mode="write"></button>
            <button type="button" class="ed-tab" role="tab" data-mode="preview"></button>
          </div>
          <span class="ed-close-slot"></span>
        </div>
        <div class="ed-tools" role="toolbar"></div>
        <div class="ed-insert" hidden></div>
        <div class="ed-panes">
          <textarea class="ed-ta" spellcheck="true"></textarea>
          <div class="ed-preview md"></div>
        </div>
        <div class="ed-cats"></div>
        <div class="ed-confirm" hidden><span class="ed-confirm-text"></span></div>
        <div class="ed-foot"><span class="ed-hint"></span></div>
      </div>`;
    const $ = (sel) => dlg.querySelector(sel);
    const ed = {
      dlg,
      root: $(".ed"),
      ta: $(".ed-ta"),
      preview: $(".ed-preview"),
      confirm: $(".ed-confirm"),
      catsBox: $(".ed-cats"),
      cats: [],
      origCats: [],
      note: null,
      orig: "",
      raf: null,
    };
    this._ed = ed;

    $(".ed-title").textContent = t("editorTitle");
    $(".ed-hint").textContent = t("saveHint");
    ed.ta.setAttribute("aria-label", t("editorTitle"));
    ed.ta.placeholder = t("placeholder");
    $(".ed-tools").setAttribute("aria-label", t("toolbar"));

    const close = this._btn({ icon: mdiClose, title: t("close"), size: "m" });
    close.addEventListener("click", () => this._requestCloseEditor());
    $(".ed-close-slot").replaceWith(close);

    for (const tab of dlg.querySelectorAll(".ed-tab")) {
      tab.textContent = t(tab.dataset.mode === "write" ? "write" : "preview");
      tab.addEventListener("click", () => this._edMode(tab.dataset.mode));
    }

    // Formatierungsleiste
    const icons = {
      h1: mdiFormatHeader1,
      h2: mdiFormatHeader2,
      h3: mdiFormatHeader3,
      text: mdiFormatText,
      bold: mdiFormatBold,
      italic: mdiFormatItalic,
      strike: mdiFormatStrikethroughVariant,
      code: mdiCodeTags,
      ul: mdiFormatListBulleted,
      ol: mdiFormatListNumbered,
      task: mdiFormatListChecks,
      quote: mdiFormatQuoteClose,
      codeblock: mdiCodeBraces,
      link: mdiLinkVariant,
      hr: mdiMinus,
      image: mdiImageOutline,
    };
    const groups = [
      ["h1", "h2", "h3", "text"],
      ["bold", "italic", "strike", "code"],
      ["ul", "ol", "task", "quote"],
      ["codeblock", "link", "hr", "image"],
    ];
    const tools = $(".ed-tools");
    groups.forEach((g, gi) => {
      if (gi) {
        const sep = document.createElement("span");
        sep.className = "ed-sep";
        tools.appendChild(sep);
      }
      for (const k of g) {
        const b = this._btn({ icon: icons[k], title: fmt[k], size: "s" });
        b.dataset.fmt = k;
        // Auswahl im Textfeld behalten
        b.addEventListener("mousedown", (e) => e.preventDefault());
        b.addEventListener("click", () => this._edFormat(k));
        tools.appendChild(b);
      }
    });

    // Home Assistant: Live-Wert oder Aktions-Knopf einfügen
    ed.insert = $(".ed-insert");
    const haSep = document.createElement("span");
    haSep.className = "ed-sep";
    tools.appendChild(haSep);
    for (const [kind, icon, key] of [["live", mdiPulse, "insLive"], ["action", mdiGestureTapButton, "insAction"]]) {
      const b = this._btn({ icon, title: t(key), size: "s" });
      b.dataset.insert = kind;
      b.addEventListener("click", () => this._edInsertPanel(kind));
      tools.appendChild(b);
    }

    // Fußzeile
    const foot = $(".ed-foot");
    const cancel = this._btn({ label: t("cancel"), size: "m" });
    cancel.addEventListener("click", () => this._requestCloseEditor());
    const save = this._btn({ label: t("save"), appearance: "filled", variant: "brand", size: "m" });
    save.classList.add("ed-save");
    save.addEventListener("click", () => this._saveEditor());
    foot.append(cancel, save);

    // Rückfrage bei ungespeicherten Änderungen
    $(".ed-confirm-text").textContent = t("discardQ");
    const keep = this._btn({ label: t("keepEditing"), size: "s" });
    keep.addEventListener("click", () => {
      ed.confirm.hidden = true;
      ed.ta.focus();
    });
    const discard = this._btn({ label: t("discard"), appearance: "filled", variant: "danger", size: "s" });
    discard.addEventListener("click", () => this._closeEditor());
    ed.confirm.append(keep, discard);

    ed.ta.addEventListener("input", () => this._edPreviewSoon());
    // Screenshot aus der Zwischenablage oder Bilddatei hineinziehen
    ed.ta.addEventListener("paste", (e) => this._pasteImages(e, (md) => this._edInsertBlock(md)));
    ed.ta.addEventListener("dragover", (e) => {
      if (e.dataTransfer && [...(e.dataTransfer.items || [])].some((i) => i.kind === "file")) e.preventDefault();
    });
    ed.ta.addEventListener("drop", (e) => {
      const files = [...((e.dataTransfer && e.dataTransfer.files) || [])].filter((f) => /^image\//.test(f.type));
      if (!files.length) return;
      e.preventDefault();
      this._insertImages(files, (md) => this._edInsertBlock(md));
    });
    dlg.addEventListener("keydown", (e) => {
      e.stopPropagation(); // keine HA-Tastenkürzel auslösen
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (e.key === "Escape") {
        e.preventDefault();
        this._requestCloseEditor();
      } else if (mod && (k === "s" || e.key === "Enter")) {
        e.preventDefault();
        this._saveEditor();
      } else if (mod && k === "b" && e.target === ed.ta) {
        e.preventDefault();
        this._edFormat("bold");
      } else if (mod && k === "i" && e.target === ed.ta) {
        e.preventDefault();
        this._edFormat("italic");
      } else if (mod && k === "k" && e.target === ed.ta) {
        e.preventDefault();
        this._edFormat("link");
      } else if (e.key === "Enter" && !mod && !e.shiftKey && !e.altKey && e.target === ed.ta) {
        this._edEnter(e);
      }
    });
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      this._requestCloseEditor();
    });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) this._requestCloseEditor(); // Klick auf den Hintergrund
    });

    this.shadowRoot.appendChild(dlg);
    return ed;
  }

  // fresh: gerade im Board angelegt, bleibt sie leer, wird sie beim Schließen wieder entfernt
  _openEditor(note, { fresh = false } = {}) {
    const ed = this._ensureEditor();
    ed.note = note;
    ed.fresh = fresh;
    ed.orig = note.text;
    ed.ta.value = note.text;
    ed.cats = [...(note.categories || [])];
    ed.origCats = [...ed.cats];
    this._edRenderCats();
    this._edInsertPanel(null);
    ed.confirm.hidden = true;
    ed.dlg.style.setProperty("--c", this._colorValue(note.color));
    this._edMode("write");
    this._edRenderPreview();
    if (typeof ed.dlg.showModal === "function") {
      if (!ed.dlg.open) ed.dlg.showModal();
    } else {
      ed.dlg.setAttribute("open", "");
    }
    ed.ta.scrollTop = 0;
    ed.ta.focus();
    try {
      ed.ta.setSelectionRange(ed.ta.value.length, ed.ta.value.length);
    } catch (_) {
      /* ignore */
    }
  }

  _edMode(mode) {
    const ed = this._ed;
    ed.root.dataset.mode = mode;
    for (const tab of ed.dlg.querySelectorAll(".ed-tab")) {
      tab.setAttribute("aria-selected", String(tab.dataset.mode === mode));
    }
    if (mode === "preview") this._edRenderPreview();
    else ed.ta.focus();
  }

  _edPreviewSoon() {
    const ed = this._ed;
    if (ed.raf) return;
    const run = () => {
      ed.raf = null;
      this._edRenderPreview();
    };
    ed.raf = typeof requestAnimationFrame === "function" ? requestAnimationFrame(run) : setTimeout(run, 16);
  }

  _edRenderPreview() {
    const ed = this._ed;
    ed.preview.replaceChildren();
    if (ed.ta.value.trim()) {
      ed.preview.classList.remove("md-placeholder");
      ed.preview.appendChild(this._mdNote(ed.ta.value));
    } else {
      ed.preview.classList.add("md-placeholder");
      ed.preview.textContent = this._t("previewEmpty");
    }
  }

  // Kategorien im Editor: Entwurf, gilt erst mit "Speichern"
  _edRenderCats() {
    const ed = this._ed;
    const box = ed.catsBox;
    const typed = box.querySelector(".cat-input");
    const hadFocus = typed && this.shadowRoot.activeElement === typed;
    box.replaceChildren();
    const label = document.createElement("span");
    label.className = "ed-cats-label";
    label.append(this._icon(mdiTagOutline), document.createTextNode(this._t("edCats")));
    box.appendChild(label);
    for (const c of ed.cats) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cat-chip removable";
      const t = this._t("catRemove").replace("{c}", c);
      b.title = t;
      b.setAttribute("aria-label", t);
      const sp = document.createElement("span");
      sp.textContent = `# ${c}`;
      const x = this._icon(mdiClose);
      x.classList.add("x");
      b.append(sp, x);
      b.addEventListener("click", () => {
        ed.cats = ed.cats.filter((v) => v !== c);
        this._edRenderCats();
      });
      box.appendChild(b);
    }
    const have = new Set(ed.cats.map((c) => c.toLowerCase()));
    const known = this._knownCategories().filter((c) => !have.has(c.toLowerCase()));
    if (ed.cats.length < 12) {
      const input = document.createElement("input");
      input.type = "text";
      input.className = "cat-input";
      input.placeholder = this._t("catAdd");
      input.setAttribute("aria-label", this._t("catAdd"));
      input.maxLength = 120;
      this._catAutocomplete(input, () => known);
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          this._edAddCats(input.value, true);
        } else if (e.key === "Backspace" && !input.value && ed.cats.length) {
          // Leeres Feld + Rücktaste entfernt die letzte Kategorie
          ed.cats = ed.cats.slice(0, -1);
          this._edRenderCats();
          const inp = box.querySelector(".cat-input");
          if (inp) inp.focus();
        }
      });
      box.appendChild(input);
      if (known.length) {
        box.appendChild(this._catSelect(known, (v) => this._edAddCats(v, true)));
      }
      if (hadFocus) input.focus();
    }
  }

  _edAddCats(raw, focus = false) {
    const ed = this._ed;
    const parts = String(raw || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => this._canonicalCat(x));
    if (!parts.length) return false;
    const next = easyCleanCats([...ed.cats, ...parts]);
    const changed = next.length !== ed.cats.length;
    ed.cats = next;
    this._edRenderCats();
    if (focus) {
      const inp = ed.catsBox.querySelector(".cat-input");
      if (inp) inp.focus();
    }
    return changed;
  }

  _edDirty() {
    const ed = this._ed;
    const typed = ed.catsBox.querySelector(".cat-input");
    return (
      ed.ta.value !== ed.orig ||
      JSON.stringify(ed.cats) !== JSON.stringify(ed.origCats) ||
      !!(typed && typed.value.trim())
    );
  }

  _requestCloseEditor() {
    const ed = this._ed;
    if (!ed || !ed.note) return;
    if (this._edDirty()) {
      ed.confirm.hidden = false;
      const keep = ed.confirm.querySelector("ha-button");
      if (keep && keep.focus) keep.focus();
      return;
    }
    this._closeEditor();
  }

  _closeEditor() {
    const ed = this._ed;
    if (!ed) return;
    const note = ed.note;
    const fresh = ed.fresh;
    ed.note = null;
    ed.fresh = false;
    ed.confirm.hidden = true;
    if (typeof ed.dlg.close === "function" && ed.dlg.open) ed.dlg.close();
    else ed.dlg.removeAttribute("open");
    if (fresh && note && !note.text.trim() && this._notes.includes(note)) {
      this._notes = this._notes.filter((n) => n !== note);
      this._scheduleSave();
      this._render();
      return;
    }
    // Fokus zurück zum Editor-Button der Notiz bzw. zur Karte im Board
    const rec = note && this._noteEls.get(String(note.id));
    const btn = rec && rec.el.querySelector(".editor-btn");
    if (btn && btn.focus) btn.focus();
    else this._focusBoardCard(note);
  }

  _focusBoardCard(note) {
    const cards = note && this._boardEls && this._boardEls.get(String(note.id));
    if (cards && cards[0] && cards[0].el.isConnected) cards[0].el.focus({ preventScroll: true });
  }

  _saveEditor() {
    const ed = this._ed;
    if (!ed || !ed.note) return;
    const text = ed.ta.value;
    // Noch nicht übernommene Eingabe im Kategorie-Feld mitnehmen
    const typed = ed.catsBox.querySelector(".cat-input");
    if (typed && typed.value.trim()) this._edAddCats(typed.value);
    const cats = easyCleanCats(ed.cats);
    let note = this._notes.find((n) => String(n.id) === String(ed.note.id));
    if (!note) {
      // Notiz wurde inzwischen gelöscht: Inhalt nicht verlieren
      note = ed.note;
      this._notes.unshift(note);
    }
    if (note.text !== text) {
      note.text = text;
      this._touch(note);
      this._calTouch(note);
    }
    const catsChanged = JSON.stringify(cats) !== JSON.stringify(note.categories || []);
    if (catsChanged) {
      this._rememberCats(cats); // vor dem Zuweisen, sonst gelten sie schon als bekannt
      note.categories = cats;
    }
    this._closeEditor();
    // Neue Kategorien betreffen Filterleiste und Board, dann komplett neu zeichnen
    const rec = !catsChanged && this._view === "notes" && this._noteEls.get(String(note.id));
    if (rec) {
      rec.renderView();
      rec.refresh();
    } else {
      this._render();
      this._focusBoardCard(note);
    }
    this._scheduleSave();
    this._flush();
  }

  // Ersetzt einen Bereich so, dass Strg+Z im Browser funktioniert (mit Rückfall)
  _edReplace(start, end, text, selStart, selEnd) {
    const ta = this._ed.ta;
    const expected = ta.value.slice(0, start) + text + ta.value.slice(end);
    ta.focus();
    ta.setSelectionRange(start, end);
    let ok = false;
    try {
      ok = typeof document.execCommand === "function" && document.execCommand("insertText", false, text);
    } catch (_) {
      ok = false;
    }
    if (!ok || ta.value !== expected) ta.value = expected;
    ta.setSelectionRange(selStart, selEnd);
    this._edPreviewSoon();
  }

  _edFormat(kind) {
    const ta = this._ed.ta;
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    switch (kind) {
      case "bold":
        return this._edWrap("**", "**", this._t("textPh"));
      case "italic":
        return this._edWrap("*", "*", this._t("textPh"));
      case "strike":
        return this._edWrap("~~", "~~", this._t("textPh"));
      case "code":
        return sel.includes("\n") ? this._edCodeBlock() : this._edWrap("`", "`", this._t("codePh"));
      case "codeblock":
        return this._edCodeBlock();
      case "link":
        return this._edLink();
      case "hr":
        return this._edHr();
      case "image":
        return this._edPickImage();
      default:
        return this._edLines(kind);
    }
  }

  _edWrap(before, after, ph) {
    const ta = this._ed.ta;
    const v = ta.value;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const sel = v.slice(s, e);
    // Bereits formatiert? Dann Formatierung entfernen
    if (sel.length >= before.length + after.length && sel.startsWith(before) && sel.endsWith(after)) {
      const inner = sel.slice(before.length, sel.length - after.length);
      return this._edReplace(s, e, inner, s, s + inner.length);
    }
    if (v.slice(s - before.length, s) === before && v.slice(e, e + after.length) === after) {
      return this._edReplace(s - before.length, e + after.length, sel, s - before.length, e - before.length);
    }
    const inner = sel || ph;
    this._edReplace(s, e, before + inner + after, s + before.length, s + before.length + inner.length);
  }

  _edLines(kind) {
    const ta = this._ed.ta;
    const v = ta.value;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const ls = v.lastIndexOf("\n", s - 1) + 1;
    let le = v.indexOf("\n", e > s && v[e - 1] === "\n" ? e - 1 : e);
    if (le < 0) le = v.length;
    const lines = v.slice(ls, le).split("\n");
    const PREFIX = /^(\s*)(#{1,6}\s+|>\s?|(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?)/;
    const checks = {
      h1: /^\s*#\s+/,
      h2: /^\s*##\s+/,
      h3: /^\s*###\s+/,
      ul: /^\s*[-*+]\s+(?!\[[ xX]\])/,
      ol: /^\s*\d+[.)]\s+/,
      task: /^\s*[-*+]\s+\[[ xX]\]\s+/,
      quote: /^\s*>\s?/,
    };
    const prefixes = { h1: "# ", h2: "## ", h3: "### ", ul: "- ", task: "- [ ] ", quote: "> " };
    const filled = lines.filter((l) => l.trim());
    // Haben schon alle Zeilen dieses Format? Dann wieder entfernen (Umschalter)
    const all = kind !== "text" && filled.length > 0 && filled.every((l) => checks[kind].test(l));
    let num = 0;
    const out = lines.map((l) => {
      if (!l.trim() && lines.length > 1) return l;
      const base = l.replace(PREFIX, "$1");
      if (kind === "text" || all) return base;
      const indent = /^h\d$/.test(kind) ? "" : base.match(/^\s*/)[0];
      const content = base.slice(base.match(/^\s*/)[0].length);
      const prefix = kind === "ol" ? `${++num}. ` : prefixes[kind];
      return indent + prefix + content;
    });
    const text = out.join("\n");
    if (lines.length === 1) {
      const pos = ls + text.length;
      this._edReplace(ls, le, text, pos, pos);
    } else {
      this._edReplace(ls, le, text, ls, ls + text.length);
    }
  }

  _edCodeBlock() {
    const ta = this._ed.ta;
    const v = ta.value;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const sel = v.slice(s, e);
    const before = s > 0 && v[s - 1] !== "\n" ? "\n" : "";
    const after = e < v.length && v[e] !== "\n" ? "\n" : "";
    const inner = sel || this._t("codePh");
    const fence = "```";
    const text = `${before}${fence}\n${inner}\n${fence}${after}`;
    const innerStart = s + before.length + fence.length + 1;
    this._edReplace(s, e, text, innerStart, innerStart + inner.length);
  }

  _edLink() {
    const ta = this._ed.ta;
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const sel = ta.value.slice(s, e);
    if (/^(https?:\/\/|\/)\S*$/.test(sel)) {
      const label = this._t("linkText");
      return this._edReplace(s, e, `[${label}](${sel})`, s + 1, s + 1 + label.length);
    }
    const label = sel || this._t("linkText");
    const url = "https://";
    const text = `[${label}](${url})`;
    if (sel) {
      const us = s + label.length + 3;
      this._edReplace(s, e, text, us, us + url.length);
    } else {
      this._edReplace(s, e, text, s + 1, s + 1 + label.length);
    }
  }

  _edHr() {
    const ta = this._ed.ta;
    const v = ta.value;
    const s = ta.selectionEnd;
    let pre = "";
    if (s > 0 && v[s - 1] !== "\n") pre = "\n\n";
    else if (s > 1 && v[s - 2] !== "\n") pre = "\n";
    const text = `${pre}---\n`;
    this._edReplace(s, s, text, s + text.length, s + text.length);
  }

  // Enter in einer Liste setzt die Liste fort, Enter in einem leeren Punkt beendet sie
  _edEnter(e) {
    const ta = this._ed.ta;
    if (ta.selectionStart !== ta.selectionEnd) return;
    const v = ta.value;
    const pos = ta.selectionStart;
    const ls = v.lastIndexOf("\n", pos - 1) + 1;
    const line = v.slice(ls, pos);
    const m = /^(\s*)(>\s?)?(?:([-*+])|(\d+)([.)]))\s+(\[[ xX]\]\s+)?(.*)$/.exec(line);
    if (!m) return;
    e.preventDefault();
    const [, ind, q = "", bullet, num, delim, task, rest] = m;
    if (!rest.trim()) {
      this._edReplace(ls, pos, "", ls, ls);
      return;
    }
    const marker = bullet ? `${bullet} ` : `${Number(num) + 1}${delim} `;
    const ins = `\n${ind}${q}${marker}${task ? "[ ] " : ""}`;
    this._edReplace(pos, pos, ins, pos + ins.length, pos + ins.length);
  }

  // ---------- Markdown-Export / -Import ----------
  _toMarkdown(notes = this._notes) {
    const t = (k) => this._t(k);
    const loc = this._locale();
    const colors = this._t("colors");
    const out = [];
    out.push(`# ${this._elTitle.textContent || t("title")}`, "");
    const stamp = new Date().toLocaleString(loc, {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    out.push(`> ${t("mdExportedAt")} ${stamp} (${this._count(notes.length, "nNotes")}).`);
    out.push(`> ${t("mdHint")}`, "");
    // Festgelegte Kategorien (Board-Zeilen und Reihenfolge) für den Import mitschreiben
    if (this._catList.length) out.push(this._catListComment(), "");
    for (const n of notes) {
      out.push("---", "");
      const meta = [];
      if ((n.categories || []).length) meta.push(`${t("mdCategories")}: ${n.categories.join(", ")}`);
      meta.push(`${t("mdColor")}: ${colors[n.color] || n.color}`);
      if (n.remind_at) {
        meta.push(
          `${t("mdReminder")}: ${new Date(n.remind_at).toLocaleString(loc, {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}`
        );
      }
      out.push(`*${meta.join(" | ")}*`, "");
      const lines = n.text.replace(/\r\n?/g, "\n").split("\n");
      const data = { id: n.id, color: n.color, categories: n.categories || [], lines: lines.length };
      if (n.remind_at) data.remind_at = n.remind_at;
      if (n.updated) data.updated = n.updated;
      if (n.time) data.time = n.time;
      if (Array.isArray(n.visible_to)) data.visible_to = n.visible_to;
      for (const k of EASY_EXTRA_FIELDS) if (n[k]) data[k] = n[k];
      // "--" ist in HTML-Kommentaren nicht erlaubt, daher maskieren
      const json = JSON.stringify(data).replace(/--/g, "-\\u002d");
      out.push(`<!-- easy-note:start ${json} -->`, ...lines, "<!-- easy-note:end -->", "");
    }
    return out.join("\n");
  }

  // Kommentarzeile mit den festgelegten Kategorien ("--" ist in HTML-Kommentaren nicht erlaubt)
  _catListComment() {
    return `<!-- easy-notes:categories ${JSON.stringify(this._catList).replace(/--/g, "-\\u002d")} -->`;
  }

  _parseMarkdown(text, path = "") {
    const src = String(text || "").replace(/^﻿/, "").replace(/\r\n?/g, "\n");
    const lines = src.split("\n");
    const START = /^<!-- easy-note:start (\{.*\}) -->\s*$/;
    const END = /^<!-- easy-note:end -->\s*$/;
    const CATS = /^<!-- easy-notes:categories (\[.*\]) -->\s*$/;
    const notes = [];
    let structured = false;
    let categories = null;
    for (let i = 0; i < lines.length; i++) {
      const c = CATS.exec(lines[i]);
      if (c) {
        try {
          categories = easyCleanCatList(JSON.parse(c[1]));
        } catch (_) {
          /* beschädigte Zeile: ignorieren */
        }
        continue;
      }
      const m = START.exec(lines[i]);
      if (!m) continue;
      structured = true;
      let meta;
      try {
        meta = JSON.parse(m[1]);
      } catch (_) {
        continue;
      }
      let endIdx = -1;
      const count = Number(meta.lines);
      if (Number.isInteger(count) && count >= 0 && END.test(lines[i + 1 + count] || "")) {
        endIdx = i + 1 + count;
      } else {
        // Datei wurde von Hand bearbeitet: nächstes Ende-Zeichen suchen
        for (let j = i + 1; j < lines.length; j++) {
          if (START.test(lines[j])) break;
          if (END.test(lines[j])) {
            endIdx = j;
            break;
          }
        }
      }
      if (endIdx < 0) continue;
      const rest = { ...meta };
      delete rest.lines;
      notes.push({ ...rest, text: lines.slice(i + 1, endIdx).join("\n") });
      i = endIdx;
    }
    if (structured) return { notes, structured, categories };
    // Nur die Kategorienliste (Datei aus dem ZIP-Export): keine Notiz daraus machen
    if (categories) return { notes: [], structured: true, categories };

    // Normale Markdown-Datei (z. B. Wiki-Seite): die ganze Datei wird eine Notiz
    const note = easyNoteFromFile(src, path);
    if (note && note._exact) {
      delete note._exact;
      return { notes: [note], structured: true };
    }
    return { notes: note ? [note] : [], structured: false };
  }

  _importParsed(parsed) {
    let added = 0;
    let updated = 0;
    let skipped = 0;
    const byId = new Map(this._notes.map((n) => [String(n.id), n]));
    const texts = new Set(this._notes.map((n) => n.text.trim()));
    for (const raw of parsed.notes) {
      const src = parsed.structured ? raw : { text: raw.text, categories: raw.categories, updated: raw.updated };
      const n = this._normalize(src);
      if (!EASY_COLOR_KEYS.includes(n.color) && !String(n.color).startsWith("var(") && !EASY_HEX_RE.test(n.color)) {
        n.color = "blue";
      }
      const existing = parsed.structured ? byId.get(String(n.id)) : null;
      if (existing) {
        if (existing.cal) n.cal = existing.cal; // Kalendertermin gehört weiter zur Notiz
        this._notes[this._notes.indexOf(existing)] = n;
        byId.set(String(n.id), n);
        updated++;
      } else if (!parsed.structured && texts.has(n.text.trim())) {
        skipped++;
      } else {
        if (!parsed.structured) {
          n.color =
            this._config.note_color === "random"
              ? EASY_COLOR_KEYS[this._notes.length % EASY_COLOR_KEYS.length]
              : this._config.note_color;
          if (!n.updated) n.updated = new Date().toISOString();
        }
        this._notes.push(n);
        byId.set(String(n.id), n);
        texts.add(n.text.trim());
        added++;
      }
    }
    return { added, updated, skipped };
  }

  // Liest eine oder mehrere Dateien (auch aus einem Ordner) und importiert sie in einem Rutsch
  async _importFiles(list) {
    if (!this._loaded) {
      this._setError(this._t("loadError"));
      return null;
    }
    if (this._readOnly()) {
      this._setError(this._t("sharedNoAdmin"));
      return null;
    }
    const pathOf = (f) => f.webkitRelativePath || f.name || "";
    // ZIP-Dateien direkt auspacken
    const expanded = [];
    const zipImages = new Map(); // Bilder aus ZIP-Exporten (Pfad im ZIP -> Eintrag)
    const imgStats = { added: 0, skipped: 0, failed: 0, done: new Map() };
    let zipCount = 0;
    let zipFailed = 0;
    for (const f of [...(list || [])]) {
      if (/\.zip$/i.test(f.name || "") || /zip/.test(f.type || "")) {
        zipCount++;
        try {
          expanded.push(...(await this._zipEntries(f, zipImages)));
        } catch (e) {
          console.warn("Easy Notes: ZIP konnte nicht gelesen werden", f.name, e);
          zipFailed++;
        }
      } else {
        expanded.push(f);
      }
    }
    // Bilder aus einem Ordner (z. B. ausgepackter Export mit images/) wie beim ZIP übernehmen
    for (const f of expanded) {
      const rel = f.webkitRelativePath || "";
      if (rel && /^image\//.test(f.type || "") && !zipImages.has(rel)) {
        zipImages.set(rel, {
          type: f.type,
          bytes: () => (typeof f.arrayBuffer === "function" ? f.arrayBuffer() : new Response(f).arrayBuffer()).then((b) => new Uint8Array(b)),
        });
      }
    }
    const files = expanded
      .filter((f) => !f.name || /\.(md|markdown|txt)$/i.test(f.name) || /^text\//.test(f.type || ""))
      .sort((a, b) => pathOf(a).localeCompare(pathOf(b), undefined, { numeric: true }));
    if (!files.length) {
      this._setError(this._t(zipFailed ? "importError" : "importEmpty"));
      return null;
    }
    const single = files.length === 1 && !zipCount;
    const total = { added: 0, updated: 0, skipped: 0 };
    let read = 0;
    let found = 0;
    let tooBig = 0;
    let failed = zipFailed;
    const batches = [];
    const catLists = [];
    for (const f of files) {
      if (f.size > EASY_MAX_IMPORT_BYTES) {
        tooBig++;
        continue;
      }
      let text;
      try {
        text = typeof f.text === "function" ? await f.text() : await new Response(f).text();
      } catch (e) {
        console.warn("Easy Notes: Import fehlgeschlagen", pathOf(f), e);
        failed++;
        continue;
      }
      read++;
      if (zipImages.size) text = await this._importImageRefs(text, pathOf(f), zipImages, imgStats);
      const parsed = this._parseMarkdown(text, pathOf(f));
      if (parsed.categories) catLists.push(parsed.categories);
      if (!parsed.notes.length) continue;
      found += parsed.notes.length;
      batches.push({ parsed, pos: parsed.notes[0]._pos });
    }
    // Reihenfolge aus dem ZIP-Export (position) wiederherstellen, sonst nach Dateipfad
    batches.sort((a, b) => (a.pos ?? Infinity) - (b.pos ?? Infinity));
    for (const { parsed } of batches) {
      const r = this._importParsed(parsed);
      total.added += r.added;
      total.updated += r.updated;
      total.skipped += r.skipped;
    }
    // Festgelegte Kategorien: vorhandene Reihenfolge behalten, fehlende ergänzen
    for (const list of catLists) this._catList = easyCleanCatList([...this._catList, ...list]);

    // Eine einzelne Datei: klare Einzelmeldung wie bisher
    if (single && tooBig) {
      this._setError(this._t("importTooBig"));
      return null;
    }
    if (single && failed) {
      this._setError(this._t("importError"));
      return null;
    }
    const problems = [];
    if (imgStats.skipped) problems.push(this._t("importImgSkipped").replace("{x}", imgStats.skipped));
    if (imgStats.failed) problems.push(this._t("importImgFailed").replace("{x}", imgStats.failed));
    total.images = imgStats.added;
    if (failed) problems.push(this._t("importFailedFiles").replace("{x}", failed));
    if (tooBig) problems.push(this._t("importTooBigFiles").replace("{x}", tooBig));
    if (!found && !catLists.length) {
      this._setError([this._t("importEmpty"), ...problems].join(" "));
      return null;
    }
    this._finishImport(total, read, problems);
    return total;
  }

  // Markdown-Einträge einer ZIP als dateiähnliche Objekte; Bilder kommen in images (Pfad -> Eintrag)
  async _zipEntries(file, images = null) {
    if (file.size > EASY_MAX_ZIP_BYTES) throw new Error("ZIP zu groß");
    const buf = typeof file.arrayBuffer === "function" ? await file.arrayBuffer() : await new Response(file).arrayBuffer();
    const dec = new TextDecoder();
    const entries = easyUnzip(buf);
    if (images) {
      const types = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp" };
      for (const e of entries) {
        const ext = (/\.([a-z0-9]+)$/i.exec(e.name) || [])[1];
        const type = ext && types[ext.toLowerCase()];
        if (!type || /(^|\/)__MACOSX\//.test(e.name) || e.encrypted) continue;
        images.set(e.name, {
          type,
          bytes: () => {
            if (e.method === 0) return Promise.resolve(e.raw);
            if (e.method === 8) return easyInflateRaw(e.raw);
            return Promise.reject(new Error(`ZIP-Kompression ${e.method} wird nicht unterstützt`));
          },
        });
      }
    }
    return entries
      .filter((e) => /\.(md|markdown|txt)$/i.test(e.name) && !/(^|\/)__MACOSX\//.test(e.name) && !/(^|\/)\._/.test(e.name))
      .map((e) => ({
        name: e.name.split("/").pop(),
        webkitRelativePath: e.name,
        size: e.size,
        type: "text/markdown",
        text: async () => {
          if (e.encrypted) throw new Error("Verschlüsselte ZIP-Einträge werden nicht unterstützt");
          if (e.method === 0) return dec.decode(e.raw);
          if (e.method === 8) return dec.decode(await easyInflateRaw(e.raw));
          throw new Error(`ZIP-Kompression ${e.method} wird nicht unterstützt`);
        },
      }));
  }

  // Relative Bildverweise (images/…) aus einem ZIP-Export: Bild in den HA-Medienordner laden
  // und den Verweis ersetzen. Gleiche Bilder werden nur einmal hochgeladen.
  async _importImageRefs(text, filePath, zipImages, stats) {
    const dir = filePath.includes("/") ? filePath.slice(0, filePath.lastIndexOf("/") + 1) : "";
    const resolve = (ref) => {
      let r;
      try {
        r = decodeURI(ref);
      } catch (_) {
        r = ref;
      }
      const parts = [];
      for (const seg of (dir + r).split("/")) {
        if (seg === "" || seg === ".") continue;
        if (seg === "..") parts.pop();
        else parts.push(seg);
      }
      return parts.join("/");
    };
    const refs = [];
    for (const m of text.matchAll(EASY_IMG_RE)) {
      const url = m[2];
      if (/^([a-z]+:|\/|#)/i.test(url)) continue; // nur relative Verweise
      const key = resolve(url);
      if (zipImages.has(key) && !refs.some((r) => r.url === url)) refs.push({ url, key });
    }
    if (!refs.length) return text;
    const repl = new Map();
    for (const { url, key } of refs) {
      if (stats.done.has(key)) {
        repl.set(url, stats.done.get(key));
        continue;
      }
      if (!this._isAdmin()) {
        stats.skipped++;
        continue;
      }
      const entry = zipImages.get(key);
      try {
        const bytes = await entry.bytes();
        const name = key.split("/").pop().replace(/[^\w.-]+/g, "_");
        const file = new File([bytes], name, { type: entry.type });
        let path;
        try {
          path = await this._uploadImage(file, name); // gleicher Name wie beim Export
        } catch (e) {
          if (e && (e.status === 401 || e.status === 403)) throw e;
          path = await this._uploadImage(file); // Name belegt o. ä.: neuer Name
        }
        stats.done.set(key, path);
        stats.added++;
        repl.set(url, path);
      } catch (e) {
        console.warn("Easy Notes: Bild aus dem Import nicht hochgeladen", key, e);
        if (e && (e.status === 401 || e.status === 403)) stats.skipped++;
        else stats.failed++;
      }
    }
    return text.replace(EASY_IMG_RE, (m, alt, url) => (repl.has(url) ? `![${alt}](${repl.get(url)})` : m));
  }

  _finishImport(res, files, problems) {
    this._setError(problems.length ? problems.join(" ") : null);
    let msg = this._t("imported").replace("{a}", res.added).replace("{u}", res.updated);
    if (files > 1) msg = `${this._t("importedFiles").replace("{f}", files)} ${msg}`;
    if (res.skipped) msg += ` ${this._t("importedSkipped").replace("{s}", res.skipped)}`;
    if (res.images) msg += ` ${this._t("importedImages").replace("{x}", res.images)}`;
    this._setMessage(msg);
    this._render();
    this._scheduleSave();
    this._flush();
  }

  _dateStamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  _download(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  _exportFile(notes = this._notes) {
    const md = this._toMarkdown(notes);
    try {
      this._download(new Blob([md], { type: "text/markdown;charset=utf-8" }), `easy-notes-${this._dateStamp()}.md`);
      this._setMessage(this._t("exported").replace("{n}", this._count(notes.length, "nNotes")));
    } catch (e) {
      console.warn("Easy Notes: Export fehlgeschlagen", e);
      this._exportClipboard();
    }
    return md;
  }

  // Jede Notiz als eigene .md-Datei mit Kopfbereich (lesbar in Obsidian & Co., verlustfrei importierbar)
  _noteFileContent(n, position) {
    const q = (v) => JSON.stringify(String(v));
    const fm = ["---", `easy_notes_id: ${q(n.id)}`];
    const title = easyFirstLine(n.text, 120);
    if (title) fm.push(`title: ${q(title)}`);
    fm.push(`tags: [${(n.categories || []).map(q).join(", ")}]`);
    fm.push(`color: ${q(n.color || "blue")}`);
    if (n.remind_at) fm.push(`reminder: ${q(n.remind_at)}`);
    if (n.updated) fm.push(`updated: ${q(n.updated)}`);
    if (Array.isArray(n.visible_to)) fm.push(`visible_to: [${n.visible_to.map(q).join(", ")}]`);
    for (const k of EASY_EXTRA_FIELDS) if (n[k]) fm.push(`${k}: ${typeof n[k] === "string" ? q(n[k]) : n[k]}`);
    if (position) fm.push(`position: ${position}`);
    fm.push("---");
    return `${fm.join("\n")}\n${n.text}\n`;
  }

  // Bilder aus dem HA-Medienordner für den Export holen: Map Pfad -> { name, data }
  async _collectImages() {
    const map = new Map();
    const used = new Set();
    let failed = 0;
    const paths = [];
    for (const n of this._notes) for (const p of easyMediaImages(n.text)) if (!paths.includes(p)) paths.push(p);
    for (const path of paths) {
      try {
        const url = await this._signMedia(path);
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = new Uint8Array(await res.arrayBuffer());
        let base = decodeURIComponent(path.split("/").pop()) || "bild.png";
        base = base.replace(/[\\/:*?"<>|]/g, "_");
        let name = base;
        for (let i = 2; used.has(name.toLowerCase()); i++) name = base.replace(/(\.[^.]*)?$/, (ext) => `-${i}${ext || ""}`);
        used.add(name.toLowerCase());
        map.set(path, { name, data });
      } catch (e) {
        console.warn("Easy Notes: Bild für den Export nicht lesbar", path, e);
        failed++;
      }
    }
    return { map, failed };
  }

  // images: Map aus _collectImages – Bilder kommen in den Ordner images/, die Notizen verweisen relativ darauf
  _buildZip(images = null) {
    const enc = new TextEncoder();
    const folder = `easy-notes-${this._dateStamp()}`;
    const catFile = "_easy-notes-categories.md";
    const used = new Set([catFile]); // Name für die Kategorien-Datei freihalten
    const rewrite = (text) =>
      !images || !images.size
        ? text
        : text.replace(EASY_IMG_RE, (m, alt, url) => (images.has(url) ? `![${alt}](images/${encodeURI(images.get(url).name)})` : m));
    const files = this._notes.map((n, i) => ({
      name: `${folder}/${easyFileName(easyFirstLine(n.text, 60), used)}`,
      data: enc.encode(this._noteFileContent({ ...n, text: rewrite(n.text) }, i + 1)),
      date: n.updated ? new Date(n.updated) : new Date(),
    }));
    // Festgelegte Kategorien (Board-Zeilen) als eigene, lesbare Datei
    if (this._catList.length) {
      const body = [`# ${this._t("edCats")}`, "", this._catListComment(), "", ...this._catList.map((c) => `- ${c}`), ""];
      files.push({ name: `${folder}/${catFile}`, data: enc.encode(body.join("\n")), date: new Date() });
    }
    if (images) for (const { name, data } of images.values()) files.push({ name: `${folder}/images/${name}`, data, date: new Date() });
    return { bytes: easyZip(files), name: `${folder}.zip`, count: this._notes.length, images: images ? images.size : 0 };
  }

  async _exportZip({ images = false } = {}) {
    try {
      let collected = null;
      if (images) {
        this._setMessage(this._t("exportingImgs"));
        collected = await this._collectImages();
      }
      const zip = this._buildZip(collected ? collected.map : null);
      this._download(new Blob([zip.bytes], { type: "application/zip" }), zip.name);
      const n = this._count(zip.count, "nNotes");
      this._setMessage(
        images
          ? this._t("exportedZipImg").replace("{n}", n).replace("{x}", zip.images)
          : this._t("exportedZip").replace("{n}", n)
      );
      if (collected && collected.failed) this._setError(this._t("exportImgFailed").replace("{x}", collected.failed));
      return zip;
    } catch (e) {
      console.warn("Easy Notes: ZIP-Export fehlgeschlagen", e);
      this._setError(this._t("importError"));
      return null;
    }
  }

  async _exportClipboard() {
    const md = this._toMarkdown();
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(md);
        ok = true;
      }
    } catch (_) {
      ok = false;
    }
    if (!ok) {
      // Fallback für HA über http:// im Heimnetz (kein Secure Context)
      try {
        const ta = document.createElement("textarea");
        ta.value = md;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        this.shadowRoot.appendChild(ta);
        ta.select();
        ok = document.execCommand("copy");
        ta.remove();
      } catch (_) {
        ok = false;
      }
    }
    if (ok) {
      this._setMessage(this._t("copied").replace("{n}", this._count(this._notes.length, "nNotes")));
    } else {
      this._setError(this._t("copyError"));
    }
    return ok;
  }

  // ---------- Weitere Speicher: Papierkorb, Verlauf, Vorlagen ----------
  // Liegen neben den Notizen unter eigenen Schlüsseln, damit der Hauptspeicher klein bleibt.
  // Änderungen sind Funktionen auf dem aktuellen Stand im Speicher (lesen, ändern, schreiben).
  _trashDays() {
    const d = this._config.trash_days;
    return Number.isInteger(d) && d > 0 ? d : 0;
  }

  async _extraGet(name) {
    const type = this._storageMode === "shared" ? "frontend/get_system_data" : "frontend/get_user_data";
    const res = await this._hass.callWS({ type, key: `${this._storageKey}__${name}` });
    return (res && res.value) || {};
  }

  _extraUpdate(name, change) {
    const hass = this._hass;
    const key = `${this._storageKey}__${name}`;
    const scope = this._storageMode === "shared" ? "system" : "user";
    const run = async () => {
      const res = await hass.callWS({ type: `frontend/get_${scope}_data`, key });
      const cur = (res && res.value) || {};
      const next = change(JSON.parse(JSON.stringify(cur)));
      if (!next) return cur;
      await hass.callWS({ type: `frontend/set_${scope}_data`, key, value: next });
      return next;
    };
    const p = this._extraChain.then(run, run);
    this._extraChain = p.catch(() => {});
    return p;
  }

  // Papierkorb laden und Abgelaufenes endgültig löschen (samt Bildern und Verlauf)
  async _purgeTrash() {
    try {
      this._trash = (await this._extraGet("trash")).items || [];
      const days = this._trashDays();
      if (!days || !this._trash.length) return;
      const limit = Date.now() - days * 86400000;
      const old = this._trash.filter((n) => new Date(n.deleted).getTime() < limit);
      if (old.length) await this._forget(old);
    } catch (e) {
      console.warn("Easy Notes: Papierkorb nicht verfügbar", e);
    }
  }

  // Papierkorb-Einträge endgültig löschen
  async _forget(items) {
    if (this._templates === null) await this._loadTemplates();
    const ids = new Set(items.map((n) => String(n.id)));
    const live = new Set(this._notes.map((n) => String(n.id)));
    const imgs = this._ownImagesOf(items.filter((n) => !live.has(String(n.id))));
    const v = await this._extraUpdate("trash", (c) => ({ items: (c.items || []).filter((x) => !ids.has(String(x.id))) }));
    this._trash = v.items;
    this._dropHistory([...ids].filter((id) => !live.has(id)));
    if (imgs.length) await this._removeImages(imgs);
  }

  _dropHistory(ids) {
    const del = new Set(ids.map(String));
    this._extraUpdate("history", (c) => {
      const notes = c.notes || {};
      const keep = Object.fromEntries(Object.entries(notes).filter(([id]) => !del.has(id)));
      return Object.keys(keep).length === Object.keys(notes).length ? null : { notes: keep };
    }).catch(() => {});
  }

  // Bisherigen Text geänderter Notizen aufheben. Änderungen innerhalb von 5 Minuten zählen
  // als ein Stand. Hat ein anderes Gerät dieselbe Notiz geändert und unser Stand gewinnt,
  // landet dessen Text ebenfalls im Verlauf.
  _recordHistory(base, local, remote) {
    if (this._config.note_history === false || this._readOnly()) return;
    const B = new Map(base.map((n) => [String(n.id), n]));
    const R = new Map(remote.map((n) => [String(n.id), n]));
    const now = Date.now();
    const add = [];
    for (const n of local) {
      const id = String(n.id);
      const b = B.get(id);
      if (!b || b.text === n.text) continue;
      const last = this._histMark.get(id) || 0;
      this._histMark.set(id, now);
      if (now - last > EASY_HISTORY_GAP && b.text.trim()) add.push([id, b]);
      const r = R.get(id);
      if (r && r.text !== b.text && r.text !== n.text && r.text.trim()) add.push([id, r]);
    }
    if (add.length) this._addHistory(add).catch((e) => console.warn("Easy Notes: Verlauf nicht gespeichert", e));
  }

  _addHistory(list) {
    return this._extraUpdate("history", (c) => {
      const notes = c.notes || {};
      for (const [id, n] of list) {
        const cur = notes[id] || [];
        if (cur[0] && cur[0].text === n.text) continue;
        const v = { t: n.updated || new Date().toISOString(), text: n.text };
        if (n.updated_by) v.by = n.updated_by;
        notes[id] = [v, ...cur].slice(0, EASY_HISTORY_MAX);
      }
      return { notes };
    });
  }

  // ---------- Hinweise, Dialoge, Menüs ----------
  // Hinweis unten am Bildschirm (von Home Assistant), optional mit "Rückgängig"
  _toast(message, undo) {
    const detail = { message, duration: undo ? 8000 : 4000 };
    if (undo) detail.action = { text: this._t("undo"), action: undo };
    this.dispatchEvent(new CustomEvent("hass-notification", { detail, bubbles: true, composed: true }));
  }

  // Dialog mit Titel, Inhalt und Fußzeile. close() schließt, onClose danach
  _sheet(title, cls = "", onClose = null) {
    const dlg = document.createElement("dialog");
    dlg.className = `editor sheet ${cls}`.trim();
    const box = document.createElement("div");
    box.className = "ed";
    const head = document.createElement("div");
    head.className = "ed-head";
    const h = document.createElement("h3");
    h.className = "ed-title";
    h.textContent = title;
    const tools = document.createElement("div");
    tools.className = "sheet-tools";
    const x = this._btn({ icon: mdiClose, title: this._t("close"), size: "m" });
    head.append(h, tools, x);
    const body = document.createElement("div");
    body.className = "sheet-body";
    const foot = document.createElement("div");
    foot.className = "ed-foot sheet-foot";
    box.append(head, body, foot);
    dlg.appendChild(box);
    let open = true;
    const close = () => {
      if (!open) return;
      open = false;
      this._sheets--;
      if (typeof dlg.close === "function" && dlg.open) dlg.close();
      dlg.remove();
      if (onClose) onClose();
    };
    x.addEventListener("click", close);
    dlg.addEventListener("close", close);
    dlg.addEventListener("keydown", (e) => e.stopPropagation()); // keine HA-Tastenkürzel auslösen
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) close();
    });
    this._sheets++;
    this.shadowRoot.appendChild(dlg);
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    return { dlg, h, tools, body, foot, close };
  }

  // Kleines Menü an einem Knopf. build(pop, close) füllt es
  _popup(btn, label, build) {
    const same = this._pop && this._pop.btn === btn;
    if (this._pop) this._pop.close();
    if (same) return;
    const pop = document.createElement("div");
    pop.className = "bc-pop";
    pop.setAttribute("role", "menu");
    pop.setAttribute("aria-label", label);
    const place = () => this._placePop(pop, btn);
    const outside = (e) => {
      const path = e.composedPath ? e.composedPath() : [];
      if (!path.includes(pop) && !path.includes(btn)) close();
    };
    const close = () => {
      if (!this._pop || this._pop.pop !== pop) return;
      this._pop = null;
      window.removeEventListener("pointerdown", outside, true);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      pop.remove();
      btn.setAttribute("aria-expanded", "false");
    };
    pop.addEventListener("keydown", (e) => {
      e.stopPropagation();
      const all = [...pop.querySelectorAll(".bc-pop-item")];
      const i = all.indexOf(e.target);
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        btn.focus();
      } else if (i >= 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        e.preventDefault();
        all[(i + (e.key === "ArrowDown" ? 1 : all.length - 1)) % all.length].focus();
      }
    });
    this._pop = { pop, btn, close, place };
    this.shadowRoot.appendChild(pop);
    btn.setAttribute("aria-expanded", "true");
    window.addEventListener("pointerdown", outside, true);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    build(pop, close);
    place();
    const first = pop.querySelector(".bc-pop-item");
    if (first) first.focus();
  }

  _popItem(icon, label, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "bc-pop-item";
    b.setAttribute("role", "menuitem");
    const s = document.createElement("span");
    s.textContent = label;
    b.append(this._icon(icon), s);
    b.addEventListener("click", onClick);
    return b;
  }

  // Funktionen im ⋮-Menü einer Notiz
  _noteActions(note) {
    const id = note.id;
    const now = (f) => () => {
      const n = this._byId(id);
      if (n) f(n);
    };
    const ro = this._readOnly();
    const t = (k) => this._t(k);
    return [
      !ro && { type: "pin", sep: true, icon: note.pinned ? mdiPinOff : mdiPinOutline, label: t(note.pinned ? "unpin" : "pin"), run: now((n) => this._togglePin(n)) },
      { type: "read", icon: mdiFullscreen, label: t("read"), run: now((n) => this._openReader(n)) },
      !ro && {
        type: "archive",
        icon: note.archived ? mdiArchiveArrowUpOutline : mdiArchiveArrowDownOutline,
        label: t(note.archived ? "archiveRemove" : "archiveAdd"),
        run: now((n) => this._archiveNotes([n], !n.archived)),
      },
      !ro && { type: "select", icon: mdiCheckboxMultipleMarkedOutline, label: t("select"), run: now((n) => this._setSelect(true, n.id)) },
      !ro && this._config.note_history !== false && { type: "history", icon: mdiHistory, label: t("history"), run: now((n) => this._openHistory(n)) },
      !ro && { type: "template", icon: mdiFileDocumentPlusOutline, label: t("tplSave"), run: now((n) => this._saveTemplate(n)) },
      { type: "print", sep: true, icon: mdiPrinterOutline, label: t("print"), run: now((n) => this._print([n])) },
      { type: "qr", icon: mdiQrcode, label: t("qr"), run: now((n) => this._openQr(n)) },
    ].filter(Boolean);
  }

  _pinIcon() {
    const i = this._icon(mdiPin);
    i.classList.add("pin-ico");
    return i;
  }

  _togglePin(note) {
    if (note.pinned) delete note.pinned;
    else note.pinned = true;
    this._scheduleSave();
    this._render();
  }

  // ---------- Archiv ----------
  _archiveNotes(list, on) {
    const notes = list.map((n) => this._byId(n.id)).filter((n) => n && !!n.archived !== on);
    if (!notes.length || this._readOnly()) return;
    for (const n of notes) {
      if (on) {
        this._dismissSidebar(n);
        n.archived = new Date().toISOString();
      } else {
        delete n.archived;
      }
      this._calSync(n);
    }
    this._sel = null;
    this._scheduleSave();
    this._render();
    const ids = notes.map((n) => ({ id: n.id }));
    this._toast(this._t(on ? "archived" : "unarchived").replace("{n}", this._count(notes.length, "nNotes")), () =>
      this._archiveNotes(ids, !on)
    );
  }

  _setArchive(on) {
    this._archive = on;
    this._catFilter = null;
    this._filters = this._noFilters();
    this._sel = null;
    if (on && this._view !== "board") this._view = "notes";
    this._render();
  }

  _renderArchBar() {
    const bar = this._elArchBar;
    bar.hidden = !this._archive;
    if (!this._archive) return;
    const s = document.createElement("span");
    s.textContent = this._t("archiveMode").replace("{n}", this._count(this._pool().length, "nNotes"));
    const back = this._btn({ icon: mdiChevronLeft, label: this._t("archiveBack"), size: "s" });
    back.addEventListener("click", () => this._setArchive(false));
    bar.replaceChildren(this._icon(mdiArchiveOutline), s, back);
  }

  // ---------- Sortieren und filtern ----------
  _renderFilters() {
    const btn = this._elFilterBtn;
    const box = this._elFilters;
    const active = this._filtersActive();
    const kiosk = this._view === "kiosk";
    const show = !kiosk && this._loaded && (this._filtersOpen || active);
    const noRow = this._config.show_search === false && this._config.show_filters === false;
    this._elSearchRow.style.display = noRow ? "none" : "";
    btn.classList.toggle("on", active || this._sortMode() !== "manual");
    btn.setAttribute("aria-expanded", String(show));
    box.hidden = !show;
    if (!show) {
      box.replaceChildren();
      return;
    }
    const keep = this.shadowRoot.activeElement && box.contains(this.shadowRoot.activeElement) ? this.shadowRoot.activeElement.dataset.f : null;
    box.replaceChildren();
    const f = this._filters;
    const pool = this._pool();
    const mkSelect = (id, title, options, value, onPick) => {
      const s = document.createElement("select");
      s.className = "cat-select f-select";
      s.dataset.f = id;
      s.title = title;
      s.setAttribute("aria-label", title);
      for (const [v, label] of options) s.appendChild(new Option(label, v));
      s.value = value;
      s.addEventListener("keydown", (e) => e.stopPropagation());
      s.addEventListener("change", () => onPick(s.value));
      box.appendChild(s);
    };
    if (this._view !== "graph") {
      mkSelect("sort", this._t("sort"), Object.entries(this._t("sorts")), this._sortMode(), (v) => {
        this._sort = v;
        this._setLocal("sort", v);
        this._render();
      });
    }
    // Auf schmalen Cards fehlt der Umschalter im Kopf, dann steht die Darstellung hier
    if (this._view === "notes" && !this._wide) {
      const modes = EASY_LAYOUTS.filter((m) => m !== "list").map((m) => [m, this._layoutLabel(m)]);
      mkSelect("layout", this._t("layoutPick"), modes, this._layoutNow(), (v) => this._setLayout(v));
    }
    const chip = (id, label, on, toggle, cls = "") => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `fchip ${cls}${on ? " active" : ""}`.trim();
      b.dataset.f = id;
      b.setAttribute("aria-pressed", String(!!on));
      if (cls === "f-color") {
        b.title = label;
        b.setAttribute("aria-label", label);
      } else {
        b.textContent = label;
      }
      b.addEventListener("click", () => {
        toggle();
        this._render();
      });
      box.appendChild(b);
      return b;
    };
    const flags = [
      ["pinned", "fPinned", (n) => n.pinned],
      this._remindersOn() ? ["reminder", "fReminder", (n) => n.remind_at] : null,
      ["images", "fImages", (n) => new RegExp(EASY_IMG_RE.source).test(n.text)],
      ["open", "fOpen", (n) => easyTasks(n.text).open > 0],
    ];
    for (const fl of flags) {
      if (fl && (f[fl[0]] || pool.some(fl[2]))) chip(fl[0], this._t(fl[1]), f[fl[0]], () => (f[fl[0]] = !f[fl[0]]));
    }
    const names = this._t("colors");
    const colors = [...new Set(pool.map((n) => n.color || "blue"))];
    if (colors.length > 1 || f.color) {
      colors.sort((a, b) => (EASY_COLOR_KEYS.indexOf(a) + 100) % 100 - (EASY_COLOR_KEYS.indexOf(b) + 100) % 100);
      for (const c of colors) {
        const label = this._t("fColor").replace("{c}", names[c] || this._t("colorCustom"));
        chip(`color-${c}`, label, f.color === c, () => (f.color = f.color === c ? null : c), "f-color").style.setProperty("--c", this._colorValue(c));
      }
    }
    if (this._config.hashtags !== false) {
      const tags = new Map();
      for (const n of pool) {
        for (const t of easyTags(n.text)) {
          const k = t.toLowerCase();
          tags.set(k, { name: tags.has(k) ? tags.get(k).name : t, n: (tags.has(k) ? tags.get(k).n : 0) + 1 });
        }
      }
      const top = [...tags.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, 15);
      if (f.tag && !top.some((t) => t.name.toLowerCase() === f.tag.toLowerCase())) top.push({ name: f.tag, n: 0 });
      for (const t of top) {
        const on = !!f.tag && f.tag.toLowerCase() === t.name.toLowerCase();
        chip(`tag-${t.name}`, `#${t.name}`, on, () => (f.tag = on ? null : t.name), "f-tag");
      }
    }
    if (active) {
      const r = chip("reset", this._t("fReset"), false, () => (this._filters = this._noFilters()), "f-reset");
      r.prepend(this._icon(mdiClose));
    }
    const again = keep && [...box.children].find((e) => e.dataset.f === keep);
    if (again) again.focus();
  }

  // ---------- Mehrfachauswahl ----------
  _setSelect(on, id) {
    this._sel = on && !this._readOnly() ? new Set(id !== undefined ? [String(id)] : []) : null;
    if (this._sel && this._view !== "board") this._view = "notes";
    this._render();
  }

  _selNotes() {
    return this._notes.filter((n) => this._sel && this._sel.has(String(n.id)));
  }

  // Im Auswahlmodus wählt ein Klick die Notiz aus, statt sie zu bedienen
  _bindSelect() {
    const l = this._elList;
    const hit = (e) => (this._sel && e.target.closest ? e.target.closest("[data-id]") : null);
    const stop = (e) => {
      if (hit(e)) e.stopPropagation();
    };
    const toggle = (e) => {
      const el = hit(e);
      if (!el) return;
      e.stopPropagation();
      e.preventDefault();
      const id = el.dataset.id;
      if (this._sel.has(id)) this._sel.delete(id);
      else this._sel.add(id);
      this._markSelected();
      this._renderSelBar();
    };
    l.addEventListener("pointerdown", stop, true);
    l.addEventListener("click", toggle, true);
    l.addEventListener("dblclick", stop, true);
    l.addEventListener(
      "keydown",
      (e) => {
        if (!this._sel) return;
        if (e.key === "Enter" || e.key === " ") toggle(e);
        else if (e.key === "Escape") this._setSelect(false);
      },
      true
    );
  }

  _markSelected() {
    const l = this._elList;
    l.classList.toggle("selecting", !!this._sel);
    for (const el of l.querySelectorAll("[data-id]")) el.classList.toggle("sel", !!this._sel && this._sel.has(el.dataset.id));
  }

  _renderSelBar() {
    const bar = this._elSelBar;
    if (this._sel) for (const id of [...this._sel]) if (!this._byId(id)) this._sel.delete(id);
    bar.hidden = !this._sel || this._view === "kiosk" || this._view === "graph";
    if (bar.hidden) {
      bar.replaceChildren();
      return;
    }
    const notes = this._selNotes();
    const none = !notes.length;
    const visible = this._view === "board" ? this._pool().filter((n) => this._matchesQuery(n)) : this._shown();
    const cnt = document.createElement("span");
    cnt.className = "sel-cnt";
    cnt.textContent = this._t("selCount").replace("{n}", notes.length);
    const all = this._btn({ label: this._t("selAll"), size: "s" });
    all.addEventListener("click", () => {
      this._sel = new Set(notes.length === visible.length ? [] : visible.map((n) => String(n.id)));
      this._markSelected();
      this._renderSelBar();
    });

    const save = () => {
      this._scheduleSave();
      this._render();
    };
    const cat = document.createElement("select");
    cat.className = "cat-select";
    cat.disabled = none;
    cat.setAttribute("aria-label", this._t("selCat"));
    cat.appendChild(new Option(this._t("selCat"), ""));
    const known = this._knownCategories();
    for (const [mode, label] of [["add", "selCatAdd"], ["move", "selCatMove"]]) {
      const g = document.createElement("optgroup");
      g.label = this._t(label);
      known.forEach((c, i) => g.appendChild(new Option(c, `${mode}:${i}`)));
      if (mode === "move") g.appendChild(new Option(this._t("selCatNone"), "none"));
      if (g.children.length) cat.appendChild(g);
    }
    cat.addEventListener("change", () => {
      const [mode, i] = cat.value.split(":");
      const name = known[i];
      for (const n of notes) {
        if (mode === "none") n.categories = [];
        else if (mode === "move") n.categories = [name];
        else n.categories = easyCleanCats([...(n.categories || []), name]);
      }
      if (name) this._rememberCats([name]);
      save();
    });

    const col = document.createElement("select");
    col.className = "cat-select";
    col.disabled = none;
    col.setAttribute("aria-label", this._t("selColor"));
    col.appendChild(new Option(this._t("selColor"), ""));
    for (const [k, label] of Object.entries(this._t("colors"))) col.appendChild(new Option(label, k));
    col.addEventListener("change", () => {
      for (const n of notes) n.color = col.value;
      save();
    });

    const mk = (icon, title, run, cls = "") => {
      const b = this._btn({ icon, title, size: "s", cls: `act ${cls}`.trim() });
      if (none) b.setAttribute("disabled", "");
      b.addEventListener("click", () => {
        if (this._selNotes().length) run(this._selNotes());
      });
      return b;
    };
    const pinned = !none && notes.every((n) => n.pinned);
    const del = mk(mdiDelete, this._t("del"), (l) => this._askDelete(l, bar), "del-btn");
    del.querySelector("ha-svg-icon").classList.add("del-icon");
    const done = this._btn({ label: this._t("selDone"), appearance: "filled", variant: "brand", size: "s" });
    done.addEventListener("click", () => this._setSelect(false));
    bar.replaceChildren(
      cnt,
      all,
      cat,
      col,
      mk(pinned ? mdiPinOff : mdiPinOutline, this._t(pinned ? "unpin" : "pin"), (l) => {
        for (const n of l) {
          if (pinned) delete n.pinned;
          else n.pinned = true;
        }
        save();
      }),
      mk(this._archive ? mdiArchiveArrowUpOutline : mdiArchiveArrowDownOutline, this._t(this._archive ? "archiveRemove" : "archiveAdd"), (l) =>
        this._archiveNotes(l, !this._archive)
      ),
      mk(mdiFileExportOutline, this._t("selExport"), (l) => this._exportFile(l)),
      mk(mdiPrinterOutline, this._t("print"), (l) => this._print(l)),
      del,
      done
    );
  }

  // Mehrere löschen: ohne Papierkorb vorher nachfragen
  _askDelete(list, bar) {
    if (this._trashDays()) {
      this._deleteNotes(list);
      return;
    }
    const q = document.createElement("span");
    q.className = "sel-cnt";
    q.textContent = `${this._t("trashForever")}: ${this._count(list.length, "nNotes")}?`;
    const no = this._btn({ label: this._t("cancel"), size: "s" });
    no.addEventListener("click", () => this._renderSelBar());
    const yes = this._btn({ label: this._t("menuDeleteYes"), appearance: "filled", variant: "danger", size: "s" });
    yes.addEventListener("click", () => this._deleteNotes(list));
    bar.replaceChildren(q, no, yes);
  }

  // ---------- Kompakte Ansicht ----------
  _renderCompact(items) {
    const box = document.createElement("div");
    box.className = "cv";
    this._rowEls = new Map();
    for (const note of items) {
      const id = String(note.id);
      const item = document.createElement("div");
      item.className = "cv-item";
      item.dataset.id = id;
      const row = document.createElement("button");
      row.type = "button";
      row.className = "cv-row";
      this._rowEls.set(id, row);
      const fill = () => {
        const open = this._openCompact.has(id);
        row.setAttribute("aria-expanded", String(open));
        item.classList.toggle("open", open);
        const old = item.querySelector(".note");
        if (old) old.remove();
        this._noteEls.delete(id);
        if (open) item.appendChild(this._noteEl(note));
      };
      this._fillCompact(row, note);
      row.addEventListener("click", () => {
        if (this._openCompact.has(id)) this._openCompact.delete(id);
        else this._openCompact.add(id);
        fill();
        this._updateListFade();
      });
      item.appendChild(row);
      fill();
      box.appendChild(item);
    }
    this._elList.appendChild(box);
  }

  _fillCompact(row, note) {
    row.style.setProperty("--c", this._colorValue(note.color));
    row.classList.toggle("due", this._isDue(note));
    const bar = document.createElement("span");
    bar.className = "lv-bar";
    const title = document.createElement("span");
    title.className = "cv-title";
    title.textContent = easyFirstLine(this._txt(note.text), 160) || this._t(EASY_IMG_RE.test(note.text) ? "imgNote" : "emptyNote");
    EASY_IMG_RE.lastIndex = 0;
    const info = document.createElement("span");
    info.className = "cv-info";
    const tasks = easyTasks(note.text);
    if (tasks.total) info.append(`${tasks.done}/${tasks.total}`);
    if (note.pinned) info.appendChild(this._pinIcon());
    if (note.remind_at && this._remindersOn()) info.appendChild(this._icon(this._isDue(note) ? mdiBellRing : note.repeat ? mdiRepeat : mdiBell));
    const arrow = this._icon(mdiChevronDown);
    arrow.classList.add("cv-arrow");
    row.replaceChildren(bar, title, info, arrow);
  }

  // ---------- Checklisten ----------
  // Optionen fürs Rendern: Abhaken und (mit checklist_tools) Griffe zum Umsortieren
  _taskOpts(note, changed) {
    if (this._readOnly()) return {};
    const opts = {
      onToggle: (line) => {
        if (this._toggleTask(note, line)) changed();
      },
    };
    if (this._config.checklist_tools !== false) {
      opts.grip = () => {
        const g = document.createElement("button");
        g.type = "button";
        g.className = "task-grip";
        g.title = this._t("taskDrag");
        g.setAttribute("aria-label", this._t("taskDrag"));
        g.appendChild(this._icon(mdiDragVertical));
        return g;
      };
    }
    return opts;
  }

  _setText(note, text) {
    if (note.text === text) return false;
    note.text = text;
    this._touch(note);
    this._scheduleSave();
    return true;
  }

  _toggleTask(note, line) {
    const lines = note.text.split("\n");
    if (line < 0 || line >= lines.length) return false;
    lines[line] = lines[line].replace(EASY_TASK_RE, (m, p, c) => `${p}[${c === " " ? "x" : " "}]`);
    return this._setText(note, lines.join("\n"));
  }

  _fillProgress(host, note, changed) {
    const { total, done } = easyTasks(note.text);
    host.replaceChildren();
    host.classList.toggle("show", total > 0 && this._config.checklist_tools !== false);
    if (!total || this._config.checklist_tools === false) return;
    const label = this._t("taskProgress").replace("{d}", done).replace("{t}", total);
    const bar = document.createElement("span");
    bar.className = "prog-bar" + (done === total ? " full" : "");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(total));
    bar.setAttribute("aria-valuenow", String(done));
    bar.setAttribute("aria-label", label);
    bar.title = label;
    const fill = document.createElement("span");
    fill.style.width = `${Math.round((done / total) * 100)}%`;
    bar.appendChild(fill);
    const n = document.createElement("span");
    n.className = "prog-n";
    n.textContent = `${done}/${total}`;
    host.append(bar, n);
    if (this._readOnly() || !done) return;
    const mk = (icon, title, run) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "prog-btn";
      b.title = title;
      b.setAttribute("aria-label", title);
      b.appendChild(this._icon(icon));
      b.addEventListener("click", () => {
        run();
        changed();
      });
      host.appendChild(b);
    };
    mk(note.hide_done ? mdiEyeOutline : mdiEyeOffOutline, this._t(note.hide_done ? "taskShow" : "taskHide"), () => {
      if (note.hide_done) delete note.hide_done;
      else note.hide_done = true;
      this._scheduleSave();
    });
    if (done < total) mk(mdiArrowCollapseDown, this._t("taskSort"), () => this._setText(note, easySortDone(note.text.split("\n")).join("\n")));
    mk(mdiCheckboxBlankOffOutline, this._t("taskReset"), () => {
      let fence = false;
      const lines = note.text.split("\n").map((l) => {
        if (EASY_FENCE_RE.test(l)) fence = !fence;
        return fence ? l : l.replace(EASY_TASK_RE, "$1[ ]");
      });
      this._setText(note, lines.join("\n"));
    });
  }

  // Punkte per Griff verschieben (Maus, Touch, Pfeiltasten), innerhalb ihrer Liste
  _bindTaskDrag(view, note, changed) {
    const siblings = (li) => [...li.parentNode.children].filter((x) => x.dataset.line !== undefined);
    const apply = (order, focusLine) => {
      const lines = note.text.split("\n");
      const blocks = easyListBlocks(lines, order[0]);
      const at = new Map(blocks.map((b, i) => [b.start, i]));
      const idx = order.map((l) => at.get(l));
      // Ausgeblendete und normale Punkte derselben Liste behalten ihren Platz
      if (idx.some((i) => i === undefined)) {
        changed();
        return false;
      }
      const slots = [...idx].sort((a, b) => a - b);
      const full = blocks.map((_, i) => i);
      slots.forEach((s, k) => (full[s] = idx[k]));
      const chunks = blocks.map((b) => lines.slice(b.start, b.end));
      const next = [...lines.slice(0, blocks[0].start), ...easyJoinBlocks(chunks, full), ...lines.slice(blocks[blocks.length - 1].end)];
      const ok = this._setText(note, next.join("\n"));
      changed();
      if (focusLine !== undefined) {
        let l = blocks[0].start;
        for (const i of full) {
          if (blocks[i].start === focusLine) break;
          l += chunks[i].length;
        }
        const g = view.querySelector(`li[data-line="${l}"] > .task-grip`);
        if (g) g.focus();
      }
      return ok;
    };
    view.addEventListener("keydown", (e) => {
      const grip = e.target.closest && e.target.closest(".task-grip");
      if (!grip || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
      e.preventDefault();
      e.stopPropagation();
      const li = grip.closest("li");
      const order = siblings(li).map((x) => Number(x.dataset.line));
      const i = order.indexOf(Number(li.dataset.line));
      const j = i + (e.key === "ArrowUp" ? -1 : 1);
      if (j < 0 || j >= order.length) return;
      [order[i], order[j]] = [order[j], order[i]];
      apply(order, Number(li.dataset.line));
    });
    view.addEventListener("pointerdown", (e) => {
      const grip = e.target.closest && e.target.closest(".task-grip");
      if (!grip || (e.button !== undefined && e.button > 0)) return;
      e.preventDefault();
      e.stopPropagation();
      const li = grip.closest("li");
      const before = siblings(li).map((x) => Number(x.dataset.line));
      this._dragging = true;
      li.classList.add("task-drag");
      const move = (ev) => {
        const others = siblings(li).filter((x) => x !== li && x.offsetParent !== null);
        const ref = others.find((x) => {
          const r = x.getBoundingClientRect();
          return ev.clientY < r.top + r.height / 2;
        });
        if (ref) {
          if (li.nextSibling !== ref) ref.parentNode.insertBefore(li, ref);
        } else if (others.length) {
          const lastEl = others[others.length - 1];
          if (lastEl.nextSibling !== li) lastEl.after(li);
        }
      };
      const end = (ev) => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        li.classList.remove("task-drag");
        this._dragging = false;
        const order = siblings(li).map((x) => Number(x.dataset.line));
        if (ev.type === "pointercancel") changed();
        else if (order.join() !== before.join()) apply(order);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    });
  }

  // ---------- Live-Werte und Aktionen ----------
  // Zustand (oder Attribut) einer Entität, formatiert wie in Home Assistant. null = gibt es nicht
  _live(entity, attr) {
    const h = this._hass;
    const st = h && h.states && h.states[entity];
    if (!st) return null;
    try {
      if (attr) {
        const v = st.attributes && st.attributes[attr];
        if (v === undefined) return null;
        return String(typeof h.formatEntityAttributeValue === "function" ? h.formatEntityAttributeValue(st, attr) : v);
      }
      if (typeof h.formatEntityState === "function") return String(h.formatEntityState(st));
    } catch (_) {
      /* unten ohne Formatierung */
    }
    if (attr) return String(st.attributes[attr]);
    const u = st.attributes && st.attributes.unit_of_measurement;
    return u ? `${st.state} ${u}` : String(st.state);
  }

  // Text mit eingesetzten Live-Werten (für Titel, Vorschau, Benachrichtigung)
  _txt(text) {
    const s = String(text || "");
    return s.includes("{{") ? s.replace(EASY_LIVE_RE, (m, e, a) => this._live(e, a) ?? "–") : s;
  }

  _fillLive(root) {
    for (const b of root.querySelectorAll(".live")) this._fillLiveEl(b);
  }

  _fillLiveEl(b) {
    const { entity, attr } = b.dataset;
    const v = this._live(entity, attr);
    b.classList.toggle("missing", v === null);
    b.textContent = v === null ? "–" : v;
    const st = this._hass && this._hass.states && this._hass.states[entity];
    b.title = v === null ? this._t("liveMissing").replace("{e}", attr ? `${entity}.${attr}` : entity) : (st.attributes && st.attributes.friendly_name) || entity;
  }

  // Neue Zustände: nur geänderte Werte nachführen, ohne neu zu zeichnen
  _updateLive(old) {
    if (!this._loaded) return;
    const states = (this._hass && this._hass.states) || {};
    const changed = (e) => !old || old[e] !== states[e];
    for (const b of this.shadowRoot.querySelectorAll(".live")) if (changed(b.dataset.entity)) this._fillLiveEl(b);
    if (!this._boardEls && !this._rowEls) return;
    for (const n of this._notes) {
      if (!n.text.includes("{{")) continue;
      if (![...n.text.matchAll(EASY_LIVE_RE)].some((m) => changed(m[1]))) continue;
      for (const bc of (this._boardEls && this._boardEls.get(String(n.id))) || []) bc.fill();
      this._syncRow(n);
    }
  }

  // Klicks auf Live-Werte, Aktions-Knöpfe und Schlagwörter (überall in der Card)
  _bindContent() {
    const use = () => (this._lastUse = Date.now());
    this.shadowRoot.addEventListener("pointerdown", use, true);
    this.shadowRoot.addEventListener("keydown", use, true);
    this.shadowRoot.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest(".live, .md-action, .md-tag");
      if (!b) return;
      e.preventDefault();
      if (b.classList.contains("live")) {
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: b.dataset.entity }, bubbles: true, composed: true }));
      } else if (b.classList.contains("md-action")) {
        this._runAction(b);
      } else {
        this._openTag(b.dataset.tag);
      }
    });
    // Geladene Bilder ändern die Höhe
    this.shadowRoot.addEventListener("load", () => this._relayoutSoon(), true);
  }

  _openTag(tag) {
    if ((this._ed && this._ed.note) || this._view === "kiosk") return;
    for (const d of this.shadowRoot.querySelectorAll("dialog.sheet[open]")) d.close();
    this._filters = { ...this._noFilters(), tag };
    this._render();
  }

  _runAction(btn) {
    const act = easyAction(btn.dataset.action);
    if (!act || !this._hass) return;
    const name = `${act.domain}.${act.service}`;
    const label = btn.dataset.label || btn.textContent;
    btn.dataset.label = label;
    // Schlösser, Alarmanlage, Tore usw. erst nach einem zweiten Klick
    if (EASY_ACTION_CONFIRM.has(act.domain) && !btn.classList.contains("sure")) {
      btn.classList.add("sure");
      btn.textContent = this._t("actionSure").replace("{l}", label);
      btn._timer = setTimeout(() => {
        btn.classList.remove("sure");
        btn.textContent = label;
      }, 4000);
      return;
    }
    clearTimeout(btn._timer);
    btn.classList.remove("sure");
    btn.textContent = label;
    btn.classList.add("busy");
    Promise.resolve(this._hass.callService(act.domain, act.service, act.data, act.target))
      .then(() => this._toast(this._t("actionDone").replace("{l}", label)))
      .catch((e) => {
        console.warn("Easy Notes: Aktion fehlgeschlagen", name, e);
        this._toast(`${this._t("actionError").replace("{a}", name)}${e && e.message ? ` ${e.message}` : ""}`);
      })
      .finally(() => btn.classList.remove("busy"));
  }

  // Editor: Entität suchen und als Live-Wert oder Aktions-Knopf einfügen (ohne Code-Eingabe)
  _edInsertPanel(kind) {
    const box = this._ed.insert;
    const same = kind && !box.hidden && box.dataset.kind === kind;
    box.replaceChildren();
    box.hidden = !kind || same;
    for (const b of this._ed.dlg.querySelectorAll("[data-insert]")) b.classList.toggle("on", !box.hidden && b.dataset.insert === kind);
    if (box.hidden) return;
    box.dataset.kind = kind;
    const states = (this._hass && this._hass.states) || {};
    const nameOf = (id) => (states[id] && states[id].attributes && states[id].attributes.friendly_name) || id;
    const input = document.createElement("input");
    input.type = "text";
    input.className = "cat-input";
    input.placeholder = this._t("insSearch");
    input.setAttribute("aria-label", this._t("insSearch"));
    input.setAttribute("autocomplete", "off");
    const hits = document.createElement("div");
    hits.className = "ins-hits";
    const form = document.createElement("div");
    form.className = "ins-form";
    const insert = (md) => {
      const ta = this._ed.ta;
      const at = ta.selectionStart;
      this._edReplace(at, ta.selectionEnd, md, at + md.length, at + md.length);
      this._edInsertPanel(null);
      ta.focus();
    };
    const pick = (id) => {
      hits.replaceChildren();
      input.value = nameOf(id);
      const sel = document.createElement("select");
      sel.className = "cat-select";
      const go = this._btn({ label: this._t("insBtn"), appearance: "filled", variant: "brand", size: "s" });
      if (kind === "live") {
        sel.setAttribute("aria-label", this._t("insAttr"));
        sel.appendChild(new Option(`${this._t("insAttr")}: ${this._live(id) ?? "–"}`, ""));
        for (const [k, v] of Object.entries(states[id].attributes || {})) {
          if (/^[A-Za-z0-9_]+$/.test(k) && ["string", "number", "boolean"].includes(typeof v) && !["friendly_name", "icon", "entity_picture"].includes(k)) {
            sel.appendChild(new Option(`${k}: ${String(v).slice(0, 40)}`, k));
          }
        }
        go.addEventListener("click", () => insert(`{{${id}${sel.value ? `.${sel.value}` : ""}}}`));
        form.replaceChildren(sel, go);
        return;
      }
      const domain = id.split(".")[0];
      const services = (this._hass.services && this._hass.services[domain]) || {};
      const names = Object.keys(services).filter((s) => s !== "reload");
      const first = ["toggle", "press", "turn_on", "start", "trigger", "open_cover"].find((s) => names.includes(s)) || names[0];
      sel.setAttribute("aria-label", this._t("insAction"));
      for (const s of names) sel.appendChild(new Option((services[s] && services[s].name) || s, s));
      sel.value = first || "";
      const label = document.createElement("input");
      label.type = "text";
      label.className = "cat-input";
      label.maxLength = 60;
      label.setAttribute("aria-label", this._t("insLabel"));
      label.placeholder = this._t("insLabel");
      label.value = nameOf(id);
      if (!names.length) go.setAttribute("disabled", "");
      go.addEventListener("click", () => {
        const text = (label.value.trim() || nameOf(id)).replace(/[[\]\n]/g, "");
        if (sel.value) insert(`[${text}](action:${domain}.${sel.value}:${id})`);
      });
      form.replaceChildren(sel, label, go);
    };
    const search = () => {
      const q = input.value.trim().toLowerCase();
      form.replaceChildren();
      hits.replaceChildren();
      const skip = kind === "action" ? /^(sensor|binary_sensor|weather|sun|zone|person|device_tracker|event)\./ : /^$/;
      const words = q.split(/\s+/);
      const list = Object.keys(states)
        .filter((id) => !skip.test(id))
        .filter((id) => words.every((w) => id.includes(w) || nameOf(id).toLowerCase().includes(w)))
        .sort((a, b) => nameOf(a).localeCompare(nameOf(b), this._locale()))
        .slice(0, 8);
      for (const id of list) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "ins-hit";
        const n = document.createElement("span");
        n.textContent = nameOf(id);
        const s = document.createElement("small");
        s.textContent = `${id} · ${this._live(id) ?? "–"}`;
        b.append(n, s);
        b.addEventListener("click", () => pick(id));
        hits.appendChild(b);
      }
      if (!list.length) hits.textContent = this._t("insNone");
    };
    input.addEventListener("input", search);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        const b = hits.querySelector(".ins-hit");
        if (b) b.click();
      }
    });
    box.append(input, hits, form);
    search();
    input.focus();
  }

  // ---------- Vorlagen ----------
  async _loadTemplates() {
    try {
      const v = await this._extraGet("templates");
      this._templates = Array.isArray(v.items) ? v.items.filter((t) => t && typeof t.text === "string") : [];
    } catch (e) {
      console.warn("Easy Notes: Vorlagen nicht verfügbar", e);
      this._templates = this._templates || [];
    }
    return this._templates;
  }

  // Platzhalter in Vorlagen: {datum}/{date}, {zeit}/{time}, {kw}/{week}
  _tplText(text) {
    const d = new Date();
    const loc = this._locale();
    const day = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    day.setUTCDate(day.getUTCDate() + 4 - (day.getUTCDay() || 7)); // ISO-Woche: Donnerstag zählt
    const week = Math.ceil(((day - Date.UTC(day.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
    const date = d.toLocaleDateString(loc, { day: "2-digit", month: "2-digit", year: "numeric" });
    const time = d.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" });
    return String(text)
      .replace(/(^|[^{])\{(?:datum|date)\}/gi, `$1${date}`)
      .replace(/(^|[^{])\{(?:zeit|time)\}/gi, `$1${time}`)
      .replace(/(^|[^{])\{(?:kw|week)\}/gi, `$1${week}`);
  }

  async _openTemplates(btn) {
    if (this._pop && this._pop.btn === btn) {
      this._pop.close();
      return;
    }
    await this._loadTemplates();
    this._popup(btn, this._t("templates"), (pop, close) => {
      const use = (template) => () => {
        close();
        this._addNote({ template });
      };
      const icons = { shopping: mdiCartOutline, week: mdiCalendarWeekOutline, service: mdiWrenchOutline };
      const draw = () => {
        pop.replaceChildren(
          this._popItem(mdiNoteOutline, this._t("tplBlank"), () => {
            close();
            this._addNote();
          })
        );
        for (const t of EASY_TEMPLATES[this._lang()]) pop.appendChild(this._popItem(icons[t.icon], t.name, use(t)));
        if (!this._templates.length) return;
        const h = document.createElement("div");
        h.className = "menu-head";
        h.textContent = this._t("tplOwn");
        pop.appendChild(h);
        for (const t of this._templates) {
          const row = document.createElement("div");
          row.className = "tpl-row";
          const label = this._t("tplDelete").replace("{c}", t.name);
          const del = this._btn({ icon: mdiClose, title: label, cls: "act" });
          del.addEventListener("click", async () => {
            try {
              const v = await this._extraUpdate("templates", (c) => ({ items: (c.items || []).filter((x) => x.id !== t.id) }));
              this._templates = v.items;
              draw();
            } catch (e) {
              console.warn("Easy Notes: Vorlage nicht gelöscht", e);
              this._setError(this._t("tplError"));
            }
          });
          row.append(this._popItem(mdiFileDocumentPlusOutline, t.name, use(t)), del);
          pop.appendChild(row);
        }
      };
      draw();
    });
  }

  async _saveTemplate(note) {
    const name = easyFirstLine(note.text, 40) || this._t("emptyNote");
    // Abgehakte Punkte sind in der Vorlage wieder offen
    const text = note.text.split("\n").map((l) => l.replace(EASY_TASK_RE, "$1[ ]")).join("\n");
    const tpl = { id: easyUid(), name, text, color: note.color, categories: [...(note.categories || [])] };
    try {
      const v = await this._extraUpdate("templates", (c) => ({ items: [...(c.items || []).filter((x) => x.name !== name), tpl] }));
      this._templates = v.items;
      this._toast(this._t("tplSaved").replace("{c}", name));
    } catch (e) {
      console.warn("Easy Notes: Vorlage nicht gespeichert", e);
      this._setError(this._t("tplError"));
    }
  }

  // ---------- Papierkorb und Versionsverlauf ----------
  async _openTrash() {
    const sh = this._sheet(this._t("trash"));
    const draw = () => {
      sh.body.replaceChildren();
      sh.foot.replaceChildren();
      const hint = document.createElement("div");
      hint.className = "sheet-hint";
      hint.textContent = this._trash.length ? this._t("trashHint").replace("{d}", this._trashDays()) : this._t("trashEmpty");
      sh.body.appendChild(hint);
      for (const n of [...this._trash].sort((a, b) => String(b.deleted).localeCompare(String(a.deleted)))) {
        const row = document.createElement("div");
        row.className = "sheet-row";
        row.style.setProperty("--c", this._colorValue(n.color));
        const txt = document.createElement("div");
        txt.className = "sheet-txt";
        const lines = easyPlainLines(n.text);
        const title = document.createElement("strong");
        title.textContent = lines[0] || this._t("emptyNote");
        const info = document.createElement("small");
        const left = Math.max(0, Math.ceil((new Date(n.deleted).getTime() + this._trashDays() * 86400000 - Date.now()) / 86400000));
        info.textContent = `${this._t("trashDeletedOn").replace("{d}", this._fmtEdited({ updated: n.deleted }))} · ${this._count(left, "trashDaysLeft")}`;
        txt.append(title, lines.slice(1, 3).join(" ").slice(0, 160), info);
        const back = this._btn({ icon: mdiDeleteRestore, title: this._t("trashRestore"), size: "m" });
        back.addEventListener("click", async () => {
          await this._restore([n.id]);
          draw();
        });
        const del = this._btn({ icon: mdiDelete, title: this._t("trashForever"), size: "m", cls: "del-btn" });
        del.addEventListener("click", () => forget([n]));
        row.append(txt, back, del);
        sh.body.appendChild(row);
      }
      if (!this._trash.length) return;
      const clear = this._btn({ label: this._t("trashClear"), variant: "danger", size: "m" });
      clear.addEventListener("click", () => {
        const q = document.createElement("span");
        q.className = "ed-hint";
        q.textContent = this._t("trashClearQ");
        const no = this._btn({ label: this._t("cancel"), size: "m" });
        no.addEventListener("click", draw);
        const yes = this._btn({ label: this._t("trashForever"), appearance: "filled", variant: "danger", size: "m" });
        yes.addEventListener("click", () => forget([...this._trash]));
        sh.foot.replaceChildren(q, no, yes);
      });
      sh.foot.appendChild(clear);
    };
    const forget = async (items) => {
      try {
        await this._forget(items);
      } catch (e) {
        console.warn("Easy Notes: Papierkorb nicht geleert", e);
        this._setError(this._t("trashError"));
      }
      draw();
    };
    try {
      await this._extraChain;
      this._trash = (await this._extraGet("trash")).items || [];
    } catch (e) {
      console.warn("Easy Notes: Papierkorb nicht verfügbar", e);
      this._setError(this._t("loadError"));
    }
    draw();
  }

  async _openHistory(note) {
    const id = String(note.id);
    this._flush();
    const sh = this._sheet(this._t("history"), "wide");
    let items = [];
    try {
      await this._saveChain;
      await this._extraChain;
      items = ((await this._extraGet("history")).notes || {})[id] || [];
    } catch (e) {
      console.warn("Easy Notes: Verlauf nicht verfügbar", e);
      sh.body.textContent = this._t("historyError");
      return;
    }
    if (!items.length) {
      sh.body.textContent = this._t("historyEmpty");
      return;
    }
    const list = document.createElement("div");
    list.className = "hist-list";
    const view = document.createElement("div");
    view.className = "md hist-view";
    sh.body.classList.add("hist");
    sh.body.append(list, view);
    let cur = 0;
    const show = (i) => {
      cur = i;
      view.replaceChildren(this._mdNote(items[i].text));
      [...list.children].forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
    };
    items.forEach((v, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hist-item";
      const s = document.createElement("span");
      s.textContent = this._fmtEdited({ updated: v.t });
      const by = document.createElement("small");
      by.textContent = v.by ? this._t("by").replace("{u}", v.by) : easyFirstLine(v.text, 30);
      b.append(s, by);
      b.addEventListener("click", () => show(i));
      list.appendChild(b);
    });
    const go = this._btn({ icon: mdiHistory, label: this._t("historyRestore"), appearance: "filled", variant: "brand", size: "m" });
    go.addEventListener("click", async () => {
      const n = this._byId(id);
      if (!n) return;
      const old = { text: n.text, updated: n.updated, updated_by: n.updated_by };
      try {
        if (old.text.trim()) await this._addHistory([[id, old]]);
      } catch (e) {
        console.warn("Easy Notes: Verlauf nicht gespeichert", e);
        this._setError(this._t("historyError"));
        return;
      }
      this._histMark.set(id, Date.now()); // bisheriger Text liegt schon im Verlauf
      this._setText(n, items[cur].text);
      sh.close();
      this._render();
      this._flush();
      this._toast(this._t("historyRestored"));
    });
    sh.foot.appendChild(go);
    show(0);
  }

  // ---------- Lesemodus ----------
  _openReader(note) {
    let id = String(note.id);
    const sh = this._sheet("", "reader", () => {
      this._needsRender = false;
      this._render();
    });
    const ids = (this._view === "notes" ? this._shown() : this._sorted(this._pool())).map((n) => String(n.id));
    const step = (d) => {
      const i = ids.indexOf(id);
      for (let k = 1; k < ids.length; k++) {
        const next = ids[(i + d * k + ids.length * k) % ids.length];
        if (this._byId(next)) {
          id = next;
          draw();
          sh.body.scrollTop = 0;
          return;
        }
      }
    };
    const body = document.createElement("div");
    body.className = "md reader-md";
    const prog = document.createElement("div");
    prog.className = "prog";
    sh.body.append(body, prog);
    const draw = () => {
      const n = this._byId(id);
      if (!n) {
        sh.close();
        return;
      }
      sh.dlg.style.setProperty("--c", this._colorValue(n.color));
      sh.h.textContent = (n.categories || []).map((c) => `# ${c}`).join("  ");
      if (n.text.trim()) body.replaceChildren(this._mdNote(n.text, this._taskOpts(n, draw)));
      else body.textContent = this._t("emptyNote");
      body.classList.toggle("hide-done", !!n.hide_done);
      this._fillProgress(prog, n, draw);
      hint.textContent = this._editedText(n);
      hint.title = this._editedTitle(n);
    };
    const hint = document.createElement("span");
    hint.className = "ed-hint";
    if (!this._readOnly()) {
      // Umsortieren: immer mit der gerade gezeigten Notiz
      const proxy = {};
      for (const k of ["text", "updated", "updated_by"]) {
        Object.defineProperty(proxy, k, {
          get: () => (this._byId(id) || {})[k],
          set: (v) => {
            const n = this._byId(id);
            if (n) n[k] = v;
          },
        });
      }
      this._bindTaskDrag(body, proxy, draw);
      const edit = this._btn({ icon: mdiTextBoxEditOutline, title: this._t("openEditor"), size: "m" });
      edit.addEventListener("click", () => {
        const n = this._byId(id);
        sh.close();
        if (n) this._openEditor(n);
      });
      sh.tools.appendChild(edit);
    }
    const print = this._btn({ icon: mdiPrinterOutline, title: this._t("print"), size: "m" });
    print.addEventListener("click", () => this._print([this._byId(id)].filter(Boolean)));
    sh.tools.appendChild(print);
    sh.foot.appendChild(hint);
    if (ids.length > 1) {
      const prev = this._btn({ icon: mdiChevronLeft, title: this._t("prev"), size: "m" });
      const next = this._btn({ icon: mdiChevronRight, title: this._t("next"), size: "m" });
      prev.addEventListener("click", () => step(-1));
      next.addEventListener("click", () => step(1));
      sh.foot.append(prev, next);
      sh.dlg.addEventListener("keydown", (e) => {
        if (e.target.closest("input, .task-grip") || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
        e.preventDefault();
        step(e.key === "ArrowLeft" ? -1 : 1);
      });
    }
    draw();
  }

  // ---------- Diashow (Wandtablet) ----------
  _kioskItems() {
    const cat = String(this._config.kiosk_category || "").trim().toLowerCase();
    const list = this._sorted(this._notes.filter((n) => !n.archived && n.text.trim())).filter(
      (n) => !cat || (n.categories || []).some((c) => c.toLowerCase() === cat)
    );
    // Fällige Erinnerungen zuerst
    return [...list.filter((n) => this._isDue(n)), ...list.filter((n) => !this._isDue(n))];
  }

  _renderKiosk() {
    const box = this._elKiosk;
    if (!this._loaded) return;
    const items = this._kioskItems();
    if (!items.some((n) => String(n.id) === this._kioskId)) this._kioskId = items.length ? String(items[0].id) : null;
    const note = this._byId(this._kioskId);
    const keep = this.shadowRoot.activeElement && this.shadowRoot.activeElement.dataset ? this.shadowRoot.activeElement.dataset.k : null;
    box.replaceChildren();
    box.style.setProperty("--c", note ? this._colorValue(note.color) : "var(--primary-color)");
    const body = document.createElement("div");
    body.className = "kiosk-body md";
    const bar = document.createElement("div");
    bar.className = "kiosk-bar";
    if (!note) {
      body.textContent = this._t("kioskEmpty");
    } else {
      const draw = () => {
        body.replaceChildren(this._mdNote(note.text, { onToggle: this._taskOpts(note, draw).onToggle }));
        body.classList.toggle("hide-done", !!note.hide_done);
      };
      draw();
      if (this._isDue(note)) {
        const due = document.createElement("div");
        due.className = "kiosk-due";
        const s = document.createElement("span");
        s.textContent = this._t("due");
        due.append(this._icon(mdiBellRing), s);
        if (!this._readOnly()) {
          const later = this._btn({ icon: mdiBellSleep, label: this._t("snooze").replace("{n}", this._config.snooze_minutes), size: "m" });
          later.addEventListener("click", () => {
            this._snooze(note);
            this._render();
          });
          const done = this._btn({ icon: mdiCheck, label: this._t("done"), variant: "success", size: "m" });
          done.addEventListener("click", () => {
            this._doneReminder(note);
            this._render();
          });
          due.append(later, done);
        }
        box.appendChild(due);
      }
    }
    const mk = (k, icon, title, run) => {
      const b = this._btn({ icon, title, size: "m" });
      b.dataset.k = k;
      b.addEventListener("click", run);
      return b;
    };
    const pos = document.createElement("span");
    pos.className = "kiosk-pos";
    if (items.length > 1) pos.textContent = `${items.findIndex((n) => String(n.id) === this._kioskId) + 1} / ${items.length}`;
    const sp = document.createElement("span");
    sp.className = "spacer";
    bar.append(pos, sp);
    if (items.length > 1) {
      bar.append(
        mk("prev", mdiChevronLeft, this._t("prev"), () => this._kioskStep(-1)),
        mk("play", this._kioskPaused ? mdiPlay : mdiPause, this._t(this._kioskPaused ? "kioskPlay" : "kioskPause"), () => {
          this._kioskPaused = !this._kioskPaused;
          this._renderKiosk();
        }),
        mk("next", mdiChevronRight, this._t("next"), () => this._kioskStep(1))
      );
    }
    bar.append(mk("exit", mdiClose, this._t("kioskExit"), () => this._setView("notes")));
    box.append(body, bar);
    const again = keep && box.querySelector(`[data-k="${keep}"]`);
    if (again) again.focus();
    this._kioskStart();
  }

  _kioskStep(d) {
    const items = this._kioskItems();
    if (!items.length) return;
    const i = items.findIndex((n) => String(n.id) === this._kioskId);
    this._kioskId = String(items[(i + d + items.length) % items.length].id);
    this._renderKiosk();
  }

  // Lange Notizen laufen langsam durch und bleiben dafür länger stehen
  _kioskStart() {
    this._kioskStop();
    const body = this._elKiosk.querySelector(".kiosk-body");
    if (!body || this._kioskPaused || !this.isConnected) return;
    const over = Math.max(0, body.scrollHeight - body.clientHeight);
    const wait = 2500;
    const scroll = over > 4 ? (over / 40) * 1000 : 0;
    const time = Math.max((Number(this._config.kiosk_seconds) || 10) * 1000, scroll ? scroll + wait * 2 : 0);
    if (scroll) {
      const t0 = performance.now() + wait;
      const run = (t) => {
        if (t > t0) body.scrollTop = Math.min(over, ((t - t0) / 1000) * 40);
        if (t < t0 + scroll) this._kioskRaf = requestAnimationFrame(run);
      };
      this._kioskRaf = requestAnimationFrame(run);
    }
    if (this._kioskItems().length > 1) this._kioskTimer = setTimeout(() => this._kioskStep(1), time);
  }

  _kioskStop() {
    clearTimeout(this._kioskTimer);
    cancelAnimationFrame(this._kioskRaf);
  }

  // Neu fällige Erinnerung sofort zeigen
  _kioskDue() {
    const due = this._notes.find((n) => this._isDue(n) && !(this._kioskSeen || (this._kioskSeen = new Set())).has(`${n.id}${n.remind_at}`));
    if (!due) return;
    this._kioskSeen.add(`${due.id}${due.remind_at}`);
    if (!this._kioskItems().includes(due)) return;
    this._kioskId = String(due.id);
    this._renderKiosk();
  }

  // ---------- Drucken / PDF ----------
  // Druckansicht in einem unsichtbaren Rahmen; „Als PDF speichern“ bietet der Druckdialog des Browsers
  async _print(notes) {
    if (!notes.length) return;
    if (/Home Assistant\//.test(navigator.userAgent)) {
      this._setError(this._t("printApp"));
      return;
    }
    const title = notes.length === 1 ? easyFirstLine(this._txt(notes[0].text), 80) : this._elTitle.textContent;
    const frame = document.createElement("iframe");
    frame.className = "print-frame";
    frame.setAttribute("aria-hidden", "true");
    try {
      this.shadowRoot.appendChild(frame);
      const doc = frame.contentDocument;
      doc.title = title || this._t("title");
      const css = doc.createElement("style");
      css.textContent = EASY_PRINT_CSS;
      doc.head.appendChild(css);
      if (notes.length > 1) {
        const h = doc.createElement("h1");
        h.className = "doc";
        h.textContent = doc.title;
        doc.body.appendChild(h);
      }
      for (const n of notes) {
        const art = document.createElement("article");
        art.style.setProperty("--c", EASY_PRINT_COLORS[n.color] || (EASY_HEX_RE.test(String(n.color)) ? n.color : "#38bdf8"));
        art.appendChild(this._mdNote(n.text));
        const meta = [
          (n.categories || []).map((c) => `# ${c}`).join("  "),
          n.remind_at && this._remindersOn() ? `${this._t("mdReminder")}: ${this._fmtReminder(n.remind_at)}` : "",
          this._editedTitle(n),
        ].filter(Boolean);
        const f = document.createElement("footer");
        f.textContent = meta.join(" · ");
        art.appendChild(f);
        // Bilder brauchen ihre signierte Adresse, bevor sie in die Druckansicht kommen
        await Promise.all(
          [...art.querySelectorAll("img[data-media-path]")].map((img) =>
            this._signMedia(img.dataset.mediaPath)
              .then((url) => (img.src = new URL(url, location.href).href))
              .catch(() => {})
          )
        );
        for (const img of art.querySelectorAll("img")) img.loading = "eager";
        doc.body.appendChild(doc.adoptNode(art));
      }
      const imgs = [...doc.images].filter((i) => i.src && !i.complete);
      await Promise.race([
        Promise.all(imgs.map((i) => new Promise((r) => (i.onload = i.onerror = r)))),
        new Promise((r) => setTimeout(r, 8000)),
      ]);
      // Der Browser schlägt den Seitentitel als Dateinamen vor
      const old = document.title;
      document.title = doc.title;
      const end = () => {
        document.title = old;
        setTimeout(() => frame.remove(), 500);
      };
      frame.contentWindow.addEventListener("afterprint", end, { once: true });
      setTimeout(() => frame.isConnected && end(), 60000);
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } catch (e) {
      console.warn("Easy Notes: Drucken fehlgeschlagen", e);
      frame.remove();
      this._setError(this._t("printError"));
    }
  }

  // ---------- QR-Code ----------
  _openQr(note) {
    const sh = this._sheet(this._t("qr"), "qr-sheet");
    const enc = new TextEncoder();
    const full = this._txt(note.text)
      .replace(/^((?:\s*>\s?)*\s*)(?:[-*+]|\d+[.)])\s+\[ \]\s?/gm, "$1☐ ")
      .replace(/^((?:\s*>\s?)*\s*)(?:[-*+]|\d+[.)])\s+\[[xX]\]\s?/gm, "$1☑ ")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]*)\]\(action:[^)]*\)/g, "$1")
      .replace(/\[([^\]]*)\]\(([^)]*)\)/g, "$1 ($2)")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/\*\*|__|~~|`/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    let text = full || this._t("emptyNote");
    while (enc.encode(text).length > EASY_QR_MAX_BYTES) text = [...text].slice(0, -Math.max(1, Math.ceil((enc.encode(text).length - EASY_QR_MAX_BYTES) / 4))).join("");
    const m = easyQr([...enc.encode(text)]);
    const size = m.length + 8;
    const svg = easySvg("svg", "qr");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "QR-Code");
    const bg = easySvg("rect");
    bg.setAttribute("width", size);
    bg.setAttribute("height", size);
    bg.setAttribute("fill", "#fff");
    const path = easySvg("path");
    path.setAttribute("d", m.flatMap((r, y) => r.map((d, x) => (d ? `M${x + 4} ${y + 4}h1v1h-1z` : ""))).join(""));
    path.setAttribute("fill", "#000");
    svg.append(bg, path);
    const hint = document.createElement("div");
    hint.className = "sheet-hint";
    hint.textContent = this._t("qrHint");
    sh.body.append(svg, hint);
    if (text !== full && full) {
      const cut = document.createElement("div");
      cut.className = "sheet-hint warn";
      cut.textContent = this._t("qrCut");
      sh.body.appendChild(cut);
    }
  }

  // ---------- Tastenkürzel und Wischen ----------
  _shortcut(e) {
    if (this._config.shortcuts === false || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const key = e.key.toLowerCase();
    if (key !== "n" && key !== "/") return;
    if (!this._loaded || this._sheets || this._pop || this._boardMenu || (this._ed && this._ed.note) || this._view === "kiosk") return;
    // Nicht beim Tippen und nicht in geöffneten Dialogen von Home Assistant
    let a = document.activeElement;
    while (a && a.shadowRoot && a.shadowRoot.activeElement) a = a.shadowRoot.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
    const path = e.composedPath ? e.composedPath() : [];
    if (path.some((x) => x.tagName && /DIALOG/.test(x.tagName))) return;
    if (!this.getClientRects().length) return; // nur eine sichtbare Card reagiert
    if (key === "n") {
      if (this._readOnly() || this._archive) return;
      e.preventDefault();
      this._addNote({ fresh: true });
    } else if (this._config.show_search !== false) {
      e.preventDefault();
      this._elSearch.focus();
      this._elSearch.select();
    }
  }

  // Touch: nach links wischen = archivieren (im Archiv: zurückholen), nach rechts = löschen
  _bindSwipe(el, note) {
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch" || this._sel || this._dragging) return;
      if (e.target.closest("textarea, input, .handle, .task-grip, .table-wrap, pre, .panel")) return;
      const x0 = e.clientX;
      const y0 = e.clientY;
      let on = false;
      let dx = 0;
      const hint = document.createElement("div");
      hint.className = "swipe-hint";
      const need = () => Math.max(90, el.offsetWidth * 0.4);
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        dx = ev.clientX - x0;
        const dy = ev.clientY - y0;
        if (!on) {
          if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
            stop();
            return;
          }
          if (Math.abs(dx) < 16 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          on = true;
          this._dragging = true;
          el.classList.add("swiping");
          el.appendChild(hint);
        }
        const left = dx < 0;
        hint.className = `swipe-hint ${left ? "left" : "right"}${Math.abs(dx) > need() ? " ready" : ""}`;
        hint.replaceChildren(this._icon(left ? (note.archived ? mdiArchiveArrowUpOutline : mdiArchiveArrowDownOutline) : mdiDelete));
        el.style.transform = `translateX(${dx}px)`;
      };
      const stop = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
      };
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        stop();
        if (!on) return;
        this._dragging = false;
        el.classList.remove("swiping");
        el.style.transform = "";
        hint.remove();
        // Der Klick nach dem Wischen soll die Notiz nicht zum Bearbeiten öffnen
        const block = (c) => {
          c.stopPropagation();
          c.preventDefault();
        };
        el.addEventListener("click", block, { capture: true, once: true });
        setTimeout(() => el.removeEventListener("click", block, { capture: true }), 50);
        const n = this._byId(note.id);
        if (ev.type !== "pointerup" || !n || Math.abs(dx) <= need()) return;
        if (dx < 0) this._archiveNotes([n], !n.archived);
        else if (this._trashDays() || !this._ownImagesOf(n).length) this._deleteNotes([n]);
        else el.querySelector(".del-btn").click(); // ohne Papierkorb: Rückfrage wegen der Bilder
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    });
  }

  // ---------- Kalender ----------
  _calEntity() {
    return this._remindersOn() && !this._readOnly() ? this._config.reminder_calendar || null : null;
  }

  // Termin zur Erinnerung anlegen, ändern oder entfernen (nacheinander, damit nichts doppelt entsteht)
  _calSync(note) {
    if (!this._calEntity() && !note.cal) return Promise.resolve();
    const id = note.id;
    this._calChain = (this._calChain || Promise.resolve()).then(() => this._calApply(id)).catch(() => {});
    return this._calChain;
  }

  // Titel der Notiz geändert: Termin nachziehen
  _calTouch(note) {
    if (note.cal && note.cal.s !== this._calTitle(note)) this._calSync(note);
  }

  _calTitle(note) {
    return easyFirstLine(this._txt(note.text), 100) || this._t("title");
  }

  async _calApply(id) {
    const n = this._byId(id);
    if (!n) return;
    const e = this._calEntity();
    let at = n.remind_base || n.remind_at;
    // Termine in der Vergangenheit nicht eintragen, eine Serie beginnt beim nächsten Termin
    if (at && new Date(at).getTime() < Date.now() - 60000) {
      const next = n.repeat && easyNextRemind(at, n.repeat, n.repeat_day);
      at = next ? next.toISOString() : null;
    }
    const want = e && at && !n.archived ? { e, t: at, s: this._calTitle(n), r: n.repeat || "" } : null;
    const old = n.cal;
    if (old && want && old.e === want.e && old.s === want.s && old.r === want.r && (old.t === want.t || want.r)) {
      if (old.t === want.t) return;
      // Serie läuft schon: nur ein anderer Rhythmus-Anfang wäre eine Änderung
      if (n.repeat && !this._calMoved(old, want, n)) return;
    }
    if (old) {
      await this._calRemove(old, id);
      const m = this._byId(id);
      if (m) delete m.cal;
      this._scheduleSave();
    }
    if (!want) return;
    const start = new Date(want.t);
    const event = {
      summary: want.s,
      description: `${this._txt(n.text).trim().slice(0, 1000)}\n\nEasy Notes (easy-notes:${id})`,
      dtstart: start.toISOString(),
      dtend: new Date(start.getTime() + 30 * 60000).toISOString(),
    };
    if (n.repeat) event.rrule = easyRrule(n.repeat, n.repeat_day);
    try {
      await this._hass.callWS({ type: "calendar/event/create", entity_id: e, event });
      const m = this._byId(id);
      if (m) {
        m.cal = want;
        this._scheduleSave();
      }
    } catch (err) {
      console.warn("Easy Notes: Termin nicht angelegt", err);
      this._setError(`${this._t("calError")}${err && err.message ? ` (${err.message})` : ""}`);
    }
  }

  // Liegt der neue Termin nicht auf der bestehenden Serie?
  _calMoved(old, want, n) {
    let d = new Date(old.t);
    const goal = new Date(want.t).getTime();
    for (let i = 0; i < 20000 && d.getTime() < goal; i++) d = easyAddRepeat(d, n.repeat, n.repeat_day);
    return d.getTime() !== goal;
  }

  // Termin im Kalender finden (über die Notiz-ID in der Beschreibung) und löschen
  async _calRemove(cal, id) {
    try {
      const t = new Date(cal.t).getTime();
      const iso = (ms) => encodeURIComponent(new Date(ms).toISOString());
      const list = await this._hass.callApi("GET", `calendars/${cal.e}?start=${iso(t - 86400000)}&end=${iso(t + 86400000)}`);
      const uids = new Set((list || []).filter((x) => x.uid && String(x.description || "").includes(`(easy-notes:${id})`)).map((x) => x.uid));
      for (const uid of uids) await this._hass.callWS({ type: "calendar/event/delete", entity_id: cal.e, uid });
    } catch (e) {
      console.warn("Easy Notes: Termin nicht entfernt", e);
      this._setError(this._t("calDelError"));
    }
  }

  // ---------- Erinnerungen ----------
  // Alle 10 s: aufgeschobenes Neuzeichnen nachholen und ca. jede Minute still nachladen,
  // damit eine lange offene Card (z. B. Wandtablet) aktuell bleibt
  _heartbeat() {
    if (this._needsRender && !this._busy()) {
      this._needsRender = false;
      this._render();
    }
    this._ticks = (this._ticks || 0) + 1;
    if (this._ticks % 6 === 0 && this._loaded && document.visibilityState !== "hidden") this._load({ silent: true });
    // Diashow als Startansicht: kommt nach einer Pause ohne Bedienung von selbst zurück
    if (
      this._config.default_view === "kiosk" && this._view !== "kiosk" && !this._busy() && !this._sheets && !this._pop &&
      Date.now() - this._lastUse > EASY_KIOSK_RETURN
    ) {
      this._archive = false;
      this._setView("kiosk");
    }
    this._tick();
  }

  _tick() {
    if (!this._loaded || this._dragging) return;
    for (const rec of this._noteEls.values()) if (rec.ago) rec.ago(); // "vor 5 Min." nachführen
    if (!this._remindersOn()) {
      this._updateBadge();
      return;
    }
    for (const n of this._notes) {
      if (!n.remind_at) continue;
      const due = this._isDue(n);
      const rec = this._noteEls.get(String(n.id));
      if (rec && rec.due !== due) rec.refresh();
      const row = this._rowEls && this._rowEls.get(String(n.id));
      if (row && row.classList.contains("due") !== due) this._syncRow(n);
      for (const bc of (this._boardEls && this._boardEls.get(String(n.id))) || []) {
        if (bc.el.classList.contains("due") !== due) bc.fill();
      }
      if (due && this._config.sidebar_notification && !n.notified) this._notify(n);
    }
    if (this._view === "kiosk") this._kioskDue();
    if (this._graph && this._view === "graph") this._graph.refreshStates();
    this._updateBadge();
  }

  // Nur-lesen-Benutzer können "benachrichtigt" nicht speichern. Damit eine weggeklickte
  // Benachrichtigung nicht bei jedem Öffnen wiederkommt, merkt sich das der Browser.
  _notifiedKey(n) {
    return `easy-notes:notified:${this._storageKey}:${n.id}:${n.remind_at}`;
  }

  _notifiedLocally(n) {
    try {
      return window.localStorage.getItem(this._notifiedKey(n)) === "1";
    } catch (_) {
      return false;
    }
  }

  _notify(n) {
    const id = String(n.id);
    if (!this._hass || this._notifying.has(id) || this._notifyFailed.has(id)) return;
    const ro = this._readOnly();
    if (ro && this._notifiedLocally(n)) return;
    this._notifying.add(id);
    const message = this._txt(n.text || "").trim().slice(0, 500) || this._t("emptyNote");
    Promise.resolve(
      this._hass.callService("persistent_notification", "create", {
        title: this._t("notifyTitle"),
        message,
        notification_id: `easy_note_${id}`,
      })
    )
      .then(() => {
        n.notified = true;
        if (ro) {
          try {
            window.localStorage.setItem(this._notifiedKey(n), "1");
          } catch (_) {
            /* Speicher nicht verfügbar */
          }
        }
        this._scheduleSave();
      })
      .catch((e) => {
        console.warn("Easy Notes: Benachrichtigung fehlgeschlagen", e);
        this._notifyFailed.add(id);
        this._setError(this._t("notifyError"));
      })
      .finally(() => this._notifying.delete(id));
  }

  _dismissSidebar(n) {
    if (!n.notified || !this._hass) return;
    Promise.resolve(
      this._hass.callService("persistent_notification", "dismiss", {
        notification_id: `easy_note_${n.id}`,
      })
    ).catch(() => {});
  }

  // ---------- Laden / Speichern ----------
  async _load({ silent = false } = {}) {
    if (!this._hass || this._loading) return;
    if (silent && (!this._loaded || this._inUse())) return; // nicht während getippt oder gespeichert wird

    this._loading = true;
    const key = this._storageKey;
    const mode = this._storageMode || EASY_DEFAULTS.storage;
    let stale = false;
    try {
      const type = mode === "shared" ? "frontend/get_system_data" : "frontend/get_user_data";
      const res = await this._hass.callWS({ type, key });
      if (key !== this._storageKey || mode !== (this._storageMode || EASY_DEFAULTS.storage)) {
        stale = true;
      } else if (silent && this._inUse()) {
        // Während des Abrufs wurde bearbeitet: Ergebnis verwerfen
      } else {
        const v = res && res.value;
        const notes = this._filterVisible(v && Array.isArray(v.notes) ? v.notes.map((n) => this._normalize(n)) : []);
        const catList = easyCleanCatList(v && v.categories);
        const changed =
          !this._loaded ||
          notes.map(easyNoteSig).join("\n") !== this._notes.map(easyNoteSig).join("\n") ||
          JSON.stringify(catList) !== JSON.stringify(this._catList);
        this._loaded = true;
        this._setError(null);
        // Stand des Speichers merken: Grundlage für das Zusammenführen beim nächsten Speichern
        this._base = { notes: easyClone(notes), cats: [...catList] };
        if (changed) {
          this._notes = notes;
          this._catList = catList;
          this._needsRender = false;
          this._render();
        }
        if (mode === "shared" && !silent) this._offerMigrate(key);
        if (!silent && !this._readOnly()) this._purgeTrash();
      }
    } catch (e) {
      console.warn("Easy Notes: Laden fehlgeschlagen", e);
      if (!silent) this._setError(this._isUnknownCommand(e) ? this._t("sharedUnsupported") : this._t("loadError"));
    } finally {
      this._loading = false;
    }
    if (stale) this._load();
  }

  _scheduleSave() {
    if (!this._loaded || this._readOnly()) return;
    this._dirty = true;
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._flush(), 600);
  }

  _flush() {
    clearTimeout(this._saveTimer);
    this._saveTimer = null;
    if (!this._dirty || !this._hass || !this._loaded) return this._saveChain;
    this._dirty = false;

    const key = this._storageKey;
    const hass = this._hass;
    const mode = this._storageMode || EASY_DEFAULTS.storage;
    const getType = mode === "shared" ? "frontend/get_system_data" : "frontend/get_user_data";
    const setType = mode === "shared" ? "frontend/set_system_data" : "frontend/set_user_data";
    // Falls bis zum Speichern der Speicherort wechselt: Stand von jetzt verwenden
    const fallback = { notes: easyClone(this._notes), cats: [...this._catList], base: this._base };
    const isLive = () => key === this._storageKey && mode === (this._storageMode || EASY_DEFAULTS.storage);
    // Ab jetzt gilt ein Speichervorgang als ausstehend: stilles Nachladen wartet
    this._saving = (this._saving || 0) + 1;

    // Speichervorgänge nacheinander ausführen, damit sie nicht überholen
    this._saveChain = this._saveChain
      .then(async () => {
        const live = isLive();
        // Erst beim Ausführen erfassen, damit vorherige Speichervorgänge schon eingerechnet sind
        const local = live ? easyClone(this._notes) : fallback.notes;
        const localCats = live ? [...this._catList] : fallback.cats;
        const base = (live ? this._base : fallback.base) || { notes: local, cats: localCats };

        // Aktuellen Stand lesen und zusammenführen, statt blind zu überschreiben:
        // Notizen, die inzwischen auf einem anderen Gerät/Browser angelegt oder geändert
        // wurden, bleiben so erhalten. Schlägt das Lesen fehl, wird nicht geschrieben.
        const res = await hass.callWS({ type: getType, key });
        const rv = res && res.value;
        const rNotes = rv && Array.isArray(rv.notes) ? rv.notes.map((n) => this._normalize(n)) : [];
        // Ältere Card-Versionen speichern keine Kategorienliste: dann bisherige behalten
        const rCats = rv && Array.isArray(rv.categories) ? easyCleanCatList(rv.categories) : base.cats;
        const value = {
          notes: easyMergeNotes(base.notes, local, rNotes),
          categories: easyMergeCatList(base.cats, localCats, rCats),
        };
        await hass.callWS({ type: setType, key, value });
        if (live && isLive()) {
          this._base = { notes: easyClone(value.notes), cats: [...value.categories] };
          this._applyMerged(local, localCats, value);
          this._recordHistory(base.notes, local, rNotes);
        }
      })
      .then(() => this._setError(null))
      .catch((e) => {
        console.error("Easy Notes: Speichern fehlgeschlagen", e);
        this._dirty = true; // nächste Änderung versucht es erneut
        let msg = this._t("saveError");
        if (this._isUnknownCommand(e)) msg = this._t("sharedUnsupported");
        else if (e && e.code === "unauthorized") msg = this._t("sharedNoAdmin");
        this._setError(msg);
      })
      .finally(() => {
        this._saving = Math.max(0, (this._saving || 0) - 1);
      });
    return this._saveChain;
  }

  // Ergebnis des Zusammenführens übernehmen. Seit dem Speichern Bearbeitetes bleibt erhalten,
  // vorhandene Notiz-Objekte werden an Ort und Stelle aktualisiert (offene Editoren behalten sie).
  _applyMerged(sentNotes, sentCats, merged) {
    const next = easyMergeNotes(sentNotes, this._notes, merged.notes);
    const cur = new Map(this._notes.map((n) => [String(n.id), n]));
    let changed = next.length !== this._notes.length;
    const out = next.map((r, i) => {
      const ex = cur.get(String(r.id));
      if (ex !== this._notes[i]) changed = true;
      if (!ex) return JSON.parse(JSON.stringify(r));
      if (ex !== r && easyNoteSig(ex) !== easyNoteSig(r)) {
        for (const k of Object.keys(ex)) delete ex[k];
        Object.assign(ex, JSON.parse(JSON.stringify(r)));
        changed = true;
      }
      return ex;
    });
    const cats = easyMergeCatList(sentCats, this._catList, merged.categories);
    if (cats.join("\n") !== this._catList.join("\n")) changed = true;
    this._notes = out;
    this._catList = cats;
    if (changed) this._renderSoon();
  }

  // Neu zeichnen, aber nicht mitten im Tippen oder Ziehen
  _busy() {
    return this._dragging || this._graphBusy() || this._typing() || !!(this._ed && this._ed.note) || !!this._boardMenu;
  }

  _typing() {
    const a = this.shadowRoot.activeElement;
    return !!a && (/^(TEXTAREA|SELECT)$/.test(a.tagName) || (a.tagName === "INPUT" && a.type !== "checkbox") || a.isContentEditable);
  }

  // Stilles Nachladen jetzt nicht: es wird gespeichert, getippt oder gerade bedient. Ein nur
  // angetippter Knopf zählt nach einer Minute nicht mehr (sonst bliebe ein Wandtablet stehen)
  _inUse() {
    if (this._dirty || this._saveTimer || this._saving || this._busy() || this._sheets || this._pop) return true;
    return !!this.shadowRoot.activeElement && Date.now() - this._lastUse < 60000;
  }

  // Im Netz wird gerade gezogen oder gezoomt
  _graphBusy() {
    const g = this._graph;
    return !!g && this._view === "graph" && (!!g.drag || !!g.pinch || !!g.pan);
  }

  _renderSoon() {
    if (this._busy()) {
      this._needsRender = true;
      return;
    }
    this._needsRender = false;
    this._render();
  }

  _isUnknownCommand(e) {
    return !!e && (e.code === "unknown_command" || /unknown command/i.test(String(e.message || "")));
  }

  // Persönliche Notizen (gleicher Schlüssel), die im gemeinsamen Speicher fehlen, zur Übernahme
  // anbieten – nicht nur, wenn der gemeinsame Speicher leer ist. Wer schon Notizen im gemeinsamen
  // Speicher hatte, bekam früher keinen Hinweis, und die älteren Notizen wirkten verschwunden.
  async _offerMigrate(key) {
    if (!this._hass || this._storageMode !== "shared") return;
    this._migrateDone = this._migrateDone || new Set();
    if (this._migrateDone.has(key)) return;
    const uiKey = `${key}__migrate`;
    let mine = [];
    let mineCats = [];
    let dismissed = new Set();
    try {
      const [res, ui] = await Promise.all([
        this._hass.callWS({ type: "frontend/get_user_data", key }),
        Promise.resolve(this._hass.callWS({ type: "frontend/get_user_data", key: uiKey })).catch(() => null),
      ]);
      const v = res && res.value;
      mine = v && Array.isArray(v.notes) ? v.notes.map((n) => this._normalize(n)) : [];
      mineCats = easyCleanCatList(v && v.categories);
      const d = ui && ui.value;
      if (d && Array.isArray(d.dismissed)) dismissed = new Set(d.dismissed.map(String));
    } catch (_) {
      return;
    }
    if (this._storageMode !== "shared" || this._storageKey !== key || this._migrateDone.has(key)) return;
    const haveIds = new Set(this._notes.map((n) => String(n.id)));
    const haveText = new Set(this._notes.map((n) => n.text.trim()));
    const missing = mine.filter(
      (n) => n.text.trim() && !haveIds.has(String(n.id)) && !haveText.has(n.text.trim()) && !dismissed.has(String(n.id))
    );
    if (!missing.length) return;

    const ro = this._readOnly();
    const empty = !this._notes.length;
    const count = this._count(missing.length, "nNotes");
    const box = this._elMigrate;
    box.replaceChildren();
    const text = document.createElement("span");
    text.className = "migrate-text";
    text.textContent = this._t(ro ? "migrateRo" : empty ? "migrateText" : "migrateTextSome").replace("{n}", count);
    const skip = this._btn({ label: this._t(empty && !ro ? "migrateDismiss" : "migrateHide"), size: "s" });
    skip.addEventListener("click", () => {
      this._migrateDone.add(key);
      this._hideMigrate();
      // Entscheidung pro Benutzer merken, damit der Hinweis nicht bei jedem Laden kommt
      const value = { dismissed: [...new Set([...dismissed, ...missing.map((n) => String(n.id))])] };
      Promise.resolve(this._hass.callWS({ type: "frontend/set_user_data", key: uiKey, value })).catch(() => {});
    });
    box.append(text, skip);
    if (!ro) {
      const go = this._btn({
        label: this._t(empty ? "migrateBtn" : "migrateBtnSome"),
        appearance: "filled",
        variant: "brand",
        size: "s",
      });
      go.addEventListener("click", () => {
        this._migrateDone.add(key);
        this._hideMigrate();
        if (this._storageKey !== key || this._readOnly()) return;
        const have = new Set(this._notes.map((n) => String(n.id)));
        const add = missing.filter((n) => !have.has(String(n.id)));
        if (!add.length) return;
        this._notes = [...this._notes, ...add];
        this._catList = easyCleanCatList([...this._catList, ...mineCats]);
        this._render();
        this._scheduleSave();
        this._flush();
        this._setMessage(this._t("migrated").replace("{n}", this._count(add.length, "nNotes")));
      });
      box.append(go);
    }
    box.hidden = false;
  }

  _hideMigrate() {
    if (!this._elMigrate) return;
    this._elMigrate.hidden = true;
    this._elMigrate.replaceChildren();
  }
}

if (!customElements.get("easy-notes-card-editor")) {
  customElements.define("easy-notes-card-editor", EasyNotesCardEditor);
}
if (!customElements.get("easy-notes-card")) {
  customElements.define("easy-notes-card", EasyNotesCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "easy-notes-card")) {
  window.customCards.push({
    type: "easy-notes-card",
    name: "Easy Notes",
    preview: true,
    description: "Notizen mit Markdown, Kategorien, Farben, Erinnerungen, Netzansicht und Markdown-Export.",
  });
}

console.info(
  `%c EASY-NOTES-CARD %c v${EASY_NOTES_VERSION} `,
  "color:#1a1300;background:#f2b33d;font-weight:700;border-radius:4px 0 0 4px;padding:2px 4px",
  "color:#f2b33d;background:#2a2f38;font-weight:700;border-radius:0 4px 4px 0;padding:2px 4px"
);
