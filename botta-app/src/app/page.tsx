import { Metadata } from "next";
import Hero from "./components/Hero";
import About from "./components/About";
import Audits from "./components/Audits";
import SEOStructuredData from "./components/SEOStructuredData";
import { Countdown, BottaWallMini } from "./components/ClientDynamicComponents";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;

export const metadata: Metadata = {
  title: "Botta - Rewarding your X and Yaps",
  description: "Rewarding your X and Kaito yapping Crypto journey. Connect, engage, and earn.",
  keywords: "Botta, cryptocurrency, token rewards, X integration, KaitoAi, blockchain, DeFi, social media rewards, crypto earning, community tokens",
  authors: [{ name: "Botta Team" }],
  creator: "Botta",
  publisher: "Botta",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(baseUrl),
  alternates: {
    canonical: baseUrl,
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
    title: "Botta - Rewarding your X and Yaps",
    description: "Rewarding your X and Kaito yapping Crypto journey. Connect, engage, and earn.",
    url: baseUrl,
    siteName: "Botta",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/images/preview.jpg",
        width: 1200,
        height: 630,
        alt: "Botta - Rewarding your X and Yaps",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Botta - Rewarding your X and Yaps",
    description: "Rewarding your X and Kaito yapping Crypto journey. Connect, engage, and earn.",
    images: ["/images/preview.jpg"],
    creator: "@bottacoin",
    site: "@bottacoin",
  },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
  },
};

export default function Home() {
  return (
    <>
      <SEOStructuredData 
        page="home" 
        title="Botta - Rewarding your X and Yaps" 
        description="Rewarding your X and Kaito yapping Crypto journey. Connect, engage, and earn." 
        url={baseUrl} 
      />
      <Hero />
      <About />
      <Countdown />
      <Audits />
      <BottaWallMini />
    </>
  );
}
