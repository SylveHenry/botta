import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
const pageUrl = `${baseUrl}/tokenomics`;

export const metadata: Metadata = {
  title: 'Tokenomics - Botta | Token Distribution & Economic Model',
  description: "Token Distribution & Economic Model.",
  keywords: 'Botta tokenomics, token distribution, cryptocurrency economics, blockchain economics, token allocation, vesting schedule, community rewards, DeFi economics',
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
    title: 'Tokenomics - Botta | Token Distribution & Economic Model',
    description: "Token Distribution & Economic Model.",
    url: pageUrl,
    siteName: 'Botta',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/images/preview.jpg',
        width: 1200,
        height: 630,
        alt: 'Botta Tokenomics - Token Distribution & Economic Model',
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Tokenomics - Botta | Token Distribution & Economic Model',
    description: "Token Distribution & Economic Model.",
    images: ['/images/preview.jpg'],
    creator: '@bottacoin',
    site: '@bottacoin',
  },
};