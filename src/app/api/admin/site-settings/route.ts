import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/db/client";
import { siteSettings } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { revalidatePublic } from "@/lib/public/revalidate";

export async function PATCH(req: Request) {
  try {
    const user = await requireUser();
    if (!user.isOwner) {
      return NextResponse.json({ error: "Только владелец" }, { status: 403 });
    }
    const body = await req.json();
    const patch: Partial<typeof siteSettings.$inferInsert> = { updatedAt: new Date() };
    if ("contactPhone" in body) patch.contactPhone = String(body.contactPhone || "").slice(0, 64);
    if ("contactAddress" in body) {
      patch.contactAddress = String(body.contactAddress || "").slice(0, 500);
    }
    if ("contactHours" in body) patch.contactHours = String(body.contactHours || "").slice(0, 255);
    if ("contactsHtml" in body) patch.contactsHtml = String(body.contactsHtml || "");
    if ("privacyUrl" in body) patch.privacyUrl = String(body.privacyUrl || "").slice(0, 500);
    if ("consentUrl" in body) patch.consentUrl = String(body.consentUrl || "").slice(0, 500);
    if (typeof body.aiEnabled === "boolean") patch.aiEnabled = body.aiEnabled;

    const [row] = await db
      .update(siteSettings)
      .set(patch)
      .where(eq(siteSettings.id, 1))
      .returning();
    revalidatePublic();
    return NextResponse.json({ settings: row });
  } catch (e) {
    if (e instanceof Response) return e;
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка" },
      { status: 400 },
    );
  }
}
