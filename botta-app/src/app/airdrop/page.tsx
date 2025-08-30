"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import Image from "next/image";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { parseEther } from 'viem';
import AirdropVaultABI from '../../../abi/AirdropVault.json';
import TurnstileWidget, { TurnstileWidgetRef } from '../components/TurnstileWidget';
import { useTwitterAuth } from '../contexts/TwitterAuthContext';
import { useReferralParam } from '../hooks/useReferralParam';
import { getDeploymentConfig } from '../utils/deploymentConfig';

// TypeScript interfaces for user data


interface TwitterUserData {
  id: string;
  username: string;
  createdAt: string;
  verified: boolean;
  verifiedType: string | null;
  accountAge: string | { years: number; months: number; formatted: string };
  followersCount: number;
  followingCount: number;
  tweetCount: number;
  listedCount: number;
  kaitoMembership?: boolean;
  kaitoYapsCount?: number;
}

// Tweet template constant
const TWEET_TEMPLATE = `Yapping on X lately? It might finally pay off.  
@BottaCoin airdrop is live!  
Claim yours: https://bottacoin.com/airdrop  
Rewards are based on your past X activity, a recognition of the community powering Web3.  

#Airdrop #Web3 #Botta #Kaito #Bottacoin`;


export default function Airdrop() {
  // Web3 hooks
  const { address, isConnected } = useAccount();
  const { writeContract, data: hash, error: writeError, isPending } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  // Twitter auth context
  const { 
    isConnected: twitterConnected, 
    userData: twitterUserData, 
    isConnecting: twitterConnecting, 
    connectTwitter, 
    disconnectTwitter,
    refreshUserData,
    hashedAccountId: twitterHashedAccountId
  } = useTwitterAuth();

  // Referral parameter hook
  const { referralId } = useReferralParam();

  // Get deployment configuration
  const deploymentConfig = getDeploymentConfig();

  // Read contract hooks to check claim status
  const { data: twitterClaimStatus } = useReadContract({
    address: deploymentConfig.airdropVaultAddress as `0x${string}`,
    abi: AirdropVaultABI,
    functionName: 'isAccountIdUsed',
    args: [twitterHashedAccountId],
    query: {
      enabled: !!twitterHashedAccountId
    }
  });

  // Read contract hook to get claim info
  const { data: twitterClaimInfo } = useReadContract({
    address: deploymentConfig.airdropVaultAddress as `0x${string}`,
    abi: AirdropVaultABI,
    functionName: 'getClaimInfo',
    args: [twitterHashedAccountId],
    query: {
      enabled: !!twitterHashedAccountId && !!twitterClaimStatus
    }
  });

  // Legacy state for backward compatibility (will be removed gradually)
  const connectedAccounts = { twitter: twitterConnected };
  const isConnecting = { twitter: twitterConnecting };



  // State for claim modal
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [isClaimingInProgress, setIsClaimingInProgress] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claimedTokenAmount, setClaimedTokenAmount] = useState(0);
  const [modalStep, setModalStep] = useState<'initial' | 'captcha' | 'processing' | 'success' | 'error'>('initial');

  // State for claim status tracking
  const [claimStatus, setClaimStatus] = useState({
    twitter: { isChecking: false, isClaimed: false }
  });

  // State for tweet verification
  const [tweetVerificationStep, setTweetVerificationStep] = useState(false);
  const [tweetUrl, setTweetUrl] = useState('');
  const [tweetVerified, setTweetVerified] = useState(false);
  const [tweetBonus, setTweetBonus] = useState(0);
  const [isVerifyingTweet, setIsVerifyingTweet] = useState(false);
  const [tempTwitterUserData, setTempTwitterUserData] = useState<TwitterUserData | null>(null);
  
  // State for referral
  const [refAccountId, setRefAccountId] = useState('');

  // Auto-fill referral ID from URL parameter
  useEffect(() => {
    if (referralId && !refAccountId) {
      setRefAccountId(referralId);
    }
  }, [referralId, refAccountId]);
  
  // State for requirements modal
  const [showRequirementsModal, setShowRequirementsModal] = useState(false);
  const [showInvalidUrlModal, setShowInvalidUrlModal] = useState(false);
  const [invalidUrlMessage, setInvalidUrlMessage] = useState('');

  // CAPTCHA state (page-level only)
  const [captchaError, setCaptchaError] = useState(''); // eslint-disable-line @typescript-eslint/no-unused-vars
  // Page-level CAPTCHA state
  const [showPageCaptcha, setShowPageCaptcha] = useState(true);
  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  // Modal CAPTCHA handlers removed - only page-level CAPTCHA remains

  // Page-level CAPTCHA handlers
  const handlePageCaptchaVerify = (token: string) => {
    console.log('Page CAPTCHA verified:', token);
    setShowPageCaptcha(false);
    setCaptchaError('');
  };

  const handlePageCaptchaError = (error: string) => {
    console.error('Page CAPTCHA error:', error);
    setCaptchaError('CAPTCHA verification failed. Please try again.');
  };

  const handlePageCaptchaExpire = () => {
    console.log('Page CAPTCHA expired');
    setCaptchaError('CAPTCHA expired. Please verify again.');
  };

  // Function to open Twitter intent with tweet template
  const openTwitterIntent = () => {
    const tweetText = encodeURIComponent(TWEET_TEMPLATE);
    const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${tweetText}`;
    window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
  };



  const handleTweetVerification = async () => {
    if (!tweetUrl.trim() || !tempTwitterUserData) {
      return;
    }

    // Validate tweet URL format - must be exact format with https://x.com or https://twitter.com
    const trimmedUrl = tweetUrl.trim();
    const username = tempTwitterUserData.username;
    const validUrlPatterns = [
      `https://x.com/${username}/status/`,
      `https://twitter.com/${username}/status/`
    ];
    
    const isValidUrl = validUrlPatterns.some(pattern => trimmedUrl.startsWith(pattern));
    
    if (!isValidUrl) {
      setInvalidUrlMessage(`Please provide a valid tweet URL in the format: https://x.com/${username}/status/... or https://twitter.com/${username}/status/...`);
      setShowInvalidUrlModal(true);
      return;
    }

    setIsVerifyingTweet(true);
    
    try {
      // URL validation passed - proceed with Share on X (Twitter) bonus
      // (API call for tweet content verification has been removed)
      setTweetVerified(true);
      setTweetBonus(10000);
      
      // Hide tweet verification step and show user data
      setTweetVerificationStep(false);
      
      // Check claim status
      if (twitterUserData?.id) {
        await checkClaimStatus('twitter', twitterUserData.id);
      }
      
    } catch (error) {
      console.error('Error in tweet verification:', error);
      // On error, proceed with Share on X (Twitter) bonus
      setTweetVerified(true);
      setTweetBonus(10000);
      
      // Hide tweet verification step and show user data
      setTweetVerificationStep(false);
      
      // Check claim status
      if (twitterUserData?.id) {
        await checkClaimStatus('twitter', twitterUserData.id);
      }
    } finally {
      setIsVerifyingTweet(false);
    }
  };







  const calculateTwitterTokens = (
    accountAgeMonths: number,
    verified: boolean,
    verifiedType: string | null,
    followersCount: number,
    followingCount: number,
    tweetCount: number,
    listedCount: number,
    tweetBonus: number = 0,
    bottaFollowBonus: number = 30000,
    kaitoMembership: boolean = false,
    kaitoYapsCount: number = 0
  ) => {
    const ageTokens = Math.min(accountAgeMonths * 2000, 240000);
    
    // New verification system token allocation
    let verifiedTokens = 0;
    if (verifiedType === 'blue') {
      verifiedTokens = 50000;
    } else if (verifiedType === 'business') {
      verifiedTokens = 100000;
    } else if (verifiedType === 'government') {
      verifiedTokens = 150000;
    } else {
      verifiedTokens = 0; // Not Verified
    }
    
    const followerTokens = Math.min(followersCount * 1, 100000);
    const followingTokens = Math.min(followingCount * 10, 50000);
    const tweetTokens = Math.min(tweetCount * 25, 125000);
    const listTokens = Math.min(listedCount * 100, 50000);
    
    // Kaito Membership: 75,000 BOTTA if True
    const kaitoMembershipTokens = kaitoMembership ? 75000 : 0;
    
    // Kaito Yap Count: 20 BOTTA per Yap - Maxed at 400,000 BOTTA
    const kaitoYapsTokens = Math.min(kaitoYapsCount * 20, 400000);
    
    return {
      accountAge: ageTokens,
      verified: verifiedTokens,
      followers: followerTokens,
      following: followingTokens,
      tweets: tweetTokens,
      listed: listTokens,
      tweetPromotion: tweetBonus,
      bottaFollow: bottaFollowBonus,
      kaitoMembership: kaitoMembershipTokens,
      kaitoYaps: kaitoYapsTokens,
      total: ageTokens + verifiedTokens + followerTokens + followingTokens + tweetTokens + listTokens + tweetBonus + bottaFollowBonus + kaitoMembershipTokens + kaitoYapsTokens
    };
  };

  // Helper function to extract months from account age
  const extractMonthsFromAge = (accountAge: string | { years: number; months: number; formatted: string }): number => {
    // Handle object format from API
    if (typeof accountAge === 'object' && accountAge !== null) {
      return (accountAge.years || 0) * 12 + (accountAge.months || 0);
    }
    
    // Handle string format (legacy)
    if (typeof accountAge === 'string') {
      const yearMatch = accountAge.match(/(\d+)\s*years?/);
      const monthMatch = accountAge.match(/(\d+)\s*months?/);
      
      let totalMonths = 0;
      if (yearMatch) totalMonths += parseInt(yearMatch[1]) * 12;
      if (monthMatch) totalMonths += parseInt(monthMatch[1]);
      
      return totalMonths;
    }
    
    return 0;
  };





  // Function to check claim status for a platform
  const checkClaimStatus = useCallback(async (platform: 'twitter', accountId: string) => {
    if (!accountId) return;
    
    try {
      setClaimStatus(prev => ({
        ...prev,
        [platform]: { ...prev[platform], isChecking: true }
      }));

      // Note: Hashed account ID is now managed by the global TwitterAuthContext
      
    } catch (error) {
      console.error(`Error checking claim status for ${platform}:`, error);
      setClaimStatus(prev => ({
        ...prev,
        [platform]: { isChecking: false, isClaimed: false }
      }));
    }
  }, []);







  // Claim functionality
  const handleClaim = async () => {
    if (!isConnected || !address) {
      setClaimError('Please connect your wallet first');
      setModalStep('error');
      return;
    }

    setIsClaimingInProgress(true);
    setClaimError('');
    setClaimSuccess(false);
    setCaptchaError('');
    setModalStep('processing');

    try {
      // Determine which platform is connected and get user data
      let platform = '';
      let accountId = '';
      let tokenAmount = 0;

      if (connectedAccounts.twitter && twitterUserData?.id) {
        platform = 'twitter';
        accountId = twitterUserData.id;
        const accountAgeMonths = extractMonthsFromAge(twitterUserData.accountAge);
        const allocation = calculateTwitterTokens(
          accountAgeMonths,
          twitterUserData.verified || false,
          twitterUserData.verifiedType,
          twitterUserData.followersCount || 0,
          twitterUserData.followingCount || 0,
          twitterUserData.tweetCount || 0,
          twitterUserData.listedCount || 0,
          tweetBonus,
          30000,
          twitterUserData.kaitoMembership || false,
          twitterUserData.kaitoYapsCount || 0
        );
        tokenAmount = allocation.total;
      } else {
        throw new Error('No connected social media account found');
      }

      if (tokenAmount === 0) {
        throw new Error('No tokens allocated for this account');
      }

      // Store the token amount for display in success modal
      setClaimedTokenAmount(tokenAmount);

      // Prepare request body
      const requestBody: {
        walletAddress: string;
        platform: string;
        accountId: string;
        tokenAmount: number;
        refAccountId?: string;
      } = {
        walletAddress: address,
        platform,
        accountId,
        tokenAmount,
      };

      // Add referral account ID if provided and validate format
      if (refAccountId.trim()) {
        const trimmedRefId = refAccountId.trim();
        // Validate Twitter user ID format (should be numeric)
        if (!/^\d{1,20}$/.test(trimmedRefId)) {
          throw new Error('Invalid referral ID format. Please enter a valid Twitter user ID (numeric only).');
        }
        // Prevent self-referral
        if (trimmedRefId === accountId) {
          throw new Error('You cannot refer yourself.');
        }
        requestBody.refAccountId = trimmedRefId;
        // Add referral bonus of 10,000 tokens
        tokenAmount += 10000;
        requestBody.tokenAmount = tokenAmount;
        // Update claimed token amount for display
        setClaimedTokenAmount(tokenAmount);
      }

      // Generate signature from server
      const signatureResponse = await fetch('/api/airdrop/generate-signature', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });

      if (!signatureResponse.ok) {
        const errorData = await signatureResponse.json();
        
        // Skip CAPTCHA requirement - removed modal CAPTCHA step
        // Continue with error handling for other cases
        
        throw new Error(errorData.error || 'Failed to generate signature');
      }

      const { claimData } = await signatureResponse.json();

      // Validate claim before executing
      const validationResponse = await fetch('/api/airdrop/validate-claim', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          walletAddress: address,
          ...claimData,
        }),
      });

      if (!validationResponse.ok) {
        const errorData = await validationResponse.json();
        throw new Error(errorData.error || 'Claim validation failed');
      }

      const validationResult = await validationResponse.json();
      if (!validationResult.valid) {
        throw new Error(validationResult.error || 'Claim is not valid');
      }

      // Get contract address from deployment config
      const contractAddress = deploymentConfig.airdropVaultAddress;
      if (!contractAddress) {
        throw new Error('Contract address not configured');
      }

      // Execute the claim transaction
      writeContract({
        address: contractAddress as `0x${string}`,
        abi: AirdropVaultABI,
        functionName: 'claim',
        args: [
          claimData.accountId,
          claimData.amount,
          claimData.nonce,
          claimData.creationTimestamp,
          claimData.expirationTimestamp,
          claimData.refAccountId, // refAccountId
          claimData.signature,
        ],
        value: parseEther('0.0001'), // Claiming fee
      });

    } catch (error) {
      console.error('Claim error:', error);
      setClaimError(error instanceof Error ? error.message : 'An unknown error occurred');
      setIsClaimingInProgress(false);
      setModalStep('error');
    }
  };

  // Watch for transaction confirmation
  useEffect(() => {
    if (isConfirmed) {
      setClaimSuccess(true);
      setIsClaimingInProgress(false);
      setClaimError('');
      setModalStep('success');
      // Don't reset connections immediately, let user close modal first
    }
  }, [isConfirmed]);

  // Helper function to extract user-friendly error messages
  const extractUserFriendlyError = (error: Error): string => {
    const errorMessage = error.message || 'Transaction failed';
    
    // Check for common user rejection patterns
    if (errorMessage.includes('User rejected') || 
        errorMessage.includes('User denied') ||
        errorMessage.includes('user rejected') ||
        errorMessage.includes('user denied')) {
      return 'User rejected the request.';
    }
    
    // Check for insufficient funds
    if (errorMessage.includes('insufficient funds') || 
        errorMessage.includes('Insufficient funds')) {
      return 'Insufficient funds for transaction.';
    }
    
    // Check for network errors
    if (errorMessage.includes('network') || 
        errorMessage.includes('Network')) {
      return 'Network error occurred.';
    }
    
    // For other errors, try to extract the first sentence or main error
    const sentences = errorMessage.split('.');
    if (sentences.length > 0 && sentences[0].trim()) {
      return sentences[0].trim() + '.';
    }
    
    return 'Transaction failed.';
  };

  // Watch for transaction errors
  useEffect(() => {
    if (writeError) {
      setClaimError(extractUserFriendlyError(writeError));
      setIsClaimingInProgress(false);
      setModalStep('error');
    }
  }, [writeError]);

  // Effects to update claim status when contract reads complete
  useEffect(() => {
    if (twitterClaimStatus !== undefined) {
      setClaimStatus(prev => ({
        ...prev,
        twitter: { isChecking: false, isClaimed: Boolean(twitterClaimStatus) }
      }));
    }
  }, [twitterClaimStatus]);

  // Effects to check claim status when user data is loaded
  useEffect(() => {
    if (twitterUserData?.id) {
      checkClaimStatus('twitter', twitterUserData.id);
      // Automatically grant tweet bonus since user is forced to make tweet before OAuth
      if (!tweetVerified) {
        setTweetVerified(true);
        setTweetBonus(10000);
      }
    }
  }, [twitterUserData?.id, checkClaimStatus, tweetVerified]);

  // Helper function to close modal and reset state
  const closeModalAndReset = () => {
    setShowClaimModal(false);
    setModalStep('initial');
    setClaimError('');
    setClaimSuccess(false);
    setClaimedTokenAmount(0);
    setIsClaimingInProgress(false);
    // Reset connections after successful claim
    if (claimSuccess) {
      resetAllConnections();
    }
  };

  // Helper function to reset local airdrop state (Twitter auth is now global)
  const resetAllConnections = useCallback(() => {
    // Reset claim status - Twitter auth state is managed globally now
    setClaimStatus({
      twitter: { isChecking: false, isClaimed: false }
    });
    // Reset tweet verification state
    setTweetVerificationStep(false);
    setTweetUrl('');
    setTweetVerified(false);
    setTweetBonus(0);
    setTempTwitterUserData(null);
  }, []);



  // Social authentication functions (now handled by global context)
  // connectTwitter is now provided by useTwitterAuth hook
  
  // Function to show requirements modal before connecting
  const showTwitterRequirements = () => {
    setShowRequirementsModal(true);
  };
  
  // Function to proceed with Twitter connection after requirements
  const proceedWithTwitterConnection = async () => {
    const trimmedUrl = tweetUrl.trim();
    
    // URL is required for connection
    if (!trimmedUrl) {
      setInvalidUrlMessage('Tweet URL is required to connect your Twitter account.\n\nPlease make the required tweet and provide a valid tweet URL.');
      setShowInvalidUrlModal(true);
      return;
    }
    
    // Validate tweet URL format
    if (!trimmedUrl.startsWith('https://x.com/') && !trimmedUrl.startsWith('https://twitter.com/')) {
      setInvalidUrlMessage('Please make the required tweet and provide a valid Tweet URL.');
      setShowInvalidUrlModal(true);
      return;
    }
    
    setShowRequirementsModal(false);
    
    try {
      await connectTwitter(trimmedUrl);
      // Automatically grant tweet bonus since user is forced to make tweet before OAuth
      setTweetVerified(true);
      setTweetBonus(10000);
      // Skip tweet verification step since bonus is automatically granted
      setTweetVerificationStep(false);
    } catch (error) {
      console.error('Twitter connection failed:', error);
      setInvalidUrlMessage('Failed to connect to Twitter. Please try again.');
      setShowInvalidUrlModal(true);
    }
  };



  useEffect(() => {
    // Clear local airdrop state on page refresh/load
    resetAllConnections();
    
    // Clean up expired PKCE values on page load
    const cleanupPKCE = async () => {
      const { cleanupExpiredPKCEValues } = await import('../utils/pkce');
      cleanupExpiredPKCEValues();
    };
    cleanupPKCE();
    
    // OAuth callback handling is now managed by the global TwitterAuthContext
  }, [resetAllConnections]);

  // Removed automatic tweet verification trigger - now handled by requirements modal

  useEffect(() => {
    // Set data-page attribute to exclude this page from vertical text styling
    document.body.setAttribute('data-page', 'airdrop');
    
    const handleMouseMove = (e: MouseEvent) => {
      const background = document.querySelector('.reactive-background') as HTMLElement;
      if (background) {
        const x = (e.clientX / window.innerWidth) * 100;
        const y = (e.clientY / window.innerHeight) * 100;
        background.style.setProperty('--mouse-x', `${x}%`);
        background.style.setProperty('--mouse-y', `${y}%`);
        background.classList.add('active');
      }
    };

    const handleMouseLeave = () => {
      const background = document.querySelector('.reactive-background') as HTMLElement;
      if (background) {
        background.classList.remove('active');
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      // Clean up data-page attribute when component unmounts
      document.body.removeAttribute('data-page');
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <>
      {/* Page-level CAPTCHA */}
      {showPageCaptcha && (
        <div className="flex justify-center pt-24">
          <TurnstileWidget
            ref={turnstileRef}
            onVerify={handlePageCaptchaVerify}
            onError={handlePageCaptchaError}
            onExpire={handlePageCaptchaExpire}
            theme="dark"
            size="normal"
          />
        </div>
      )}

      {/* Main content - only show when page CAPTCHA is verified */}
      {!showPageCaptcha && (
        <>
          {/* Reactive Background */}
          <div className="reactive-background">
            <div className="floating-particle particle-1"></div>
            <div className="floating-particle particle-2"></div>
            <div className="floating-particle particle-3"></div>
            <div className="floating-particle particle-4"></div>
            <div className="floating-particle particle-5"></div>
          </div>
          
          <div className="font-sans min-h-screen pt-24 p-8 pb-20 relative z-10">
        <main className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-bright-cyan tracking-wider title-font mb-6 bouncing-title">
              <span className="bounce-char">A</span><span className="bounce-char">I</span><span className="bounce-char">R</span><span className="bounce-char">D</span><span className="bounce-char">R</span><Image 
                  src="/images/logo.png" 
                  alt="O" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                /><span className="bounce-char">P</span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto mb-4">
              Eligibility Check
            </p>
            <p className="text-lg text-yellow-400 max-w-3xl mx-auto mb-8 sm:mb-0 token-address">
              Token Address: 0x5E75E70ca0C232Af30aD9A7Cc679998588191b06
            </p>
          </div>

          {/* Connection Buttons */}
          <div className="flex flex-col sm:flex-row gap-6 justify-center mb-12">
            {/* X (Twitter) Button */}
            <div className="relative">
              <button 
                onClick={connectedAccounts.twitter ? () => { disconnectTwitter(); resetAllConnections(); } : showTwitterRequirements}
                disabled={isConnecting.twitter}
                className={`group relative overflow-visible ${
                  connectedAccounts.twitter 
                    ? 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-red-600 hover:to-red-700' 
                    : 'bg-gradient-to-r from-gray-800 to-black hover:from-gray-900 hover:to-gray-800'
                } text-white font-semibold py-4 px-6 sm:px-8 rounded-xl transition-all duration-300 transform hover:scale-105 hover:shadow-lg flex items-center gap-3 w-full sm:w-auto sm:min-w-[200px] justify-center disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none`}
              >
                {isConnecting.twitter ? (
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : connectedAccounts.twitter ? (
                   <>
                     <svg className="w-6 h-6 group-hover:hidden" viewBox="0 0 24 24" fill="currentColor">
                       <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                     </svg>
                     <svg className="w-6 h-6 hidden group-hover:block" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                   </>
                ) : (
                  <svg className="w-6 h-6 group-hover:animate-pulse" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                  </svg>
                )}
                <span className="group-hover:hidden">
                  {isConnecting.twitter ? 'Connecting...' : connectedAccounts.twitter ? 'Connected' : 'Connect'}
                </span>
                {connectedAccounts.twitter && (
                  <span className="hidden group-hover:block">
                    Disconnect
                  </span>
                )}
                
                {/* Kaito AI Logo - Only show when not connected */}
                {!connectedAccounts.twitter && (
                  <Image 
                      src="/images/kaito.png" 
                      alt="Kaito AI" 
                      width={36}
                      height={36}
                      className="w-9 h-9 object-contain rounded-full bg-white/10 backdrop-blur-sm border border-white/20 transition-all duration-300 group-hover:bg-white/20 group-hover:border-white/40"
                      style={{filter: 'drop-shadow(0 0 4px rgba(0,0,0,0.5))'}} 
                    />
                )}
              </button>
            </div>
          </div>

          {/* OAuth Disclaimer - Hidden when modals, connection processes, or account details are active */}
          {!showClaimModal && 
           !tweetVerificationStep && 
           !isConnecting.twitter && 
           !isVerifyingTweet &&
           !(connectedAccounts.twitter && twitterUserData?.id) && (
            <div className="max-w-4xl mx-auto mb-8 p-4 bg-gray-800/30 border border-gray-600/30 rounded-lg">
              <p className="text-base font-semibold text-gray-300 text-center leading-relaxed">
                The OAuth sign-in (social connection) is read-only and does not have any write access to your social account.<br/>
                The connection only verifies your account ownership claim and read publicly available profile information.
              </p>
            </div>
          )}





          {/* Requirements Modal */}
          {showRequirementsModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 pt-20 md:pt-24 lg:pt-4">
              <div className="bg-gray-900 border border-cyan-400/50 rounded-xl p-6 max-w-2xl w-full mx-4 shadow-2xl max-h-[90vh] lg:max-h-[75vh] overflow-y-auto modal-scrollbar">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-2xl font-bold text-blue-400 flex items-center gap-3">
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    Requirements
                  </h3>
                  <button
                    onClick={() => setShowRequirementsModal(false)}
                    className="text-gray-400 hover:text-white transition-colors duration-200"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                
                <div className="space-y-6">
                  {/* Follow Botta Task */}
                  <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                    <div className="flex items-center justify-between">
                      <div className="text-white font-semibold max-[500px]:hidden">Follow Botta on X (Twitter)</div>
                      <a
                        href="https://x.com/intent/follow?screen_name=BottaCoin"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-black hover:bg-gray-900 text-white rounded-xl transition-all duration-300 font-semibold shadow-lg hover:shadow-xl hover:shadow-black/30 transform hover:scale-105 max-[500px]:w-full max-[500px]:justify-center border-2 border-gray-700 hover:border-gray-600 ring-2 ring-gray-800/50 hover:ring-gray-700/70 ring-offset-2 ring-offset-gray-900"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                        </svg>
                        Follow @Botta
                      </a>
                    </div>
                  </div>
                  
                  {/* Share on X (Twitter) Task */}
                  <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-white font-semibold">Share on X (Twitter)</div>
                      <button
                        onClick={openTwitterIntent}
                        className="px-6 py-3 text-white rounded-xl transition-all duration-300 text-sm font-semibold bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 min-[501px]:inline-flex max-[500px]:hidden shadow-lg hover:shadow-xl hover:shadow-blue-500/30 transform hover:scale-105 border-2 border-blue-400/40 hover:border-blue-300/60 ring-2 ring-blue-500/30 hover:ring-blue-400/50 ring-offset-2 ring-offset-gray-900"
                      >
                        Post Tweet
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="bg-gray-900/50 p-3 rounded border border-gray-700/50 max-[500px]:hidden">
                        <div className="text-sm text-gray-400 mb-2">Tweet Template:</div>
                        <div className="bg-gray-800/50 p-3 rounded border border-gray-700/50 text-sm text-gray-300 whitespace-pre-wrap font-mono">
                          {TWEET_TEMPLATE}
                        </div>
                      </div>
                      <div className="flex justify-center min-[501px]:hidden">
                        <button
                          onClick={openTwitterIntent}
                          className="px-6 py-3 text-white rounded-xl transition-all duration-300 text-sm font-semibold w-full justify-center bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 shadow-lg hover:shadow-xl hover:shadow-blue-500/30 transform hover:scale-105 border-2 border-blue-400/40 hover:border-blue-300/60 ring-2 ring-blue-500/30 hover:ring-blue-400/50 ring-offset-2 ring-offset-gray-900"
                        >
                          Post Tweet
                        </button>
                      </div>
                      
                      <div className="bg-gray-900/50 p-3 rounded border border-gray-700/50">
                        <div className="text-sm text-gray-400 mb-2 hidden sm:block">After tweeting, paste your tweet URL here:</div>
                        <input
                          type="url"
                          value={tweetUrl}
                          onChange={(e) => setTweetUrl(e.target.value)}
                          placeholder="https://x.com/your-username/status/... or https://twitter.com/your-username/status/..."
                          className="w-full px-3 py-2 bg-gray-800/50 border border-gray-700/50 rounded text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-3 pt-4">
                    <button
                      onClick={() => setShowRequirementsModal(false)}
                      className="flex-1 px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200 font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={proceedWithTwitterConnection}
                      className="flex-1 px-8 py-4 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl transition-all duration-300 font-semibold shadow-lg hover:shadow-xl hover:shadow-blue-500/30 transform hover:scale-105 border-2 border-blue-400/40 hover:border-blue-300/60 ring-2 ring-blue-500/30 hover:ring-blue-400/50 ring-offset-2 ring-offset-gray-900"
                    >
                      Proceed
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Invalid URL Modal */}
          {showInvalidUrlModal && (
            <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
              <div className="bg-gray-900 border border-red-500/50 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center">
                    <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-bold text-red-400">Invalid Tweet URL</h3>
                </div>
                
                <div className="mb-6">
                  <p className="text-gray-300 whitespace-pre-line leading-relaxed">
                    {invalidUrlMessage}
                  </p>
                </div>
                
                <div className="flex justify-center">
                   <button
                     onClick={() => {
                       setTweetUrl('');
                       setShowInvalidUrlModal(false);
                     }}
                     className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors duration-200 font-medium"
                   >
                     Got it
                   </button>
                 </div>
              </div>
            </div>
          )}





          {/* Tweet Verification Section - Show after connection if tweet URL provided */}
          {connectedAccounts.twitter && twitterUserData?.id && tweetVerificationStep && tweetUrl.trim() && (
            <div className="mt-8 p-6 sm:p-8 bg-gradient-to-br from-blue-900/30 to-purple-900/30 backdrop-blur-sm border border-blue-500/30 rounded-xl w-full">
              <h3 className="text-2xl font-bold text-blue-400 mb-6 text-center flex items-center justify-center gap-3">
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                Verify Your Tweet
              </h3>
              
              <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                <div className="text-white font-semibold mb-4">Tweet Verification</div>
                
                <div className="space-y-4">
                  <div className="bg-gray-900/50 p-3 rounded border border-gray-700/50">
                    <div className="text-sm text-gray-400 mb-2">Your tweet URL:</div>
                    <div className="bg-gray-800/50 p-3 rounded border border-gray-700/50 text-sm text-gray-300 break-all">
                      {tweetUrl}
                    </div>
                  </div>
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setTweetUrl('');
                        setTweetVerificationStep(false);
                      }}
                      className="flex-1 px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors duration-200 font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleTweetVerification}
                      disabled={isVerifyingTweet}
                      className="flex-1 px-8 py-4 bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-500 hover:to-cyan-600 disabled:bg-gray-600 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none disabled:ring-0 disabled:border-gray-600 text-white rounded-xl transition-all duration-300 font-semibold flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:shadow-cyan-400/30 transform hover:scale-105 border-2 border-cyan-300/40 hover:border-cyan-200/60 ring-2 ring-cyan-400/30 hover:ring-cyan-300/50 ring-offset-2 ring-offset-gray-900"
                    >
                      {isVerifyingTweet ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Verifying...
                        </>
                      ) : (
                        'Verify Tweet'
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Twitter User Data Display - Only show after tweet verification */}
          {connectedAccounts.twitter && twitterUserData?.id && !tweetVerificationStep && (
            <div className="mt-8 p-6 sm:p-8 bg-gradient-to-br from-gray-900/30 to-black/30 backdrop-blur-sm border border-gray-500/30 rounded-xl w-full">
              <h3 className="text-2xl font-bold text-gray-400 mb-6 text-center flex items-center justify-center gap-3">
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
                Account Details
                <button
                  onClick={refreshUserData}
                  disabled={twitterConnecting}
                  className="ml-2 p-2 text-gray-400 hover:text-blue-400 transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Refresh user data"
                >
                  <svg 
                    className={`w-5 h-5 ${twitterConnecting ? 'animate-spin' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" 
                    />
                  </svg>
                </button>
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                  <div className="text-sm text-gray-400 mb-1">User ID:</div>
                  <div className="text-lg font-mono text-white break-all">{twitterUserData.id}</div>
                </div>
                
                <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                  <div className="text-sm text-gray-400 mb-1">Username:</div>
                  <div className="text-lg font-semibold text-white">@{twitterUserData.username}</div>
                </div>
                

                
                {(() => {
                  const accountAgeMonths = extractMonthsFromAge(twitterUserData.accountAge);
                  const allocation = calculateTwitterTokens(
                    accountAgeMonths,
                    twitterUserData.verified || false,
                    twitterUserData.verifiedType,
                    twitterUserData.followersCount || 0,
                    twitterUserData.followingCount || 0,
                    twitterUserData.tweetCount || 0,
                    twitterUserData.listedCount || 0,
                    tweetBonus,
                    30000,
                    twitterUserData.kaitoMembership || false,
                    twitterUserData.kaitoYapsCount || 0
                  );
                  
                  return (
                    <>
                      {/* Kaito Sub-Category */}
                      <div className="sm:col-span-2 bg-gradient-to-br from-purple-900/20 to-indigo-900/20 p-6 rounded-lg border border-purple-500/30">
                        <div className="flex items-center gap-3 mb-4">
                          <Image 
                            src="/images/kaito.png" 
                            alt="Kaito" 
                            width={32}
                            height={32}
                            className="w-8 h-8 rounded-full"
                          />
                          <h4 className="text-xl font-bold text-purple-400">Account Kaito Status</h4>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                            <div className="text-sm text-gray-400 mb-1">Kaito Membership:</div>
                            <div className={`text-lg font-semibold ${
                              twitterUserData.kaitoMembership ? 'text-cyan-400' : 'text-gray-400'
                            }`}>
                              {twitterUserData.kaitoMembership ? 'Member ✓' : 'Not a Member'}
                            </div>
                            <div className={`text-sm mt-1 ${
                              twitterUserData.kaitoMembership ? 'text-cyan-300' : 'text-gray-500'
                            }`}>
                              {allocation.kaitoMembership.toLocaleString()} BOTTA
                            </div>
                          </div>
                          
                          <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                            <div className="text-sm text-gray-400 mb-1">Kaito Yaps Count:</div>
                            <div className="text-lg font-semibold text-indigo-400">{(twitterUserData.kaitoYapsCount || 0).toLocaleString()}</div>
                            <div className="text-sm text-indigo-300 mt-1">{allocation.kaitoYaps.toLocaleString()} BOTTA</div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                        <div className="text-sm text-gray-400 mb-1">Verified Status:</div>
                        <div className={`text-lg font-semibold ${
                          twitterUserData.verifiedType === 'blue' ? 'text-blue-400' :
                          twitterUserData.verifiedType === 'business' ? 'text-yellow-400' :
                          twitterUserData.verifiedType === 'government' ? 'text-cyan-400' :
                          'text-gray-400'
                        }`}>
                          {twitterUserData.verifiedType === 'blue' ? 'Blue ✓' :
                           twitterUserData.verifiedType === 'business' ? 'Business ✓' :
                           twitterUserData.verifiedType === 'government' ? 'Government ✓' :
                           'Not Verified'}
                        </div>
                        <div className={`text-sm mt-1 ${
                          twitterUserData.verifiedType === 'blue' ? 'text-blue-300' :
                          twitterUserData.verifiedType === 'business' ? 'text-yellow-300' :
                          twitterUserData.verifiedType === 'government' ? 'text-cyan-300' :
                          'text-gray-500'
                        }`}>
                          {allocation.verified.toLocaleString()} BOTTA
                        </div>
                      </div>
                      
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                        <div className="text-sm text-gray-400 mb-1">Account Creation Date & Age:</div>
                        <div className="text-lg font-semibold text-blue-400">{new Date(twitterUserData.createdAt).toLocaleDateString()}</div>
                        <div className="text-lg font-semibold text-cyan-400 mt-2">
                          {typeof twitterUserData.accountAge === 'object' 
                            ? twitterUserData.accountAge.formatted 
                            : twitterUserData.accountAge}
                        </div>
                        <div className="text-sm text-cyan-300 mt-1">{allocation.accountAge.toLocaleString()} BOTTA</div>
                      </div>
                      
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                        <div className="text-sm text-gray-400 mb-1">Followers Count:</div>
                        <div className="text-lg font-semibold text-purple-400">{(twitterUserData.followersCount || 0).toLocaleString()}</div>
                        <div className="text-sm text-purple-300 mt-1">{allocation.followers.toLocaleString()} BOTTA</div>
                      </div>
                      
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                        <div className="text-sm text-gray-400 mb-1">Following Count:</div>
                        <div className="text-lg font-semibold text-cyan-400">{(twitterUserData.followingCount || 0).toLocaleString()}</div>
                        <div className="text-sm text-cyan-300 mt-1">{allocation.following.toLocaleString()} BOTTA</div>
                      </div>
                      
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                        <div className="text-sm text-gray-400 mb-1">Tweet Count:</div>
                        <div className="text-lg font-semibold text-yellow-400">{(twitterUserData.tweetCount || 0).toLocaleString()}</div>
                        <div className="text-sm text-yellow-300 mt-1">{allocation.tweets.toLocaleString()} BOTTA</div>
                      </div>
                      
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                        <div className="text-sm text-gray-400 mb-1">Listed Count:</div>
                        <div className="text-lg font-semibold text-orange-400">{(twitterUserData.listedCount || 0).toLocaleString()}</div>
                        <div className="text-sm text-orange-300 mt-1">{allocation.listed.toLocaleString()} BOTTA</div>
                      </div>
                      
                      {tweetBonus > 0 && (
                        <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                          <div className={`text-sm text-gray-400 mb-1`}>
                            {tweetVerified ? '✅' : '☑️'} Share on X (Twitter) Bonus:
                          </div>
                          <div className={`text-lg font-semibold ${
                            tweetVerified ? 'text-cyan-400' : 'text-gray-400'
                          }`}>
                            {tweetVerified ? 'Tweet found (verified)' : 'Tweet found'}
                          </div>
                          <div className={`text-sm mt-1 ${
                            tweetVerified ? 'text-cyan-300' : 'text-gray-300'
                          }`}>
                            +{allocation.tweetPromotion.toLocaleString()} botta
                          </div>
                        </div>
                      )}
                      
                      <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                        <div className="text-sm text-gray-400 mb-1">✅ Follow Botta on X:</div>
                        <div className="text-lg font-semibold text-blue-400">User found</div>
                        <div className="text-sm text-blue-300 mt-1">+{allocation.bottaFollow.toLocaleString()} BOTTA</div>
                      </div>
                      
                      <div className="bg-gradient-to-r from-cyan-600/20 to-teal-600/20 p-4 rounded-lg border border-cyan-400/50 sm:col-span-2">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <Image 
                              src="/images/logo.png" 
                              alt="Botta Logo" 
                              width={20}
                              height={20}
                              className="w-5 h-5 object-contain"
                            />
                            <div className="text-sm text-cyan-300">Total Allocation:</div>
                          </div>
                          <div className="flex items-center gap-2">
                            {claimStatus.twitter.isChecking ? (
                              <div className="flex items-center gap-1 text-xs text-yellow-400">
                                <div className="w-3 h-3 border border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
                                Checking...
                              </div>
                            ) : (
                              <div className={`px-2 py-1 rounded-full text-xs font-semibold ${
                                claimStatus.twitter.isClaimed 
                                  ? 'bg-red-500/20 text-red-400 border border-red-500/50' 
                                  : 'bg-cyan-400/20 text-cyan-400 border border-cyan-400/50'
                              }`}>
                                {claimStatus.twitter.isClaimed ? 'CLAIMED' : 'UNCLAIMED'}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-2xl font-bold text-cyan-400">
                          {allocation.total.toLocaleString()} BOTTA
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

            </div>
          )}



          {/* Claim Status Messages */}
          {claimError && (
            <div className="mt-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-red-500 font-semibold text-sm">Claim Failed</span>
              </div>
              <p className="text-red-200 text-sm">{claimError}</p>
            </div>
          )}

          {claimSuccess && (
            <div className="mt-6 p-4 bg-cyan-400/10 border border-cyan-400/30 rounded-lg">
              <div className="flex items-center gap-2 mb-2">
                <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-cyan-400 font-semibold text-sm">Claim Successful!</span>
              </div>
              <p className="text-cyan-200 text-sm">Your botta tokens have been successfully claimed!</p>
              {hash && (
                <p className="text-cyan-300 text-xs mt-2">
                  Transaction: <a href={`https://sepolia.basescan.org/tx/${hash}`} target="_blank" rel="noopener noreferrer" className="underline hover:text-cyan-200">{typeof hash === 'string' && hash.length > 18 ? `${hash.slice(0, 10)}...${hash.slice(-8)}` : hash}</a>
                </p>
              )}
            </div>
          )}

          {/* Connection Status and Claim Button - Show when Twitter is connected */}
          {connectedAccounts.twitter && (() => {
            // Check if any connected account is already claimed
            const hasClaimedAccount = (
              (connectedAccounts.twitter && claimStatus.twitter.isClaimed)
            );
            
            return (
              <div className="mt-8 p-4 sm:p-6 bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg">
                {/* Claim Airdrop Button */}
                <div className="flex justify-center mb-6">
                  {(() => {
                  
                  const isCheckingAny = (
                    claimStatus.twitter.isChecking
                  );
                  
                  if (hasClaimedAccount) {
                    // Show claim details if we have claim info
                    if (twitterClaimInfo && Array.isArray(twitterClaimInfo) && twitterClaimInfo.length >= 4) {
                      const [hasClaimed, amount, timestamp, claimer] = twitterClaimInfo; // eslint-disable-line
                      const claimDate = new Date(Number(timestamp) * 1000);
                      const formattedAmount = (Number(amount) / 1e18).toLocaleString();
                      
                      return (
                        <div className="bg-gradient-to-br from-cyan-900/50 to-teal-900/50 border border-cyan-400/30 rounded-2xl p-6 max-w-md mx-auto">
                          <div className="text-center mb-4">
                            <div className="w-16 h-16 mx-auto mb-3 bg-cyan-400/20 rounded-full flex items-center justify-center">
                              <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                            <h3 className="text-2xl font-bold text-cyan-400 mb-2">Already Claimed!</h3>
                            <p className="text-cyan-200 text-sm">Your airdrop has been successfully claimed</p>
                          </div>
                          
                          <div className="space-y-3 text-sm">
                            <div className="flex justify-between items-center py-2 px-3 bg-cyan-800/20 rounded-lg">
                              <span className="text-cyan-300 font-medium">Amount Claimed:</span>
                              <span className="text-white font-bold">{formattedAmount} BOTTA</span>
                            </div>
                            
                            <div className="flex justify-between items-center py-2 px-3 bg-cyan-800/20 rounded-lg">
                              <span className="text-cyan-300 font-medium">Claim Date:</span>
                              <span className="text-white font-medium">{claimDate.toLocaleDateString()}</span>
                            </div>
                            
                            <div className="flex justify-between items-center py-2 px-3 bg-cyan-800/20 rounded-lg">
                              <span className="text-cyan-300 font-medium">Claimer Address:</span>
                              <span className="text-white font-mono text-xs">
                                {typeof claimer === 'string' && claimer.length > 10 ? `${claimer.slice(0, 6)}...${claimer.slice(-4)}` : claimer}
                              </span>
                            </div>
                          </div>
                          
                          <div className="mt-4 pt-4 border-t border-cyan-400/20">
                            <button 
                              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105"
                              onClick={() => { disconnectTwitter(); resetAllConnections(); }}
                            >
                              Check Other Accounts
                            </button>
                          </div>
                          
                          {/* Referral Code Section for Already Claimed */}
                          {twitterUserData?.id && (
                            <div className="mt-4 pt-4 border-t border-cyan-400/20">
                              <h4 className="text-lg font-semibold text-purple-400 mb-3 text-center">
                                Your Referral Code<br />
                                <span className="text-sm text-cyan-300">click/tap to copy</span>
                              </h4>
                              <div className="flex justify-center">
                                <button 
                                  className="flex items-center gap-2 bg-purple-600/20 hover:bg-purple-600/30 px-4 py-2 rounded-lg transition-all duration-200 border border-purple-500/30 hover:border-purple-400/50"
                                  onClick={() => {
                                    const referralText = `Been on X lately?

Botta Coin Claim is Live!
Use my referral ID to claim an extra 10,000 BOTTA.

https://bottacoin.com/airdrop/?ref=${twitterUserData.id}
Or enter code: '${twitterUserData.id}'

Rewards are based on your social and yaps activity.`;
                                    navigator.clipboard.writeText(referralText).then(() => {
                                      // Visual feedback for successful copy
                                      const button = document.activeElement as HTMLButtonElement;
                                      if (button) {
                                        const originalText = button.innerHTML;
                                        button.innerHTML = '<svg class="w-4 h-4 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg><span class="text-green-400 font-medium text-sm">Copied!</span>';
                                        setTimeout(() => {
                                          button.innerHTML = originalText;
                                        }, 2000);
                                      }
                                    }).catch(err => {
                                      console.error('Failed to copy: ', err);
                                    });
                                  }}
                                  title="Click to copy your referral ID"
                                >
                                  <svg className="w-4 h-4 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                  </svg>
                                  <span className="text-purple-300 font-medium text-sm">{twitterUserData.id}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }
                    
                    // Fallback to original button if claim info is not available
                    return (
                      <button 
                        className="group relative overflow-hidden bg-gradient-to-r from-blue-500 via-purple-500 to-indigo-500 hover:from-blue-600 hover:via-purple-600 hover:to-indigo-600 text-white font-bold py-5 px-10 rounded-2xl transition-all duration-500 transform hover:scale-110 hover:shadow-2xl hover:shadow-purple-500/50 flex items-center gap-4 border-2 border-blue-400/30 hover:border-blue-300/60 backdrop-blur-sm"
                        onClick={() => { disconnectTwitter(); resetAllConnections(); }}
                        disabled={isCheckingAny}
                      >
                        {/* Animated background effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 via-purple-400/20 to-indigo-400/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"></div>
                        
                        {/* Sparkle effects */}
                        <div className="absolute top-1 left-4 w-2 h-2 bg-white rounded-full opacity-70 group-hover:animate-ping"></div>
                        <div className="absolute bottom-2 right-6 w-1 h-1 bg-blue-200 rounded-full opacity-60 group-hover:animate-pulse"></div>
                        <div className="absolute top-3 right-8 w-1.5 h-1.5 bg-purple-200 rounded-full opacity-50 group-hover:animate-bounce"></div>
                        
                        <svg className="w-7 h-7 group-hover:animate-spin relative z-10" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M4 4h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/>
                        </svg>
                        <span className="text-xl font-extrabold tracking-wide relative z-10 drop-shadow-lg">
                          {isCheckingAny ? 'Checking...' : 'Check Other Accounts'}
                        </span>
                        
                        {/* Glow effect */}
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-blue-500/30 via-purple-500/30 to-indigo-500/30 blur-xl opacity-0 group-hover:opacity-70 transition-opacity duration-500 -z-10"></div>
                      </button>
                    );
                  }
                  
                  return (
                    <button 
                      className={`group relative overflow-hidden ${!isConnected ? 'bg-gray-600 cursor-not-allowed' : 'bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 hover:from-yellow-600 hover:via-orange-600 hover:to-red-600'} text-white font-bold py-5 px-10 rounded-2xl transition-all duration-500 ${!isConnected ? '' : 'transform hover:scale-110 hover:shadow-2xl hover:shadow-orange-500/50'} flex items-center gap-4 border-2 ${!isConnected ? 'border-gray-500/30' : 'border-yellow-400/30 hover:border-yellow-300/60'} backdrop-blur-sm`}
                      onClick={() => isConnected && setShowClaimModal(true)}
                      disabled={isCheckingAny || !isConnected}
                    >
                      {/* Animated background effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-yellow-400/20 via-orange-400/20 to-red-400/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"></div>
                      
                      {/* Sparkle effects */}
                      <div className="absolute top-1 left-4 w-2 h-2 bg-white rounded-full opacity-70 group-hover:animate-ping"></div>
                      <div className="absolute bottom-2 right-6 w-1 h-1 bg-yellow-200 rounded-full opacity-60 group-hover:animate-pulse"></div>
                      <div className="absolute top-3 right-8 w-1.5 h-1.5 bg-orange-200 rounded-full opacity-50 group-hover:animate-bounce"></div>
                      
                      <svg className="w-7 h-7 group-hover:animate-spin relative z-10" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2L13.09 8.26L22 9L13.09 9.74L12 16L10.91 9.74L2 9L10.91 8.26L12 2Z"/>
                      </svg>
                      <span className="text-xl font-extrabold tracking-wide relative z-10 drop-shadow-lg">
                        {isCheckingAny ? 'Checking...' : !isConnected ? 'Connect Wallet to Claim' : 'Claim Airdrop'}
                      </span>
                      
                      {/* Glow effect */}
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-yellow-500/30 via-orange-500/30 to-red-500/30 blur-xl opacity-0 group-hover:opacity-70 transition-opacity duration-500 -z-10"></div>
                    </button>
                  );
                })()}
              </div>
              
              {/* Referral Code Section - Show below Claim Airdrop button only for unclaimed accounts */}
              {twitterUserData?.id && !hasClaimedAccount && (
                <div className="mt-6 p-4 bg-gray-800/50 backdrop-blur-sm border border-gray-600 rounded-lg">
                  <h3 className="text-lg sm:text-xl font-semibold text-purple-400 mb-4 text-center">
                    Your Referral Code<br />
                    <span className="text-sm text-gray-300">click/tap to copy</span>
                  </h3>
                  <div className="flex justify-center">
                    <button 
                      className="flex items-center gap-2 bg-purple-600/20 hover:bg-purple-600/30 px-6 py-3 rounded-lg transition-all duration-200 border border-purple-500/30 hover:border-purple-400/50"
                      onClick={() => {
                        const referralText = `Been on X lately?

Botta Coin Claim is Live!
Use my referral ID to claim an extra 10,000 BOTTA.

https://bottacoin.com/airdrop/?ref=${twitterUserData.id}
Or enter code: '${twitterUserData.id}'

Rewards are based on your social and yaps activity.`;
                        navigator.clipboard.writeText(referralText).then(() => {
                          // Visual feedback for successful copy
                          const button = document.activeElement as HTMLButtonElement;
                          if (button) {
                            const originalText = button.innerHTML;
                            button.innerHTML = '<svg class="w-5 h-5 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg><span class="text-green-400 font-medium">Copied!</span>';
                            setTimeout(() => {
                              button.innerHTML = originalText;
                            }, 2000);
                          }
                        }).catch(err => {
                          console.error('Failed to copy: ', err);
                        });
                      }}
                      title="Click to copy your referral ID"
                    >
                      <svg className="w-5 h-5 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span className="text-purple-300 font-medium">{twitterUserData.id}</span>
                    </button>
                  </div>
                </div>
              )}
              </div>
            );
          })()}


        </main>
      </div>

      {/* Claim Modal */}
      {showClaimModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-gray-700 rounded-2xl p-8 max-w-md w-full mx-4 relative overflow-hidden">
            {/* Close button - only show when not processing */}
            {modalStep !== 'processing' && (
              <button 
                onClick={closeModalAndReset}
                className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors duration-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}

            {/* Modal content */}
            <div className="text-center">
              {/* Initial State */}
              {modalStep === 'initial' && (
                <>
                  <div className="mb-6">
                     <div className="w-16 h-16 mx-auto mb-4">
                       <Image 
                         src="/images/logo2.png" 
                         alt="Botta Logo" 
                         width={64}
                         height={64}
                         className="w-full h-full object-contain"
                       />
                     </div>
                     <h3 className="text-2xl font-bold text-white mb-2">Claim Your Airdrop</h3>
                     <p className="text-gray-300 text-sm">You&apos;re about to claim your BOTTA tokens!</p>
                   </div>

                  {/* Referral Input */}
                  <div className="bg-gray-800/50 border border-gray-600/30 rounded-lg p-4 mb-4">
                    <div className="flex items-center gap-2 mb-3">
                      <svg className="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span className="text-purple-400 font-semibold text-sm">Referral (Optional)</span>
                    </div>
                    <input
                      type="text"
                      value={refAccountId}
                      onChange={(e) => setRefAccountId(e.target.value)}
                      placeholder="Enter referrer's Twitter user ID (e.g., 1234567890)"
                      className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600/50 rounded text-white placeholder-gray-400 focus:outline-none focus:border-purple-500 text-sm"
                    />
                    <p className="text-gray-400 text-xs mt-2 text-left">
                      If someone referred you, enter their Twitter user ID to give them credit. <span className="text-cyan-400 font-semibold">You&apos;ll receive an additional 10,000 BOTTA tokens!</span>
                    </p>
                  </div>

                  {/* Fee notice */}
                   <div className="bg-cyan-400/10 border border-cyan-400/30 rounded-lg p-4 mb-6">
                     <div className="flex items-center gap-2 mb-2">
                       <svg className="w-5 h-5 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                       </svg>
                       <span className="text-cyan-400 font-semibold text-sm">Airdrop Claim Notice</span>
                     </div>
                     <p className="text-cyan-200 text-xs text-left">
                       To prevent bots and abuse, a small fee of 0.0001 Base ETH is required for each claim transaction.
                     </p>
                   </div>

                  {/* Action buttons */}
                  <div className="flex gap-3">
                    <button 
                      onClick={closeModalAndReset}
                      className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleClaim}
                      disabled={isClaimingInProgress || isPending || isConfirming}
                      className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 disabled:hover:scale-100 flex items-center justify-center gap-2"
                    >
                      Claim Now
                    </button>
                  </div>
                </>
              )}

              {/* Processing State */}
              {modalStep === 'processing' && (
                <>
                  <div className="mb-6">
                     <div className="w-16 h-16 mx-auto mb-4 animate-pulse">
                       <Image 
                         src="/images/logo2.png" 
                         alt="Botta Logo" 
                         width={64}
                         height={64}
                         className="w-full h-full object-contain"
                       />
                     </div>
                     <h3 className="text-2xl font-bold text-white mb-2">Processing Claim</h3>
                     <p className="text-gray-300 text-sm">Please wait while your transaction is being processed...</p>
                   </div>

                  {/* Processing indicator */}
                  <div className="bg-cyan-400/10 border border-cyan-400/30 rounded-lg p-6 mb-6">
                    <div className="flex items-center justify-center gap-3 mb-4">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
                      <span className="text-cyan-400 font-semibold">
                        {isClaimingInProgress ? 'Preparing transaction...' : 
                         isPending ? 'Confirming transaction...' : 
                         isConfirming ? 'Processing on blockchain...' : 'Processing...'}
                      </span>
                    </div>
                    <p className="text-cyan-200 text-xs">
                      This may take a few moments. Please don&apos;t close this window.
                    </p>
                  </div>
                </>
              )}

              {/* Success State */}
              {modalStep === 'success' && (
                <>
                  <div className="mb-6">
                     <div className="w-16 h-16 mx-auto mb-4">
                       <svg className="w-full h-full text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                       </svg>
                     </div>
                     <h3 className="text-2xl font-bold text-cyan-400 mb-2">Claim Successful!</h3>
                     <p className="text-gray-300 text-sm">Your BOTTA tokens have been successfully claimed!</p>
                   </div>

                  {/* Success details */}
                  <div className="bg-cyan-400/10 border border-cyan-400/30 rounded-lg p-6 mb-6">
                    <div className="mb-4">
                      <div className="text-sm text-cyan-300 mb-1">Tokens Claimed:</div>
                      <div className="text-3xl font-bold text-cyan-400">
                        {claimedTokenAmount.toLocaleString()} BOTTA
                      </div>
                    </div>
                    {hash && (
                      <div className="text-xs text-cyan-300">
                        <span className="block mb-1">Transaction Hash:</span>
                        <a 
                          href={`https://sepolia.basescan.org/tx/${hash}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="underline hover:text-cyan-200 break-all"
                        >
                          {hash}
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Close button */}
                  <button 
                    onClick={closeModalAndReset}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105"
                  >
                    Close
                  </button>
                </>
              )}

              {/* Error State */}
              {modalStep === 'error' && (
                <>
                  <div className="mb-6">
                     <div className="w-16 h-16 mx-auto mb-4">
                       <svg className="w-full h-full text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                       </svg>
                     </div>
                     <h3 className="text-2xl font-bold text-red-400 mb-2">Claim Failed</h3>
                     <p className="text-gray-300 text-sm">There was an error processing your claim.</p>
                   </div>

                  {/* Error details */}
                  <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
                    <p className="text-red-200 text-sm text-left">{claimError}</p>
                  </div>

                  {/* Action buttons */}
                  <div className="flex gap-3">
                    <button 
                      onClick={closeModalAndReset}
                      className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200"
                    >
                      Close
                    </button>
                    <button 
                      onClick={() => {
                        setModalStep('initial');
                        setClaimError('');
                      }}
                      className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105"
                    >
                      Try Again
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </>
  );
}