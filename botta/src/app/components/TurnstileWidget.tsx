'use client';

import React, { useCallback, useRef, useState } from 'react';
import { Turnstile, TurnstileInstance } from '@marsidev/react-turnstile';

export interface TurnstileWidgetProps {
  onVerify?: (token: string) => void;
  onError?: (error: string) => void;
  onExpire?: () => void;
  onLoad?: () => void;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact';
  className?: string;
  disabled?: boolean;
  tabIndex?: number;
}

export interface TurnstileWidgetRef {
  reset: () => void;
  execute: () => void;
  getResponse: () => string | undefined;
}

const TurnstileWidget = React.forwardRef<TurnstileWidgetRef, TurnstileWidgetProps>((
  {
    onVerify,
    onError,
    onExpire,
    onLoad,
    theme = 'auto',
    size = 'normal',
    className = '',
    disabled = false,
    tabIndex,
  },
  ref
) => {
  const turnstileRef = useRef<TurnstileInstance>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentToken, setCurrentToken] = useState<string | undefined>();

  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

  const handleVerify = useCallback((token: string) => {
    setCurrentToken(token);
    onVerify?.(token);
  }, [onVerify]);

  const handleError = useCallback((error: string) => {
    setCurrentToken(undefined);
    onError?.(error);
  }, [onError]);

  const handleExpire = useCallback(() => {
    setCurrentToken(undefined);
    onExpire?.();
  }, [onExpire]);

  const handleLoad = useCallback(() => {
    setIsLoaded(true);
    onLoad?.();
  }, [onLoad]);

  // Expose methods through ref
  React.useImperativeHandle(ref, () => ({
    reset: () => {
      turnstileRef.current?.reset();
      setCurrentToken(undefined);
    },
    execute: () => {
      turnstileRef.current?.execute();
    },
    getResponse: () => currentToken,
  }), [currentToken]);

  if (!siteKey) {
    console.error('Turnstile site key is not configured. Please set NEXT_PUBLIC_TURNSTILE_SITE_KEY environment variable.');
    return (
      <div className={`turnstile-error ${className}`}>
        <p className="text-red-500 text-sm">
          CAPTCHA configuration error. Please contact support.
        </p>
      </div>
    );
  }

  return (
    <div className={`turnstile-container ${className}`}>
      <Turnstile
        ref={turnstileRef}
        siteKey={siteKey}
        onSuccess={handleVerify}
        onError={handleError}
        onExpire={handleExpire}
        onLoad={handleLoad}
        options={{
          theme,
          size,
          tabIndex: tabIndex,
        }}
        injectScript={true}
        scriptOptions={{
          defer: true,
          async: true,
        }}
      />
      
      {/* Loading indicator */}
      {!isLoaded && (
        <div className="turnstile-loading flex items-center justify-center p-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          <span className="ml-2 text-sm text-gray-600">Loading...</span>
        </div>
      )}
      
      {/* Error state for disabled widget */}
      {disabled && isLoaded && (
        <div className="turnstile-disabled absolute inset-0 bg-gray-100 bg-opacity-75 flex items-center justify-center">
          <span className="text-sm text-gray-500">CAPTCHA disabled</span>
        </div>
      )}
    </div>
  );
});

TurnstileWidget.displayName = 'TurnstileWidget';

export default TurnstileWidget;

// Hook for easier usage
export function useTurnstile() {
  const [token, setToken] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const widgetRef = useRef<TurnstileWidgetRef>(null);

  const handleVerify = useCallback((token: string) => {
    setToken(token);
    setIsVerified(true);
    setError(null);
    setIsLoading(false);
  }, []);

  const handleError = useCallback((error: string) => {
    setToken(null);
    setIsVerified(false);
    setError(error);
    setIsLoading(false);
  }, []);

  const handleExpire = useCallback(() => {
    setToken(null);
    setIsVerified(false);
    setError('CAPTCHA expired. Please verify again.');
    setIsLoading(false);
  }, []);

  const handleLoad = useCallback(() => {
    setIsLoading(false);
  }, []);

  const reset = useCallback(() => {
    widgetRef.current?.reset();
    setToken(null);
    setIsVerified(false);
    setError(null);
    setIsLoading(true);
  }, []);

  const execute = useCallback(() => {
    widgetRef.current?.execute();
    setIsLoading(true);
  }, []);

  return {
    token,
    isVerified,
    error,
    isLoading,
    widgetRef,
    handlers: {
      onVerify: handleVerify,
      onError: handleError,
      onExpire: handleExpire,
      onLoad: handleLoad,
    },
    actions: {
      reset,
      execute,
    },
  };
}