[![hacs_badge](https://img.shields.io/badge/HACS-Custom-blue.svg)](https://github.com/hacs/plugin)
[![HACS validation](https://img.shields.io/github/actions/workflow/status/jayjojayson/easy-notes-card/validate.yml?label=HACS%20Validation)](https://github.com/jayjojayson/easy-notes-card/actions?query=workflow%3Avalidate)
[![GitHub release](https://img.shields.io/github/release/jayjojayson/easy-notes-card?include_prereleases=&sort=semver&color=blue)](https://github.com/jayjojayson/easy-notes-card/releases)
![Downloads](https://img.shields.io/github/downloads/jayjojayson/easy-notes-card/total?label=Downloads&color=blue)
[![README Deutsch](https://img.shields.io/badge/README-DE-orange)](https://github.com/jayjojayson/easy-notes-card/blob/main/docs/README-de.md)
[![Support](https://img.shields.io/badge/%20-Support%20Me-steelblue?style=flat&logo=paypal&logoColor=white)](https://www.paypal.me/quadFlyerFW)
[![Stars](https://img.shields.io/github/stars/jayjojayson/easy-notes-card)](https://github.com/jayjojayson/easy-notes-card/stargazers)


# Easy Notes Card

📝 The Easy Notes Card is a note card for Home Assistant. Write quick notes right on your dashboard — with Markdown, colors, categories, reminders, drag & drop sorting and a graph view that connects your notes through their categories.

Your notes are stored in the Home Assistant storage on the server — **shared for all users** (default) or per user account — so they are available on every device. No helper entities, no extra integration, no YAML needed.

If you like the Card, I would appreciate a Star rating ⭐ from you. 🤗


<img width="49%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-2.png" /> <img width="49%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-screenshot.png" />  <img width="50%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card.png" /> <img width="49%" height="auto" alt="easy-notes-card" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-3d.png" /> 


### ✨ Features

**Notes**
- **Quick notes**: add a note with one tap and start typing. Tap a note to edit it in place, or open it in the full editor.
- **Markdown editor**: formatting toolbar (headings, bold, italic, strikethrough, code, lists, numbered lists, checklists, quotes, code blocks, links, dividers), live preview and keyboard shortcuts (`Ctrl+B`, `Ctrl+I`, `Ctrl+K`, `Ctrl+S`).
- **Colors**: 8 note colors that follow your Home Assistant theme — pick one per note, or let the card choose randomly.
- **Categories**: give your notes up to 12 categories and filter the list with one tap.
- **Search**: find notes in the whole text instantly.
- **Drag & drop**: move notes into any order — with the mouse, with touch or with the arrow keys.
- **Four layouts**: tiles, stacked (no gaps), compact (titles only, tap to expand) and – on wide cards – a list view.
- **Checklist tools**: progress bar, hide completed items or move them to the end, uncheck all, reorder items with a handle.
- **Pin notes**: pinned notes always stay on top, in the board at the start of their row.
- **Templates**: the arrow next to *New* creates a shopping list, weekly plan or maintenance log. Save any note as your own template; `{date}`, `{time}` and `{week}` are filled in.
- **Reading mode, print / PDF and QR code**: open a note in full size, print it (*Save as PDF* in the browser's print dialog) or show its text as a QR code for your phone.
- **Who changed what**: shared notes show who made the last change and when.

**Trash, archive and version history**
- **Trash**: deleted notes stay in the trash for 30 days (adjustable) and can be restored – or undone right away with *Undo*.
- **Archive**: put finished notes away without deleting them. Reminders of archived notes are paused.
- **Version history**: the last 10 versions of every note can be viewed and restored.

**Live values and actions from Home Assistant**
- **Live values**: `{{sensor.living_room_temperature}}` shows the current state right in the note, `{{climate.bath.current_temperature}}` an attribute. A click opens the entity.
- **Actions**: `[Light on](action:light.turn_on:light.hallway)` becomes a button. Locks, covers, alarm panels and system actions ask for a second click.
- No need to type any of this: the editor toolbar has a button for each, with entity search.

**Sort, filter, select**
- **Sort and filter** (button next to the search): by your own order, newest, last change, reminder, color or alphabetically; filter by color, reminder, images, open items, pinned and #hashtags.
- **#Hashtags** in the text are clickable and filter the notes.
- **Select several** notes to move, color, pin, archive, export, print or delete them at once.

**Board view**
- **One row per category**: notes are shown as compact cards in a row per category — like a task board (e.g. *In progress*, *Priority A*, *Priority B*).
- **Tools on every card**: the ☰ button on a card opens categories, reminder, color, visibility and delete — no need to switch views.
- **Wrap cards** (`board_wrap`): show all cards of a category in several rows instead of scrolling sideways — handy on a phone.
- **Drag & drop between categories**: drag a card left/right to change the order, or into another row to change its category. Works with mouse, touch (handle) and keyboard.
- **Define categories in advance**: create categories even before they have notes, and sort the rows up and down.
- **Pick or autocomplete categories**: on a note or in the Markdown editor popup, choose an existing category from a dropdown or let the input complete the name while you type — no more duplicates.

<img width="49%" height="auto" alt="easy-notes-card-board" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-board.png" />

**Screenshots & images**
- **Paste screenshots** with Ctrl+V straight into a note, use the image button in the editor or drag an image file into it.
- Images are stored in the Home Assistant media folder in the subfolder **Easy Notes Pictures**, the note only keeps the link. Uploading requires an administrator, everyone can view. Board cards show the first image as a preview.
- **Deleting a note deletes its images** from the media folder as well (images still used by another note are kept). With the trash enabled this happens when the note finally leaves the trash; without it, notes with images ask before deleting.
- **Export with images (ZIP)** puts the images into an `images/` folder of the ZIP; importing such a ZIP uploads them again.

**Graph view**
- **Notes as a network**: categories and notes are drawn as a connected graph. Notes that share a category are linked — drag, zoom (mouse wheel, buttons or pinch on touch screens) and fit everything into view.
- **Quick access**: a double-click opens a note or shows all notes of a category.

**Reminders**
- **Reminder per note**: pick a date and time, or use the shortcuts *in 15 min*, *in 1 hour* and *tomorrow 09:00*.
- **Repeat**: daily, Monday to Friday, weekly, every 2 weeks, monthly or yearly. *Done* moves the reminder to the next date.
- **Calendar** (`reminder_calendar`): optionally adds every reminder to a Home Assistant calendar (e.g. *Local calendar*) – so it also works for automations without an open dashboard.
- **Snooze or done**: due reminders pop up on the card — snooze them by the configured time or mark them as done.
- **Optional sidebar notification**: additionally show a due reminder as a Home Assistant notification in the sidebar.
- **Missed reminders** are shown immediately when you open the dashboard again.

**Slideshow for wall tablets**
- Shows your notes one after another in large type, long notes scroll through slowly. Start it from the card menu or use it as start view (`default_view: kiosk`), optionally for one category only.
- Due reminders are shown immediately. If you end the slideshow, it comes back by itself after 2 minutes without use (as start view).

<img width="49%" height="auto" alt="easy-notes-card-tools" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-tools.png" /> <img width="49%" height="auto" alt="easy-notes-card-slideshow" src="https://github.com/jayjojayson/easy-notes-card/blob/main/docs/easy-notes-card-slideshow.png" />

**Backup**
- **Export** all notes as one Markdown file, as separate Markdown files in a ZIP, or copy them to the clipboard as Markdown. The board categories and their order are included.
- **Import** Markdown files, ZIP archives or a folder of Markdown files (.md) — duplicates are skipped, changed notes are updated. Images from an "Export with images" (ZIP or unpacked folder) are uploaded again.

**Operation**
- **Visual editor**: everything is configurable in the Home Assistant UI — no YAML required.
- **Keyboard and touch**: `N` new note, `/` search, `Ctrl+Enter` done editing. Optional swipe on touch screens: left = archive, right = delete.
- **Localization**: English and German (follows your Home Assistant language).
- **Shared notes**: by default all users see the same set of notes — administrators edit, everyone else reads. Optionally every user account can have its own notes instead.
- **Resizable**: width and height come from the Home Assistant layout (Sections view). With automatic height the card grows with the notes, with a fixed height the note list scrolls inside the card.

---

### 🚀 Installation

### HACS (Recommended)

- Add this repository via the link in Home Assistant.

   [![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=jayjojayson&repository=easy-notes-card&category=plugin)

- The "Easy Notes Card" should now be available in HACS. Click on "INSTALL".
- The resource will be automatically added to your Lovelace configuration.

#### HACS (manual)
1. Ensure HACS is installed.
2. Add this repository as a custom repository in HACS (category: *Dashboard* / *Plugin*).
3. Search for "Easy Notes Card" and install it.
4. Reload resources if prompted.

#### Manual Installation
1. Download `easy-notes-card.js` from the [Releases](../../releases) page.
2. Upload it to the `www/community/easy-notes-card/` folder in Home Assistant.
3. Add the resource in your Dashboard configuration:
   - URL: `/local/community/easy-notes-card/easy-notes-card.js`
   - Type: JavaScript Module

---

### ⚙️ Configuration

You can configure the whole card in the visual editor of Home Assistant — no YAML needed. Add the card to a dashboard (**Add card → Easy Notes**) and use the editor. If you prefer YAML, every editor field has a matching key, listed in the [YAML reference](#yaml-reference).

#### Quick start

The minimal configuration is just the card type:

```yaml
type: custom:easy-notes-card
```

Everything else is optional.

#### Editor options

| Setting | YAML key | What it does |
|---|---|---|
| Title | `title` | Heading of the card. |
| Storage location | `storage` | `shared` (default): all users see the same notes. `user`: every account has its own notes — see [Where are my notes stored?](#where-are-my-notes-stored). |
| Storage key | `storage_key` | Name under which the notes are stored. **Cards with the same key show the same notes**; a different key gives you a separate set of notes. |
| Start view | `default_view` | Start with the notes view (`notes`), the board view (`board`), the graph view (`graph`) or the slideshow (`kiosk`). |
| Layout | `layout` | `tiles`, `masonry` (stacked, no gaps), `compact` (titles only) or `list` (wide cards). Every browser can switch in the card. |
| Sort by | `sort_by` | `manual` (your order), `created`, `updated`, `reminder`, `color` or `alpha`. |
| Sort and filter | `show_filters` | Show the button for sorting and filtering next to the search. |
| Search | `show_search` | Show the search field. |
| Categories | `show_categories` | Show the category bar above the notes. |
| First line as heading | `note_title` | Show the first line of every note as a bold heading with a divider (stays on top while scrolling). Default: off. |
| Number of notes | `show_count` | Show the total number of notes next to the title (while searching or filtering: found / all). |
| Wrap board cards | `board_wrap` | Board: show all cards of a category in several rows instead of one row you scroll sideways. |
| Number of visible notes | `max_notes` | `0` shows all notes; otherwise only this many are shown, the rest is behind a "Show more" button. |
| Note color | `note_color` | Color of new notes: `random`, `yellow`, `orange`, `pink`, `purple`, `blue`, `teal`, `green`, `grey` or a custom color `#rrggbb` (in the editor: "Custom color …" with a color picker). |
| Sticky note look | `sticky_look` | Handwriting, stronger colors and slightly tilted notes. The font depends on the device; set your own with the CSS variable `--easy-notes-hand-font`. |
| Checklist tools | `checklist_tools` | Progress bar, hide/sort completed items and handles to reorder. |
| Hashtags | `hashtags` | Make #hashtags in the text clickable. |
| Last changed by | `show_edited_by` | Show who made the last change (shared storage). |
| Version history | `note_history` | Keep the last 10 versions of every note. |
| Trash | `trash_days` | Days until deleted notes are removed for good. `0` = no trash, delete right away. |
| Reminders | `reminders` | Enable reminders for each note. |
| Sidebar notification | `sidebar_notification` | Also show a due reminder as Home Assistant notification in the sidebar. |
| Snooze time | `snooze_minutes` | Minutes a snoozed reminder waits before it shows up again. |
| Calendar | `reminder_calendar` | Calendar entity that also receives every reminder as an event. |
| Slideshow: display time | `kiosk_seconds` | Seconds per note. Long notes stay longer. |
| Slideshow: category | `kiosk_category` | Only show notes of this category. Empty = all. |
| Keyboard shortcuts | `shortcuts` | `N` = new note, `/` = search. |
| Swipe | `swipe_actions` | Touch: swipe left = archive, right = delete. |

#### YAML reference

```yaml
type: custom:easy-notes-card
title: Easy Notes
storage: shared                # shared = for all users (default) | user = per user
storage_key: easy_notes_data   # same key = same notes
default_view: notes            # notes | board | graph | kiosk (slideshow)
layout: tiles                  # tiles | masonry | compact | list
sort_by: manual                # manual | created | updated | reminder | color | alpha
show_search: true
show_filters: true
show_categories: true
show_count: false              # number of notes next to the title
note_title: false              # first line of a note as heading
board_wrap: false              # board: wrap cards instead of scrolling sideways
max_notes: 0                   # 0 = all notes
note_color: random             # random | yellow | orange | pink | purple | blue | teal | green | grey | #rrggbb
reminders: true
sidebar_notification: false
snooze_minutes: 10
reminder_calendar: calendar.family   # optional: also add reminders to this calendar
checklist_tools: true
hashtags: true
show_edited_by: true
note_history: true             # keep the last 10 versions
trash_days: 30                 # 0 = no trash
sticky_look: false
kiosk_seconds: 10
kiosk_category: ""             # empty = all notes
shortcuts: true                # N = new note, / = search
swipe_actions: false           # touch: left = archive, right = delete
```

#### Where are my notes stored?

You choose the **storage location** in the card editor (`storage` in YAML):

| | Shared for all users (`storage: shared`, default) | Per user (`storage: user`) |
|---|---|---|
| Who sees the notes? | All users see the same notes, on all devices. | Every account has its own notes, on all devices. |
| Who can edit? | **Administrators only.** Everyone else sees the notes with a *Read only* hint. | The user. |
| Where are they stored? | `.storage/frontend.system_data` (`frontend/get_system_data`, `frontend/set_system_data`) | Home Assistant user storage (`frontend/get_user_data`, `frontend/set_user_data`) |
| Requirement | A recent Home Assistant version. | – |

In both cases the notes live **on the server**, follow you from phone to tablet to desktop and are part of your Home Assistant backup (`.storage`). The `storage_key` separates different sets of notes within the same location. Trash, version history and your templates are stored in the same place under their own keys (`<storage_key>__trash`, `__history`, `__templates`).

**Shared storage (default) — good to know**
- **Take over your notes:** if the shared storage is still empty and you are an administrator with personal notes, the card offers *Copy to shared storage* or *Start empty*. A copy is made, your personal notes stay untouched.
- **Read only for non-administrators:** there is no "New" button, no edit buttons, no checking off tasks, no buttons on due reminders and no import. Export and the graph view still work.
- **Older Home Assistant versions** without shared storage: the card shows a hint and suggests switching to *Per user*. Nothing is saved in that case and nothing is lost.
- **Update from v1.0.6 or earlier:** the default is now the shared storage, so a card without a `storage` setting starts with the (empty) shared notes. Your personal notes are not deleted: as an administrator you are offered to copy them over — or set `storage: user` to keep working with them as before.

#### Reminders — good to know

Reminders are checked **in the browser**. They only fire while a dashboard with this card is open (e.g. a wall tablet). When you open the dashboard later, missed reminders are shown immediately.

If you want reminders to work without an open dashboard, choose a calendar under `reminder_calendar`. The card then creates an event for every reminder (as a series if it repeats), and you can use a calendar trigger in your automations. If you change or delete the reminder, the event follows. This requires a calendar that Home Assistant can write to, e.g. *Local calendar*.

#### Troubleshooting

- **Card is not found / "Custom element doesn't exist":** check that the resource is added as a *JavaScript Module* and reload the browser cache (`Ctrl+F5`).
- **Notes are missing on another device:** make sure you are logged in with the same Home Assistant user (or use the shared storage) and the cards use the same `storage_key`.
- **"Read only" is shown / I cannot edit:** shared notes can only be changed by administrators. Switch the storage location to *Per user* if everyone should have their own notes.
- **"This Home Assistant version does not support shared storage yet":** update Home Assistant or switch the storage location to *Per user*.
- **Pins, archive or repeat are gone after an update:** a device still runs an older version of the card (v1.1.x or earlier), which does not know these fields and drops them when saving. Reload the dashboard on all devices after updating.
- **Printing does nothing in the Home Assistant app:** the app does not support printing. Open the dashboard in a browser.
- **"The notes could not be saved":** the connection to Home Assistant was interrupted. The next change tries again.
- **Reminder does not fire:** the dashboard has to be open in a browser (see above).

---

## 🙌 Contributors

Thanks to everyone who helps to improve the card with ideas, bug reports and code. Ideas and feedback are always welcome — open an [issue](https://github.com/jayjojayson/easy-notes-card/issues).

- [**jayjojayson**](https://github.com/jayjojayson) — author

---

📜 [Changelog](docs/changelog_eng.md) · [Changelog (Deutsch)](docs/CHANGELOG.md) · 📄 [MIT License](LICENSE)
