import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Referrals - Botta',
  description: 'Refer friends to Botta and earn additional token rewards. Track your referrals and bonuses through our referral program.',
  robots: 'noindex, nofollow',
  openGraph: {
    title: 'Referrals - Botta',
    description: 'Refer friends to Botta and earn additional token rewards. Track your referrals and bonuses through our referral program.',
    images: [
      {
        url: '/images/preview.jpg',
        width: 1200,
        height: 630,
        alt: 'Botta Referrals Preview',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Referrals - Botta',
    description: 'Refer friends to Botta and earn additional token rewards. Track your referrals and bonuses through our referral program.',
    images: ['/images/preview.jpg'],
  },
};