import { Button } from "../button/button";
import { Checkbox } from "../input/input";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "./popover";

/** A small panel tied to the button that opened it. The page behind stays usable. */
export const basic = () => (
  <Popover>
    <PopoverTrigger asChild>
      <Button variant="secondary" data-sample-trigger="click">
        Filters
      </Button>
    </PopoverTrigger>
    <PopoverContent align="start" className="w-56 p-3">
      <div className="mb-2 text-xs font-medium text-foreground-2">Show</div>
      <div className="flex flex-col gap-2 text-sm text-foreground">
        <label className="flex items-center gap-2">
          <Checkbox defaultChecked /> Open
        </label>
        <label className="flex items-center gap-2">
          <Checkbox defaultChecked /> In review
        </label>
        <label className="flex items-center gap-2">
          <Checkbox /> Done
        </label>
      </div>
      <div className="mt-3 flex justify-end">
        <PopoverClose asChild>
          <Button size="sm">Apply</Button>
        </PopoverClose>
      </div>
    </PopoverContent>
  </Popover>
);
