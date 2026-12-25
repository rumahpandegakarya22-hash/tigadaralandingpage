import type { Metadata } from "next";
import { connection } from "next/server";
import { Lora, Poppins } from "next/font/google";
import { SITE_URL } from "@/lib/seo";
import { getTabIcon } from "@/lib/data";
import { DEFAULT_ICON, tabIconUrl } from "@/lib/tab-icon";
import "./globals.css";

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const icon = tabIconUrl(await getTabIcon());
  return { ...baseMetadata, icons: { icon, apple: icon === DEFAULT_ICON ? undefined : icon } };
}

const baseMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Kost Putri Dekat UGM Sleman Jogja | Kost Tiga Dara",
  description:
    "Kost putri dekat UGM di Caturtunggal, Sleman, Jogja. Kamar nyaman, fasilitas lengkap, keamanan 24 jam. Cek kamar, harga, dan ketersediaan.",
  verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    siteName: "Kost Tiga Dara",
    locale: "id_ID",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Nonce CSP (proxy.ts) hanya bisa dipasang pada halaman yang dirender per permintaan.
  await connection();
  return (
    <html
      lang="id"
      className={`${lora.variable} ${poppins.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        {children}
      </body>
    </html>
  );
}
