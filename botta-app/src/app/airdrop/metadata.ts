import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Airdrop - Botta',
  description: 'Claim your Botta token airdrop. Connect your X account and wallet to receive tokens based on your social activity.',
  robots: 'noindex, nofollow',
  openGraph: {
    title: 'Airdrop - Botta',
    description: 'Claim your Botta token airdrop. Connect your X account and wallet to receive tokens based on your social activity.',
    images: [
      {
        url: '/images/preview.jpg',
        width: 1200,
        height: 630,
        alt: 'Botta Airdrop Preview',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Airdrop - Botta',
    description: 'Claim your Botta token airdrop. Connect your X account and wallet to receive tokens based on your social activity.',
    images: ['/images/preview.jpg'],
  },
};