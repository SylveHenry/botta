"use client";
import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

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
  accessToken?: string;
}

interface TwitterAuthContextType {
  isConnected: boolean;
  userData: TwitterUserData | null;
  isConnecting: boolean;
  connectTwitter: (validatedUrl?: string) => Promise<void>;
  disconnectTwitter: () => void;
  refreshUserData: () => Promise<void>;
  hashedAccountId: string;
}

const TwitterAuthContext = createContext<TwitterAuthContextType | undefined>(undefined);

const TWITTER_AUTH_KEY = 'twitter_auth_data';
const TWITTER_AUTH_EXPIRY_KEY = 'twitter_auth_expiry';
const AUTH_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

interface TwitterAuthProviderProps {
  children: ReactNode;
}

export function TwitterAuthProvider({ children }: TwitterAuthProviderProps) {
  const [isConnected, setIsConnected] = useState(false);
  const [userData, setUserData] = useState<TwitterUserData | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hashedAccountId, setHashedAccountId] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Load authentication state from localStorage on mount
  useEffect(() => {
    const loadAuthState = () => {
      try {
        const authData = localStorage.getItem(TWITTER_AUTH_KEY);
        const authExpiry = localStorage.getItem(TWITTER_AUTH_EXPIRY_KEY);
        
        if (authData && authExpiry) {
          const expiryTime = parseInt(authExpiry, 10);
          const currentTime = Date.now();
          
          if (currentTime < expiryTime) {
            // Auth is still valid
            const parsedData = JSON.parse(authData);
            setUserData(parsedData.userData);
            setHashedAccountId(parsedData.hashedAccountId);
            setAccessToken(parsedData.accessToken || null);
            setIsConnected(true);
          } else {
            // Auth has expired, clean up
            clearAuthData();
          }
        }
      } catch (error) {
        console.error('Error loading auth state:', error);
        clearAuthData();
      }
    };

    loadAuthState();
  }, []);

  // Save authentication state to localStorage
  const saveAuthState = useCallback((userData: TwitterUserData, hashedAccountId: string, accessToken?: string) => {
    try {
      const authData = {
        userData,
        hashedAccountId,
        accessToken
      };
      const expiryTime = Date.now() + AUTH_DURATION;
      
      localStorage.setItem(TWITTER_AUTH_KEY, JSON.stringify(authData));
      localStorage.setItem(TWITTER_AUTH_EXPIRY_KEY, expiryTime.toString());
    } catch (error) {
      console.error('Error saving auth state:', error);
    }
  }, []);

  // Clear authentication data
  const clearAuthData = () => {
    localStorage.removeItem(TWITTER_AUTH_KEY);
    localStorage.removeItem(TWITTER_AUTH_EXPIRY_KEY);
    setIsConnected(false);
    setUserData(null);
    setHashedAccountId('');
    setAccessToken(null);
  };

  // Handle Twitter authentication
  const handleTwitterAuth = useCallback(async (code: string): Promise<boolean> => {
    try {
      const { retrieveAndClearPKCEValues } = await import('../utils/pkce');
      const codeVerifier = retrieveAndClearPKCEValues('twitter_auth');
      
      if (!codeVerifier) {
        console.error('No code verifier found');
        return false;
      }

      const response = await fetch('/api/auth/twitter', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code,
          codeVerifier,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Twitter auth failed:', errorData.error);
        return false;
      }

      const data = await response.json();
      const newUserData: TwitterUserData = {
        id: data.id,
        username: data.username,
        createdAt: data.createdAt,
        verified: data.verified,
        verifiedType: data.verifiedType,
        accountAge: data.accountAge,
        followersCount: data.publicMetrics?.followersCount || 0,
        followingCount: data.publicMetrics?.followingCount || 0,
        tweetCount: data.publicMetrics?.tweetCount || 0,
        listedCount: data.publicMetrics?.listedCount || 0,
        kaitoMembership: data.kaitoMembership,
        kaitoYapsCount: data.kaitoYapsCount,
        accessToken: data.accessToken
      };

      const newHashedAccountId = data.hashedAccountId;
      
      setUserData(newUserData);
      setHashedAccountId(newHashedAccountId);
      setAccessToken(data.accessToken);
      setIsConnected(true);
      
      // Save to localStorage for persistence
      saveAuthState(newUserData, newHashedAccountId, data.accessToken);
      
      return true;
    } catch (error) {
      console.error('Twitter authentication error:', error);
      return false;
    }
  }, [saveAuthState]);

  // Helper function to validate Twitter/X URLs
  const validateTwitterUrl = (url: string): boolean => {
    if (!url || !url.trim()) {
      return false;
    }
    
    const trimmedUrl = url.trim();
    const validUrlPatterns = [
      'https://x.com/',
      'https://twitter.com/'
    ];
    
    return validUrlPatterns.some(pattern => trimmedUrl.startsWith(pattern));
  };

  // Connect to Twitter
  const connectTwitter = async (validatedUrl?: string) => {
    // Validate URL if provided (required for secure connection)
    if (validatedUrl && !validateTwitterUrl(validatedUrl)) {
      console.error('Invalid Twitter/X URL provided for connection');
      throw new Error('Invalid Twitter/X URL format. Must start with https://x.com/ or https://twitter.com/');
    }

    setIsConnecting(true);
    try {
      // Clear all PKCE storage before connecting
      const { clearAllPKCEValues } = await import('../utils/pkce');
      clearAllPKCEValues();
      
      // Clear existing auth data
      clearAuthData();
      
      // Twitter OAuth2 URL
      const clientId = process.env.NEXT_PUBLIC_TWITTER_CLIENT_ID;
      const redirectUri = process.env.NEXT_PUBLIC_REDIRECT_URI;
      
      if (!clientId) {
        throw new Error('Twitter Client ID not configured');
      }
      if (!redirectUri) {
        throw new Error('Twitter Redirect URI not configured');
      }
      
      // Generate PKCE values
      const { generateCodeVerifier, generateCodeChallenge, storePKCEValues } = await import('../utils/pkce');
      const codeVerifier = generateCodeVerifier();
      const codeChallenge = await generateCodeChallenge(codeVerifier);
      
      const scope = encodeURIComponent('users.read tweet.read');
      const state = 'twitter_auth';
      
      // Store PKCE values for later retrieval
      storePKCEValues(codeVerifier, state);
      
      const twitterAuthUrl = `https://twitter.com/i/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${scope}&state=${state}&code_challenge=${codeChallenge}&code_challenge_method=S256`;
      
      window.location.href = twitterAuthUrl;
    } catch (error) {
      console.error('Twitter connection failed:', error);
      setIsConnecting(false);
      throw error;
    }
  };

  // Disconnect from Twitter
  const disconnectTwitter = () => {
    clearAuthData();
  };

  // Refresh user data
  const refreshUserData = async () => {
    if (!userData || !accessToken) {
      console.error('No user data or access token available to refresh');
      return;
    }

    setIsRefreshing(true);
    try {
      // Fetch fresh Twitter data using OAuth access token
      const twitterResponse = await fetch('/api/auth/twitter/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          accessToken: accessToken
        })
      });

      if (!twitterResponse.ok) {
        throw new Error('Failed to refresh Twitter data');
      }

      const twitterData = await twitterResponse.json();
      
      // Fetch fresh Kaito data
      const kaitoResponse = await fetch(`/api/kaito/yaps?username=${userData.username}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      let kaitoData = { membership: false, yapsCount: 0 };
      if (kaitoResponse.ok) {
        kaitoData = await kaitoResponse.json();
      }

      const refreshedUserData: TwitterUserData = {
        ...userData,
        createdAt: twitterData.createdAt,
        verified: twitterData.verified,
        verifiedType: twitterData.verifiedType,
        accountAge: twitterData.accountAge,
        followersCount: twitterData.publicMetrics?.followersCount || 0,
        followingCount: twitterData.publicMetrics?.followingCount || 0,
        tweetCount: twitterData.publicMetrics?.tweetCount || 0,
        listedCount: twitterData.publicMetrics?.listedCount || 0,
        kaitoMembership: kaitoData.membership,
        kaitoYapsCount: kaitoData.yapsCount
      };

      setUserData(refreshedUserData);
      
      // Save refreshed data to localStorage
      saveAuthState(refreshedUserData, hashedAccountId, accessToken);
      
      console.log('User data refreshed successfully');
    } catch (error) {
      console.error('Failed to refresh user data:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Handle OAuth callback
  useEffect(() => {
    const handleOAuthCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const code = urlParams.get('code');
      const state = urlParams.get('state');
      
      if (code && state === 'twitter_auth') {
        setIsConnecting(true);
        await handleTwitterAuth(code);
        setIsConnecting(false);
        
        // Clean up URL
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    };

    handleOAuthCallback();
  }, [handleTwitterAuth]);

  const contextValue: TwitterAuthContextType = {
    isConnected,
    userData,
    isConnecting: isConnecting || isRefreshing,
    connectTwitter,
    disconnectTwitter,
    refreshUserData,
    hashedAccountId
  };

  return (
    <TwitterAuthContext.Provider value={contextValue}>
      {children}
    </TwitterAuthContext.Provider>
  );
}

export function useTwitterAuth() {
  const context = useContext(TwitterAuthContext);
  if (context === undefined) {
    throw new Error('useTwitterAuth must be used within a TwitterAuthProvider');
  }
  return context;
}