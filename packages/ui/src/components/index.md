# Components

One line per component: what it is for. Open the component's own file for when to use it, its options, its samples and its rules.

**Use the component from this package in place of writing your own element.** If one of these fits the purpose, import it: `Button`, not a `<button>` you style yourself. If none fits, say so and propose a new one.

| Component | Purpose | Instructions |
| --- | --- | --- |
| Avatar | A small picture or pair of letters standing for one person or one agent. | [avatar.md](avatar/avatar.md) |
| AvatarStack | A row of overlapping avatars standing for a group of people, with a count for those that do not fit. | [avatar-stack.md](avatar-stack/avatar-stack.md) |
| Badge | A small label showing the state or the priority of a piece of work. | [badge.md](badge/badge.md) |
| Button | Starts an action when pressed. | [button.md](button/button.md) |
| Card | A bordered surface that groups related content into one block. | [card.md](card/card.md) |
| Chart | Three small charts: progress against scope over time (`BurnupChart`), a few values side by side (`BarChart`), and how individual items spread along one scale (`DotStrip`). | [chart.md](chart/chart.md) |
| Collapse | Opens and closes a section of the page smoothly, pushing the content below it down and up. | [collapse.md](collapse/collapse.md) |
| ConfirmDialog | Asks the person to confirm one action before it happens. | [confirm-dialog.md](confirm-dialog/confirm-dialog.md) |
| Dialog | Shows a small window over the page for one focused task, and holds the person there until they finish or dismiss it. | [dialog.md](dialog/dialog.md) |
| DropdownMenu | Shows a list of actions or choices when a button is pressed. | [dropdown-menu.md](dropdown-menu/dropdown-menu.md) |
| EmptyState | Says that there is nothing to show in a place where content would normally be. | [empty-state.md](empty-state/empty-state.md) |
| FieldRow | One row of a details panel: a label on the left and its value on the right. | [field-row.md](field-row/field-row.md) |
| GitIcon | A small icon for a piece of source control: a branch, a commit, a pull request or a merge. | [git-icon.md](git-icon/git-icon.md) |
| HoverCard | Shows a card of details about a link or an item when the pointer rests on it. | [hover-card.md](hover-card/hover-card.md) |
| InlineDate | A date that reads as text and opens the browser's own date picker when pressed. | [inline-date.md](inline-date/inline-date.md) |
| InlineValue | A value that reads as plain text and opens a picker when pressed, for editing a property in place. | [inline-value.md](inline-value/inline-value.md) |
| Input | Lets a person type or choose a value in a form: `Input`, `Textarea`, `Select` and `Checkbox`, with `Field` to label them. | [input.md](input/input.md) |
| Markdown | Shows text written in Markdown as formatted content, safely, whoever wrote it. | [markdown.md](markdown/markdown.md) |
| MarkdownEditor | A box for writing formatted text that is stored as Markdown, with a rich mode, a plain mode and a preview. | [markdown-editor.md](markdown-editor/markdown-editor.md) |
| Modal | Shows a large window over the page for a whole record or a long piece of content, close to the full screen. | [modal.md](modal/modal.md) |
| ModeMark | A small mark, a drawing and a word, saying whether a screen is in Simple or Advanced mode. | [mode-mark.md](mode-mark/mode-mark.md) |
| OptionPicker | Lets a person choose one of a few options and then confirm it, so a single tap never commits a decision. | [option-picker.md](option-picker/option-picker.md) |
| PeoplePicker | A panel for choosing which person a piece of work belongs to, with search, the project's people first, and a check when the chosen person cannot see the project. | [people-picker.md](people-picker/people-picker.md) |
| Popover | Shows a small panel next to the control that opened it, for content that is not a list of actions. | [popover.md](popover/popover.md) |
| PriorityIcon | A small icon showing how urgent a piece of work is. | [priority-icon.md](priority-icon/priority-icon.md) |
| Progress | Three bars: how far a task has got (`Progress`), that something is loading (`LoadingBar`), and how full a capacity is (`Workload`). | [progress.md](progress/progress.md) |
| ScreenSettings | One gear button that holds a screen's display settings, with a mark beside it showing whether the screen is in Simple or Advanced mode. | [screen-settings.md](screen-settings/screen-settings.md) |
| SegmentedControl | Lets a person pick exactly one of a few choices that are all visible at once. | [segmented.md](segmented/segmented.md) |
| SettingsAction | A row in a `ScreenSettings` menu that opens something: a picker, a dialog, another screen. | [settings-action.md](settings-action/settings-action.md) |
| SettingsRow | The shared row shape that `SettingsSwitch` and `SettingsAction` are built from. It is internal. | [settings-row.md](settings-row/settings-row.md) |
| SettingsSwitch | One on/off row in a `ScreenSettings` menu. | [settings-switch.md](settings-switch/settings-switch.md) |
| Skeleton | A grey block that stands in for content while it loads. | [skeleton.md](skeleton/skeleton.md) |
| Splash | A full-screen page showing the product's mark while the app starts. | [splash.md](splash/splash.md) |
| StateIcon | A small round icon showing which stage a piece of work is in. | [state-icon.md](state-icon/state-icon.md) |
| Switch | Turns one setting on or off, taking effect at once. | [switch.md](switch/switch.md) |
| Table | Shows rows of items with the same fields in columns, so they can be compared. | [table.md](table/table.md) |
| Tabs | Splits one area into several panels and shows one at a time, chosen from a row of labels. | [tabs.md](tabs/tabs.md) |
| TimeStrip | A thin bar showing time recorded on a piece of work, split into time spent by agents and time added by people, against an estimate. | [time-strip.md](time-strip/time-strip.md) |
| Toast | The parts a toast is built from: a short message that appears at the edge of the window and leaves by itself. | [toast.md](toast/toast.md) |
| Toaster | Shows a short message at the bottom right of the window from anywhere in the app, with one function call. | [toaster.md](toaster/toaster.md) |
| Tooltip | Shows a few words naming or explaining a control when the pointer rests on it or it takes the keyboard focus. | [tooltip.md](tooltip/tooltip.md) |
| TypeIcon | A small icon showing what kind of work item something is: a task, a bug, an enhancement or a change request. | [type-icon.md](type-icon/type-icon.md) |
