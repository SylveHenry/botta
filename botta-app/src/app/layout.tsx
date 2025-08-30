import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Image from "next/image";
import { Suspense } from "react";
import { blurDataUrls, imageConfig } from "./utils/imageUtils";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Web3Provider from "./components/Web3Provider";
import { TwitterAuthProvider } from "./contexts/TwitterAuthContext";
import ReferralHandler from "./components/ReferralHandler";
import ClientWebVitals from "./components/ClientWebVitals";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL!),
  title: "Botta - Rewarding your Yaps",
  description: "Rewarding your X Kaito yapping journey. Connect, engage, and earn.",
  openGraph: {
    title: "Botta - Rewarding your Yaps",
    description: "Rewarding your X Kaito yapping journey. Connect, engage, and earn.",
    images: [
      {
        url: "/images/preview.jpg",
        width: 1200,
        height: 630,
        alt: "botta Preview",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Botta - Rewarding your Yaps",
    description: "Rewarding your X Kaito yapping journey. Connect, engage, and earn.",
    images: ["/images/preview.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col`}
      >
        <Web3Provider>
          <TwitterAuthProvider>
            <Suspense fallback={null}>
              <ReferralHandler>
                <Navbar />
                <main className="flex-1">
                  {children}
                </main>
              </ReferralHandler>
            </Suspense>
            {/* Disclaimer Section */}
            <div className="bg-black/10 backdrop-blur-sm border-t border-white/5 py-4">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-center gap-2 text-yellow-400 text-sm">
                  <Image 
                    src="/icons/info-icon.png" 
                    alt="Information" 
                    width={40} 
                    height={40} 
                    className="flex-shrink-0" 
                    placeholder="blur"
                    blurDataURL={blurDataUrls.infoIcon}
                    quality={imageConfig.quality.content}
                  />
                  <span className="text-center">
                    Disclaimer: This project is not affiliated with X (Twitter) or Kaito-Ai, BOTTA is a meme token to celebrate the X and Kaito crypto community.
                  </span>
                </div>
              </div>
            </div>
            <Footer />
            <ClientWebVitals />
          </TwitterAuthProvider>
        </Web3Provider>
      </body>
    </html>
  );
}
