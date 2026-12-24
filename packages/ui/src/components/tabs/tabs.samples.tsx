import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

/** Three tabs. The first is chosen. Press another, or use the arrow keys, to change. */
export const basic = () => (
  <div className="max-w-md">
    <Tabs defaultValue="overview">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="tasks">Tasks</TabsTrigger>
        <TabsTrigger value="people">People</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Fourteen tasks, three people, due before the season opens.</TabsContent>
      <TabsContent value="tasks">The list of tasks goes here.</TabsContent>
      <TabsContent value="people">The list of people goes here.</TabsContent>
    </Tabs>
  </div>
);

/** One tab is disabled: it cannot be chosen. */
export const withDisabled = () => (
  <div className="max-w-md">
    <Tabs defaultValue="tasks">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="tasks">Tasks</TabsTrigger>
        <TabsTrigger value="history" disabled>
          History
        </TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Fourteen tasks, three people, due before the season opens.</TabsContent>
      <TabsContent value="tasks">The list of tasks goes here.</TabsContent>
      <TabsContent value="history">Nothing has happened yet.</TabsContent>
    </Tabs>
  </div>
);
