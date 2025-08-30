import { NextRequest } from 'next/server';
import { verifyTurnstileToken, isValidTurnstileToken, isRateLimited } from './turnstileVerification';

// Enhanced bot detection utility
export interface BotDetectionResult {
  isBot: boolean;
  reason?: string;
  confidence: number; // 0-1 scale
  requiresCaptcha?: boolean;
}

export interface CaptchaValidationResult {
  isValid: boolean;
  reason?: string;
  skipBotDetection?: boolean;
}

// Comprehensive bot user agents
const BOT_SIGNATURES = [
  'googlebot', 'bingbot', 'slurp', 'duckduckbot', 'baiduspider', 'yandexbot',
  'facebookexternalhit', 'twitterbot', 'rogerbot', 'linkedinbot', 'embedly',
  'quora link preview', 'showyoubot', 'outbrain', 'pinterest', 'slackbot',
  'vkshare', 'w3c_validator', 'redditbot', 'applebot', 'whatsapp', 'flipboard',
  'tumblr', 'bitlybot', 'skypeuripreview', 'nuzzel', 'discordbot', 'telegrambot',
  'headlesschrome', 'puppeteer', 'selenium', 'phantomjs', 'slimerjs',
  'crawler', 'spider', 'scraper', 'bot', 'curl', 'wget', 'python-requests',
  'python-urllib', 'java/', 'go-http-client', 'okhttp', 'apache-httpclient',
  'node-fetch', 'axios', 'postman', 'insomnia', 'httpie', 'rest-client'
];

// Suspicious patterns
const SUSPICIOUS_PATTERNS = [
  /headless/i, /phantom/i, /selenium/i, /webdriver/i, /automated/i,
  /bot\b/i, /crawler/i, /spider/i, /scraper/i, /python/i, /curl/i,
  /wget/i, /java\//i, /go-http/i, /okhttp/i, /apache-http/i,
  /node-fetch/i, /axios/i, /postman/i, /insomnia/i, /test/i,
  /monitor/i, /check/i, /scan/i, /probe/i, /fetch/i
];

// Legitimate browser indicators
const BROWSER_INDICATORS = [
  'mozilla', 'webkit', 'chrome', 'safari', 'firefox', 'edge', 'opera'
];

// Request timing analysis
const requestTimings = new Map<string, number[]>();

function analyzeUserAgent(userAgent: string): BotDetectionResult {
  if (!userAgent || userAgent.trim().length === 0) {
    return { isBot: true, reason: 'Missing user agent', confidence: 0.9 };
  }

  const lowerUA = userAgent.toLowerCase();

  // Check for known bot signatures
  for (const signature of BOT_SIGNATURES) {
    if (lowerUA.includes(signature)) {
      return { 
        isBot: true, 
        reason: `Known bot signature: ${signature}`, 
        confidence: 0.95 
      };
    }
  }

  // Check suspicious patterns
  for (const pattern of SUSPICIOUS_PATTERNS) {
    if (pattern.test(userAgent)) {
      return { 
        isBot: true, 
        reason: `Suspicious pattern: ${pattern.source}`, 
        confidence: 0.8 
      };
    }
  }

  // Check for browser indicators
  const hasBrowserIndicators = BROWSER_INDICATORS.some(indicator => 
    lowerUA.includes(indicator)
  );

  if (!hasBrowserIndicators) {
    return { 
      isBot: true, 
      reason: 'No browser indicators found', 
      confidence: 0.7 
    };
  }

  // Check for overly simple user agents
  if (userAgent.length < 20) {
    return { 
      isBot: true, 
      reason: 'User agent too simple', 
      confidence: 0.6 
    };
  }

  return { isBot: false, confidence: 0.1 };
}

