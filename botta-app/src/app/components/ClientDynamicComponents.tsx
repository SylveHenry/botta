"use client";

import dynamic from "next/dynamic";

// Dynamic imports for heavy components to reduce initial bundle size
const Countdown = dynamic(() => import("./Countdown"), {
  loading: () => (
    <div className="countdown-container">
      <div className="countdown-content">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-700 rounded mb-4 w-64 mx-auto"></div>
          <div className="h-16 bg-gray-700 rounded mb-4 w-80 mx-auto"></div>
          <div className="flex justify-center gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-20 w-16 bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  ),
  ssr: false
});

const BottaWallMini = dynamic(() => import("./BottaWallMini"), {
  loading: () => (
    <section className="py-20 px-8 relative">
      <div className="max-w-6xl mx-auto text-center">
        <div className="animate-pulse">
          <div className="h-12 bg-gray-700 rounded mb-8 w-64 mx-auto"></div>
          <div className="h-96 bg-gray-700 rounded-lg"></div>
        </div>
      </div>
    </section>
  ),
  ssr: false
});

export { Countdown, BottaWallMini };