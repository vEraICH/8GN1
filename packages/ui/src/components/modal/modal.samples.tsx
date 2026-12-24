import { Button } from "../button/button";
import { Modal, ModalClose, ModalContent, ModalDescription, ModalTitle, ModalTrigger } from "./modal";

const rows = [
  ["Owner", "Robin"],
  ["Status", "In progress"],
  ["Due", "12 March"],
  ["Estimate", "6 hours"],
];

/** A large modal for a whole record: a header, a scrolling body and a footer. Press the button to open it. */
export const record = () => (
  <Modal>
    <ModalTrigger asChild>
      <Button variant="secondary" data-sample-trigger="click">
        Open record
      </Button>
    </ModalTrigger>
    <ModalContent>
      <div className="flex items-start justify-between gap-4 border-b border-border p-4">
        <div className="min-w-0">
          <ModalTitle>Redraw the harbour map</ModalTitle>
          <ModalDescription>Task 18 in Harbour redesign</ModalDescription>
        </div>
        <ModalClose asChild>
          <Button variant="ghost" size="lg">
            Close
          </Button>
        </ModalClose>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm text-foreground">
        <p>The current map predates the new quay. Redraw it from the survey, keeping the existing symbols.</p>
        <dl className="grid grid-cols-4 gap-y-2 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted">{k}</dt>
              <dd className="col-span-3">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex justify-end gap-2 border-t border-border p-3">
        <ModalClose asChild>
          <Button>Done</Button>
        </ModalClose>
      </div>
    </ModalContent>
  </Modal>
);
