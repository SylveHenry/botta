/**
 * Cloudflare Turnstile Verification Utility
 * Handles server-side verification of Turnstile tokens
 */

export interface TurnstileVerificationResult {
  success: boolean;
  error?: string;
  challenge_ts?: string;
  hostname?: string;
  action?: string;
  cdata?: string;
}

/**
 * Verifies a Turnstile token with Cloudflare's API
 * @param token - The Turnstile token from the client
 * @param remoteip - Optional client IP address
 * @returns Promise<TurnstileVerificationResult>
 */
export async function verifyTurnstileToken(
  token: string,
  remoteip?: string
): Promise<TurnstileVerificationResult> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  
  if (!secretKey) {
    return {
      success: false,
      error: 'Turnstile secret key not configured'
    };
  }

  if (!token) {
    return {
      success: false,
      error: 'No Turnstile token provided'
    };
  }

  try {
    const formData = new FormData();
    formData.append('secret', secretKey);
    formData.append('response', token);
    
    if (remoteip) {
      formData.append('remoteip', remoteip);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
      headers: {
        'User-Agent': 'botta-Bot-Protection/1.0'
      }
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Turnstile API error: ${response.status}`
      };
    }

    const result = await response.json();
    
    return {
      success: result.success || false,
      error: result.success ? undefined : (result['error-codes']?.join(', ') || 'Verification failed'),
      challenge_ts: result.challenge_ts,
      hostname: result.hostname,
      action: result.action,
      cdata: result.cdata
    };
  } catch (error) {
    return {
      success: false,
      error: `Turnstile verification error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}

/**
 * Validates Turnstile token format
 * @param token - The token to validate
 * @returns boolean
 */
export function isValidTurnstileToken(token: string): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }
  
  // Turnstile tokens are typically base64-like strings
  // This is a basic format check
  return /^[A-Za-z0-9+/=_-]+$/.test(token) && token.length > 20;
}

/**
 * Rate limiting for Turnstile verification attempts
 */
const verificationAttempts = new Map<string, { count: number; lastAttempt: number }>();

/**
 * Checks if an IP has exceeded verification rate limits
 * @param ip - Client IP address
 * @param maxAttempts - Maximum attempts per window (default: 10)
 * @param windowMs - Time window in milliseconds (default: 5 minutes)
 * @returns boolean
 */
export function isRateLimited(
  ip: string,
  maxAttempts: number = 10,
  windowMs: number = 5 * 60 * 1000
): boolean {
  const now = Date.now();
  const attempts = verificationAttempts.get(ip);
  
  if (!attempts) {
    verificationAttempts.set(ip, { count: 1, lastAttempt: now });
    return false;
  }
  
  // Reset if window has passed
  if (now - attempts.lastAttempt > windowMs) {
    verificationAttempts.set(ip, { count: 1, lastAttempt: now });
    return false;
  }
  
  // Increment attempts
  attempts.count++;
  attempts.lastAttempt = now;
  
  return attempts.count > maxAttempts;
}

/**
 * Cleans up old rate limiting entries (should be called periodically)
 */
export function cleanupRateLimitData(): void {
  const now = Date.now();
  const windowMs = 5 * 60 * 1000; // 5 minutes
  
  for (const [ip, data] of verificationAttempts.entries()) {
    if (now - data.lastAttempt > windowMs) {
      verificationAttempts.delete(ip);
    }
  }
}