"use client";

import { useActionState, useState } from "react";
import { createUserAction, removeUserAction, setPasswordAction } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ListedUser = { id: string; username: string; isAdmin: boolean; isYou: boolean };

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

export function UserList({ users }: { users: ListedUser[] }) {
  return (
    <ul className="mt-4 flex flex-col gap-3">
      {users.map((u) => (
        <UserRow key={u.id} user={u} />
      ))}
    </ul>
  );
}

function UserRow({ user }: { user: ListedUser }) {
  const [result, action, pending] = useActionState(setPasswordAction.bind(null, user.id), null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setRemoving(true);
    setError(null);
    try {
      const removed = await removeUserAction(user.id);
      if (!removed?.ok) setError(removed?.message ?? null);
    } catch {
      setError("Couldn't remove the User. Please try again.");
    }
    setRemoving(false);
  }

  const passwordId = `password-${user.id}`;
  return (
    <li className="glass flex flex-col gap-3 rounded-3xl p-4">
      <div className="flex items-center gap-2">
        <span className="flex-1 text-lg font-light">
          {user.username}
          {user.isAdmin && <span className="ml-2 text-sm text-muted-foreground">Admin</span>}
          {user.isYou && <span className="ml-2 text-sm text-muted-foreground">(you)</span>}
        </span>
        {!user.isYou && (
          <ConfirmButton
            label="Remove"
            target={user.username}
            title={`Remove ${user.username}?`}
            description="All their Videos are deleted and their Share Links stop working."
            pending={removing}
            pendingLabel="Removing…"
            onConfirm={remove}
          />
        )}
      </div>
      <form action={action} className="flex flex-wrap items-end gap-2">
        <div className="flex min-w-40 flex-1 flex-col gap-2">
          <Label htmlFor={passwordId}>New password for {user.username}</Label>
          <Input id={passwordId} name="password" type="password" autoComplete="new-password" minLength={8} required />
        </div>
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Setting…" : "Set password"}
        </Button>
      </form>
      <Message result={result} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </li>
  );
}
