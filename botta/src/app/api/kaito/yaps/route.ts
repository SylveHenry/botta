import { NextRequest, NextResponse } from 'next/server';

// In-memory cache for API responses
const cache = new Map<string, { data: unknown; timestamp: number; ttl: number }>();

// Cache configuration
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds
const MAX_CACHE_SIZE = 1000; // Maximum number of cached entries

// Cache cleanup function
function cleanupCache() {
  const now = Date.now();
  const entries = Array.from(cache.entries());
  
  // Remove expired entries
  for (const [key, value] of entries) {
    if (now > value.timestamp + value.ttl) {
      cache.delete(key);
    }
  }
  
  // If cache is still too large, remove oldest entries
  if (cache.size > MAX_CACHE_SIZE) {
    const sortedEntries = entries
      .filter(([key]) => cache.has(key)) // Only include non-deleted entries
      .sort(([, a], [, b]) => a.timestamp - b.timestamp);
    
    const entriesToRemove = sortedEntries.slice(0, cache.size - MAX_CACHE_SIZE);
    for (const [key] of entriesToRemove) {
      cache.delete(key);
    }
  }
}

// Periodic cache cleanup (every 10 minutes)
setInterval(cleanupCache, 10 * 60 * 1000);

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const username = searchParams.get('username');

    if (!username) {
      return NextResponse.json(
        { error: 'Username parameter is required' },
        { status: 400 }
      );
    }

    // Create cache key
    const cacheKey = `kaito_yaps_${username.toLowerCase()}`;
    const now = Date.now();
    
    // Check cache first
    const cachedData = cache.get(cacheKey);
    if (cachedData && now <= cachedData.timestamp + cachedData.ttl) {
      console.log(`[SERVER] Returning cached data for username: ${username}`);
      return NextResponse.json(cachedData.data, {
        headers: {
          'Cache-Control': 'public, max-age=300', // 5 minutes
          'X-Cache': 'HIT'
        }
      });
    }

    console.log(`[SERVER] Fetching Kaito data for username: ${username}`);
    
    // Make the API call from the server side to avoid CORS issues
    const response = await fetch(`https://api.kaito.ai/api/v1/yaps?username=${encodeURIComponent(username)}`);
    
    console.log(`[SERVER] Kaito API Response Status: ${response.status}`);
    console.log(`[SERVER] Kaito API Response Headers:`, Object.fromEntries(response.headers.entries()));

    // Handle different response scenarios:
    // 200: Member with yaps data (includes members with 0 yaps)
    // 203: Non-member (user not found or not a member)
    
    if (response.status === 200) {
      // Member with yaps data (includes members with 0 yaps)
      const data = await response.json();
      console.log(`[SERVER] Kaito API 200 Response Data:`, data);
      
      const responseData = {
        membership: true,
        yapsCount: Math.floor(data.yaps_all || 0),
        status: 200
      };
      
      // Cache the successful response
      cache.set(cacheKey, {
        data: responseData,
        timestamp: now,
        ttl: CACHE_TTL
      });
      
      return NextResponse.json(responseData, {
        headers: {
          'Cache-Control': 'public, max-age=300', // 5 minutes
          'X-Cache': 'MISS'
        }
      });
    } else if (response.status === 203) {
      // Non-member (user not found or not a Kaito member)
      console.log(`[SERVER] Kaito API 203 - Non-member or user not found`);
      let errorData = '';
      try {
        errorData = await response.text();
        console.log(`[SERVER] Error response body:`, errorData);
      } catch {
        console.log(`[SERVER] Could not read error response body`);
      }
      
      const responseData = {
        membership: false,
        yapsCount: 0,
        status: 203,
        error: errorData
      };
      
      // Cache non-member responses with shorter TTL
      cache.set(cacheKey, {
        data: responseData,
        timestamp: now,
        ttl: CACHE_TTL / 2 // 2.5 minutes for non-members
      });
      
      return NextResponse.json(responseData, {
        headers: {
          'Cache-Control': 'public, max-age=150', // 2.5 minutes
          'X-Cache': 'MISS'
        }
      });
    } else {
      // Other status codes - treat as non-member
      console.log(`[SERVER] Kaito API ${response.status} - Treating as non-member`);
      let errorData = '';
      try {
        errorData = await response.text();
        console.log(`[SERVER] Error response body:`, errorData);
      } catch {
        console.log(`[SERVER] Could not read error response body`);
      }
      
      const responseData = {
        membership: false,
        yapsCount: 0,
        status: response.status,
        error: errorData
      };
      
      // Cache error responses with shorter TTL
      cache.set(cacheKey, {
        data: responseData,
        timestamp: now,
        ttl: CACHE_TTL / 5 // 1 minute for errors
      });
      
      return NextResponse.json(responseData, {
        headers: {
          'Cache-Control': 'public, max-age=60', // 1 minute
          'X-Cache': 'MISS'
        }
      });
    }
  } catch (error) {
    console.error('[SERVER] Error fetching Kaito yaps data:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch Kaito data',
        membership: false,
        yapsCount: 0
      },
      { status: 500 }
    );
  }
}