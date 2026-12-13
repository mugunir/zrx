import { desc, eq } from "drizzle-orm";
import { InviteManager } from "@/components/app/invite-manager";
import { requireAdmin } from "@/lib/auth/viewer";
import { getDb } from "@/lib/db";
import { invites, users } from "@/lib/db/schema";

export const metadata = { title: "Invites" };

export default async function InvitesPage() {
  await requireAdmin();

  const rows = await getDb()
    .select({ invite: invites, usedByEmail: users.email })
    .from(invites)
    .leftJoin(users, eq(users.id, invites.usedByUserId))
    .orderBy(desc(invites.createdAt));

  const items = rows.map(({ invite, usedByEmail }) => ({
    id: invite.id,
    code: invite.code,
    usedByEmail,
    usedAt: invite.usedAt?.toISOString() ?? null,
    expiresAt: invite.expiresAt?.toISOString() ?? null,
    createdAt: invite.createdAt.toISOString(),
  }));

  return (
    <div className="space-y-4">
      <div className="pb-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-amber">
          Admin
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Invites
        </h1>
        <p className="mt-1 text-[13px] text-white/40">
          Mint and revoke single-use codes for new players.
        </p>
      </div>
      <InviteManager items={items} />
    </div>
  );
}
