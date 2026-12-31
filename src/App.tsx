import { useEffect, useRef, useState } from "react";
import {
  Avatar,
  Breadcrumb,
  Breadcrumbs,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuSwitchItem,
  DropdownMenuTrigger,
  initials,
  Shell,
  ShellActions,
  ShellBar,
  ShellBrand,
  ShellMain,
  ShellNav,
  ShellNavFooter,
  ShellNavItem,
  ShellNavSection,
  ToasterProvider,
  TooltipProvider,
} from "@8gn1/ui";
import { projectName, PROJECTS } from "./model";
import { MyWork } from "./MyWork";
import { NewTask } from "./NewTask";
import { icons } from "./parts";
import { ProjectList, ProjectPage } from "./Projects";
import { listScroll, useRoute, type Route } from "./route";
import { Settings } from "./Settings";
import { StoreProvider, useStore, type ListView } from "./store";
import { TaskPanel } from "./TaskPanel";
import { Tasks } from "./Tasks";

const NAMES = { "my-work": "My work", tasks: "Tasks", projects: "Projects", settings: "Settings" };

const COLUMNS: { key: keyof ListView["columns"]; label: string }[] = [
  { key: "owner", label: "Owner column" },
  { key: "due", label: "Due date column" },
  { key: "priority", label: "Priority column" },
  { key: "stage", label: "Stage column" },
  { key: "project", label: "Project column" },
];

/** Takes the person to the new page, or into the task and back out of it. */
function useFocusOnMove({ place, taskId }: Route) {
  const listRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const before = useRef({ place, taskId });
  useEffect(() => {
    const last = before.current;
    before.current = { place, taskId };
    if (last.place === place && last.taskId === taskId) return;

    // A phone scrolls the window; a desk scrolls each side by itself.
    if (taskId) {
      window.scrollTo(0, 0);
      panelRef.current?.scrollTo(0, 0);
      panelRef.current?.querySelector<HTMLElement>("[data-panel-title]")?.focus({ preventScroll: true });
      if (last.place !== place) listRef.current?.scrollTo(0, 0);
    } else if (last.place === place) {
      window.scrollTo(0, listScroll.get(place) ?? 0);
      const link = listRef.current?.querySelector<HTMLElement>(`[data-task="${last.taskId}"]`);
      (link ?? listRef.current)?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      listRef.current?.scrollTo(0, 0);
      listRef.current?.focus({ preventScroll: true });
    }
  }, [place, taskId]);
  return { listRef, panelRef };
}

function Frame() {
  const route = useRoute();
  const { page, projectId, taskId, place } = route;
  const { me, view, setView } = useStore();
  const [adding, setAdding] = useState(false);
  const { listRef, panelRef } = useFocusOnMove(route);
  const title = projectId ? projectName(projectId) || "Not found" : NAMES[page];

  useEffect(() => {
    document.title = `${title} · Larkfield tasks`;
  }, [title]);

  return (
    <Shell>
      <ShellNav label="Main">
        <ShellBrand name="Larkfield School" href="#/my-work" />
        <ShellNavItem href="#/my-work" icon={icons.work} current={page === "my-work"}>
          My work
        </ShellNavItem>
        <ShellNavItem href="#/tasks" icon={icons.tasks} current={page === "tasks"}>
          Tasks
        </ShellNavItem>
        <ShellNavSection label="Projects" icon={icons.projects} defaultOpen>
          <ShellNavItem href="#/projects" current={page === "projects" && !projectId}>
            All projects
          </ShellNavItem>
          {PROJECTS.map((p) => (
            <ShellNavItem key={p.id} href={`#/projects/${p.id}`} current={projectId === p.id}>
              {p.name}
            </ShellNavItem>
          ))}
        </ShellNavSection>
        <ShellNavItem href="#/settings" icon={icons.settings} current={page === "settings"}>
          Settings
        </ShellNavItem>
        <ShellNavFooter>
          <ShellNavItem href="#/settings" icon={<Avatar fallback={initials(me.name)} aria-hidden="true" />}>
            <span className="sr-only">Signed in as </span>
            {me.name}
          </ShellNavItem>
        </ShellNavFooter>
      </ShellNav>

      <ShellBar>
        <Breadcrumbs>
          {projectId && <Breadcrumb href="#/projects">Projects</Breadcrumb>}
          <Breadcrumb current>{title}</Breadcrumb>
        </Breadcrumbs>
        {page === "tasks" && (
          <ShellActions>
            <Button onClick={() => setAdding(true)}>New task</Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button data-8gn1-block="screen-settings" iconOnly variant="ghost" aria-label="Task list settings">
                  {icons.view}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {COLUMNS.map((c) => (
                  <DropdownMenuSwitchItem
                    key={c.key}
                    checked={view.columns[c.key]}
                    onCheckedChange={(on) => setView((now) => ({ ...now, columns: { ...now.columns, [c.key]: on } }))}
                  >
                    {c.label}
                  </DropdownMenuSwitchItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuSwitchItem checked={view.grouped} onCheckedChange={(grouped) => setView((now) => ({ ...now, grouped }))}>
                  Group by project
                </DropdownMenuSwitchItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </ShellActions>
        )}
      </ShellBar>

      {/* The list and the open task scroll apart at a desk; on a phone or a narrow window the task takes the screen. */}
      <ShellMain className="p-0 sm:p-0">
        <div className="flex lg:h-full">
          <div ref={listRef} tabIndex={-1} className={`min-w-0 flex-1 p-4 lg:overflow-y-auto ${taskId ? "max-lg:hidden" : ""}`}>
            {page === "my-work" && <MyWork place={place} openId={taskId} />}
            {page === "tasks" && <Tasks place={place} openId={taskId} />}
            {page === "projects" &&
              (projectId ? <ProjectPage key={projectId} projectId={projectId} place={place} openId={taskId} /> : <ProjectList />)}
            {page === "settings" && <Settings />}
          </div>
          {taskId && (
            <aside ref={panelRef} aria-label="Task" className="min-w-0 bg-surface max-lg:flex-1 lg:w-96 lg:shrink-0 lg:overflow-y-auto lg:border-s lg:border-border xl:w-lg">
              <TaskPanel key={taskId} taskId={taskId} place={place} />
            </aside>
          )}
        </div>
      </ShellMain>

      <NewTask open={adding} onClose={() => setAdding(false)} place={place} />
    </Shell>
  );
}

export default function App() {
  return (
    <TooltipProvider>
      <ToasterProvider>
        <StoreProvider>
          <Frame />
        </StoreProvider>
      </ToasterProvider>
    </TooltipProvider>
  );
}
