import { count, desc, eq } from "drizzle-orm";
import { UserAdmin } from "@/components/app/user-admin";
import { requireAdmin } from "@/lib/auth/viewer";
import { getDb } from "@/lib/db";
import { players, users } from "@/lib/db/schema";

export const metadata = { title: "Members" };

export default async function MembersAdminPage() {
  const viewer = await requireAdmin();

  const rows = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      isAdmin: users.isAdmin,
      createdAt: users.createdAt,
      players: count(players.id),
    })
    .from(users)
    .leftJoin(players, eq(players.ownerUserId, users.id))
    .groupBy(users.id)
    .orderBy(desc(users.createdAt));

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-amber">
          Admin
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Members
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Everyone in the arena, and one-time password reset links.
        </p>
      </div>

      <UserAdmin
        selfUserId={viewer.user.id}
        users={rows.map((row) => ({
          ...row,
          players: Number(row.players),
          createdAt: row.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
