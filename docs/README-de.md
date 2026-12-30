[![hacs_badge](https://img.shields.io/badge/HACS-Custom-blue.svg)](https://github.com/hacs/plugin)
[![HACS validation](https://img.shields.io/github/actions/workflow/status/jayjojayson/easy-notes-card/validate.yml?label=HACS%20Validation)](https://github.com/jayjojayson/easy-notes-card/actions?query=workflow%3Avalidate)
[![GitHub release](https://img.shields.io/github/release/jayjojayson/easy-notes-card?include_prereleases=&sort=semver&color=blue)](https://github.com/jayjojayson/easy-notes-card/releases)
![Downloads](https://img.shields.io/github/downloads/jayjojayson/easy-notes-card/total?label=Downloads&color=blue)
[![README English](https://img.shields.io/badge/README-EN-orange)](https://github.com/jayjojayson/easy-notes-card/blob/main/README.md)
[![Support](https://img.shields.io/badge/%20-Support%20Me-steelblue?style=flat&logo=paypal&logoColor=white)](https://www.paypal.me/quadFlyerFW)
[![Stars](https://img.shields.io/github/stars/jayjojayson/easy-notes-card)](https://github.com/jayjojayson/easy-notes-card/stargazers)


# Easy Notes Card

📝 Die Easy Notes Card ist eine Notiz-Card für Home Assistant. Schreibe schnelle Notizen direkt auf dein Dashboard – mit Markdown, Farben, Kategorien, Erinnerungen, Verschieben per Drag & Drop und einer Netzansicht, die deine Notizen über ihre Kategorien miteinander verbindet.

Die Notizen liegen im Speicher von Home Assistant auf dem Server – **gemeinsam für alle Benutzer** (Standard) oder pro Benutzerkonto – und sind damit auf jedem Gerät verfügbar. Keine Helfer-Entitäten, keine zusätzliche Integration, kein YAML nötig.

Wenn dir die Card gefällt, freue ich mich über einen Stern ⭐. 🤗

<img width="49%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-2.png" /> <img width="49%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-screenshot.png" />  <img width="50%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card.png" /> <img width="49%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-3d.png" /> 

### ✨ Features

**Notizen**
- **Schnelle Notizen**: Mit einem Tipp eine Notiz anlegen und sofort lostippen. Notiz antippen zum Bearbeiten an Ort und Stelle oder im großen Editor öffnen.
- **Markdown-Editor**: Formatierungsleiste (Überschriften, fett, kursiv, durchgestrichen, Code, Aufzählungen, nummerierte Listen, Checklisten, Zitate, Codeblöcke, Links, Trennlinien), Live-Vorschau und Tastenkürzel (`Strg+B`, `Strg+I`, `Strg+K`, `Strg+S`).
- **Farben**: 8 Notizfarben, die dem Home-Assistant-Theme folgen – pro Notiz wählbar oder zufällig von der Card gesetzt.
- **Kategorien**: Gib deinen Notizen bis zu 12 Kategorien und filtere die Liste mit einem Tipp.
- **Suche**: Finde Notizen sofort im gesamten Text.
- **Drag & Drop**: Bringe Notizen in jede Reihenfolge – mit Maus, Touch oder Pfeiltasten.
- **Vier Darstellungen**: Kacheln, gestapelt (lückenlos), kompakt (nur Titel, antippen klappt auf) und – bei breiten Cards – eine Listenansicht.
- **Checklisten-Werkzeuge**: Fortschrittsbalken, Erledigte ausblenden oder ans Ende sortieren, alle Haken entfernen, Punkte per Griff verschieben.
- **Anheften**: Angeheftete Notizen bleiben immer oben, im Board am Anfang ihrer Zeile.
- **Vorlagen**: Der Pfeil neben *Neu* legt eine Einkaufsliste, einen Wochenplan oder ein Wartungsprotokoll an. Jede Notiz lässt sich als eigene Vorlage speichern; `{datum}`, `{zeit}` und `{kw}` werden ausgefüllt.
- **Lesemodus, Drucken / PDF und QR-Code**: Notiz in voller Größe öffnen, drucken (*Als PDF speichern* im Druckdialog des Browsers) oder ihren Text als QR-Code fürs Handy anzeigen.
- **Wer hat was geändert**: Gemeinsame Notizen zeigen, wer sie wann zuletzt geändert hat.

**Papierkorb, Archiv und Versionsverlauf**
- **Papierkorb**: Gelöschte Notizen bleiben 30 Tage (einstellbar) im Papierkorb und lassen sich wiederherstellen – oder direkt mit *Rückgängig*.
- **Archiv**: Erledigte Notizen weglegen, ohne sie zu löschen. Erinnerungen archivierter Notizen ruhen.
- **Versionsverlauf**: Die letzten 10 Stände jeder Notiz ansehen und zurückholen.

**Live-Werte und Aktionen aus Home Assistant**
- **Live-Werte**: `{{sensor.wohnzimmer_temperatur}}` zeigt den aktuellen Zustand direkt in der Notiz, `{{climate.bad.current_temperature}}` ein Attribut. Ein Klick öffnet die Entität.
- **Aktionen**: `[Licht an](action:light.turn_on:light.flur)` wird zu einem Knopf. Schlösser, Tore und Rollläden, Alarmanlagen und System-Aktionen verlangen einen zweiten Klick.
- Nichts davon musst du tippen: Die Leiste im Editor hat für beides einen Knopf mit Entitäten-Suche.

**Sortieren, filtern, auswählen**
- **Sortieren und filtern** (Knopf neben der Suche): eigene Reihenfolge, neueste, zuletzt geändert, Erinnerung, Farbe oder alphabetisch; Filter nach Farbe, Erinnerung, Bildern, offenen Punkten, angeheftet und #Schlagwörtern.
- **#Schlagwörter** im Text sind anklickbar und filtern die Notizen.
- **Mehrere auswählen** und auf einmal verschieben, einfärben, anheften, archivieren, exportieren, drucken oder löschen.

**Board-Ansicht**
- **Eine Zeile pro Kategorie**: Notizen erscheinen als kompakte Karten in einer Zeile je Kategorie – wie ein Aufgaben-Board (z. B. *In Arbeit*, *Prio A*, *Prio B*).
- **Werkzeuge an jeder Karte**: Der ☰-Knopf an einer Karte öffnet Kategorien, Erinnerung, Farbe, Sichtbarkeit und Löschen – ohne die Ansicht zu wechseln.
- **Karten umbrechen** (`board_wrap`): Alle Karten einer Kategorie in mehreren Reihen statt seitlich scrollen – praktisch auf dem Handy.
- **Drag & Drop zwischen Kategorien**: Karte nach links/rechts ziehen ändert die Reihenfolge, in eine andere Zeile ziehen wechselt die Kategorie. Mit Maus, Touch (Griff) und Tastatur.
- **Kategorien vorab festlegen**: Kategorien auch ohne Notiz anlegen und die Zeilen nach oben und unten sortieren.
- **Kategorien auswählen oder ergänzen lassen**: An der Notiz oder im Markdown-Editor-Popup eine vorhandene Kategorie aus dem Auswahlfeld wählen oder beim Tippen automatisch ergänzen lassen – keine Doppelungen mehr.

<img width="49%" height="auto" alt="easy-notes-card-board" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-board.png" />

**Screenshots & Bilder**
- **Screenshots einfügen** mit Strg+V direkt in eine Notiz, über den Bild-Knopf im Editor oder per Bilddatei ins Textfeld ziehen.
- Bilder liegen im Medienordner von Home Assistant im Unterordner **Easy Notes Pictures**, in der Notiz steht nur der Verweis. Hochladen können nur Administratoren, anzeigen alle. Board-Karten zeigen das erste Bild als Vorschau.
- **Löschen einer Notiz löscht ihre Bilder** im Medienordner mit (Bilder, die eine andere Notiz noch verwendet, bleiben erhalten). Mit Papierkorb passiert das erst, wenn die Notiz endgültig gelöscht wird; ohne Papierkorb kommt bei Notizen mit Bildern vorher eine Rückfrage.
- **Mit Bildern exportieren (ZIP)** legt die Bilder in einen Ordner `images/` im ZIP; beim Import eines solchen ZIP werden sie wieder hochgeladen.

**Netzansicht**
- **Notizen als Netz**: Kategorien und Notizen werden als verbundenes Netz dargestellt. Notizen mit gemeinsamer Kategorie sind verknüpft – verschieben, zoomen (Mausrad, Buttons oder Pinch auf Touchscreens) und alles einpassen.
- **Schneller Zugriff**: Ein Doppelklick öffnet eine Notiz oder zeigt alle Notizen einer Kategorie.

**Erinnerungen**
- **Erinnerung pro Notiz**: Datum und Uhrzeit wählen oder die Kurzwahlen *In 15 Min*, *In 1 Std* und *Morgen 09:00* nutzen.
- **Wiederholen**: täglich, Montag bis Freitag, wöchentlich, alle 2 Wochen, monatlich oder jährlich. *Erledigt* springt auf den nächsten Termin.
- **Kalender** (`reminder_calendar`): trägt auf Wunsch jede Erinnerung in einen Home-Assistant-Kalender ein (z. B. *Lokaler Kalender*) – damit funktionieren auch Automationen ohne offenes Dashboard.
- **Später erinnern oder erledigt**: Fällige Erinnerungen erscheinen in der Card – um die eingestellte Zeit verschieben oder als erledigt markieren.
- **Optionale Seitenleisten-Benachrichtigung**: Eine fällige Erinnerung zusätzlich als Home-Assistant-Benachrichtigung in der Seitenleiste anzeigen.
- **Verpasste Erinnerungen** werden beim nächsten Öffnen des Dashboards sofort angezeigt.

**Diashow fürs Wandtablet**
- Zeigt die Notizen nacheinander in großer Schrift, lange Notizen laufen langsam durch. Start über das Menü der Card oder als Startansicht (`default_view: kiosk`), auf Wunsch nur für eine Kategorie.
- Fällige Erinnerungen erscheinen sofort. Beendest du die Diashow, kommt sie (als Startansicht) nach 2 Minuten ohne Bedienung von selbst zurück.

<img width="49%" height="auto" alt="easy-notes-card-tools" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-tools.png" /> <img width="49%" height="auto" alt="easy-notes-card-slideshow" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-slideshow.png" />

**Sichern**
- **Export** aller Notizen als eine Markdown-Datei, als einzelne Markdown-Dateien in einer ZIP oder als Markdown in die Zwischenablage. Die Board-Kategorien samt Reihenfolge sind enthalten.
- **Import** von Markdown-Dateien, ZIP-Archiven oder einem Ordner mit Markdown-Dateien (.md) – Doppelte werden übersprungen, geänderte Notizen aktualisiert. Bilder aus „Mit Bildern exportieren“ (ZIP oder ausgepackter Ordner) werden wieder hochgeladen.

**Bedienung**
- **Visueller Editor**: Alles ist im Home-Assistant-UI einstellbar – kein YAML nötig.
- **Tastatur und Touch**: `N` neue Notiz, `/` Suche, `Strg+Enter` Bearbeiten beenden. Auf Wunsch Wischen auf dem Touchscreen: nach links = archivieren, nach rechts = löschen.
- **Lokalisierung**: Deutsch und Englisch (folgt der Home-Assistant-Sprache).
- **Gemeinsame Notizen**: Standardmäßig sehen alle Benutzer denselben Notizbestand – Administratoren bearbeiten, alle anderen lesen. Auf Wunsch hat jedes Benutzerkonto stattdessen eigene Notizen.
- **Größe**: Breite und Höhe legst du im HA-Layout fest (Sections-Ansicht). Bei automatischer Höhe wächst die Card mit den Notizen, bei fester Höhe scrollt die Notizliste innerhalb der Card.

---

### 🚀 Installation

### HACS (Empfohlen)

- Füge dieses Repository über den Link in Home Assistant hinzu.

   [![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=jayjojayson&repository=easy-notes-card&category=plugin)

- Die „Easy Notes Card“ sollte jetzt in HACS verfügbar sein. Klicke auf „INSTALLIEREN“.
- Die Ressource wird automatisch zu deiner Lovelace-Konfiguration hinzugefügt.

#### HACS (manuell)
1. Stelle sicher, dass HACS installiert ist.
2. Füge dieses Repository in HACS als benutzerdefiniertes Repository hinzu (Kategorie: *Dashboard* / *Plugin*).
3. Suche nach „Easy Notes Card“ und installiere sie.
4. Lade die Ressourcen neu, falls du dazu aufgefordert wirst.

#### Manuelle Installation
1. Lade `easy-notes-card.js` von der [Releases](https://github.com/jayjojayson/easy-notes-card/releases)-Seite herunter.
2. Lade die Datei in den Ordner `www/community/easy-notes-card/` in Home Assistant hoch.
3. Füge die Ressource in deiner Dashboard-Konfiguration hinzu:
   - URL: `/local/community/easy-notes-card/easy-notes-card.js`
   - Typ: JavaScript-Modul

---

### ⚙️ Konfiguration

Du kannst die ganze Card im visuellen Editor von Home Assistant einrichten – ohne YAML. Füge die Card einem Dashboard hinzu (**Karte hinzufügen → Easy Notes**) und nutze den Editor. Wenn du YAML bevorzugst: Jedes Editor-Feld hat einen passenden Schlüssel, siehe [YAML-Referenz](#yaml-referenz).

#### Schnellstart

Die minimale Konfiguration ist nur der Card-Typ:

```yaml
type: custom:easy-notes-card
```

Alles andere ist optional.

#### Editor-Optionen

| Einstellung | YAML-Schlüssel | Was sie macht |
|---|---|---|
| Titel | `title` | Überschrift der Card. |
| Speicherort | `storage` | `shared` (Standard): Alle Benutzer sehen dieselben Notizen. `user`: Jedes Konto hat eigene Notizen – siehe [Wo liegen meine Notizen?](#wo-liegen-meine-notizen). |
| Speicher-Schlüssel | `storage_key` | Name, unter dem die Notizen gespeichert werden. **Cards mit demselben Schlüssel zeigen dieselben Notizen**; ein anderer Schlüssel ergibt einen eigenen Notizsatz. |
| Startansicht | `default_view` | Mit der Notizansicht (`notes`), der Board-Ansicht (`board`), der Netzansicht (`graph`) oder der Diashow (`kiosk`) starten. |
| Darstellung | `layout` | `tiles` (Kacheln), `masonry` (gestapelt, lückenlos), `compact` (nur Titel) oder `list` (breite Cards). In der Card kann jeder Browser umschalten. |
| Sortierung | `sort_by` | `manual` (eigene Reihenfolge), `created`, `updated`, `reminder`, `color` oder `alpha`. |
| Sortieren und filtern | `show_filters` | Knopf zum Sortieren und Filtern neben der Suche anzeigen. |
| Suche | `show_search` | Suchfeld anzeigen. |
| Kategorien | `show_categories` | Kategorie-Leiste über den Notizen anzeigen. |
| Erste Zeile als Überschrift | `note_title` | Die erste Zeile jeder Notiz als fette Überschrift mit Trennlinie anzeigen (bleibt beim Scrollen oben). Standard: aus. |
| Anzahl der Notizen | `show_count` | Summe aller Notizen neben dem Titel anzeigen (bei Suche oder Filter: gefunden / alle). |
| Board-Karten umbrechen | `board_wrap` | Board: Alle Karten einer Kategorie in mehreren Reihen statt in einer seitlich scrollbaren Zeile. |
| Anzahl sichtbarer Notizen | `max_notes` | `0` zeigt alle Notizen; sonst nur diese Anzahl, der Rest steckt hinter „Weitere anzeigen“. |
| Notizfarbe | `note_color` | Farbe neuer Notizen: `random`, `yellow`, `orange`, `pink`, `purple`, `blue`, `teal`, `green`, `grey` oder eine eigene Farbe `#rrggbb` (im Editor: „Eigene Farbe …“ mit Farbfeld). |
| Haftnotiz-Optik | `sticky_look` | Handschrift, kräftigere Farben und leicht schräge Zettel. Die Schrift hängt vom Gerät ab, eine eigene geht über die CSS-Variable `--easy-notes-hand-font`. |
| Checklisten-Werkzeuge | `checklist_tools` | Fortschrittsbalken, Erledigte ausblenden/sortieren und Griffe zum Verschieben. |
| Schlagwörter | `hashtags` | #Schlagwörter im Text anklickbar machen. |
| Zuletzt geändert von | `show_edited_by` | Zeigen, wer zuletzt geändert hat (gemeinsamer Speicher). |
| Versionsverlauf | `note_history` | Die letzten 10 Stände jeder Notiz aufheben. |
| Papierkorb | `trash_days` | Tage, bis gelöschte Notizen endgültig entfernt werden. `0` = ohne Papierkorb, sofort löschen. |
| Erinnerungen | `reminders` | Erinnerungen pro Notiz aktivieren. |
| Seitenleisten-Benachrichtigung | `sidebar_notification` | Fällige Erinnerung zusätzlich als HA-Benachrichtigung in der Seitenleiste anzeigen. |
| Schlummerzeit | `snooze_minutes` | Minuten, nach denen eine verschobene Erinnerung erneut erscheint. |
| Kalender | `reminder_calendar` | Kalender-Entität, in die jede Erinnerung zusätzlich als Termin kommt. |
| Diashow: Anzeigedauer | `kiosk_seconds` | Sekunden pro Notiz. Lange Notizen bleiben länger stehen. |
| Diashow: Kategorie | `kiosk_category` | Nur Notizen dieser Kategorie zeigen. Leer = alle. |
| Tastenkürzel | `shortcuts` | `N` = neue Notiz, `/` = Suche. |
| Wischen | `swipe_actions` | Touch: nach links = archivieren, nach rechts = löschen. |

#### YAML-Referenz

```yaml
type: custom:easy-notes-card
title: Easy Notes
storage: shared                # shared = für alle Benutzer (Standard) | user = pro Benutzer
storage_key: easy_notes_data   # gleicher Schlüssel = gleiche Notizen
default_view: notes            # notes | board | graph | kiosk (Diashow)
layout: tiles                  # tiles | masonry | compact | list
sort_by: manual                # manual | created | updated | reminder | color | alpha
show_search: true
show_filters: true
show_categories: true
show_count: false              # Anzahl der Notizen neben dem Titel
note_title: false              # erste Zeile einer Notiz als Überschrift
board_wrap: false              # Board: Karten umbrechen statt seitlich scrollen
max_notes: 0                   # 0 = alle Notizen
note_color: random             # random | yellow | orange | pink | purple | blue | teal | green | grey | #rrggbb
reminders: true
sidebar_notification: false
snooze_minutes: 10
reminder_calendar: calendar.familie  # optional: Erinnerungen auch in diesen Kalender
checklist_tools: true
hashtags: true
show_edited_by: true
note_history: true             # die letzten 10 Stände aufheben
trash_days: 30                 # 0 = ohne Papierkorb
sticky_look: false
kiosk_seconds: 10
kiosk_category: ""             # leer = alle Notizen
shortcuts: true                # N = neue Notiz, / = Suche
swipe_actions: false           # Touch: links = archivieren, rechts = löschen
```

#### Wo liegen meine Notizen?

Den **Speicherort** wählst du im Card-Editor (`storage` in YAML):

| | Gemeinsam für alle Benutzer (`storage: shared`, Standard) | Pro Benutzer (`storage: user`) |
|---|---|---|
| Wer sieht die Notizen? | Alle Benutzer sehen dieselben Notizen, auf allen Geräten. | Jedes Konto hat eigene Notizen, auf allen Geräten. |
| Wer darf ändern? | **Nur Administratoren.** Alle anderen sehen die Notizen mit dem Hinweis „Nur lesen“. | Der Benutzer selbst. |
| Wo gespeichert? | `.storage/frontend.system_data` (`frontend/get_system_data`, `frontend/set_system_data`) | Home-Assistant-User-Speicher (`frontend/get_user_data`, `frontend/set_user_data`) |
| Voraussetzung | Eine aktuelle Home-Assistant-Version. | – |

In beiden Fällen liegen die Notizen **auf dem Server**, folgen dir vom Handy zum Tablet und zum Desktop und sind Teil deines Home-Assistant-Backups (`.storage`). Der `storage_key` trennt verschiedene Notizsätze innerhalb desselben Speicherorts. Papierkorb, Versionsverlauf und eigene Vorlagen liegen am selben Ort unter eigenen Schlüsseln (`<storage_key>__trash`, `__history`, `__templates`).

**Gemeinsamer Speicher (Standard) – gut zu wissen**
- **Eigene Notizen übernehmen:** Ist der gemeinsame Speicher noch leer und du hast als Administrator eigene Notizen, bietet die Card „In den gemeinsamen Speicher übernehmen“ oder „Leer starten“ an. Übernommen wird eine Kopie, deine persönlichen Notizen bleiben erhalten.
- **Nur lesen für Nicht-Administratoren:** Es gibt kein „Neu“, keine Bearbeitungs-Buttons, kein Abhaken, keine Buttons bei fälligen Erinnerungen und keinen Import. Exportieren und die Netzansicht funktionieren weiterhin.
- **Ältere Home-Assistant-Versionen** ohne gemeinsamen Speicher: Die Card zeigt einen Hinweis und empfiehlt den Wechsel zu „Pro Benutzer“. Dann wird nichts gespeichert und nichts geht verloren.
- **Update von v1.0.6 oder älter:** Standard ist jetzt der gemeinsame Speicher, eine Card ohne `storage`-Angabe startet daher mit den (leeren) gemeinsamen Notizen. Deine persönlichen Notizen werden nicht gelöscht: Als Administrator wird dir angeboten, sie zu übernehmen – oder du setzt `storage: user` und arbeitest wie bisher damit weiter.

#### Erinnerungen – gut zu wissen

Erinnerungen werden **im Browser** geprüft. Sie lösen nur aus, solange ein Dashboard mit dieser Card geöffnet ist (z. B. auf einem Wandtablet). Öffnest du das Dashboard später, werden verpasste Erinnerungen sofort angezeigt.

Sollen Erinnerungen auch ohne offenes Dashboard wirken, wähle unter `reminder_calendar` einen Kalender. Die Card legt dann zu jeder Erinnerung einen Termin an (bei Wiederholung als Serie), den du in Automationen mit einem Kalender-Auslöser nutzen kannst. Änderst oder löschst du die Erinnerung, zieht der Termin nach. Nötig ist ein Kalender, in den Home Assistant schreiben kann, z. B. *Lokaler Kalender*.

#### Fehlerbehebung

- **Card wird nicht gefunden / „Custom element doesn't exist“:** Prüfe, dass die Ressource als *JavaScript-Modul* eingetragen ist, und leere den Browser-Cache (`Strg+F5`).
- **Notizen fehlen auf einem anderen Gerät:** Stelle sicher, dass du mit demselben Home-Assistant-Benutzer angemeldet bist (oder den gemeinsamen Speicher nutzt) und die Cards denselben `storage_key` nutzen.
- **Anheften, Archiv oder Wiederholung sind nach dem Update wieder weg:** Ein Gerät nutzt noch eine ältere Card-Version (v1.1.x oder älter). Sie kennt diese Felder nicht und lässt sie beim Speichern weg. Lade das Dashboard nach dem Update auf allen Geräten neu.
- **In der Home-Assistant-App passiert beim Drucken nichts:** Die App unterstützt kein Drucken. Öffne das Dashboard im Browser.
- **„Nur lesen“ wird angezeigt / ich kann nichts ändern:** Gemeinsame Notizen können nur Administratoren ändern. Stelle den Speicherort auf „Pro Benutzer“, wenn jeder eigene Notizen haben soll.
- **„Diese Home-Assistant-Version kennt den gemeinsamen Speicher noch nicht“:** Aktualisiere Home Assistant oder stelle den Speicherort auf „Pro Benutzer“.
- **„Die Notizen konnten nicht gespeichert werden“:** Die Verbindung zu Home Assistant war unterbrochen. Die nächste Änderung versucht es erneut.
- **Erinnerung löst nicht aus:** Das Dashboard muss in einem Browser geöffnet sein (siehe oben).

---

## 🙌 Mitwirkende

Danke an alle, die mit Ideen, Fehlermeldungen und Code helfen, die Card zu verbessern. Ideen und Feedback sind jederzeit willkommen – eröffne ein [Issue](https://github.com/jayjojayson/easy-notes-card/issues).

- [**jayjojayson**](https://github.com/jayjojayson) — Autor

---

📜 [Changelog](CHANGELOG.md) · [Changelog (English)](changelog_eng.md) · 📄 [MIT-Lizenz](../LICENSE)
