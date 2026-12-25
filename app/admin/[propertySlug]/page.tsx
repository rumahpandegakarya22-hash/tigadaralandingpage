import { requireAdminPage } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function AdminPropertyIndex({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  await requireAdminPage();
  const { propertySlug } = await params;
  redirect(`/admin/${propertySlug}/property`);
}
