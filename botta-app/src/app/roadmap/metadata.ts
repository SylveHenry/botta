import { Metadata } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
const pageUrl = `${baseUrl}/roadmap`;

export const metadata: Metadata = {
  title: "Roadmap - Botta | Development Milestones & Future Vision",
  description: "Development Milestones & Future Vision.",
  keywords: 'Botta roadmap, development milestones, future features, cryptocurrency roadmap, blockchain development, platform updates, strategic vision, product roadmap',
  authors: [{ name: 'Botta Team' }],
  creator: 'Botta',
  publisher: 'Botta',
  metadataBase: new URL(baseUrl),
  alternates: {
    canonical: pageUrl,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: "Roadmap - Botta | Development Milestones & Future Vision",
    description: "Development Milestones & Future Vision.",
    url: pageUrl,
    siteName: 'Botta',
    locale: 'en_US',
    type: "website",
    images: [
      {
        url: "/images/preview.jpg",
        width: 1200,
        height: 630,
        alt: "Botta Roadmap - Development Milestones & Future Vision",
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Roadmap - Botta | Development Milestones & Future Vision",
    description: "Development Milestones & Future Vision.",
    images: ["/images/preview.jpg"],
    creator: '@bottacoin',
    site: '@bottacoin',
  },
};