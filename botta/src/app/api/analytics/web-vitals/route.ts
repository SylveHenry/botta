import { NextRequest, NextResponse } from 'next/server';

interface WebVitalsData {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
  url: string;
  timestamp: number;
}

export async function POST(request: NextRequest) {
  try {
    const data: WebVitalsData = await request.json();
    
    // Validate the data
    if (!data.name || typeof data.value !== 'number' || !data.id) {
      return NextResponse.json(
        { error: 'Invalid Web Vitals data' },
        { status: 400 }
      );
    }
    
    // Log Web Vitals data (in production, you might want to send this to a proper analytics service)
    console.log('[Web Vitals Analytics]', {
      metric: data.name,
      value: data.value,
      rating: data.rating,
      url: data.url,
      timestamp: new Date(data.timestamp).toISOString()
    });
    
    // Here you could:
    // 1. Store in database for analysis
    // 2. Send to external analytics service (Google Analytics, DataDog, etc.)
    // 3. Send to monitoring service (Sentry, LogRocket, etc.)
    
    // Example: Store in database (uncomment if you have a database setup)
    /*
    await db.webVitals.create({
      data: {
        name: data.name,
        value: data.value,
        rating: data.rating,
        delta: data.delta,
        metricId: data.id,
        url: data.url,
        timestamp: new Date(data.timestamp),
        userAgent: request.headers.get('user-agent') || '',
        ip: request.ip || request.headers.get('x-forwarded-for') || 'unknown'
      }
    });
    */
    
    // Example: Send to external service
    /*
    if (process.env.ANALYTICS_WEBHOOK_URL) {
      await fetch(process.env.ANALYTICS_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.ANALYTICS_API_KEY}`
        },
        body: JSON.stringify({
          ...data,
          userAgent: request.headers.get('user-agent'),
          ip: request.ip || request.headers.get('x-forwarded-for')
        })
      });
    }
    */
    
    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error('[Web Vitals Analytics Error]', error);
    return NextResponse.json(
      { error: 'Failed to process Web Vitals data' },
      { status: 500 }
    );
  }
}

// Handle preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}