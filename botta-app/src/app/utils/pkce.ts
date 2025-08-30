/**
 * PKCE (Proof Key for Code Exchange) utilities for OAuth 2.0
 * Implements RFC 7636 for secure authorization code flow
 */

/**
 * Generates a cryptographically secure random code verifier
 * @returns A base64url-encoded string (43-128 characters)
 */
export function generateCodeVerifier(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return base64UrlEncode(array);
}

/**
 * Generates a code challenge from a code verifier using SHA256
 * @param codeVerifier The code verifier string
 * @returns A base64url-encoded SHA256 hash of the code verifier
 */
export async function generateCodeChallenge(codeVerifier: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(codeVerifier);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return base64UrlEncode(new Uint8Array(digest));
}

/**
 * Encodes a Uint8Array to base64url format (RFC 4648)
 * @param array The array to encode
 * @returns Base64url-encoded string
 */
function base64UrlEncode(array: Uint8Array): string {
  const base64 = btoa(String.fromCharCode(...array));
  return base64
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

/**
 * Stores PKCE values in localStorage for the OAuth flow
 * @param codeVerifier The code verifier to store
 * @param state The OAuth state parameter
 */
export function storePKCEValues(codeVerifier: string, state: string): void {
  // Add timestamp for cleanup
  const data = {
    codeVerifier,
    timestamp: Date.now()
  };
  localStorage.setItem(`pkce_verifier_${state}`, JSON.stringify(data));
}

/**
 * Retrieves and removes PKCE values from localStorage
 * @param state The OAuth state parameter
 * @returns The stored code verifier or null if not found
 */
export function retrieveAndClearPKCEValues(state: string): string | null {
  const key = `pkce_verifier_${state}`;
  const storedData = localStorage.getItem(key);
  
  if (storedData) {
    try {
      const data = JSON.parse(storedData);
      // Check if data is older than 10 minutes (same as token expiry)
      const tenMinutes = 10 * 60 * 1000;
      if (Date.now() - data.timestamp > tenMinutes) {
        localStorage.removeItem(key);
        return null;
      }
      
      localStorage.removeItem(key);
      return data.codeVerifier;
    } catch {
      localStorage.removeItem(key);
      return null;
    }
  }
  
  return null;
}

/**
 * Cleans up expired PKCE values from localStorage
 */
export function cleanupExpiredPKCEValues(): void {
  const tenMinutes = 10 * 60 * 1000;
  const keysToRemove: string[] = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('pkce_verifier_')) {
      const storedData = localStorage.getItem(key);
      if (storedData) {
        try {
          const data = JSON.parse(storedData);
          if (Date.now() - data.timestamp > tenMinutes) {
            keysToRemove.push(key);
          }
        } catch {
          keysToRemove.push(key);
        }
      }
    }
  }
  
  keysToRemove.forEach(key => localStorage.removeItem(key));
}

/**
 * Clears all PKCE values from localStorage
 * This should be called when starting a new OAuth flow
 */
export function clearAllPKCEValues(): void {
  const keysToRemove: string[] = [];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith('pkce_verifier_')) {
      keysToRemove.push(key);
    }
  }
  
  keysToRemove.forEach(key => localStorage.removeItem(key));
}

/**
 * Validates a code verifier format
 * @param codeVerifier The code verifier to validate
 * @returns True if valid, false otherwise
 */
export function validateCodeVerifier(codeVerifier: string): boolean {
  // RFC 7636: code verifier must be 43-128 characters, using [A-Z] / [a-z] / [0-9] / "-" / "." / "_" / "~"
  const regex = /^[A-Za-z0-9\-._~]{43,128}$/;
  return regex.test(codeVerifier);
}