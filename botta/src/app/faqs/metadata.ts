import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
const pageUrl = `${baseUrl}/faqs`;

export const metadata: Metadata = {
  title: 'FAQs - Botta | Frequently Asked Questions & Support',
  description: 'Comprehensive answers to frequently asked questions about Botta.',
  keywords: 'Botta FAQ, frequently asked questions, help, support, token rewards guide, X integration help, cryptocurrency earning, platform guide, community support',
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
    title: 'FAQs - Botta | Frequently Asked Questions & Support',
    description: 'Comprehensive answers to frequently asked questions about Botta.',
    url: pageUrl,
    siteName: 'Botta',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/images/preview.jpg',
        width: 1200,
        height: 630,
        alt: 'Botta FAQs - Frequently Asked Questions & Support',
        type: 'image/jpeg',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FAQs - Botta | Frequently Asked Questions & Support',
    description: 'Comprehensive answers to frequently asked questions about Botta.',
    images: ['/images/preview.jpg'],
    creator: '@bottacoin',
    site: '@bottacoin',
  },
};