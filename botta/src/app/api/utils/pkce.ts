/**
 * Server-side PKCE (Proof Key for Code Exchange) utilities for OAuth 2.0
 * Implements RFC 7636 for secure authorization code flow
 */

import crypto from 'crypto';

/**
 * Generates a cryptographically secure random code verifier
 * @returns A base64url-encoded string (43-128 characters)
 */
export function generateCodeVerifier(): string {
  const buffer = crypto.randomBytes(32);
  return base64UrlEncode(buffer);
}

/**
 * Generates a code challenge from a code verifier using SHA256
 * @param codeVerifier The code verifier string
 * @returns A base64url-encoded SHA256 hash of the code verifier
 */
export function generateCodeChallenge(codeVerifier: string): string {
  const hash = crypto.createHash('sha256').update(codeVerifier).digest();
  return base64UrlEncode(hash);
}

/**
 * Encodes a Buffer to base64url format (RFC 4648)
 * @param buffer The buffer to encode
 * @returns Base64url-encoded string
 */
function base64UrlEncode(buffer: Buffer): string {
  return buffer
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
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

/**
 * Verifies that a code challenge matches a code verifier
 * @param codeVerifier The original code verifier
 * @param codeChallenge The code challenge to verify
 * @param method The challenge method ('S256' or 'plain')
 * @returns True if the challenge matches the verifier
 */
export function verifyCodeChallenge(
  codeVerifier: string,
  codeChallenge: string,
  method: 'S256' | 'plain' = 'S256'
): boolean {
  if (method === 'plain') {
    return codeVerifier === codeChallenge;
  }
  
  if (method === 'S256') {
    const expectedChallenge = generateCodeChallenge(codeVerifier);
    return expectedChallenge === codeChallenge;
  }
  
  return false;
}