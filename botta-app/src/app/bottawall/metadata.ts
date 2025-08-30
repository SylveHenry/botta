import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
const pageUrl = `${baseUrl}/bottawall`;

export const metadata: Metadata = {
  title: 'Botta Wall - Community Showcase',
  description: 'Explore the Botta community wall.',
  keywords: 'Botta Wall, community showcase, active members, community contributions, social interactions, top contributors, community highlights, crypto community, social rewards',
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
    title: 'Botta Wall - Community Showcase',
    description: 'Explore the Botta community wall.',
    url: pageUrl,
    siteName: 'Botta',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/images/preview.jpg',
        width: 1200,
        height: 630,
        alt: 'Botta Wall - Community Showcase',
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Botta Wall - Community Showcase',
    description: 'Explore the Botta community wall.',
    images: ['/images/preview.jpg'],
    creator: '@bottacoin',
    site: '@bottacoin',
  },
};