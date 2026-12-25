import { requireAdminPage } from "@/lib/session";
import { notFound } from "next/navigation";
import { SectionCopy } from "@/components/admin/section-copy";
import { getLandingData } from "@/lib/data";
import { createFacility, updateFacility, deleteFacility, moveFacility } from "@/app/admin/_actions/facilities";
import { AdminListEditor } from "@/components/admin/list-editor";
import type { FieldConfig } from "@/components/admin/field";
import { ICONS } from "@/components/site/icon-map";

export default async function FacilitiesPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  await requireAdminPage();
  const { propertySlug } = await params;
  const data = await getLandingData(propertySlug);
  if (!data) notFound();

  const fields: FieldConfig[] = [
    { name: "name", label: "Nama Fasilitas", type: "text" },
    { name: "description", label: "Deskripsi", type: "textarea" },
    { name: "icon", label: "Ikon", type: "icon" },
    { name: "photoUrl", label: "URL Foto", type: "url", upload: "single" },
    { name: "photoAlt", label: "Deskripsi Foto (alt text)", type: "text" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-xl font-bold text-ink">Fasilitas</h1>
        <p className="mt-1 text-sm text-ink">Fasilitas bersama yang tampil di section fasilitas.</p>
      </div>

      <SectionCopy slug={propertySlug} sectionId="facilities" copy={data.copy} />

      <AdminListEditor
        rows={data.facilities.map((f) => ({
          id: Number(f.id),
          values: {
            name: f.name,
            description: f.description,
            icon: f.icon,
            photoUrl: f.photo.src,
            photoAlt: f.photo.alt,
          },
          summary: (
            <span>
              <strong>{f.name}</strong> · {ICONS[f.icon]?.label ?? f.icon}
            </span>
          ),
        }))}
        fields={fields}
        createAction={createFacility.bind(null, data.propertyId, propertySlug)}
        updateAction={updateFacility.bind(null, propertySlug)}
        deleteAction={deleteFacility.bind(null, propertySlug)}
        moveAction={moveFacility.bind(null, data.propertyId, propertySlug)}
        addLabel="Tambah Fasilitas"
      />
    </div>
  );
}
