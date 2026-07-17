import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host") || "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host}`);

  return {
    metadataBase,
    title: "Beauty Intelligence | L'Oreal Product & Routine Guide",
    description:
      "A personalized L'Oreal beauty chatbot for skincare, makeup, haircare, and fragrance recommendations.",
    openGraph: {
      title: "Your beauty, decoded.",
      description: "Meet Beauty Intelligence - a personal L'Oreal product and routine guide.",
      type: "website",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: "Beauty Intelligence - Your beauty, decoded." }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Your beauty, decoded.",
      description: "Personalized L'Oreal product and routine guidance.",
      images: ["/og.png"],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
