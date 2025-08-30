import { NextRequest, NextResponse } from 'next/server';

// Common bot user agents to identify
const BOT_USER_AGENTS = [
  'googlebot',
  'bingbot',
  'slurp',
  'duckduckbot',
  'baiduspider',
  'yandexbot',
  'facebookexternalhit',
  'twitterbot',
  'rogerbot',
  'linkedinbot',
  'embedly',
  'quora link preview',
  'showyoubot',
  'outbrain',
  'pinterest/0.',
  'developers.google.com/+/web/snippet',
  'slackbot',
  'vkshare',
  'w3c_validator',
  'redditbot',
  'applebot',
  'whatsapp',
  'flipboard',
  'tumblr',
  'bitlybot',
  'skypeuripreview',
  'nuzzel',
  'discordbot',
  'google page speed',
  'qwantify',
  'pinterestbot',
  'bitrix link preview',
  'xing-contenttabreceiver',
  'chrome-lighthouse',
  'telegrambot',
  'integration-test',
  'zhihu',
  'prerender',
  'headlesschrome',
  'puppeteer',
  'selenium',
  'phantomjs',
  'slimerjs',
  'crawler',
  'spider',
  'scraper',
  'bot',
  'curl',
  'wget',
  'python-requests',
  'python-urllib',
  'java/',
  'go-http-client',
  'okhttp',
  'apache-httpclient',
  'node-fetch',
  'axios',
  'gptbot',
  'anthropic-ai',
  'claude-web',
  'cohere-ai',
  'ccbot',
  'ia_archiver',
  'semrushbot',
  'ahrefsbot',
  'mj12bot',
  'dotbot'
];

// Suspicious patterns in user agents
const SUSPICIOUS_PATTERNS = [
  /headless/i,
  /phantom/i,
  /selenium/i,
  /webdriver/i,
  /bot\b/i,
  /crawler/i,
  /spider/i,
  /scraper/i,
  /automated/i,
  /python/i,
  /curl/i,
  /wget/i,
  /java\//i,
  /go-http/i,
  /okhttp/i,
  /apache-http/i,
  /node-fetch/i,
  /axios/i,
  /postman/i,
  /insomnia/i,
  /test/i
];

// Rate limiting storage (in production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

// Rate limiting configuration
const RATE_LIMIT = {
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 30, // max requests per window
  apiMaxRequests: 10 // stricter limit for API routes
};

function isBot(userAgent: string): boolean {
  if (!userAgent) return true; // No user agent is suspicious
  
  const lowerUA = userAgent.toLowerCase();
  
  // Check against known bot user agents
  if (BOT_USER_AGENTS.some(bot => lowerUA.includes(bot))) {
    return true;
  }
  
  // Check against suspicious patterns
  if (SUSPICIOUS_PATTERNS.some(pattern => pattern.test(userAgent))) {
    return true;
  }
  
  // Check for missing common browser indicators
  const hasBrowserIndicators = [
    'mozilla',
    'webkit',
    'chrome',
    'safari',
    'firefox',
    'edge'
  ].some(indicator => lowerUA.includes(indicator));
  
  if (!hasBrowserIndicators) {
    return true;
  }
  
  return false;
}

// Check if the bot is a legitimate search engine or social media crawler
function isLegitimateBot(userAgent: string): boolean {
  if (!userAgent) return false;
  
  const lowerUA = userAgent.toLowerCase();
  
  const legitimateBots = [
    'googlebot',
    'bingbot',
    'yandexbot',
    'slurp',
    'duckduckbot',
    'baiduspider',
    'twitterbot',
    'facebookexternalhit',
    'linkedinbot',
    'pinterestbot',
    'redditbot',
    'applebot',
    'whatsapp',
    'telegrambot',
    'discordbot',
    'gptbot',
    'anthropic-ai',
    'claude-web',
    'cohere-ai',
    'ccbot',
    'ia_archiver',
    'semrushbot',
    'ahrefsbot',
    'mj12bot',
    'dotbot'
  ];
  
  return legitimateBots.some(bot => lowerUA.includes(bot));
}

