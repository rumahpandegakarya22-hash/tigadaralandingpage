import { unstable_cache } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db, pmsClient } from "./db/client";
import {
  landingProperties,
  landingHighlights,
  landingGalleryPhotos,
  landingRooms,
  landingRoomPhotos,
  landingKamarPhotos,
  landingFacilities,
  landingTestimonials,
  landingFaqs,
  landingCopy,
} from "./db/schema";
import { mergeCopy, type LandingCopy } from "./copy";
import type {
  Property,
  Highlight,
  GalleryPhoto,
  RoomType,
  Facility,
  Testimonial,
  FaqItem,
} from "./types";

export type PropertySummary = { slug: string; name: string };

export type LandingData = {
  propertyId: number;
  property: Property;
  highlights: Highlight[];
  galleryPhotos: GalleryPhoto[];
  tourVideo: { enabled: boolean; poster: GalleryPhoto; src: string };
  rooms: RoomType[];
  facilities: Facility[];
  testimonials: Testimonial[];
  faqs: FaqItem[];
  copy: LandingCopy;
  kamarPhotos: { noKamar: number; cover: GalleryPhoto; photos: GalleryPhoto[] }[];
};

// Tipe kamar jarang berubah → cache lama (1 jam), tag "kamar-types".
export const getKamarTypes = unstable_cache(
  async (): Promise<string[]> => {
    const res = await pmsClient.execute(
      "SELECT DISTINCT tipe_kamar FROM kamar WHERE tipe_kamar IS NOT NULL ORDER BY tipe_kamar"
    );
    return res.rows.map((r) => r.tipe_kamar as string);
  },
  ["kamar-types"],
  { tags: ["kamar-types"], revalidate: 3600 }
);

// Ketersediaan per tipe: di-cache 60 detik supaya endpoint publik tidak menghantam DB ops.
export const getAvailability = unstable_cache(
  async (tipeKamar: string): Promise<{ total: number; available: number }> => {
    const res = await pmsClient.execute({
      sql: `SELECT
              COUNT(*) AS total,
              SUM(
                CASE WHEN NOT EXISTS (
                    SELECT 1 FROM occupancy_history oh
                    WHERE CAST(oh.no_kamar AS INTEGER) = k.no_kamar AND oh.status = 'Check-in'
                  )
                  AND NOT EXISTS (
                    SELECT 1 FROM booking b
                    WHERE b.kamar_no = k.no_kamar AND b.status_booking = 'Check-in'
                  )
                THEN 1 ELSE 0 END
              ) AS available
            FROM kamar k
            WHERE k.tipe_kamar = ?`,
      args: [tipeKamar],
    });
    const row = res.rows[0];
    return { total: Number(row.total), available: Number(row.available ?? 0) };
  },
  ["availability"],
  { revalidate: 60 }
);

// Daftar properti untuk nav/selector → dibatalkan lewat tag "properties" saat admin edit.
export const getAllProperties = unstable_cache(
  async (): Promise<PropertySummary[]> => {
    const rows = await db
      .select({ slug: landingProperties.slug, name: landingProperties.name })
      .from(landingProperties)
      .orderBy(asc(landingProperties.id));
    return rows;
  },
  ["all-properties"],
  { tags: ["properties"], revalidate: 3600 }
);

export const getTabIcon = unstable_cache(
  async (): Promise<string | undefined> => {
    const [row] = await db
      .select({ value: landingCopy.value })
      .from(landingCopy)
      .where(eq(landingCopy.key, "tab_icon_url"));
    return row?.value;
  },
  ["tab-icon"],
  { tags: ["landing"], revalidate: 300 }
);

