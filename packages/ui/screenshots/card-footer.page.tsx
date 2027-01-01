import { createRoot } from "react-dom/client";
import { Button } from "../src/components/button/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "../src/components/card/card";
import { Density } from "../src/components/density/density";
import { Table, TableBody, TableCell, TableRow } from "../src/components/table/table";

// The page of card-footer.spec.ts: one card of each shape.
const buttons = (
  <>
    <Button>Publish the plan</Button>
    <Button variant="ghost">Keep it as a draft</Button>
  </>
);

function Cards() {
  return (
    <div className="flex max-w-sm flex-col gap-3">
      <Card data-case="content">
        <CardContent className="pt-3.5">Berth plan</CardContent>
        <CardFooter>{buttons}</CardFooter>
      </Card>
      <Card data-case="header">
        <CardHeader>
          <CardTitle>Berth plan</CardTitle>
        </CardHeader>
        <CardFooter>{buttons}</CardFooter>
      </Card>
      <Card data-case="words">
        <CardContent className="pt-3.5">Berth plan</CardContent>
        <CardFooter>Saved today</CardFooter>
      </Card>
      <Card data-case="form">
        <form>
          <CardContent className="pt-3.5">Berth plan</CardContent>
          <CardFooter>{buttons}</CardFooter>
        </form>
      </Card>
      <Card data-case="only">
        <CardFooter>{buttons}</CardFooter>
      </Card>
      <Card data-case="table">
        <CardContent className="p-0">
          <Table>
            <TableBody>
              <TableRow>
                <TableCell>North quay</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
        <CardFooter>{buttons}</CardFooter>
      </Card>
      <Card data-case="list">
        <CardContent className="p-0">
          <ul>
            <li className="border-b border-border p-3">North quay</li>
            <li className="border-b border-border p-3">South quay</li>
          </ul>
        </CardContent>
        <CardFooter>{buttons}</CardFooter>
      </Card>
      <Card data-case="own">
        <CardContent>Berth plan</CardContent>
        <CardFooter className="mt-0 border-t-0 pt-0">{buttons}</CardFooter>
      </Card>
      <Card data-case="padded">
        <CardContent>Berth plan</CardContent>
        <CardFooter className="p-6">{buttons}</CardFooter>
      </Card>
    </div>
  );
}

export function draw(density: "compact" | "comfortable") {
  document.getElementById("root")!.hidden = true;
  createRoot(document.body.appendChild(document.createElement("div"))).render(
    <div style={{ padding: 16 }}>
      <Density value={density}>
        <Cards />
      </Density>
    </div>,
  );
}
