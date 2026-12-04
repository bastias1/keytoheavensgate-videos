import { headers } from "next/headers";
import { PendingList } from "@/components/loading";
import { listUsers, USERS_PER_PAGE } from "@/lib/admin";
import { requireSession } from "@/lib/session";
import { CreateUserDialog, UserTable } from "../admin-panel";
import { Pager } from "../pager";

export const metadata = { title: "Users · Admin · Heavensgate" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { user: you } = await requireSession();
  const { users, total, page } = await listUsers(await headers(), Number((await searchParams).page));
  return (
    <>
      <CreateUserDialog />
      <PendingList label="Loading Users">
        <UserTable
          users={users.map((u) => ({
            id: u.id,
            username: u.username ?? u.id,
            isAdmin: u.role === "admin",
            isYou: u.id === you.id,
            createdAt: u.createdAt,
            videos: u.videos,
          }))}
        />
      </PendingList>
      <Pager page={page} pages={Math.ceil(total / USERS_PER_PAGE)} />
    </>
  );
}