// Konten landing per-slug → cache, dibatalkan lewat tag "landing" saat admin edit.
export const getLandingData = unstable_cache(
  async (slug: string): Promise<LandingData | null> => {
  const [propertyRow] = await db
    .select()
    .from(landingProperties)
    .where(eq(landingProperties.slug, slug));

  if (!propertyRow) return null;

  const propertyId = propertyRow.id;

  const [highlightRows, galleryRows, roomRows, roomPhotoRows, facilityRows, testimonialRows, faqRows, copyRows, kamarPhotoRows] =
    await Promise.all([
      db
        .select()
        .from(landingHighlights)
        .where(eq(landingHighlights.propertyId, propertyId))
        .orderBy(asc(landingHighlights.order)),
      db
        .select()
        .from(landingGalleryPhotos)
        .where(eq(landingGalleryPhotos.propertyId, propertyId))
        .orderBy(asc(landingGalleryPhotos.order)),
      db
        .select()
        .from(landingRooms)
        .where(eq(landingRooms.propertyId, propertyId))
        .orderBy(asc(landingRooms.order)),
      db
        .select()
        .from(landingRoomPhotos)
        .orderBy(asc(landingRoomPhotos.order)),
      db
        .select()
        .from(landingFacilities)
        .where(eq(landingFacilities.propertyId, propertyId))
        .orderBy(asc(landingFacilities.order)),
      db
        .select()
        .from(landingTestimonials)
        .where(eq(landingTestimonials.propertyId, propertyId))
        .orderBy(asc(landingTestimonials.order)),
      db
        .select()
        .from(landingFaqs)
        .where(eq(landingFaqs.propertyId, propertyId))
        .orderBy(asc(landingFaqs.order)),
      db.select({ key: landingCopy.key, value: landingCopy.value }).from(landingCopy),
      db.select().from(landingKamarPhotos).orderBy(asc(landingKamarPhotos.order)),
    ]);

  return {
    propertyId,
    property: {
      id: propertyRow.slug,
      name: propertyRow.name,
      tagline: propertyRow.tagline,
      city: propertyRow.city,
      address: propertyRow.address,
      addressDetail: propertyRow.addressDetail,
      directions: propertyRow.directions,
      mapsEmbedUrl: propertyRow.mapsEmbedUrl,
      mapsUrl: propertyRow.mapsUrl,
      whatsappNumber: propertyRow.whatsappNumber,
      phoneDisplay: propertyRow.phoneDisplay,
      heroPhotoUrl: propertyRow.heroPhotoUrl,
    },
    highlights: highlightRows.map((h) => ({
      id: String(h.id),
      label: h.label,
      icon: h.icon as Highlight["icon"],
    })),
    // Foto cover galeri dipimpin ke depan → jadi latar hero
    // sekaligus slide pertama; sisanya ikut urutan `order`.
    galleryPhotos: [...galleryRows]
      .sort((a, b) => (b.isCover ? 1 : 0) - (a.isCover ? 1 : 0))
      .map((p) => ({
        id: String(p.id),
        src: p.url,
        alt: p.alt,
      })),
    tourVideo: {
      enabled: propertyRow.tourVideoEnabled !== 0,
      poster: {
        id: "tour-poster",
        src: propertyRow.tourVideoPosterUrl || galleryRows[0]?.url || "",
        alt: `Poster video tur ${propertyRow.name}`,
      },
      src: propertyRow.tourVideoUrl,
    },
    rooms: roomRows.map((r) => {
      const own = roomPhotoRows.filter((p) => p.roomId === r.id);
      const photos: GalleryPhoto[] = own.length
        ? own.map((p) => ({ id: `roomphoto-${p.id}`, src: p.url, alt: p.alt ?? r.photoAlt }))
        : [{ id: `room-${r.id}`, src: r.photoUrl, alt: r.photoAlt }];
      const coverRow = own.find((p) => p.isCover === 1);
      const cover: GalleryPhoto = coverRow
        ? { id: `roomphoto-${coverRow.id}`, src: coverRow.url, alt: coverRow.alt ?? r.photoAlt }
        : photos[0];
      return {
        id: String(r.id),
        name: r.name,
        price: r.price,
        photo: cover,
        photos,
        size: r.size,
        bed: r.bed,
        specs: r.specs,
        note: r.note ?? undefined,
      };
    }),
    facilities: facilityRows.map((f) => ({
      id: String(f.id),
      name: f.name,
      description: f.description,
      icon: f.icon as Facility["icon"],
      photo: { id: `facility-${f.id}`, src: f.photoUrl, alt: f.photoAlt },
    })),
    testimonials: testimonialRows.map((t) => ({
      id: String(t.id),
      name: t.name,
      initials: t.initials,
      rating: t.rating as Testimonial["rating"],
      role: t.role,
      quote: t.quote,
    })),
    faqs: faqRows.map((f) => ({
      id: String(f.id),
      question: f.question,
      answer: f.answer,
    })),
    copy: mergeCopy(copyRows),
    // Foto per NOMOR kamar → dikelompokkan per no_kamar (urut nomor), tiap grup
    // punya cover + daftar foto (urut `order`).
    kamarPhotos: (() => {
      const byNo = new Map<number, GalleryPhoto[]>();
      const coverByNo = new Map<number, GalleryPhoto>();
      for (const p of kamarPhotoRows) {
        const gp: GalleryPhoto = { id: `kamar-${p.id}`, src: p.url, alt: p.alt ?? `Foto kamar ${p.noKamar}` };
        if (!byNo.has(p.noKamar)) byNo.set(p.noKamar, []);
        byNo.get(p.noKamar)!.push(gp);
        if (p.isCover === 1) coverByNo.set(p.noKamar, gp);
      }
      return [...byNo.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([noKamar, photos]) => ({ noKamar, cover: coverByNo.get(noKamar) ?? photos[0], photos }));
    })(),
  };
  },
  ["landing-data"],
  { tags: ["landing"], revalidate: 300 }
);
