# Changelog

## Unreleased

## 0.22.7 — 2026-12-26

### Fixed

- **The app's name fits in the open rail.** Beside the Cbox wordmark, the app mark and the pin, the name had about 67px, so »Commerce« showed as »Comme…«. The open rail is 224px wide (was 210px; pinned slot 236px, was 222px) and the brand row's gap is 6px, so names of that length show whole; a longer one still ends in an ellipsis.

## 0.22.6 — 2026-12-23

### Fixed

- **Level menus fit a phone.** 0.22.5 made the organization and single-level menus 380px wide, which is wider than the phone's sheet at 390px, so the search field and **See all** ran past its right edge. The menus keep 380px on a desktop and take the sheet's width on a phone.

## 0.22.5 — 2026-12-23

### Fixed

- **A level menu's labels line up.** A row's label, such as a store's state, is a column of one width read from its start, so a short word sits under a long one instead of further right. The organization and single-level menus are 380px wide (was 340px), so a name with an address line and a label fits.
- **No row looks picked when none is chosen.** A level menu opened with no current item (such as **Choose store**) highlighted its first row as the keyboard's active row, with its gear, so on a phone it looked like that store was already chosen. No row is active until the person moves: ↓ reaches the first, and typing a search still starts at the top.

## 0.22.4 — 2026-12-22

### Added

- **A level to choose (`shell.context.next`).** An organization's own page can name the level below it that is not chosen yet, such as a store. The desktop header shows it beside the organization as **Choose store**, and the phone's pill shows **Choose store** under the organization's name and opens the list straight away, with Back to the organization. Picking one switches to it together with the levels above. New type: `ContextLevelChoice` (a `ContextLevel` without `current`). The field is optional, so an app that sends none gets the same header as before.
- **A second line in level menus.** A row's `description` shows in grey under its name in the organization and project menus, as it already did in the environment list, so two organizations with the same name can be told apart.

## 0.22.3 — 2026-12-20

### Fixed

- **The phone's context pill shows initials on a narrow bar.** At 340px and less the pill's text was clipped to one letter on each line ("P." over "P."). It now shows the deepest level's initials chip, as the desktop menus do, with the chevron; the full trail stays its accessible name.

## 0.22.2 — 2026-12-08

### Fixed

- **A name tile keeps its colour in a sheet or popover.** `.cbx-tile` and `.cbx-app-tile` read their colours from variables set only on `.cbx-shell`, so in a Sheet (rendered in a portal outside the shell) a tile's initials sat on no background. The tile colours are now set on the document, light by default and dark under `.dark` or `[data-theme="dark"]`.

## 0.22.1 — 2026-12-07

### Fixed

- **A loading Button keeps its width.** A Button without an icon grew by the spinner's width (about 21px) while `loading`, so a row of buttons jumped. The label now stays in place, invisible but still the button's accessible name, with the spinner centred over it; a Button with an icon swaps the icon for a spinner in the same 16px.

## 0.22.0 — 2026-12-06

### Added

- **Combobox can search a list too long to hand over.** `onQueryChange` gives the host the text as it is typed (and "" when the panel closes after a search), so it can search on its server and pass the matches as `items`; `searching` shows “Searching…” instead of the empty text while it fetches. Made for Cbox Assets' folder picker, where a library can hold thousands of nested folders.

## 0.21.1 — 2026-12-06

### Fixed

- **A swipe up in Switch app on the phone scrolls the list.** More's sheet stops below the top bar, but its drag counted on growing to 92% of the screen, so a swipe up through the apps moved the sheet over the top bar instead of scrolling. A sheet's detents now stop at its own max-height.
- **Switch app on the desktop stays on screen when its list arrives late.** The popover was placed before the app list came, then grew wider with “Get more apps” and ran past the right edge until it was opened again. A popover now places itself again when its content changes size.

## 0.21.0 — 2026-12-06

### Changed

- **Switch app is a searchable list.** The three-column grid of tiles, which grew to about 950px with fifteen apps and cut each purpose off mid-word, is now a search field over a list: each app with its icon, name and whole purpose, the current one marked “Here”. The field has focus when the desktop popover opens and filters by name and purpose; ↑ ↓ walk from it through every app to “All products”, and Enter opens the first match.
- **The apps the organization does not have are offers, not dimmed tiles.** They sit under “Get more apps”, each with “Try”, in a column of their own beside the list on the desktop and after it in the phone's sheet. Headings: “Your apps in {organization}” (was “In {organization}”) and “Get more apps” (was “More from Cbox”).
- **The phone's sheet has rows 56px tall** with 36px icons, and its search field waits for a tap, so the keyboard does not cover the list.

### Added

- **Favourites.** `CboxShell`'s new `appFavorites` prop (`{ keys, onChange }`, type `ShellAppFavorites`) lists the person's favourite apps first, in the order starred, with a star on each of the organization's apps (on hover and focus on the desktop, always on the phone). The host keeps the list, for Cbox apps in Cbox ID's shared `app_switcher` property, `favorites`, and saves what `onChange` hands it. Without the prop there are no stars.

## 0.20.3 — 2026-12-06

### Added

- **A time chart with several lines names them.** `TimeChart` draws a legend above the plot, each line's name in its colour, as `BarChart` already did. It is on when there is more than one series; `legend={false}` turns it off and `legend` turns it on for one. Clicking a name hides or shows that line.

## 0.20.2 — 2026-12-06

### Changed

- **The phone's top bar names the app.** It starts with the app's icon and short name, a link to the app's home, so a person always sees which app they are in. The context pill no longer repeats the organization's initials in a circle, to keep the room.
- **Where you work is picked in one place on the phone.** More no longer has a Where you work section; the organization and the other levels are picked from the top bar's pill.
- **The app's mark is its icon from the first page.** It fetched Cbox ID's icon only once the person had opened the switcher and showed initials until then. It now loads the catalog itself while it does not know its icon, and the switcher reuses that answer.

## 0.20.1 — 2026-12-06

### Changed

- **On a tablet the section list starts folded.** Below 1024px, until the person chooses, the subnav starts as its strip, so beside the rail the page keeps about 730px at 820px wide instead of about 520px. One click or ⌘. opens it, and that choice wins.

## 0.20.0 — 2026-12-06

### Changed

