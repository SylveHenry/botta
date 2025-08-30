"use client";
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const REFERRAL_STORAGE_KEY = 'botta_referral_id';
const REFERRAL_EXPIRY_KEY = 'botta_referral_expiry';
const REFERRAL_DURATION = 30 * 24 * 60 * 60 * 1000; // 30 days in milliseconds

/**
 * Hook to handle referral URL parameters and localStorage persistence.
 * 
 * Expects URL format: ?ref=twitter_userId (numeric Twitter user ID)
 * Example: ?ref=123456789
 * 
 * The referral ID is stored in localStorage for 30 days and will be
 * automatically populated in the airdrop claim modal.
 */
export function useReferralParam() {
  const [referralId, setReferralId] = useState<string>('');
  const searchParams = useSearchParams();

  useEffect(() => {
    // Check for referral parameter in URL (expects Twitter user ID)
    const refParam = searchParams.get('ref');
    
    if (refParam) {
      // Store new referral ID with expiry
      const expiryTime = Date.now() + REFERRAL_DURATION;
      localStorage.setItem(REFERRAL_STORAGE_KEY, refParam);
      localStorage.setItem(REFERRAL_EXPIRY_KEY, expiryTime.toString());
      setReferralId(refParam);
    } else {
      // Check for existing stored referral ID
      try {
        const storedReferralId = localStorage.getItem(REFERRAL_STORAGE_KEY);
        const storedExpiry = localStorage.getItem(REFERRAL_EXPIRY_KEY);
        
        if (storedReferralId && storedExpiry) {
          const expiryTime = parseInt(storedExpiry, 10);
          const currentTime = Date.now();
          
          if (currentTime < expiryTime) {
            // Referral ID is still valid
            setReferralId(storedReferralId);
          } else {
            // Referral ID has expired, clean up
            localStorage.removeItem(REFERRAL_STORAGE_KEY);
            localStorage.removeItem(REFERRAL_EXPIRY_KEY);
            setReferralId('');
          }
        }
      } catch (error) {
        console.error('Error loading referral ID:', error);
        setReferralId('');
      }
    }
  }, [searchParams]);

  const clearReferralId = () => {
    localStorage.removeItem(REFERRAL_STORAGE_KEY);
    localStorage.removeItem(REFERRAL_EXPIRY_KEY);
    setReferralId('');
  };

  return {
    referralId,
    clearReferralId
  };
}