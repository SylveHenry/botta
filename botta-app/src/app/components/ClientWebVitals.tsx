"use client";

import dynamic from "next/dynamic";

// Dynamic import for WebVitals to avoid SSR issues
const WebVitals = dynamic(() => import("./WebVitals"), {
  ssr: false
});

export default function ClientWebVitals() {
  return <WebVitals />;
}