- **The phone has one Switch app, in More.** The grid icon in the phone's top bar opened the desktop popover, which ran off the right edge. It is gone; Switch app is a step inside More. The desktop header keeps its Switch app button, the one place there.
- **More is a temporary sheet over the page, and More closes it again.** It used to replace the page, so tapping More could not take you back. Now the page stays where it was under the sheet, and More, the scrim, Escape or a drag down closes it. An area's pages, where you work (each level's list), Switch app, the account and its options open as steps inside the same sheet, with Back, so there is never a second sheet on top of it. `MoreScreen` and `AppsSheet` are replaced by `MoreSheet`; the `apps-sheet` overlay and `ContextStep.underMore` are gone.
- **The organization pill opens the organization list straight away in an app with only organizations** (Brain). It opened “Where you work” with one row to tap again. Apps with projects or environments keep that step, for its environment quick picks.

### Fixed

- **Switch app shows “More from Cbox” for the apps the organization does not have.** laravel-id-client sends those as `enabled: false` with no `launch_url`, but the switcher read only `in_organization`, took them for the organization's own apps, found no link and dropped them. `enabled: false` and `available: false` now mean not in the organization, and the tile goes to the app's `admission_url`.

## 0.19.10 — 2026-12-05

### Fixed

- **A StatTile two across on a phone keeps its label and caption readable.** The icon sat beside the value, so in a tile about 170px wide the label and caption wrapped word by word over three or four lines. Below 13rem the icon now goes above the value and the text gets the tile's whole width; wider tiles look as before.
- **The phone shell's page picker has one border, and says a page's name once.** The picker sat in a bordered card around its own bordered button, and a page named like its area read "Orders · Orders". The card chrome is gone in the phone shell, and the area name is left out when it equals the page's.

## 0.19.9 — 2026-12-05

### Fixed

- **A Combobox opened on a touch screen no longer opens the keyboard.** Its search field took focus as the list opened, so on a phone the keyboard covered the options. On `(pointer: coarse)` focus stays on the trigger and the list is tapped; a tap on the search field brings up the keyboard when someone wants to type. On a computer the field still takes focus, so typing filters at once.

## 0.19.8 — 2026-12-05

### Fixed

