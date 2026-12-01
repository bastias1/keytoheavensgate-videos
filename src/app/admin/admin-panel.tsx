"use client";

import { MoreHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type ListedUser = { id: string; username: string; isAdmin: boolean; isYou: boolean; createdAt: Date; videos: number };

function Message({ result }: { result: { ok: boolean; message: string } | null }) {
  if (!result) return null;
  return (
    <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm" : "text-sm text-destructive"}>
      {result.message}
    </p>
  );
}

export function CreateUserForm() {
  const [result, action, pending] = useActionState(createUserAction, null);
  return (
    <form action={action} aria-label="Create a User" className="glass flex flex-wrap items-end gap-4 rounded-3xl p-6">
      <div className="flex min-w-40 flex-1 flex-col gap-2">
        <Label htmlFor="new-username">Username</Label>
        <Input id="new-username" name="username" autoComplete="off" required />
      </div>
      <div className="flex min-w-40 flex-1 flex-col gap-2">
        <Label htmlFor="new-password">Initial password</Label>
        <Input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create User"}
      </Button>
      {result && (
        <div className="w-full">
          <Message result={result} />
        </div>
      )}
    </form>
  );
}

export function UserTable({ users }: { users: ListedUser[] }) {
  return (
    <div className="glass mt-6 rounded-3xl px-4 py-2">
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
        else toast.error(result.message);
      } else {
        const result = await removeUserAction(user.id);
        if (!result?.ok) toast.error(result?.message ?? "Couldn't remove the User.");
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
            <DialogDescription>Send it to them now. It won&apos;t be shown again. They&apos;re signed out everywhere within 5 minutes.</DialogDescription>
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
