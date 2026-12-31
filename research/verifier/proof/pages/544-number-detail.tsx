import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@8gn1/ui";

/** The app's own icon, a component like any other. */
function FilesIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M4 2h5l3 3v9H4zM9 2v3h3" />
    </svg>
  );
}

export default function App() {
  const count = 3;
  return (
    <div className="p-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary">Manifest</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem detail="Added this morning">
            <FilesIcon />
            {count} files
          </DropdownMenuItem>
          <DropdownMenuItem>Print the manifest</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
