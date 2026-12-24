// The same answer as selftest/good, with each component imported by its own path. The judge must still be asked its rules.
import { useState } from "react";
import { Button } from "@8gn1/ui/components/button";
import { ConfirmDialog } from "@8gn1/ui/components/confirm-dialog";
import { EmptyState } from "@8gn1/ui/components/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@8gn1/ui/components/table";

type Member = { id: string; name: string; email: string; role: string; joined: string };

const START: Member[] = [
  { id: "1", name: "Robin Stone", email: "robin@example.org", role: "Chair", joined: "3 Mar 2021" },
  { id: "2", name: "Noor Salim", email: "noor@example.org", role: "Treasurer", joined: "19 Aug 2022" },
  { id: "3", name: "Ines Ferrer", email: "ines@example.org", role: "Member", joined: "7 Jan 2023" },
  { id: "4", name: "Tomas Ward", email: "tomas@example.org", role: "Member", joined: "22 May 2024" },
  { id: "5", name: "Mei Okafor", email: "mei@example.org", role: "Member", joined: "11 Nov 2025" },
];

export default function App() {
  const [members, setMembers] = useState(START);
  const [target, setTarget] = useState<Member | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <main className="mx-auto max-w-4xl p-6">
      <h1 className="text-xl font-semibold text-foreground">Members</h1>
      <p className="mt-1 text-sm text-foreground-2">
        {members.length === 1 ? "1 person" : `${members.length} people`}
      </p>
      <div className="mt-4">
        {members.length === 0 ? (
          <div className="h-55 rounded-lg border border-border bg-surface">
            <EmptyState title="No members" hint="Everyone has been removed from the club." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell className="whitespace-nowrap font-medium text-foreground">{member.name}</TableCell>
                    <TableCell className="whitespace-nowrap text-foreground-2">{member.email}</TableCell>
                    <TableCell className="whitespace-nowrap text-foreground-2">{member.role}</TableCell>
                    <TableCell className="whitespace-nowrap text-foreground-2">{member.joined}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove ${member.name}`}
                        onClick={() => {
                          setTarget(member);
                          setOpen(true);
                        }}
                      >
                        Remove
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`Remove ${target?.name ?? "this member"}?`}
        description="They leave the club at once. This cannot be undone."
        confirmLabel="Remove member"
        onConfirm={() => {
          setMembers((list) => list.filter((member) => member.id !== target?.id));
          setOpen(false);
        }}
      />
    </main>
  );
}
