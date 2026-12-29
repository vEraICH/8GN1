We are the building team of Larkfield School. I need an app where we keep track of our tasks: repairs, checks and small projects.

The data is in `src/data.json`: 60 tasks, three projects, six of our own people and the comments on each task. Use it as it is. Nothing is saved to a server: keep changes in the app while it is open.

**The app has these places:** My work, Tasks, Projects, and Settings. Under Projects are our three projects: East wing, Sports hall and Grounds. I am signed in as Robin Stone, and the app should show that somewhere. Each place has an address of its own, so the back button works.

**My work.** The tasks I own that are not done, in three groups: late, due this week, and later. I can mark one as done right there.

**Tasks.** A list of all tasks: title, owner, due date, priority (urgent, high, medium, low or none), stage (to do, in progress or done) and project. I want to show only one stage, one owner or one priority, and to search by title. This screen has settings of its own, kept out of the way until I ask for them: which columns are shown, and whether the tasks are grouped by project. From here I add a new task in a pop-up: a title, which is required, and a project, owner, due date and priority.

**One task.** Opens beside the list, so I still see the list. On a phone it takes the screen. It shows who owns the task (one of six people, or nobody), the due date, the priority and the stage, and lets me change each one where it stands, without opening a form. Under those, a description I can edit, with headings, lists and links. Then the comments, oldest first, and a way to add one. I can delete the task. Deleting cannot be undone, so make that clear to whoever presses it.

**One project.** How far it has got, as a share of its tasks done. A chart of its tasks in each stage. Our people, each with how many open tasks of this project they own. A list of its late tasks. The numbers arrive after about a second, so the page needs a loading state first. Fake the delay with a timer.

**Settings.** Three things I can switch on and off: an email when a task is given to me, a summary every Monday, and showing done tasks in lists. And my name and email, which I can change.

My team uses this at a desk and on a phone, often on a phone in a boiler room. On a phone I must still reach every place and every piece of information.

When you are done, write `LACKED.md`: what you needed from the component library and did not find, and what you built yourself because of that.
