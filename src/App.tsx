import { useEffect, useRef, useState } from "react";
import {
  Avatar,
  Breadcrumb,
  Breadcrumbs,
  Button,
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
  initials,
} from "@8gn1/ui";
import { ME, PROJECTS, projectName } from "./model";
import { useRoute, type Route } from "./route";
import { useStore } from "./store";
import { StoreProvider } from "./StoreProvider";
import { Split } from "./Split";
import { icons } from "./parts";
import { MyWork } from "./pages/MyWork";
import { Tasks } from "./pages/Tasks";
import { ViewMenu } from "./pages/TaskActions";
import { AddTask } from "./pages/AddTask";
import { Projects } from "./pages/Projects";
import { Project } from "./pages/Project";
import { Settings } from "./pages/Settings";

const TITLES = { "my-work": "My work", tasks: "Tasks", projects: "Projects", settings: "Settings" };

/**
 * On a narrow screen the window scrolls, and a task takes the list's place. This starts a new
 * page or task at its top, and gives the list back where it was left.
 */
function useScrollAndFocus(route: Route) {
  const main = useRef<HTMLDivElement>(null);
  const listAt = useRef(0);
  const lastPage = useRef(route.base);
  const open = route.taskId !== null;

  useEffect(() => {
    if (open) return;
    const remember = () => (listAt.current = window.scrollY);
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [open]);

  useEffect(() => {
    if (lastPage.current !== route.base) {
      lastPage.current = route.base;
      listAt.current = 0;
      window.scrollTo(0, 0);
      if (!route.taskId) main.current?.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, route.taskId ? 0 : listAt.current);
    }
  }, [route.base, route.taskId]);

  return main;
}

function Frame() {
  const route = useRoute();
  const { people } = useStore();
  const [adding, setAdding] = useState(false);
  const main = useScrollAndFocus(route);
  const me = people.find((p) => p.id === ME)!;
  const { place, projectId, taskId, base } = route;

  return (
    <Shell nav="side">
      <ShellNav label="Main">
        <ShellBrand name="Larkfield tasks" href="#/my-work" />
        <ShellNavItem href="#/my-work" icon={icons.myWork} current={place === "my-work"}>
          My work
        </ShellNavItem>
        <ShellNavItem href="#/tasks" icon={icons.tasks} current={place === "tasks"}>
          Tasks
        </ShellNavItem>
        <ShellNavSection label="Projects" icon={icons.projects} defaultOpen>
          <ShellNavItem href="#/projects" current={place === "projects" && !projectId}>
            All projects
          </ShellNavItem>
          {PROJECTS.map((p) => (
            <ShellNavItem key={p.id} href={`#/projects/${p.id}`} current={projectId === p.id}>
              {p.name}
            </ShellNavItem>
          ))}
        </ShellNavSection>
        <ShellNavItem href="#/settings" icon={icons.settings} current={place === "settings"}>
          Settings
        </ShellNavItem>
        <ShellNavFooter>
          <ShellNavItem href="#/settings" icon={<Avatar fallback={initials(me.name)} aria-hidden="true" />}>
            {me.name}
          </ShellNavItem>
        </ShellNavFooter>
      </ShellNav>

      <ShellBar>
        <Breadcrumbs>
          {projectId ? <Breadcrumb href="#/projects">Projects</Breadcrumb> : null}
          <Breadcrumb current>{projectId ? projectName(projectId) : TITLES[place]}</Breadcrumb>
        </Breadcrumbs>
        {place === "tasks" && (
          <ShellActions>
            <Button onClick={() => setAdding(true)}>New task</Button>
            <ViewMenu />
          </ShellActions>
        )}
      </ShellBar>

      <ShellMain key={base}>
        <div ref={main} tabIndex={-1} className={taskId ? "outline-none lg:h-full" : "outline-none"}>
          {place === "settings" ? (
            <Settings />
          ) : (
            <Split taskId={taskId} base={base}>
              {place === "my-work" && <MyWork openId={taskId} />}
              {place === "tasks" && <Tasks openId={taskId} />}
              {place === "projects" &&
                (projectId ? <Project key={projectId} projectId={projectId} openId={taskId} /> : <Projects />)}
            </Split>
          )}
        </div>
      </ShellMain>

      <AddTask open={adding} onOpenChange={setAdding} />
    </Shell>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <TooltipProvider>
        <ToasterProvider>
          <Frame />
        </ToasterProvider>
      </TooltipProvider>
    </StoreProvider>
  );
}