function checkRateLimit(ip: string, isApiRoute: boolean): boolean {
  const now = Date.now();
  const key = ip;
  const limit = isApiRoute ? RATE_LIMIT.apiMaxRequests : RATE_LIMIT.maxRequests;
  
  const current = rateLimitMap.get(key);
  
  if (!current || now > current.resetTime) {
    // Reset or initialize
    rateLimitMap.set(key, {
      count: 1,
      resetTime: now + RATE_LIMIT.windowMs
    });
    return true;
  }
  
  if (current.count >= limit) {
    return false; // Rate limit exceeded
  }
  
  current.count++;
  return true;
}

function getClientIP(request: NextRequest): string {
  // Try to get real IP from various headers
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfConnectingIP = request.headers.get('cf-connecting-ip');
  
  if (cfConnectingIP) return cfConnectingIP;
  if (realIP) return realIP;
  if (forwarded) return forwarded.split(',')[0].trim();
  
  return request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 
         request.headers.get('x-real-ip') || 
         'unknown';
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const userAgent = request.headers.get('user-agent') || '';
  const ip = getClientIP(request);
  const isApiRoute = pathname.startsWith('/api');
  
  // Skip middleware for static files and Next.js internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.startsWith('/robots.txt') ||
    pathname.startsWith('/sitemap') ||
    pathname.includes('.') && !pathname.endsWith('.html')
  ) {
    return NextResponse.next();
  }
  
  // Define protected routes that should block bots
  const protectedRoutes = ['/airdrop', '/referrals'];
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
  const isProtectedApiRoute = pathname.startsWith('/api/airdrop') || pathname.startsWith('/api/referrals') || pathname.startsWith('/api/auth/twitter');
  
  // Define main pages that should be accessible to legitimate bots
  const mainPages = ['/', '/tokenomics', '/roadmap', '/faqs', '/bottawall'];
  const isMainPage = mainPages.some(route => pathname === route);
  
  // Only apply bot protection to protected routes
  if (isProtectedRoute || isProtectedApiRoute) {
    // Check for bot user agents on protected routes only
    if (isBot(userAgent)) {
      // Block bots only on protected routes and Twitter API routes
      if (pathname.startsWith('/api/auth/twitter')) {
        console.log(`[SECURITY] Bot detected on Twitter API route: ${userAgent} from IP: ${ip}`);
        return new NextResponse('Access Denied', { 
          status: 403,
          headers: {
            'Content-Type': 'text/plain',
            'X-Robots-Tag': 'noindex, nofollow, nosnippet, noarchive'
          }
        });
      } else {
        console.log(`[SECURITY] Bot detected on protected route: ${userAgent} from IP: ${ip}`);
        return new NextResponse('Access Denied', { 
          status: 403,
          headers: {
            'Content-Type': 'text/plain',
            'X-Robots-Tag': 'noindex, nofollow, nosnippet, noarchive'
          }
        });
      }
    }
    
    // Rate limiting for protected routes
    if (!checkRateLimit(ip, isApiRoute)) {
      console.log(`[SECURITY] Rate limit exceeded for IP: ${ip}`);
      return new NextResponse('Too Many Requests', { 
        status: 429,
        headers: {
          'Content-Type': 'text/plain',
          'Retry-After': '60',
          'X-RateLimit-Limit': isApiRoute ? RATE_LIMIT.apiMaxRequests.toString() : RATE_LIMIT.maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': Math.ceil((Date.now() + RATE_LIMIT.windowMs) / 1000).toString()
        }
      });
    }
  }
  
  // For non-protected routes, allow ALL traffic including ALL bots
  // No bot detection or rate limiting applied for non-protected routes
  
  // Set response headers based on route protection
  const response = NextResponse.next();
  
  if (isProtectedRoute || isProtectedApiRoute) {
    // Anti-bot headers for protected routes only
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, nosnippet, noarchive');
    response.headers.set('X-Frame-Options', 'DENY');
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    
    // Cache control to prevent caching by bots for protected routes
    if (isApiRoute) {
      response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Expires', '0');
    }
  } else if (isMainPage) {
    // Enhanced SEO-friendly headers for main pages
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.headers.set('X-Robots-Tag', 'index, follow');
  } else {
    // Bot-friendly headers for other non-protected routes
    response.headers.set('X-Content-Type-Options', 'nosniff');
    response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  }
  
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};