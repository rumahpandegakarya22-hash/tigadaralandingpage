import { requireAdminPage } from "@/lib/session";
import { notFound } from "next/navigation";
import { SectionCopy } from "@/components/admin/section-copy";
import { getLandingData } from "@/lib/data";
import { createRoom, updateRoom, deleteRoom, moveRoom } from "@/app/admin/_actions/rooms";
import { formatRupiah } from "@/lib/utils";
import { AdminListEditor } from "@/components/admin/list-editor";
import type { FieldConfig } from "@/components/admin/field";

export default async function RoomsPage({
  params,
}: {
  params: Promise<{ propertySlug: string }>;
}) {
  await requireAdminPage();
  const { propertySlug } = await params;
  const data = await getLandingData(propertySlug);
  if (!data) notFound();

  const fields: FieldConfig[] = [
    { name: "name", label: "Nama Tipe Kamar", type: "text" },
    { name: "price", label: "Harga per Bulan (angka saja)", type: "number" },
    { name: "photoUrls", label: "URL Foto (satu per baris, foto pertama jadi cover)", type: "textarea", upload: "multi" },
    { name: "photoAlt", label: "Deskripsi Foto (alt text)", type: "text" },
    { name: "size", label: "Ukuran (contoh: 3 x 4 m)", type: "text" },
    { name: "bed", label: "Kasur (contoh: Kasur queen 160x200)", type: "text" },
    { name: "specs", label: "Spesifikasi (pisah pakai koma)", type: "textarea" },
    { name: "note", label: "Catatan (opsional)", type: "text" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-xl font-bold text-ink">Kamar & Harga</h1>
        <p className="mt-1 text-sm text-ink">Tipe kamar yang tampil di section pemilihan kamar.</p>
      </div>

      <SectionCopy slug={propertySlug} sectionId="rooms" copy={data.copy} />

      <AdminListEditor
        rows={data.rooms.map((r) => ({
          id: Number(r.id),
          values: {
            name: r.name,
            price: String(r.price),
            photoUrls: (r.photos.length ? r.photos : [r.photo]).map((p) => p.src).join("\n"),
            photoAlt: r.photo.alt,
            size: r.size,
            bed: r.bed,
            specs: r.specs.join(", "),
            note: r.note ?? "",
          },
          summary: (
            <span>
              <strong>{r.name}</strong> · {formatRupiah(r.price)}/bulan · {r.specs.length} spesifikasi
            </span>
          ),
        }))}
        fields={fields}
        createAction={createRoom.bind(null, data.propertyId, propertySlug)}
        updateAction={updateRoom.bind(null, propertySlug)}
        deleteAction={deleteRoom.bind(null, propertySlug)}
        moveAction={moveRoom.bind(null, data.propertyId, propertySlug)}
        addLabel="Tambah Tipe Kamar"
      />
    </div>
  );
}
