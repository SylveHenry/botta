import { NextRequest, NextResponse } from 'next/server';

interface PerformanceData {
  type: 'long-task' | 'layout-shift' | 'memory-warning' | 'custom';
  duration?: number;
  startTime?: number;
  value?: number;
  url: string;
  timestamp: number;
  details?: Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  try {
    const data: PerformanceData = await request.json();
    
    // Validate the data
    if (!data.type || !data.url || !data.timestamp) {
      return NextResponse.json(
        { error: 'Invalid performance data' },
        { status: 400 }
      );
    }
    
    // Log performance data
    console.log('[Performance Analytics]', {
      type: data.type,
      duration: data.duration,
      value: data.value,
      url: data.url,
      timestamp: new Date(data.timestamp).toISOString(),
      userAgent: request.headers.get('user-agent')?.substring(0, 100) || 'unknown'
    });
    
    // Handle different types of performance issues
    switch (data.type) {
      case 'long-task':
        if (data.duration && data.duration > 100) {
          console.warn(`[Performance Warning] Very long task detected: ${data.duration}ms on ${data.url}`);
        }
        break;
        
      case 'layout-shift':
        if (data.value && data.value > 0.25) {
          console.warn(`[Performance Warning] Significant layout shift: ${data.value} on ${data.url}`);
        }
        break;
        
      case 'memory-warning':
        console.warn(`[Performance Warning] High memory usage detected on ${data.url}`);
        break;
    }
    
    // Here you could:
    // 1. Store in database for analysis
    // 2. Send alerts for critical performance issues
    // 3. Send to monitoring service
    
    // Example: Store in database (uncomment if you have a database setup)
    /*
    await db.performanceMetrics.create({
      data: {
        type: data.type,
        duration: data.duration,
        startTime: data.startTime,
        value: data.value,
        url: data.url,
        timestamp: new Date(data.timestamp),
        userAgent: request.headers.get('user-agent') || '',
        ip: request.ip || request.headers.get('x-forwarded-for') || 'unknown',
        details: data.details ? JSON.stringify(data.details) : null
      }
    });
    */
    
    // Example: Send critical issues to monitoring service
    /*
    if ((data.type === 'long-task' && data.duration && data.duration > 200) ||
        (data.type === 'layout-shift' && data.value && data.value > 0.3)) {
      
      if (process.env.MONITORING_WEBHOOK_URL) {
        await fetch(process.env.MONITORING_WEBHOOK_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${process.env.MONITORING_API_KEY}`
          },
          body: JSON.stringify({
            alert: 'Performance Issue Detected',
            severity: 'warning',
            data: data,
            userAgent: request.headers.get('user-agent'),
            ip: request.ip || request.headers.get('x-forwarded-for')
          })
        });
      }
    }
    */
    
    return NextResponse.json({ success: true });
    
  } catch (error) {
    console.error('[Performance Analytics Error]', error);
    return NextResponse.json(
      { error: 'Failed to process performance data' },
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