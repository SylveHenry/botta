'use client';

import { useEffect } from 'react';
import { onCLS, onFCP, onINP, onLCP, onTTFB } from 'web-vitals';

interface WebVitalsMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
}

// Performance thresholds based on Core Web Vitals
const THRESHOLDS = {
  LCP: { good: 2500, poor: 4000 },
  INP: { good: 200, poor: 500 },
  CLS: { good: 0.1, poor: 0.25 },
  FCP: { good: 1800, poor: 3000 },
  TTFB: { good: 800, poor: 1800 }
};

function getRating(name: string, value: number): 'good' | 'needs-improvement' | 'poor' {
  const threshold = THRESHOLDS[name as keyof typeof THRESHOLDS];
  if (!threshold) return 'good';
  
  if (value <= threshold.good) return 'good';
  if (value <= threshold.poor) return 'needs-improvement';
  return 'poor';
}

function sendToAnalytics(metric: WebVitalsMetric) {
  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Web Vitals] ${metric.name}:`, {
      value: metric.value,
      rating: metric.rating,
      delta: metric.delta,
      id: metric.id
    });
  }
  
  // Send to analytics service (replace with your analytics provider)
  // Example: Google Analytics 4
  if (typeof window !== 'undefined' && (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag) {
    (window as unknown as { gtag: (...args: unknown[]) => void }).gtag('event', metric.name, {
      event_category: 'Web Vitals',
      event_label: metric.id,
      value: Math.round(metric.name === 'CLS' ? metric.value * 1000 : metric.value),
      custom_map: {
        metric_rating: metric.rating,
        metric_delta: metric.delta
      }
    });
  }
  
  // Example: Send to custom analytics endpoint
  if (process.env.NODE_ENV === 'production') {
    fetch('/api/analytics/web-vitals', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: metric.name,
        value: metric.value,
        rating: metric.rating,
        delta: metric.delta,
        id: metric.id,
        url: window.location.href,
        timestamp: Date.now()
      })
    }).catch(err => {
      console.warn('Failed to send Web Vitals data:', err);
    });
  }
}

function handleMetric(metric: WebVitalsMetric) {
  const webVitalsMetric: WebVitalsMetric = {
    name: metric.name,
    value: metric.value,
    rating: getRating(metric.name, metric.value),
    delta: metric.delta,
    id: metric.id
  };
  
  sendToAnalytics(webVitalsMetric);
}

export default function WebVitals() {
  useEffect(() => {
    // Track Core Web Vitals
    onLCP(handleMetric);
    onINP(handleMetric);
    onCLS(handleMetric);
    onFCP(handleMetric);
    onTTFB(handleMetric);
    
    // Additional performance monitoring
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      // Monitor long tasks (> 50ms)
      try {
        const longTaskObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            if (entry.duration > 50) {
              console.warn(`[Performance] Long task detected: ${entry.duration}ms`);
              
              if (process.env.NODE_ENV === 'production') {
                fetch('/api/analytics/performance', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    type: 'long-task',
                    duration: entry.duration,
                    startTime: entry.startTime,
                    url: window.location.href,
                    timestamp: Date.now()
                  })
                }).catch(() => {});
              }
            }
          });
        });
        
        longTaskObserver.observe({ entryTypes: ['longtask'] });
      } catch {
        // Long task observer not supported
      }
      
      // Monitor layout shifts
      try {
        const layoutShiftObserver = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry: PerformanceEntry & { value?: number }) => {
            if (entry.value && entry.value > 0.1) {
              console.warn(`[Performance] Significant layout shift: ${entry.value}`);
            }
          });
        });
        
        layoutShiftObserver.observe({ entryTypes: ['layout-shift'] });
      } catch {
        // Layout shift observer not supported
      }
    }
    
    // Monitor memory usage (if available)
    if (typeof window !== 'undefined' && 'memory' in performance) {
      const checkMemory = () => {
        const memory = (performance as unknown as { memory: {
          usedJSHeapSize: number;
          totalJSHeapSize: number;
          jsHeapSizeLimit: number;
        } }).memory;
        const memoryUsage = {
          used: memory.usedJSHeapSize,
          total: memory.totalJSHeapSize,
          limit: memory.jsHeapSizeLimit,
          percentage: (memory.usedJSHeapSize / memory.jsHeapSizeLimit) * 100
        };
        
        if (memoryUsage.percentage > 80) {
          console.warn('[Performance] High memory usage:', memoryUsage);
        }
        
        if (process.env.NODE_ENV === 'development') {
          console.log('[Memory Usage]', memoryUsage);
        }
      };
      
      // Check memory usage every 30 seconds
      const memoryInterval = setInterval(checkMemory, 30000);
      
      return () => {
        clearInterval(memoryInterval);
      };
    }
  }, []);
  
  // This component doesn't render anything
  return null;
}

// Component only exports the default WebVitals component