- **Help opened from a sheet works beside it, not behind it.** Opening Help while a `Sheet` was open (a page's "Ask Cbox" button in a form) put it under the sheet's scrim, and the sheet made it inert, so the answer could not be read or typed into.
  - From 1280px docked Help keeps its column: the sheet and its scrim end where Help begins, so the form and the answer are side by side.
  - Below 1280px and on a phone, Help lies over the sheet; closing it returns to the sheet.
  - Help is no longer made inert by an open sheet, and focus may move into it.
- **A question asked from a page gives the Help overlay focus.** Focus stayed on the button behind the overlay.

## 0.19.7 — 2026-12-05

### Fixed

- **Escape from a field in a stacked create sheet keeps the keyboard in the sheet.** Escape stepped back a task ("New asset" → "Create") but the focused field went with the old task, so focus fell to the page and further Escapes did nothing until Tab. The panel now takes focus again when the top task changes, and the next Escape closes the sheet. The shell's `Sheet` takes an optional `focusKey` for content that swaps.
- **`KeyValue` no longer splits words on a phone.** Prose values wrap between words; only monospaced values (ids, keys, URLs) may break anywhere. At 560px and narrower the label sits above the value.

## 0.19.6 — 2026-12-04

### Fixed

- **Every control takes a tap across at least 44px on a touch screen (`pointer: coarse`), in every app.**
  - `Input`, the `Combobox`, `DatePicker` and `TimePicker` trigger, the picker's search field and `TagInput` are 44px tall (they were 36px).
  - `Button` is 44px (it was 32px).
  - Combobox options and calendar days are 44px (they were 36px and 42px).
  - Small visual controls keep their look and get a 44px tap area: `Button size="sm"`, icon buttons (the sheet's ×), a tag's ×, the calendar's preset chips and month arrows, checkboxes, radios and `Switch`.
  - Desktop is unchanged.
  - Apps can drop their own coarse-pointer overrides for these controls.

## 0.19.5 — 2026-12-04

### Fixed

- **The phone's context pill takes a tap across 44px.** The pill at the top left of the phone shell ("Where you work") is drawn 40px tall beside 44px icons, and only those 40px opened it. It looks the same; the 2px above and below it now open it too.

## 0.19.4 — 2026-12-04

### Fixed

- **`Sheet` and `Dialog` no longer open the keyboard on a phone.** On a touch screen (`pointer: coarse`) a sheet no longer focuses its first text field, a `data-autofocus` text field, or a child's own `autoFocus` text field; the panel takes focus instead, so Tab and screen readers still start inside. Desktop is unchanged.

## 0.19.3 — 2026-12-04

### Fixed

- **`DatePicker` and `DateTimePicker` start the week on Monday for a bare language.** `en` names no country, and `Intl` filled in the United States, so English apps started on Sunday. A locale without a region now gets the ISO week (Monday); `en-US` and other Sunday regions still start on Sunday.

## 0.19.0 — 2026-12-03

### Added

- **`TimePicker`**: a time of day as `HH:MM` (or `null`) in place of `<input type="time">`. The Combobox's trigger and a panel with a field to type in and the times at `step` minutes; typing understands how people write a time ("930", "9.30", "21:30", "9pm", "9:30 am") and Enter takes it even off the step. Shown 24-hour or AM/PM by the host's locale, stored 24-hour. `min`/`max`, `clearable`, `required`. New words through the translator: "Pick a time", "Type a time", "Use {time}", "Not a time. Try 9:30 or 21:30.", "Outside the times allowed here.".
- **`DateTimePicker`**: a DatePicker and a TimePicker as one `YYYY-MM-DDTHH:MM` value, the same as `<input type="datetime-local">`'s, so a form swaps one for the other. Labels "Date" and "Time".
- `parseTime(text)`, the parser the TimePicker uses.

## 0.18.0 — 2026-12-03

### Added

- **`DatePicker`**: a calendar day as `YYYY-MM-DD` (or `null`) in place of the browser's `<input type="date">`, which looked different in every browser and opened the OS wheel on a phone. The Combobox's 36px trigger, and a month calendar in a portalled panel that flips above the trigger and stays in the viewport. Month and weekday names, the format and the first day of the week come from the host's locale; "Pick a date", "Previous month", "Next month", "Today" and "Clear" go through its translator. `min`/`max`, `presets`, `clearable`, `required`, `triggerWidth`. The WAI-ARIA date picker keyboard; focus moves into the calendar only from the keyboard or a mouse, never on a tap. Six rows always, so the panel keeps its height from month to month; 42px days on touch.
- `useAnchoredPanel(…, ownWidth)`: a panel sized to its own content, not stretched to a full-width anchor.

## 0.17.1 — 2026-12-03

### Changed

- **`TagInput` cuts a tag longer than `maxLength` to length instead of refusing it.** The "Add “…”" row shows the cut tag before Enter, and a pasted list is cut tag by tag. The "Keep it to {count} characters." message is gone; duplicates, `maxTags` and `validate` still show their message.

## 0.17.0 — 2026-12-01

### Added

- **`TagInput`**: tags as chips in one field. Enter adds the highlighted suggestion or what was typed; a comma or a pasted list adds the text as typed; Backspace in the empty input removes the last chip; × removes one. Optional `suggestions` filter as the person types, `creatable={false}` allows suggestions only, and `normalize`, `validate`, `maxLength` and `maxTags` refuse a tag with a message shown in the list's place (and announced) while the field stays where it is. It takes its label, hint and error from a `Field`.
- **`Combobox` `onCreate(query)`** and **`createLabel(query)`**: a "Create “…”" row, reached with the arrow keys, when what was typed matches no option's label, so a person creates a space or a source without leaving the form. A returned promise shows a spinner on the row until it settles.

### Fixed

- **`Combobox`'s panel is no longer as narrow as its trigger, clipped by its parent or cut off at the bottom of the screen.** It is portalled (into the Sheet it sits in, else `<body>`), placed `fixed` against the trigger, flips above it when there is no room below, stays inside the viewport, and is at least 16rem wide (up to 22rem for long labels), so labels and the search field are not truncated. Its width is held while the list filters.
- The trigger keeps its exact size and place while open: the open ring is a box-shadow, not a border change. Styles moved from Tailwind utilities to `cbx-ui-combo-*` in `tokens/controls.css`, so the Combobox no longer depends on the app's Tailwind scan.
- The search field takes focus before paint, so keys typed right after opening are not lost.
- Options are `role="option"` on the button itself (the list item is presentation) and group headings label a `role="group"`.

## 0.16.1 — 2026-11-27

### Fixed

- **`CreateForm`** spaces every field the same: 14px between children, whatever they are. Before, only `CreateField` had space under it, so a `Field`, a `RadioGroup` or an app's own block in a create sheet sat flush, and a hint touched the next label.

## 0.16.0 — 2026-11-27

### Added

- **`Slider`**: a value in a range, such as brightness or a crop's zoom. It is a native `<input type="range">`, so pointer, touch, arrow keys, Page Up/Down, Home/End and screen readers work as the platform does. The track fills up to the value in the theme's primary colour, light and dark. Inside a `<Field>` the Field's label and hint name and describe it; without one, pass `aria-label`. `valueText` sets what a screen reader says for the value ("40 percent").
- **`Sheet` size `xl`**: 72rem on a wide screen, for work that needs room beside its controls, such as an editor with a live preview. A phone's sheet stays full width.

### Fixed

- A sheet opened from another sheet now dims the sheet underneath as well as the page. Both scrims and both panels shared one stacking order, so the second scrim went under the first panel and the two panels read as one surface.

## 0.15.7 — 2026-11-27

### Fixed

- Help keeps the same chat iframe when switching between desktop and mobile widths, preserving the conversation and unsent draft. Back, Continue and Close remain usable after resizing.

## 0.15.6 — 2026-11-26

### Fixed

- Combobox inherits its Field's label, required state, hint and validation error. Explicit control attributes still take precedence.
- Escape closes only the open Combobox and returns focus to its trigger. Selecting a value also returns focus; clicking outside keeps focus on the clicked control.

## 0.15.5 — 2026-11-24

### Fixed

- Open editors and unsaved page state survive switching between mobile and desktop widths. The shell keeps the page mounted across the 768px breakpoint during rotation, split view and window resizing.

## 0.15.4 — 2026-11-24

### Fixed

- A label inside a sentence ("New {thing}", "Create {thing}", "Discard {thing}?", "Search {things}", "Switch {thing}") keeps its case: only its first letter is lowered, a leading acronym ("API key") stays, and German keeps every capital. Lowercasing the whole label broke translated labels ("Domæne, I ejer" became "domæne, i ejer"; "Eigene Domain" became "eigene domain").
- Help's footer keeps "Talk to a person" and "Support portal" inside their buttons on a phone in every language. A label longer than its half of the row ("Tal med et menneske" at 390px, German and Finnish at 320px, even English "Support portal" at 320px) ran out of its button into the other one. The two buttons now share the row while both labels fit, and otherwise each takes a full row; nothing is cut short. Desktop and English at 390px look as before.

## 0.15.3 — 2026-11-23

### Added

- Help's first screen has a row under the field that opens the chat: "Ask Cbox", or "Continue the conversation" for a person who has one. Until now a person who had not chatted on this device had no visible way to the chat; nothing said that Enter asks Cbox.
- With text in the field, the first row offers that text as a question to Cbox ("Ask Cbox: “…”"), before any article. Enter still sends it. Both rows reuse texts the palette already has, so an app's translations need nothing new.

### Fixed

- A table in a Help article keeps its words whole and scrolls sideways when it must. Narrow columns used to break words in the middle.

## 0.15.2 — 2026-11-23

### Fixed

- On a phone, a long organization or environment name no longer runs under the context pill's chevron. Both lines of the pill were capped at 150px whatever room the pill had, so with Help, Search, Switch app and "+" in the bar the text was wider than its column. The cap is now `min(150px, 100%)`, and each line ends in an ellipsis inside the pill.

### Added

- `@cboxdk/cbox-ui/page-tabs.css` is exported, like `shell.css` and `controls.css`, for an app that uses `PageTabs` without the `@cboxdk/cbox-ui/tokens` import. Until now such an app had to import the file by its path in `node_modules`.

## 0.15.1 — 2026-11-23

### Fixed

- An open sheet, the palette or Help no longer moves the page behind it. The scroll lock set `overflow: hidden` on `<body>` as well as `<html>`, which made the body a scroll box of its own; the sticky header and rail then stuck to the unscrolled body and jumped up by the page's scroll offset (the header vanished on a scrolled page). The lock now holds `<html>` only, and holds `<body>` too only when the body itself is the scroller (an h-full app layout). Apps can drop workarounds such as `html[data-cbx-scroll-locked] > body { overflow: visible }`.
- StatTile's label and caption wrap instead of ending in an ellipsis ("live in this organi…").

## 0.15.0 — 2026-11-23

### Fixed

- Help search was disabled in every app: console-kit sends no `help.searchUrl`, `articlesUrl` or `updatesUrl`. Help now reads those endpoints from the support session (`help.sessionUrl`, laravel-assistant-client's `SupportSession::forUser()`) and calls Cbox Assistant from the browser with the session's identity as a bearer token, fetching a new one when it runs out. A URL in the `shell.help` prop still wins. With no endpoint, the search field is not drawn instead of being shown disabled. The palette's Help group searches the same way.
- Assistant's grouped search answer (`{ groups: [{ source, data }] }`) is read, so results from docs, the help centre and the knowledge base all show.
- Ask Cbox no longer loses the question: the field is emptied only when the chat has taken it, and stays as typed when the chat could not open.
- A link in a chat answer to a page of the app is an app visit (`navigate`), so nothing reloads and the conversation stays open beside the page. Below 1280px Help steps aside for the page.

### Changed

- Help is one design on a desktop and a phone, built from the same parts. One field searches while the person types and asks Cbox when they send (Enter; Shift+Enter breaks the line; an Enter that commits a dead key or an IME does not send). It replaces the search input, the "Ask Cbox" textarea with its own button, and the phone's separate ask bar, which had three different looks.
- One way to a person and one way to the support portal, in the footer. Removed: the portal icon in the header beside the footer link, the phone's "Chat with support" beside "Talk to a person" (both handed the chat over), and the phone's "Help center" link under another name. The footer is not shown beside the open chat, which has its own way to a person.
- Support updates, search results and page articles are the same grouped rows in both layouts. "Continue the conversation" takes the person back to their chat once they have one.
- The "On this page" block is one line, "Cbox sees this page: …", under the field and above the open chat.
- Removed classes: `cbx-help-page`, `cbx-help-search`, `cbx-update*`, `cbx-ask`, `cbx-askbar*`, `cbx-pbtn*`, `cbx-help-section`. New: `cbx-askfield`, `cbx-help-heading`, `cbx-help-action`, `cbx-help-meta`.

### Added

- The chat renders inside the Help column (`<cbox-support inline="column">`, or `"sheet"` on a phone; laravel-assistant-client 0.2.3) with Back to Help, instead of a second dialog over the page. An older SDK keeps opening its own dialog.
- An article from search or a topic list opens in the column with its body from Assistant's article endpoint (`article_url`), reduced to plain structure, http(s) links and https images before it reaches the page.

## 0.14.1 — 2026-11-19

### Fixed

- Sheet confirmation actions stay at the bottom of the panel even when it has no body content.

## 0.14.0 — 2026-11-19

### Added

- **`Sheet`, `SheetClose` and `useSheetClose`**: the modal is a sheet. From 768px it is a full-height
  panel sliding in from the right (`size` sm, md or lg: 26, 30 or 44rem wide); on a phone it is a
  bottom sheet with a grab handle that drags between its detents and down to close, like the
  shell's own sheets. Focus, Escape, the scrim, `inert` and the scroll lock are unchanged.

### Changed

- **`Dialog` is no longer a centred modal.** Cbox never centres a modal over the page, so
  `Dialog`, `DialogClose`, `useDialogClose`, `DialogProps` and `DialogSize` are now deprecated
  aliases of the `Sheet` names and render the sheet. Props are unchanged. The `cbx-ui-dialog*`
  classes are now `cbx-ui-sheet*`.

## 0.13.0 — 2026-11-16

### Changed

- Mobile navigation keeps the page heading visible beneath a compact section chooser and exposes the app switcher in the header.
- Page navigation adapts to its container width and uses links with `aria-current`, with focus restored when its menu closes.

### Added

- Optional `ShellCreateForm.setDirty` and `setBusy` callbacks. Forms report unsaved work and pending writes; Escape and Back leave only the top task, while Close and the backdrop leave the whole flow. Dirty tasks require confirmation and busy tasks cannot be dismissed.

### Fixed

- A bottom sheet returns to its previous position when a drag-to-dismiss is refused. Discarding a child form preserves the parent form.

## 0.12.1 — 2026-11-13

### Fixed

- **Account menu: Language, Regional format and Time zone open at full height.** The panel was
  70px tall: the back row was cut off, the search showed with no options under it, and the time
  zone list showed a sliver of two rows. Inside the account menu's column the panel's flex basis of
  0 collapsed it to its padding; it now sizes to its content (`tokens/shell.css`).
- **A theme that changes on the server repaints the page and moves the theme control**, without
  calling `onPreferenceChange`. A new `shell` prop now applies only the preferences that changed in
  it, so a choice made here since the page loaded (pinning the rail, say) is no longer reset to the
  value the page was rendered with.

## 0.12.0 — 2026-11-12

Form controls and a dialog, so apps stop vendoring their own. Additive: nothing existing changes
its props.

### Added

- **`Button`**: primary, secondary, ghost (default) and danger; sm, md and lg; a leading `icon`;
  `loading` (disabled, `aria-busy`, a spinner, the label unchanged); `asChild` to style a router
  `Link` or an `<a>` as the button. `type` defaults to `button`. `buttonClassName()` for an
  element Button cannot wrap.
- **`Field`** and **`useFieldControl`**: label, `hint`, `error` (announced from a live region that
  is always present), `required`, `optional` and a `labelAction`, wired to the control with
  generated ids.
- **`Input`** and **`Textarea`**: 36px (`scale="lg"` 44px), 13px, and 16px below 768px so iOS does
  not zoom into them.
- **`Checkbox`** (with `'indeterminate'`), **`RadioGroup`** and **`Switch`**: native inputs (a
  `role="switch"` button for Switch) drawn on the tokens, 24px targets.
- **`Dialog`**, **`DialogClose`** and **`useDialogClose`**: a modal with focus moved in and kept
  inside, Escape, the scrim and Close to dismiss, the page behind inert and held still, and focus
  returned to whatever opened it.
- **`Spinner`**.
- **`tokens/controls.css`** (also `@cboxdk/cbox-ui/controls.css`): their styles, `cbx-ui-*` classes
  in `@layer components`, brought in by the tokens import. In a Tailwind v4 app a utility on
  `className` wins over them.
- **`--control-border`** (`border-control-border`): a control's stroke at 3:1 on every surface, in
  light and dark.
- "Close", "(required)" and "(optional)" go through the host's translator: add them to the app's
  catalogs.

### Changed

- The shell's zero-specificity resets (`button`, `input`, `textarea`, `a`, headings and `p` inside
  `.cbx-shell`, `.cbx-overlay` and `.cbx-popover`) skip the `cbx-ui-*` controls, so the controls
  look the same inside the shell and out of it. Nothing else they touch changes.

### For Cbox Dash and other apps vendoring these

Swap `Button`, `Dialog`/`DialogClose`, `Field`/`useFieldControl`, `Input`/`Textarea`,
`Checkbox`, `RadioGroup`, `Switch` and `Spinner` to the package. Differences: `icon` takes a
node (`icon={<Plus />}`), not a name; `Dialog` has no Radix underneath, so a Radix `asChild`
trigger is not needed (set `open` yourself, as before); `DialogClose` is a Button (pass
`variant`), not a Radix slot.

## 0.11.2 — 2026-11-12

### Fixed

- **The palette sheet did not drag from its search bar.** The search field fills most of the
  palette's header, and fields never started a drag. A one-line field in a sheet's header now
  drags the sheet on a vertical move; a tap still focuses it and a sideways drag still moves
  the caret.
- **The Combobox search field was 13px on a phone,** so iOS zoomed into it. It is 16px below
  768px (`text-base md:text-[13px]`) and 13px as before from 768px. Apps that set it to 16px in
  their own CSS can drop that.
- Every field inside the shell is 16px below 768px, whatever the pointer.

## 0.11.1 — 2026-11-11

The phone shell feels like an app: sheets drag and resize, the page behind holds still, nothing
zooms by accident and every list scrolls both ways. No prop changes; nothing for apps to change
in code. Apps should check their viewport meta tag (below).

### Fixed

- **Switch app on the phone got stuck** ("scrolls one way, then won't come back"). The app grid
  inside the sheet was a scroll container of its own (`.cbx-menu-apps { overflow-y: auto }`,
  given an 8px phantom range by the footer's negative margin) nested in the sheet's scrolling
  body. iOS latches a gesture onto the innermost scroller and bounces it at its edge instead of
  handing it to the body, so the body could not scroll back. Inside a sheet, menus and lists no
  longer scroll on their own: each sheet has one scroller, its body.
- **The page behind a sheet scrolled.** `overscroll-behavior: contain` on the sheet body was
  all there was, and iOS ignores it when the gesture starts on the header or a list is at its
  edge. A counted scroll lock now holds the page while any sheet, the palette or the phone's
  Help is open (`overflow: hidden` on the root, plus a touch guard that cancels any touch that
  would scroll outside the open layer or past a list's edge; pinch-zoom is never taken). The
  scroll position, and a scrollable `<main>`/`scroll-region` if an app has one, come back
  unchanged on close. No `position: fixed` on the body, so the sticky top bar does not jump.
- **Closing a sheet scrolled the page** in Safari: focus went back to the opener with
  scrolling. It now returns with `preventScroll`.
- **A swipe across the scrim closed the sheet** (it closed on pointer down). It now closes on a
  tap that starts and ends on the scrim.

### Changed

- **Sheets drag like iOS sheets** (every bottom sheet: Where you work and its steps, Switch app,
  create, Help, the palette). The grab handle and header drag; the content drags from its top,
  or upward while the sheet can still grow. Detents: a sheet that fits its content opens at
  most about half way (60%) and grows to 92% when there is more; tall sheets open at 90% (the
  palette 94%) and rest at half the screen too. Pulled well down or flicked down, it closes.
  Pointer events and inline height/transform, no new dependency; `prefers-reduced-motion`
  turns the settle animation off.
- **No accidental zoom:** fields in the shell are 16px on a phone or touch screen, and fields
  in the page are 16px in the phone layout (iOS zooms into anything smaller).
  `touch-action: manipulation` on the phone shell and on overlays stops double-tap zoom;
  pinch-zoom is untouched.
- **Ordinary pages:** the root gets `overscroll-behavior-y: none` while the phone layout is
  on, so the page scrolls under the fixed top bar and tab bar without the whole document
  rubber-banding (this also turns off Chrome's pull-to-refresh in the phone layout).
- **On-screen keyboard:** the shell tracks the visual viewport (`--cbx-keyboard`, `--cbx-vvh`
  on `<html>`); bottom sheets and the palette sit above the keyboard and fit what is visible,
  and the tab bar hides while a field has the keyboard up instead of riding over the page.
- Sheet heights use `dvh` (with the `svh` values as fallback).

### Added

- **No double title on the phone.** The top bar shows the area's name large; a page heading
  saying the same is now hidden on the phone (kept for screen readers). `PageHeader` does it by
  itself when its `title` is a string equal to the area's name (case and spacing ignored), and
  drops its `?` there (the top bar has Help). An app's own heading opts in with the
  `data-cbx-page-title` attribute. `useShellPageTitle()` returns the top bar's title on the
  phone (`null` on a desktop) for apps that lay out their own header. Desktop is unchanged.

### For apps

- The viewport meta tag should be
  `width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content`.
  The shell does not rewrite `<head>`. Do not add `maximum-scale` or `user-scalable=no`.
- An app that renders its own page heading (not `PageHeader`) adds `data-cbx-page-title` to it,
  and can drop any per-app hack that hid a duplicate title on the phone.
- Keep the app's own phone fields at 16px or more (an app that styles fields in a later cascade
  layer than the shell CSS keeps its own size).

## 0.11.0 — 2026-11-11

The phone layout is the approved V6 design, plus V7's create sheet. Every addition to the
`shell` prop and `CboxShell` is optional: a 0.10 prop renders, on a desktop as before.

### Changed

- **Phone (< 768px): new chrome.** A top bar with the context pill (organization chip, the
  levels above the deepest small, the deepest large with its environment colour), Help with an
  unread dot, Search and the page's "+"; the area's name large, a "not production" banner, the
  area's pages as chips; a bottom tab bar with up to four areas and More. More is a full screen
  with push navigation (search all pages, areas with their grouped pages, "Where you work",
  Help, Switch app, the profile last and an account screen). The ☰ navigation sheet and the
  breadcrumb context button are gone.
- **Phone context sheet:** Organization and Project rows that open their own searchable lists,
  environment quick picks and "All N environments" grouped by the app's groups. From More it
  opens at the chosen level.
- **Phone Help** is a bottom sheet, "Help with {page}": ask, the shared context, your
  conversations, articles for the page, Chat with support and the Help centre; "Talk to a
  person" after every question.
- **Palette (both layouts):** scope chips (All, Actions, Records, Pages, Help). Empty, it shows
  "On {page}", Recent and Switch; with a query the order is Actions, Go to, Records, Pages,
  Help, Ask Cbox. "Docs and help" is now "Help". On the phone it is a sheet with Cancel.
- **Desktop:** unchanged, except the palette above, the create panel, and a "not production"
  banner under the header when the environment is not live and no sandbox strip shows.

### Added

- `ContextItem.live`, `group`, `description`; `ContextTone` also `staging`, `preview`, `development`.
- `nav.tabs` (the phone's tab bar).
- `page.create` and `page.actions`; `PaletteAction.hint` and `PaletteAction.create`.
- `palette.recent` (`PaletteRecord[]`); without it, Recent lists the pages last visited on the device.
- `create` (`ShellCreate`: `items: ShellCreatable[]`, `default`) and `CboxShell`'s
  `renderCreate(form)`: the create sheet with a navigation stack (V7). `CreateForm`,
  `CreateField`, `CreateRefField`, `CreateSubmit`, `useShellCreate()` and the types
  `ShellCreateForm`, `ShellCreated`, `ShellRenderCreate`.
- `CboxShell`'s `searchRecords(query, signal)`: the app's own records search for the palette.
- `help.articles` (articles sent with the page) and `help.unread` (the count before
  `updatesUrl` answers).
- Helpers `isLive`, `quickEnvironments`, `groupItems`.

### Tests

- Unit: the phone top bar, chips, banner, tab bar, More and its screens, the context sheet,
  Help sheet, palette groups and scopes, the create stack, a Billing-shaped fixture.
- Playwright: phone and desktop states of the Billing fixture (`?fixture=billing`), light and
  dark, with axe on every phone sheet. Old phone baselines for the ☰ sheet were removed.

## v0.10.4 — 2026-11-11

Backward compatible: no `shell` prop or component prop changes.

### Fixed

- **Switching organization, project or environment did nothing.** `CboxShell` posted `{ <level key>: id, …, return_to }`, while laravel-console-kit's `/shell/switch` reads `select[<level key>]` and `from` (its documented contract, also used by its palette links), so it answered 404 "Nothing to switch to.". The shell now posts `{ select: {…}, from }` (`switchBody()`, new), and the default `navigate` sends nested objects as `select[project]=…` form fields. Works with every console-kit 0.2.x; console-kit 0.2.5 also accepts the old body.
- **The document scrolls, not `<main>`.** `.cbx-shell` was `height: 100svh; overflow: hidden` with `<main>` as a smooth-scrolling inner scroller, so Inertia neither reset the scroll on a new page nor restored it on back and forward, and full-page screenshots were blank below the fold. The shell now has `min-height: 100svh`; the rail, the header, the subnav and docked Help are `position: sticky`. `<main>` is no longer a scroller and has no `scroll-behavior: smooth`.
- **Tone text contrast.** `StatusPill` (11px) wrote success, info and warning at 2.2–3.0:1 in light, and destructive under 4.5:1 in both themes. New text tokens `--success-text`, `--info-text`, `--warning-text`, `--destructive-text` (Tailwind `text-*-text`, also in the v3 preset) reach 4.5:1 on the soft tint over card, canvas and background, light and dark. `StatusPill`, `StatTile`'s icon, the combobox's info row and the inbox error use them. The fills are unchanged.
- **StatTile caption** was `text-muted-foreground/80` (3.8:1); it is full `text-muted-foreground` (6:1 light, 6.2:1 dark).
- **SectionHeader** stacked its actions under the title below `sm`, leaving a lone "View all" on its own line. The actions now stay beside the title while there is room and wrap under it, left aligned, when there is not; several actions wrap among themselves.
- **Context switcher keyboard.** Focus did not move into a menu when it opened: it was placed before it was shown (`visibility: hidden`), and a hidden element cannot take focus. It now moves into the search field with a fine pointer, else into the list. ↓ (or ↑) on a context trigger opens its menu (or moves into it when open), and Esc on the trigger of an open menu closes it; Esc inside a menu still returns focus to the trigger.

### Deprecated

- `switchPayload()` (the flat body). Use `switchBody()`. Removed in 0.11.

### Tests

- Playwright: the context switcher from the keyboard, the document scroll with the sticky chrome (scrolled and full-page snapshots, light and dark, 1440 and 390). The mobile charts snapshot now shows all four charts (the inner scroller cut off the last).
- Unit: the tone and muted contrast on the published tokens, the switch body and its form fields, focus on a touch screen, ↓ and Esc on the trigger, the primitives' classes.

## v0.10.3 — 2026-11-11

All additions are optional; a 0.10.2 `shell` prop renders as before.

### Added

- `shell.banners`: every strip under the header, top to bottom. laravel-console-kit sends the sandbox strip first, then the app's banners, so an app banner (a tax hold) no longer hides the sandbox strip. A `sandbox` strip still shows only while the current context has test data. Without `banners`, the single `banner` shows as before.
- Rail lock: an area whose pages are all locked shows a lock on its rail item (a badge on the icon while collapsed, after the label when open), is named "{area} (locked)" for screen readers, and is marked the same in the phone nav.
- `BarChart` and `WaterfallChart` in `@cboxdk/cbox-ui/charts`: side-by-side, stacked and horizontal bars, and a waterfall (bridge), in the chart tokens with `TimeChart`'s fonts, grid and tooltip. The chart engine now registers ECharts' bar chart and legend, so an app no longer registers them itself. `niceRange`, `barExtent` and `waterfallBars` hold the arithmetic.
- Visual snapshots and axe for the banners with a locked rail area, and snapshots of the charts.

### Unchanged on purpose

- The header's Search button keeps "Search or ask…": spec §4.3 fixes that label in every app. `palette.placeholder` still changes the palette's search field only.

## v0.10.2 — 2026-11-11

### Fixed

- ⌘K no longer makes "Ask Cbox" the active row while results load. Pasting an id and pressing Enter opened Ask instead of the record. The highlight now goes to the first result of the current query; while results are on their way no row is active and Enter does nothing. Ask takes the highlight only once every group has answered with nothing, and Ask chosen with the keyboard or mouse stays chosen.

## v0.10.1 — 2026-11-11

All additions are optional fields; a 0.10.0 `shell` prop renders as before.

### Added

- "Skip to content": a link hidden until it has focus, the shell's first focusable element. It moves focus to `<main>` (`mainId`, default `main-content`), which is now focusable (`tabIndex={-1}`).
- `NavPage.locked`: a lock and an accessible "(locked)" in the subnav and the phone nav; the page's `url` leads to the upgrade prompt. The palette's Pages show it as "Locked".
- `NavPage.count`: a badge in the subnav and the phone nav, hidden at 0.
- `NavPage.group`: group headings within an area's subnav and phone nav, each an ARIA group; pages of one group show together.
- `shell.palette.placeholder`: the app's text for the palette's search field (default "Search or ask…").

### Changed

- `shell.account` and its `profileUrl`, `switchAccountUrl` and `signOutUrl` are optional. The account menu leaves out a row without its URL; without `account` it holds only the preferences, where it used to throw. laravel-console-kit builds `account` with `->account()`.

### Fixed

- Nav areas, nav pages and the banner action also read `href` when `url` is absent. laravel-console-kit 0.2.2 sends `href`, so these links were empty.

## 0.10.0 — 2026-11-10

One shell for every Cbox app (spec `docs/specs/2026-11-10-shell-v1.md`). It replaces the two shell models, the five organization switchers and the hand-placed support of 0.9.

**Breaking.** This is a breaking minor under the 0.x caret rules: `^0.9.0` does not pick it up.

### Added

- `CboxShell`, rendered from one server-built prop, `shell`. Its TypeScript contract is exported: `Shell`, `ContextLevel`, `ContextItem`, `ContextTone`, `NavArea`, `NavPage`, `PaletteAction`, `ShellHelp`, `ShellNotifications`, `ShellAccount`, `ShellBanner`, `ShellPreferences`, `ShellNavigate`, `ShellPreferenceChange`, `AppKey`.
- Rail with the account button at the bottom; pin, Help open and subnav collapse reported through `onPreferenceChange` for the host to persist (a `cbox_shell_<key>` cookie without it) and read back from `shell.preferences` before first paint.
- Header: the organization trigger and one trigger for level 2 and 3, styled the same; Search (⌘K); Help with the unread support count; the bell only when the app has a notification source; Switch app.
- Context menus with search in every menu (it focuses itself only with a fine pointer), lazy lists from `listUrl` (`?q=`, `?parent=`, cursor pages), a gear per row from the `settingsUrl` template, inline "New …" (name only, `POST createUrl`, then the returned details page), and the project/environment cascade: hover or focus previews a project's environments, an environment switches both, a project keeps the environment of the same name, else its first. Environments carry an app-defined tone square, label and test-data flag; the sandbox strip shows only while the current one has test data.
- Command palette: Pages, Records, Actions, Go to, Docs and help, Ask Cbox; 120 ms debounce; each server group loads on its own; five per group, then "Show all in {group}"; ⌘Enter opens in a new tab.
- Help column: support updates (unread, mark read), docs and knowledge base search, three articles for the page's topic (shown in the column), Ask Cbox through the Assistant SDK's `<cbox-support>` with the page intent, Talk to a person, the support portal. Docked from 1280px (360px, 400px from 1440px), a full-screen dialog below; its state lives outside React and survives Inertia visits and remounts. It says so when Assistant is unavailable.
- Switch app grid: 440px, three columns, 48px tiles in each app's fixed hue (`APP_HUES`, or the catalog's `hue`), name and purpose; "In {organization}" and "More from Cbox" (dimmed, to `admission_url`); "All products". `parseShellCatalog` reads the catalog's new `in_organization`, `admission_url`, `purpose` and `hue`.
- Account menu: Profile and security, language, regional format and time zone (searchable lists), theme System/Light/Dark, Switch account, Sign out.
- Phone layout below 768px: ☰ navigation sheet (areas, pages, Switch app, notifications, account), one context button opening every level stacked, Search, Help full screen.
- `applyTheme`, `themeBootScript`, `useShellHelp`, `createHelpStore`, `pageIntent`.
- `tokens/shell.css` (imported by `tokens/cbox.css`, also exported as `@cboxdk/cbox-ui/shell.css`): plain CSS on the shared tokens, so the shell needs no Tailwind scan.
- Unit tests for every behaviour in §12.3, and Playwright snapshots plus axe of every open state at 1440 and 390, light and dark (`bun run test:visual`, in the pinned Playwright container; CI's `visual` job runs the same).
- Keyboard: "New …", "View all" and "All products" are on the arrow keys; a row's gear is an option of its own (→, Enter); Help gives focus back on close.
- Help left open shows docked on load and waits below 1280px; support updates reload per organization; opening an article keeps the chat element.
- Lists below the first level carry `?parent=`, and kept lists and the app catalog are dropped on a context switch.
- Links from server answers must be `http(s)://` or a `/path`.

### Removed

- `CboxAppShell`, `CboxAppSidebar`, `CboxWorkspaceShell` (with `activeNavArea`, `activeNavItem`, `navMatchLength`, `CboxNavArea`, `CboxNavItem`, `CboxNavSection`, `LinkComponent`), `TopBar`, `OrgSwitcher`, `CboxOrgContextBar`, `AppLauncher`, `AppSwitcher` (React), `UserMenu`, `SearchTrigger`, `NotificationsBell`, `CboxMobileNavDrawer`, `ContextBar` (with `ContextAvatarChip` and its types).
- The `search`, `activity` and `help` surface stubs: `SurfaceId` is `'inbox'`; `Transport.urls.search` and `SurfaceConfig.search` are gone.
- The `.cbx-workspace*`, `.cbx-rail*` and `.cbx-subnav*` rules of the old workspace shell in `tokens/cbox.css` (the new shell has its own in `tokens/shell.css`).

`<cbox-app-switcher>`, `<cbox-service-mark>` and `CboxAppCatalog` stay for apps that have not moved yet.

### Migration

1. The server shares `shell` (laravel-console-kit's `HandleShell`), with the list, create, switch, search and help endpoints described in the README ("The shell").
2. Render `<CboxShell shell={shell} LinkComponent={Link} navigate={…} onPreferenceChange={…}>` in the Inertia persistent layout, in place of `CboxAppShell`/`CboxWorkspaceShell` and the app's own header, org switcher, user menu, bell, search trigger and mobile drawer.
3. Put the theme on `<html>` before paint (server-side class, or `themeBootScript`), and read `railPinned`, `helpOpen` and `subnavCollapsed` from the cookie into `shell.preferences`.
4. Remove the app's copied `shared-shell.css`, `app-switcher.ts`, `Shell.tsx`, `service-marks.json`, `chrome/*`, and its own `<cbox-support>` mount: the Help column mounts it.
5. Rename "Workspace", "Tenant" and "Team" to "Organization" in the app's strings.

## 0.9.0 — 2026-11-10

One Switch-app control for every Cbox app. Until now each Blade app carried its own copy of `app-switcher.ts` and its CSS, and they had drifted apart.

- New entry `@cboxdk/cbox-ui/app-switcher` (ESM, no React): importing it defines `<cbox-app-switcher endpoint current labels theme>` and `<cbox-service-mark service theme>`. Both render in a shadow root with their own styles (constructed stylesheets, so a strict `style-src` CSP is fine), so no app stylesheet can change them; they take only the Cbox colour tokens, each with a fallback.
- Icons only from the catalog's `icon_url`/`icon_dark_url`, swapped with the theme (`.dark`/`[data-theme]` on the root, else `prefers-color-scheme`; `theme="class"` for hosts whose tokens only follow `.dark`). Initials, on the same small tile, when an app has no icon or its icon fails; a real icon never sits on a tile.
- **Breaking:** no "Reconnect to Cbox ID" link and no "Try again" button. A `401 { signin_url }` sends the top window to `signin_url` when the person opens the control; the legacy `{ authorize_url }` the same way with `return_to`. A guard stops it from looping. Network and server errors show "Apps could not be loaded." and retry by themselves with backoff. The `retry` and `reconnect` labels are ignored.
- **Breaking:** `CboxAppCatalogState`'s `authorization_required` is now `signin_required` with `signinUrl` and `authorizeUrl`. `signInTarget` is exported.
- `CboxAppCatalog` is now a thin wrapper that renders `<cbox-app-switcher>`, so React and Blade apps are identical. It takes `theme`.
- The kept catalog (`localStorage` `cbox-app-catalog`) also keeps `launch_url`, so the grid paints at once on the next page. `readKnownAppCatalog` is exported from the root entry.
- Arrow keys, Home and End move between tiles; Tab stays in the panel; Escape closes it and gives focus back to the button.

## 0.8.0 — 2026-11-10

App icons come from Cbox ID's catalog, one light and one dark upload per app. No app keeps a local copy of the marks.

- `CboxAppCatalog` reads `icon_dark_url` next to `icon_url` and shows the icon for the current theme. **Breaking:** the `icons` prop (host-supplied marks) is gone; drop it and delete the app's local marks.
- `CboxAppIcon` renders one app's catalog icon: both uploads, swapped by the token stylesheet under `.dark` or `[data-theme="dark"]`, the initials when there is no icon or it fails to load. Only `https:` icon URLs are rendered.
- `CboxServiceMark` renders an app's own mark from the catalog this browser last kept. `CboxAppCatalog` keeps each answer (`localStorage`, key `cbox-app-catalog`) and tells the page, so the marks paint at once on the next page and repaint when the live answer arrives. `rememberAppCatalog` and `useKnownAppCatalog` are exported for hosts that load the catalog themselves.
- `CboxBrand` in collapsed mode (the rail) shows the app's catalog icon once it is known, and the Cbox icon until then.
- `AppSwitcher` and `AppLauncher`: `CboxAppLink.iconDarkUrl` joins `iconUrl`; both render through `CboxAppIcon`.
- Tokens: `.cbx-app-icon`, `.cbx-app-icon-light`, `.cbx-app-icon-dark` and `.cbx-app-icon-single`.

## 0.7.0 — 2026-11-09

Found while moving Cbox Infra onto the shell:

- `CboxWorkspaceShell`: the most specific href decides the active area and item (an area at the organization root no longer claims every page beneath it); active links carry `aria-current="page"`; the rail's pinned state and the subnav's collapsed state can be controlled by the host (`pinned`/`onPinnedChange`, `collapsed`/`onCollapsedChange`, or `defaultPinned`/`defaultCollapsed`); `brandHref` and `mainId` (default `main-content`, for a skip link). `activeNavArea`, `activeNavItem` and `navMatchLength` are exported for hosts that draw the same navigation elsewhere (a command palette, an eyebrow).
- `CboxAppCatalog`: the Switch-app control fed live from the host's same-origin catalog endpoint (the contract Infra, Signals and Stache each re-implemented), with `refresh_after` polling while open, the reconnect link when the grant is missing, and host-supplied marks. `parseAppCatalog` and `authorizeHref` are exported.
- `UserMenu`: `LinkComponent` for the account and organization rows, so an app whose profile page is its own keeps the visit client-side.
- `CboxUser.id` and `CboxOrganization.id` accept a string as well as a number: the apps mirror Cbox ID's prefixed ids (`usr_…`, `org_…`).
- Tokens: dark mode also applies under `[data-theme="dark"]`, for hosts that store the choice as an attribute and paint it before first paint.
- `interpolate` (the `{name}` placeholder rule the chrome's strings use) is exported, so a host's translator can apply it.
- `LinkComponent` accepts `aria-current`.

- Charts on ECharts in `@cboxdk/cbox-ui/charts`: `TimeChart` (events, per-series lines, zoom) and the `Chart` wrapper; `echarts` ^6 is an optional peer dependency. `Sparkline`, `niceTicks` and `timeTicks` stay in the root entry without ECharts.
- Included from main since 0.6.0: aligned core tokens and two-tier workspace navigation (`CboxWorkspaceShell`), host-owned localization for shared chrome (`CboxLocalizationProvider`), compact context and service branding on mobile, organization breadcrumb avatar geometry. Token values changed, so this is a minor release.
