"use client";
import { useEffect, useState, useRef } from "react";
import Image from "next/image";
import { useAccount, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { parseEther } from 'viem';
import AirdropVaultABI from '../../../abi/AirdropVault.json';
import TurnstileWidget, { TurnstileWidgetRef } from '../components/TurnstileWidget';
import { useTwitterAuth } from '../contexts/TwitterAuthContext';
import { getDeploymentConfig } from '../utils/deploymentConfig';

// Tweet template constant
const TWEET_TEMPLATE = `Yapping on X lately? It might finally pay off.  
@BottaCoin airdrop is live!  
Claim yours: https://bottacoin.com/airdrop  
Rewards are based on your past X activity, a recognition of the community powering Web3.  

#Airdrop #Web3 #Botta #Kaito #Bottacoin`;

export default function Referral() {
  // Wallet connection
  const { address, isConnected } = useAccount();

  // Twitter auth context
  const { 
    isConnected: twitterConnected, 
    isConnecting: twitterConnecting, 
    connectTwitter,
    disconnectTwitter,
    userData: twitterUserData,
    hashedAccountId: twitterHashedAccountId
  } = useTwitterAuth();

  // Get deployment configuration
  const deploymentConfig = getDeploymentConfig();

  // Read contract hook to get referral count
  const { data: referralCount } = useReadContract({
    address: deploymentConfig.airdropVaultAddress as `0x${string}`,
    abi: AirdropVaultABI,
    functionName: 'getReferralCount',
    args: [twitterHashedAccountId],
    query: {
      enabled: !!twitterHashedAccountId
    }
  });

  // Check if user has made initial claim
  const { data: hasInitialClaim } = useReadContract({
    address: deploymentConfig.airdropVaultAddress as `0x${string}`,
    abi: AirdropVaultABI,
    functionName: 'hasAccountMadeInitialClaim',
    args: [twitterHashedAccountId],
    query: {
      enabled: !!twitterHashedAccountId
    }
  });

  // Write contract hook for refClaim
  const { 
    data: hash, 
    error, 
    isPending, 
    writeContract 
  } = useWriteContract();

  // Wait for transaction receipt
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  // Claim Bonus state
  const [isClaimingInProgress, setIsClaimingInProgress] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [modalStep, setModalStep] = useState<'confirm' | 'processing' | 'success' | 'error'>('confirm');
  const [showClaimModal, setShowClaimModal] = useState(false);

  // Legacy state for backward compatibility
  const connectedAccounts = { twitter: twitterConnected };
  const isConnecting = { twitter: twitterConnecting };

  // Page-level CAPTCHA state
  const [showPageCaptcha, setShowPageCaptcha] = useState(true);
  const turnstileRef = useRef<TurnstileWidgetRef>(null);

  // State for requirements modal
  const [showRequirementsModal, setShowRequirementsModal] = useState(false);
  const [tweetUrl, setTweetUrl] = useState('');
  const [showInvalidUrlModal, setShowInvalidUrlModal] = useState(false);
  const [invalidUrlMessage, setInvalidUrlMessage] = useState('');


  // Note: Twitter OAuth is now handled by the global TwitterAuthContext

  // Function to open Twitter intent with tweet template
  const openTwitterIntent = () => {
    const tweetText = encodeURIComponent(TWEET_TEMPLATE);
    const twitterIntentUrl = `https://twitter.com/intent/tweet?text=${tweetText}`;
    window.open(twitterIntentUrl, '_blank', 'noopener,noreferrer');
  };

  // Function to show requirements modal before connecting
  const showTwitterRequirements = () => {
    setShowRequirementsModal(true);
  };
  
  // Function to proceed with Twitter connection after requirements
  const proceedWithTwitterConnection = async () => {
    // Validate tweet URL format - REQUIRED for connection
    if (!tweetUrl.trim()) {
      setInvalidUrlMessage('Please make the required tweet and provide a valid tweet URL before connecting your Twitter account.');
      setShowInvalidUrlModal(true);
      return;
    }

    const trimmedUrl = tweetUrl.trim();
    // Strict validation - must be exact format with https://x.com or https://twitter.com
    const validUrlPatterns = [
      'https://x.com/',
      'https://twitter.com/'
    ];
    
    const isValidUrl = validUrlPatterns.some(pattern => trimmedUrl.startsWith(pattern));
    
    if (!isValidUrl) {
      setInvalidUrlMessage('Please make the required tweet and provide a valid Tweet URL.');

      setShowInvalidUrlModal(true);
      return;
    }
    
    setShowRequirementsModal(false);
    
    try {
      await connectTwitter(trimmedUrl);
    } catch (error) {
      console.error('Twitter connection failed:', error);
      setInvalidUrlMessage('Failed to connect Twitter account. Please check your URL and try again.');
      setShowInvalidUrlModal(true);
    }
  };

  // Claim Bonus functions
  const handleClaimBonus = async () => {
    if (!address || !twitterUserData?.id || !twitterHashedAccountId) {
      setClaimError('Wallet or Twitter account not connected');
      setModalStep('error');
      return;
    }

    if (!hasInitialClaim) {
      setClaimError('You must claim your airdrop first before claiming referral bonus');
      setModalStep('error');
      return;
    }

    if (!referralCount || Number(referralCount) === 0) {
      setClaimError('No referrals available to claim');
      setModalStep('error');
      return;
    }

    setIsClaimingInProgress(true);
    setModalStep('processing');
    setClaimError(null);

    try {
      // Generate signature for refClaim
      const signatureResponse = await fetch('/api/airdrop/generate-ref-signature', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          walletAddress: address,
          platform: 'twitter',
          accountId: twitterUserData.id,
          tokenAmount: Number(referralCount) * 1000, // 1000 botta per referral
        }),
      });

      if (!signatureResponse.ok) {
        const errorData = await signatureResponse.json();
        throw new Error(errorData.error || 'Failed to generate signature');
      }

      const { refClaimData } = await signatureResponse.json();

      // Execute refClaim transaction
      writeContract({
        address: deploymentConfig.airdropVaultAddress as `0x${string}`,
        abi: AirdropVaultABI,
        functionName: 'refClaim',
        args: [
          refClaimData.accountId,
          refClaimData.amount,
          refClaimData.nonce,
          refClaimData.creationTimestamp,
          refClaimData.expirationTimestamp,
          refClaimData.signature,
        ],
        value: parseEther('0'), // refClaimingFee is 0 by default
      });

    } catch (error) {
      console.error('Claim bonus error:', error);
      setClaimError(error instanceof Error ? extractUserFriendlyError(error) : 'An unknown error occurred');
      setIsClaimingInProgress(false);
      setModalStep('error');
    }
  };

  const closeModalAndReset = () => {
    setShowClaimModal(false);
    setModalStep('confirm');
    setClaimError(null);
    setIsClaimingInProgress(false);
  };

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

  // Handle transaction success
  useEffect(() => {
    if (isConfirmed && isClaimingInProgress) {
      setModalStep('success');
      setIsClaimingInProgress(false);
    }
  }, [isConfirmed, isClaimingInProgress]);

  // Handle transaction error
  useEffect(() => {
    if (error && isClaimingInProgress) {
      setClaimError(extractUserFriendlyError(error));
      setModalStep('error');
      setIsClaimingInProgress(false);
    }
  }, [error, isClaimingInProgress]);

  useEffect(() => {
    // Set data-page attribute to exclude this page from vertical text styling
    document.body.setAttribute('data-page', 'referral');
    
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

  // Page-level CAPTCHA handlers
  const handlePageCaptchaVerify = (token: string) => {
    console.log('Page CAPTCHA verified:', token);
    setShowPageCaptcha(false);
  };

  const handlePageCaptchaError = (error: string) => {
    console.error('Page CAPTCHA error:', error);
  };

  const handlePageCaptchaExpire = () => {
    console.log('Page CAPTCHA expired');
  };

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
                  <Image 
                  src="/images/logo.png" 
                  alt="Logo" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                /><span className="bounce-char">R</span><span className="bounce-char">E</span><span className="bounce-char">F</span><span className="bounce-char">E</span><span className="bounce-char">R</span><span className="bounce-char">R</span><span className="bounce-char">A</span><span className="bounce-char">L</span><span className="bounce-char">S</span><Image 
                  src="/images/logo.png" 
                  alt="Logo" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                />
                </h1>
                <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto mb-4">
                  Referral Bonus Claim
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
                    onClick={connectedAccounts.twitter ? () => { disconnectTwitter(); } : showTwitterRequirements}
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

              {/* Invalid URL Modal */}
              {showInvalidUrlModal && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[60] p-4">
                  <div className="bg-gradient-to-br from-gray-900 to-black border border-red-500/50 rounded-2xl p-8 max-w-md w-full">
                    <div className="text-center">
                      <div className="w-16 h-16 mx-auto mb-4 bg-red-500/20 rounded-full flex items-center justify-center">
                        <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                      </div>
                      <h3 className="text-xl font-bold text-red-400 mb-4">Invalid Tweet URL</h3>
                      <p className="text-gray-300 mb-6">{invalidUrlMessage}</p>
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

              {/* OAuth Disclaimer - Hidden when connection processes are active */}
              {!isConnecting.twitter && !connectedAccounts.twitter && (
                <div className="max-w-4xl mx-auto mb-8 p-4 bg-gray-800/30 border border-gray-600/30 rounded-lg">
                  <p className="text-base font-semibold text-gray-300 text-center leading-relaxed">
                    The OAuth sign-in (social connection) is read-only and does not have any write access to your social account.<br/>
                    The connection only verifies your account ownership claim and read publicly available profile information.
                  </p>
                </div>
              )}



              {/* Referral Details Interface */}
              {connectedAccounts.twitter && twitterUserData?.id && (
                <div className="max-w-4xl mx-auto mt-8 p-6 sm:p-8 bg-gradient-to-br from-gray-900/30 to-black/30 backdrop-blur-sm border border-gray-500/30 rounded-xl w-full">
                  <h3 className="text-2xl font-bold text-gray-400 mb-6 text-center flex items-center justify-center gap-3">
                    <svg className="w-8 h-8" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                    </svg>
                    Referral Details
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
                    
                    <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-600/30">
                      <div className="text-sm text-gray-400 mb-1">Referrals:</div>
                      <div className="text-lg font-semibold text-purple-400">{Number(referralCount || 0).toLocaleString()}</div>
                      <div className="text-sm text-purple-300 mt-1">{(Number(referralCount || 0) * 1000).toLocaleString()} BOTTA (1000 per referral)</div>
                    </div>
                    
                    <div className="bg-gradient-to-r from-purple-600/20 to-indigo-600/20 p-4 rounded-lg border border-purple-400/50">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Image 
                   src="/images/logo.png" 
                   alt="Botta Logo" 
                   width={28}
                   height={28}
                   className="w-7 h-7 object-contain"
                 />
                          <div className="text-sm text-purple-300">Total Allocation:</div>
                        </div>
                      </div>
                      <div className="text-2xl font-bold text-purple-400">
                        {(Number(referralCount || 0) * 1000).toLocaleString()} BOTTA
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Claim Bonus Interface */}
        {twitterConnected && (
          <div className="bg-gradient-to-br from-cyan-900/50 to-teal-900/50 backdrop-blur-sm border border-cyan-400/30 rounded-xl p-6 shadow-xl mt-8 max-w-xl mx-auto">
            <div className="flex items-center space-x-4 mb-6">
              <div className="w-12 h-12 bg-cyan-400/20 rounded-full flex items-center justify-center">
                <Image 
                  src="/images/logo.png" 
                  alt="Botta Logo" 
                  width={40}
                  height={40}
                  className="w-10 h-10 object-contain"
                />
              </div>
              <div>
                <h3 className="text-xl font-bold text-cyan-400">
                   <span className="hidden sm:inline">Claim Referral Bonus</span>
                   <span className="sm:hidden">Claim Bonus</span>
                 </h3>
                 <p className="text-cyan-200 text-base">
                   <span className="hidden sm:inline">No claiming fee, limits, or restrictions.</span>
                   <span className="sm:hidden">No Claiming fee or limits.</span>
                 </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-cyan-400/10 rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-cyan-200 text-base">
                     <span className="hidden sm:inline">Available Referrals:</span>
                     <span className="sm:hidden">Referrals:</span>
                   </span>
                  <span className="text-cyan-300 font-bold text-base">{referralCount ? Number(referralCount).toString() : '0'}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-cyan-200 text-base">
                     <span className="hidden sm:inline">Claimable Amount:</span>
                     <span className="sm:hidden">Amount:</span>
                   </span>
                  <span className="text-cyan-300 font-bold text-base">{referralCount ? (Number(referralCount) * 1000).toLocaleString() : '0'} BOTTA</span>
                </div>
              </div>

              {!isConnected ? (
                <div className="text-center py-4">
                  <p className="text-cyan-200 mb-4 text-base">Connect your wallet to claim referral bonus</p>
                  <div className="flex justify-center">
                    <ConnectButton />
                  </div>
                </div>
              ) : !hasInitialClaim ? (
                <div className="text-center py-4">
                  <p className="text-cyan-200 mb-4 text-base">You must claim your airdrop first before claiming referral bonus</p>
                  <button 
                    onClick={() => window.location.href = '/airdrop'}
                    className="group relative bg-cyan-400/20 hover:bg-cyan-400/30 text-cyan-300 hover:text-cyan-200 px-5 py-3 rounded-lg font-medium text-base transition-all duration-300 transform hover:scale-105 active:scale-95 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-cyan-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10">Go to Airdrop Page</span>
                  </button>
                </div>
              ) : !referralCount || Number(referralCount) === 0 ? (
                <div className="text-center py-4">
                  <p className="text-cyan-200 text-base">
                     <span className="hidden sm:inline">No referrals available to claim</span>
                     <span className="sm:hidden">No available referrals</span>
                   </p>
                </div>
              ) : (
                <button
                  onClick={() => setShowClaimModal(true)}
                  disabled={isPending || isConfirming}
                  className="group relative w-full bg-gradient-to-r from-cyan-400 to-teal-400 text-gray-900 hover:from-cyan-300 hover:to-teal-300 disabled:bg-gray-600 disabled:text-gray-400 px-6 py-4 rounded-lg font-bold text-lg transition-all duration-300 shadow-lg hover:shadow-xl hover:shadow-cyan-400/30 transform hover:scale-[1.02] active:scale-[0.98] disabled:transform-none overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <span className="relative z-10">{isPending || isConfirming ? 'Processing...' : 'Claim Bonus'}</span>
                </button>
              )}
            </div>
          </div>
        )}

              {/* Referral Code Card */}
              {connectedAccounts.twitter && twitterUserData?.id && (
                <div className="max-w-2xl mx-auto mb-8 mt-12 p-8 bg-gradient-to-br from-purple-900/40 to-indigo-900/40 backdrop-blur-sm border border-purple-400/50 rounded-2xl shadow-2xl hover:shadow-purple-500/20 transition-all duration-300">
                  <div className="text-center">
                    <h3 className="text-3xl font-bold text-purple-400 mb-2">Your Referral Code</h3>
                    <p className="text-purple-200 text-sm mb-6 opacity-80">
                      click/tap to copy
                    </p>
                    
                    <button 
                      className="group relative overflow-hidden bg-gradient-to-r from-purple-600/30 to-indigo-600/30 hover:from-purple-600/50 hover:to-indigo-600/50 px-8 py-4 rounded-xl transition-all duration-300 border-2 border-purple-400/40 hover:border-purple-300/60 backdrop-blur-sm transform hover:scale-105 hover:shadow-lg hover:shadow-purple-500/30 w-full max-w-sm mx-auto"
                      onClick={() => {
                        const referralText = `Been on X lately?

Botta Coin Claim is Live!
Use my referral ID to claim an extra 10,000 BOTTA.

https://bottacoin.com/airdrop/?ref=${twitterUserData.id}
Or enter code: '${twitterUserData.id}'

Rewards are based on your social and yaps activity.`;
                        navigator.clipboard.writeText(referralText).then(() => {
                          const button = document.activeElement as HTMLButtonElement;
                          if (button) {
                            const originalHTML = button.innerHTML;
                            button.innerHTML = `
                              <div class="flex items-center justify-center gap-3">
                                <svg class="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
                                </svg>
                                <span class="text-green-400 font-bold text-xl">Copied!</span>
                              </div>
                            `;
                            setTimeout(() => {
                              button.innerHTML = originalHTML;
                            }, 2000);
                          }
                        }).catch(err => {
                          console.error('Failed to copy: ', err);
                        });
                      }}
                      title="Click to copy your referral code"
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-400/10 via-indigo-400/10 to-purple-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
                      
                      <div className="flex items-center justify-center gap-3 relative z-10">
                        <svg className="w-6 h-6 text-purple-300 group-hover:text-purple-200 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        <span className="text-purple-100 font-bold text-xl font-mono tracking-wider group-hover:text-white transition-colors duration-200">
                          {twitterUserData.id}
                        </span>
                      </div>
                      
                      <div className="absolute top-1 left-4 w-2 h-2 bg-purple-300 rounded-full opacity-60 group-hover:animate-ping"></div>
                      <div className="absolute bottom-2 right-6 w-1 h-1 bg-indigo-300 rounded-full opacity-50 group-hover:animate-pulse"></div>
                      <div className="absolute top-3 right-8 w-1.5 h-1.5 bg-purple-200 rounded-full opacity-40 group-hover:animate-bounce"></div>
                    </button>
                    
                    <div className="mt-6 pt-4 border-t border-purple-400/20">
                      <p className="text-purple-200/80 text-sm leading-relaxed">
                        Share this code with friends to earn <span className="text-purple-300 font-semibold">1000 BOTTA</span> for each successful referral!
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </main>
          </div>
        </>
      )}

      {/* Claim Bonus Modal */}
      {showClaimModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gradient-to-br from-gray-900 to-black border border-cyan-400/50 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
            {modalStep === 'confirm' && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-cyan-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Image 
                      src="/images/logo2.png" 
                      alt="Botta Logo" 
                      width={62}
                      height={62}
                      className="w-15 h-15 object-contain"
                    />
                  </div>
                  <h3 className="text-2xl font-bold text-cyan-400 mb-2">Claim Referral Bonus</h3>
                  <p className="text-cyan-200">You&apos;re about to claim your referral bonus</p>
                </div>

                <div className="bg-cyan-800/20 rounded-lg p-4 mb-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-cyan-300">Referrals:</span>
                    <span className="font-bold text-white">{referralCount ? Number(referralCount).toString() : '0'}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-cyan-300">Amount:</span>
                    <span className="font-bold text-white">{referralCount ? (Number(referralCount) * 1000).toLocaleString() : '0'} BOTTA</span>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={closeModalAndReset}
                    className="group relative flex-1 bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10">Cancel</span>
                  </button>
                  <button
                    onClick={handleClaimBonus}
                    className="group relative flex-1 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl hover:shadow-cyan-500/30 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10">Confirm Claim</span>
                  </button>
                </div>
              </>
            )}

            {modalStep === 'processing' && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-cyan-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400"></div>
                  </div>
                  <h3 className="text-2xl font-bold text-cyan-400 mb-2">Processing Claim</h3>
                  <p className="text-cyan-200">Please confirm the transaction in your wallet</p>
                </div>

                <div className="bg-cyan-800/20 rounded-lg p-4 mb-6">
                  <p className="text-cyan-300 text-sm text-center">
                    {isPending ? 'Waiting for wallet confirmation...' : isConfirming ? 'Transaction confirming...' : 'Processing...'}
                  </p>
                </div>
              </>
            )}

            {modalStep === 'success' && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-cyan-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-cyan-400 mb-2">Claim Successful!</h3>
                  <p className="text-cyan-200">Your referral bonus has been claimed successfully</p>
                </div>

                <div className="bg-cyan-800/20 rounded-lg p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <span className="text-cyan-300">Claimed Amount:</span>
                    <span className="font-bold text-white">{referralCount ? (Number(referralCount) * 1000).toLocaleString() : '0'} BOTTA</span>
                  </div>
                </div>

                {hash && (
                  <div className="bg-gray-800/50 rounded-lg p-4 mb-6">
                    <p className="text-sm text-cyan-300 mb-2">Transaction Hash:</p>
                    <p className="text-xs font-mono bg-gray-700/50 p-2 rounded border border-gray-600/30 break-all text-gray-300">{hash}</p>
                  </div>
                )}

                <button
                  onClick={closeModalAndReset}
                  className="group relative w-full bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl hover:shadow-cyan-500/30 overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <span className="relative z-10">Close</span>
                </button>
              </>
            )}

            {modalStep === 'error' && (
              <>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-bold text-red-400 mb-2">Claim Failed</h3>
                  <p className="text-gray-300">There was an error processing your claim</p>
                </div>

                {claimError && (
                  <div className="bg-red-500/10 rounded-lg p-4 mb-6">
                    <p className="text-red-300 text-sm">{claimError}</p>
                  </div>
                )}

                <div className="flex space-x-3">
                  <button
                    onClick={closeModalAndReset}
                    className="group relative flex-1 bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10">Close</span>
                  </button>
                  <button
                    onClick={() => setModalStep('confirm')}
                    className="group relative flex-1 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl hover:shadow-red-500/30 overflow-hidden"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <span className="relative z-10">Try Again</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}