function analyzeRequestHeaders(request: NextRequest): BotDetectionResult {
  const headers = request.headers;
  let suspiciousScore = 0;
  const reasons: string[] = [];

  // Check for missing common headers
  if (!headers.get('accept')) {
    suspiciousScore += 0.3;
    reasons.push('Missing Accept header');
  }

  if (!headers.get('accept-language')) {
    suspiciousScore += 0.2;
    reasons.push('Missing Accept-Language header');
  }

  if (!headers.get('accept-encoding')) {
    suspiciousScore += 0.2;
    reasons.push('Missing Accept-Encoding header');
  }

  // Check for suspicious header values
  const accept = headers.get('accept');
  if (accept && accept === '*/*') {
    suspiciousScore += 0.2;
    reasons.push('Generic Accept header');
  }

  // Check for automation tool headers
  const suspiciousHeaders = [
    'x-requested-with', 'x-automation', 'x-test', 'x-bot',
    'x-crawler', 'x-spider', 'x-scraper'
  ];

  for (const header of suspiciousHeaders) {
    if (headers.get(header)) {
      suspiciousScore += 0.4;
      reasons.push(`Suspicious header: ${header}`);
    }
  }

  // Check connection header
  const connection = headers.get('connection');
  if (connection && connection.toLowerCase() === 'close') {
    suspiciousScore += 0.1;
    reasons.push('Connection: close header');
  }

  if (suspiciousScore >= 0.5) {
    return {
      isBot: true,
      reason: reasons.join(', '),
      confidence: Math.min(suspiciousScore, 0.9)
    };
  }

  return { isBot: false, confidence: 0.1 };
}

function analyzeRequestTiming(ip: string): BotDetectionResult {
  const now = Date.now();
  const timings = requestTimings.get(ip) || [];
  
  // Add current request time
  timings.push(now);
  
  // Keep only last 10 requests
  if (timings.length > 10) {
    timings.shift();
  }
  
  requestTimings.set(ip, timings);
  
  // Analyze timing patterns
  if (timings.length >= 3) {
    const intervals = [];
    for (let i = 1; i < timings.length; i++) {
      intervals.push(timings[i] - timings[i - 1]);
    }
    
    // Check for too regular intervals (bot-like behavior)
    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, interval) => 
      sum + Math.pow(interval - avgInterval, 2), 0) / intervals.length;
    const stdDev = Math.sqrt(variance);
    
    // If requests are too regular (low variance), it's likely a bot
    if (stdDev < avgInterval * 0.1 && avgInterval < 5000) {
      return {
        isBot: true,
        reason: 'Too regular request intervals',
        confidence: 0.7
      };
    }
    
    // Check for too frequent requests
    if (avgInterval < 1000) {
      return {
        isBot: true,
        reason: 'Requests too frequent',
        confidence: 0.8
      };
    }
  }
  
  return { isBot: false, confidence: 0.1 };
}

function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  if (cfConnectingIP) return cfConnectingIP;
  if (realIP) return realIP;
  if (forwarded) return forwarded.split(',')[0].trim();
  
  return 'unknown';
}

export function detectBot(request: NextRequest, skipCaptchaCheck: boolean = false): BotDetectionResult {
  const userAgent = request.headers.get('user-agent') || '';
  const ip = getClientIP(request);
  
  // Analyze different aspects
  const uaResult = analyzeUserAgent(userAgent);
  if (uaResult.isBot && uaResult.confidence >= 0.8) {
    return { ...uaResult, requiresCaptcha: !skipCaptchaCheck };
  }
  
  const headerResult = analyzeRequestHeaders(request);
  if (headerResult.isBot && headerResult.confidence >= 0.7) {
    return { ...headerResult, requiresCaptcha: !skipCaptchaCheck };
  }
  
  const timingResult = analyzeRequestTiming(ip);
  if (timingResult.isBot && timingResult.confidence >= 0.7) {
    return { ...timingResult, requiresCaptcha: !skipCaptchaCheck };
  }
  
  // Combine scores for final decision
  const combinedConfidence = (uaResult.confidence + headerResult.confidence + timingResult.confidence) / 3;
  
  if (combinedConfidence >= 0.5) {
    return {
      isBot: true,
      reason: `Combined analysis: UA(${uaResult.confidence.toFixed(2)}), Headers(${headerResult.confidence.toFixed(2)}), Timing(${timingResult.confidence.toFixed(2)})`,
      confidence: combinedConfidence,
      requiresCaptcha: !skipCaptchaCheck
    };
  }
  
  // If confidence is moderate (0.3-0.5), require CAPTCHA verification
  if (combinedConfidence >= 0.3 && !skipCaptchaCheck) {
    return {
      isBot: false,
      reason: 'Suspicious activity detected, CAPTCHA required',
      confidence: combinedConfidence,
      requiresCaptcha: true
    };
  }
  
  return { isBot: false, confidence: combinedConfidence, requiresCaptcha: false };
}

/**
 * Validates Turnstile CAPTCHA token from request
 * @param request - The incoming request
 * @returns Promise<CaptchaValidationResult>
 */
