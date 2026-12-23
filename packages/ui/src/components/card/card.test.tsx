import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card, CardContent, CardHeader, CardTitle } from "./card";

describe("Card", () => {
  it("composes header, title and content", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>TASK-018</CardTitle>
        </CardHeader>
        <CardContent>Workload view</CardContent>
      </Card>,
    );
    expect(screen.getByText("TASK-018")).toBeInTheDocument();
    expect(screen.getByText("Workload view")).toBeInTheDocument();
  });
});
