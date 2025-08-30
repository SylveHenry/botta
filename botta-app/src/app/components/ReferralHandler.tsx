"use client";
import { useReferralParam } from '../hooks/useReferralParam';
import { ReactNode } from 'react';

interface ReferralHandlerProps {
  children: ReactNode;
}

export default function ReferralHandler({ children }: ReferralHandlerProps) {
  // This component handles referral parameter extraction and storage
  useReferralParam();
  
  return <>{children}</>;
}