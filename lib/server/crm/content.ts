import "server-only";
import { db } from "../db";
import {
  defaultSiteSettings,
  type SiteSettings,
} from "@/lib/domain/crm/settings";
import type { deliveredCars, blogPosts } from "@/lib/cars";
export async function homeContent() {
  const rows = (
    await db().query<{ kind: string; published: unknown }>(
      "SELECT kind,published FROM crm_content WHERE visible AND published IS NOT NULL ORDER BY id",
    )
  ).rows;
  return {
    deliveredCars: rows
      .filter((r) => r.kind === "delivery")
      .map((r) => r.published) as typeof deliveredCars,
    blogPosts: rows
      .filter((r) => r.kind === "article")
      .map((r) => r.published) as typeof blogPosts,
  };
}
export async function siteSettings(): Promise<SiteSettings> {
  const r = await db().query<{ data: SiteSettings }>(
    "SELECT data FROM crm_settings WHERE id=$1",
    ["site"],
  );
  return { ...defaultSiteSettings, ...r.rows[0]?.data };
}