export async function validateCaptcha(request: NextRequest): Promise<CaptchaValidationResult> {
  const ip = getClientIP(request);
  
  // Check rate limiting first
  if (isRateLimited(ip)) {
    return {
      isValid: false,
      reason: 'Too many CAPTCHA verification attempts. Please try again later.'
    };
  }
  
  let turnstileToken: string | null = null;
  
  // Try to get token from different sources
  if (request.method === 'POST') {
    try {
      const body = await request.clone().json();
      turnstileToken = body.turnstileToken || body['cf-turnstile-response'];
    } catch {
      // If JSON parsing fails, try form data
      try {
        const formData = await request.clone().formData();
        turnstileToken = formData.get('cf-turnstile-response') as string;
      } catch {
        // Ignore parsing errors
      }
    }
  } else {
    // For GET requests, check query parameters
    const url = new URL(request.url);
    turnstileToken = url.searchParams.get('turnstileToken') || url.searchParams.get('cf-turnstile-response');
  }
  
  // Check for token in headers as fallback
  if (!turnstileToken) {
    turnstileToken = request.headers.get('x-turnstile-token') || request.headers.get('x-captcha-token');
  }
  
  if (!turnstileToken) {
    return {
      isValid: false,
      reason: 'CAPTCHA token is required but not provided'
    };
  }
  
  if (!isValidTurnstileToken(turnstileToken)) {
    return {
      isValid: false,
      reason: 'Invalid CAPTCHA token format'
    };
  }
  
  // Verify with Cloudflare
  const verificationResult = await verifyTurnstileToken(turnstileToken, ip);
  
  if (!verificationResult.success) {
    return {
      isValid: false,
      reason: verificationResult.error || 'CAPTCHA verification failed'
    };
  }
  
  return {
    isValid: true,
    skipBotDetection: true // If CAPTCHA is valid, we can skip some bot detection
  };
}

// Additional validation for API requests
export function validateApiRequest(request: NextRequest): { valid: boolean; reason?: string } {
  // Check for required headers for legitimate API requests
  const contentType = request.headers.get('content-type');
  const method = request.method;
  
  if (method === 'POST' && !contentType) {
    return { valid: false, reason: 'Missing Content-Type header for POST request' };
  }
  
  if (method === 'POST' && contentType && !contentType.includes('application/json')) {
    return { valid: false, reason: 'Invalid Content-Type for API request' };
  }
  
  // Check for suspicious request patterns
  const origin = request.headers.get('origin');
  const referer = request.headers.get('referer');
  
  // For same-origin requests, we expect either origin or referer
  if (!origin && !referer) {
    return { valid: false, reason: 'Missing origin and referer headers' };
  }
  
  return { valid: true };
}

/**
 * Enhanced bot detection with CAPTCHA integration
 * @param request - The incoming request
 * @param requireCaptcha - Whether to require CAPTCHA for suspicious requests
 * @returns Promise<BotDetectionResult>
 */
export async function detectBotWithCaptcha(
  request: NextRequest,
  requireCaptcha: boolean = true
): Promise<BotDetectionResult> {
  // First, try to validate CAPTCHA if present
  if (requireCaptcha) {
    try {
      const captchaResult = await validateCaptcha(request);
      if (captchaResult.isValid && captchaResult.skipBotDetection) {
        // CAPTCHA is valid, user is likely human
        return {
          isBot: false,
          reason: 'CAPTCHA verification passed',
          confidence: 0.1,
          requiresCaptcha: false
        };
      }
    } catch {
      // CAPTCHA validation failed, continue with bot detection
    }
  }
  
  // Perform standard bot detection
  return detectBot(request, !requireCaptcha);
}

// Store cleanup interval reference for proper cleanup
let cleanupInterval: NodeJS.Timeout | null = null;

// Function to start cleanup interval
function startCleanupInterval() {
  if (cleanupInterval) return; // Already running
  
  cleanupInterval = setInterval(() => {
    const now = Date.now();
    const cutoff = now - (60 * 60 * 1000); // 1 hour ago
    
    for (const [ip, timings] of requestTimings.entries()) {
      const recentTimings = timings.filter(time => time > cutoff);
      if (recentTimings.length === 0) {
        requestTimings.delete(ip);
      } else {
        requestTimings.set(ip, recentTimings);
      }
    }
  }, 5 * 60 * 1000); // Clean up every 5 minutes
}

// Function to stop cleanup interval
function stopCleanupInterval() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}

// Start cleanup interval when module loads
startCleanupInterval();

// Export cleanup functions for manual control if needed
export { startCleanupInterval, stopCleanupInterval };