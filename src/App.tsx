import { useEffect, type ReactNode } from "react";
import { Avatar, EmptyState, ToasterProvider, initials, useMedia } from "@8gn1/ui";
import { PROJECTS, projectName } from "./model";
import { MyWork } from "./pages/MyWork";
import { Project, ProjectList } from "./pages/Projects";
import { Settings } from "./pages/Settings";
import { TaskPanel } from "./pages/TaskPanel";
import { Tasks } from "./pages/Tasks";
import { useRoute, type Route } from "./router";
import { AppProvider, useApp } from "./store";

export default function App() {
  return (
    <AppProvider>
      <ToasterProvider>
        <Shell />
      </ToasterProvider>
    </AppProvider>
  );
}

function pageName(route: Route) {
  if (route.page === "project") return projectName(route.projectId);
  return { "my-work": "My work", tasks: "Tasks", projects: "Projects", settings: "Settings", unknown: "Not found" }[
    route.page
  ];
}

function Shell() {
  const route = useRoute();
  /** Below this width an open task covers the screen, so what is under it is switched off. */
  const narrow = useMedia("(max-width: 1023.98px)");
  const covered = narrow && route.taskId !== null;
  const name = pageName(route);
  const project = PROJECTS.find((p) => p.id === route.projectId);

  useEffect(() => {
    document.title = `${name} · Larkfield tasks`;
  }, [name]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.base]);

  return (
    <div className="flex min-h-dvh flex-col sm:flex-row">
      <div inert={covered} className="contents">
        <aside className="sticky top-0 hidden h-dvh w-52 shrink-0 flex-col gap-4 overflow-y-auto border-r border-border bg-sidebar p-3 sm:flex">
          <p className="px-2 text-sm font-semibold text-foreground">Larkfield tasks</p>
          <nav aria-label="Main" className="flex flex-col gap-0.5">
            <NavLink href="#/my-work" current={route.page === "my-work"}>
              My work
            </NavLink>
            <NavLink href="#/tasks" current={route.page === "tasks"}>
              Tasks
            </NavLink>
            <NavLink href="#/projects" current={route.page === "projects"}>
              Projects
            </NavLink>
            <div className="flex flex-col gap-0.5 pl-3">
              {PROJECTS.map((p) => (
                <NavLink
                  key={p.id}
                  href={`#/projects/${p.id}`}
                  current={route.page === "project" && route.projectId === p.id}
                >
                  {p.name}
                </NavLink>
              ))}
            </div>
            <NavLink href="#/settings" current={route.page === "settings"}>
              Settings
            </NavLink>
          </nav>
          <div className="mt-auto">
            <SignedIn />
          </div>
        </aside>

        <header className="border-b border-border bg-sidebar px-3 py-2 sm:hidden">
          <SignedIn />
        </header>

        <main className="min-w-0 flex-1 p-4 pb-24 sm:pb-6">
          {route.page === "my-work" ? <MyWork base={route.base} /> : null}
          {route.page === "tasks" ? <Tasks base={route.base} openId={route.taskId} /> : null}
          {route.page === "projects" ? <ProjectList /> : null}
          {route.page === "project" && project ? (
            <Project key={project.id} projectId={project.id} base={route.base} />
          ) : null}
          {route.page === "settings" ? <Settings /> : null}
          {route.page === "unknown" || (route.page === "project" && !project) ? (
            <EmptyState title="There is no page at this address" hint="Choose a place from the menu." />
          ) : null}
        </main>

        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border bg-sidebar sm:hidden"
        >
          <TabLink href="#/my-work" current={route.page === "my-work"}>
            My work
          </TabLink>
          <TabLink href="#/tasks" current={route.page === "tasks"}>
            Tasks
          </TabLink>
          <TabLink href="#/projects" current={route.page === "projects" || route.page === "project"}>
            Projects
          </TabLink>
          <TabLink href="#/settings" current={route.page === "settings"}>
            Settings
          </TabLink>
        </nav>
      </div>

      {route.taskId !== null ? (
        <aside
          key={route.taskId}
          aria-label="Task"
          className="fixed inset-0 z-40 overflow-y-auto bg-surface lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:w-104 lg:shrink-0 lg:border-l lg:border-border"
        >
          <TaskPanel taskId={route.taskId} base={route.base} />
        </aside>
      ) : null}
    </div>
  );
}

function SignedIn() {
  const { me } = useApp();
  return (
    <div className="flex items-center gap-2">
      <Avatar aria-hidden fallback={initials(me.name)} />
      <p className="min-w-0 text-xs text-muted">
        Signed in as <span className="block break-words text-sm font-medium text-foreground">{me.name}</span>
      </p>
    </div>
  );
}

function NavLink({ href, current, children }: { href: string; current: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      aria-current={current ? "page" : undefined}
      className="rounded-md px-2 py-1.5 text-sm text-foreground-2 hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:bg-active aria-[current=page]:font-medium aria-[current=page]:text-foreground"
    >
      {children}
    </a>
  );
}

function TabLink({ href, current, children }: { href: string; current: boolean; children: ReactNode }) {
  return (
    <a
      href={href}
      aria-current={current ? "page" : undefined}
      className="flex min-h-14 items-center justify-center border-t-2 border-transparent text-xs text-foreground-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current=page]:border-primary aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
    >
      {children}
    </a>
  );
}
