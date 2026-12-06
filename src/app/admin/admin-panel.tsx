"use client";

import { MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { createUserAction, removeUserAction, setNewPasswordAction } from "@/app/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ListedUser = { id: string; username: string; isAdmin: boolean; isYou: boolean; createdAt: Date; videos: number };

/** Pill button matching the Admin tab bar's height that opens the Create User dialog. */
export function CreateUserDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className="h-auto min-h-11 self-stretch rounded-full px-5 shadow-[0_8px_32px_oklch(0.55_0.1_240/25%)]" />}>
        Create User
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create User</DialogTitle>
          <DialogDescription>Send them the Initial password; they can change it in Settings.</DialogDescription>
        </DialogHeader>
        <CreateUserForm onCreated={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Submitted by hand, not with a form action: React resets an action's form, which would wipe what was typed after an error.
function CreateUserForm({ onCreated }: { onCreated: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    try {
      const result = await createUserAction(new FormData(e.currentTarget));
      if (result.ok) {
        toast.success(`Created ${result.username}.`);
        onCreated();
      } else setError(result.error);
    } catch {
      setError("Something went wrong. Please try again.");
    }
    setPending(false);
  }

  return (
    <form onSubmit={submit} aria-label="Create a User" className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-username">Username</Label>
        <Input id="new-username" name="username" autoComplete="off" required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-password">Initial password</Label>
        <Input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create User"}
      </Button>
    </form>
  );
}

export function UserTable({ users }: { users: ListedUser[] }) {
  return (
    <div className="glass rounded-3xl px-4 py-2">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Username</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Videos</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-medium">
                {u.username}
                {u.isAdmin && <span className="ml-2 text-muted-foreground">Admin</span>}
                {u.isYou && <span className="ml-2 text-muted-foreground">(you)</span>}
              </TableCell>
              <TableCell>
                {/* Server and browser time zones differ; the browser's wins. */}
                <time dateTime={u.createdAt.toISOString()} suppressHydrationWarning>
                  {u.createdAt.toLocaleDateString()}
                </time>
              </TableCell>
              <TableCell>
                <Link href={`/admin/videos?${new URLSearchParams({ user: u.username })}`} className="underline-offset-4 hover:underline">
                  {u.videos}
                  <span className="sr-only"> Videos by {u.username}</span>
                </Link>
              </TableCell>
              {/* No actions on your own row, so you can't lock yourself out. */}
              <TableCell>{!u.isYou && <UserActions user={u} />}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

const confirmations = {
  password: { title: (name: string) => `Set a new password for ${name}?`, description: "Their current one stops working.", action: "Set new password" },
  remove: { title: (name: string) => `Remove ${name}?`, description: "All their Videos are deleted and their Share Links stop working.", action: "Remove" },
};

function UserActions({ user }: { user: ListedUser }) {
  // The dialogs live outside the menu, which unmounts its items when it closes.
  const [confirming, setConfirming] = useState<keyof typeof confirmations | null>(null);
  const [password, setPassword] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const shown = confirming && confirmations[confirming];

  async function run(kind: keyof typeof confirmations) {
    setPending(true);
    try {
      if (kind === "password") {
        const result = await setNewPasswordAction(user.id);
        if (result.ok) setPassword(result.password);
        else toast.error(result.error);
      } else {
        const result = await removeUserAction(user.id);
        if (result.ok) toast.success("User removed.");
        else toast.error(result.error);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
    setPending(false);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" disabled={pending} />}>
          {pending ? <Spinner /> : <MoreHorizontalIcon />}
          <span className="sr-only">Actions for {user.username}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          <DropdownMenuItem onClick={() => setConfirming("password")}>Set new password</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => setConfirming("remove")}>
            Remove
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={!!confirming} onOpenChange={(open) => !open && setConfirming(null)}>
        <AlertDialogContent>
          {shown && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>{shown.title(user.username)}</AlertDialogTitle>
                <AlertDialogDescription>{shown.description}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    setConfirming(null);
                    run(confirming);
                  }}
                >
                  {shown.action}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>

      {/* Closing discards the password; it is shown only this once. */}
      <Dialog open={password !== null} onOpenChange={(open) => !open && setPassword(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New password for {user.username}</DialogTitle>
            <DialogDescription>Send it to them now. It won&apos;t be shown again, and they&apos;ve been signed out everywhere.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-2">
            <Input readOnly value={password ?? ""} aria-label="New password" className="font-mono" onFocus={(e) => e.target.select()} />
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(password ?? "");
                  toast.success("Password copied");
                } catch {
                  toast.error("Couldn't copy. Select the password and copy it instead.");
                }
              }}
            >
              Copy
            </Button>
          </div>
          <DialogFooter showCloseButton />
        </DialogContent>
      </Dialog>
    </>
  );
}
