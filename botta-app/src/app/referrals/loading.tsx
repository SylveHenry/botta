export default function Loading() {
  return (
    <div className="font-sans min-h-screen pt-24 p-8 pb-20 relative z-10">
      {/* Reactive Background */}
      <div className="reactive-background">
        <div className="floating-particle particle-1"></div>
        <div className="floating-particle particle-2"></div>
        <div className="floating-particle particle-3"></div>
        <div className="floating-particle particle-4"></div>
        <div className="floating-particle particle-5"></div>
      </div>
      
      <main className="max-w-6xl mx-auto">
        {/* Header Skeleton */}
        <div className="text-center mb-16">
          <div className="animate-pulse">
            <div className="h-16 bg-gray-700 rounded mb-6 w-96 mx-auto"></div>
            <div className="h-6 bg-gray-700 rounded mb-2 w-80 mx-auto"></div>
            <div className="h-5 bg-yellow-600/30 rounded w-72 mx-auto"></div>
          </div>
        </div>

        {/* Content Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          {/* Left Column */}
          <div className="space-y-6">
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8 animate-pulse">
              <div className="h-8 bg-gray-700 rounded mb-4 w-48"></div>
              <div className="space-y-3">
                <div className="h-4 bg-gray-700 rounded w-full"></div>
                <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                <div className="h-4 bg-gray-700 rounded w-5/6"></div>
              </div>
            </div>
            
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8 animate-pulse">
              <div className="h-8 bg-gray-700 rounded mb-4 w-40"></div>
              <div className="space-y-4">
                <div className="h-12 bg-gray-700 rounded"></div>
                <div className="h-10 bg-cyan-600/30 rounded"></div>
              </div>
            </div>
          </div>
          
          {/* Right Column */}
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8 animate-pulse">
            <div className="h-8 bg-gray-700 rounded mb-6 w-56"></div>
            <div className="space-y-4">
              <div className="h-16 bg-gray-700 rounded"></div>
              <div className="h-16 bg-gray-700 rounded"></div>
              <div className="h-16 bg-gray-700 rounded"></div>
            </div>
          </div>
        </div>
        
        {/* Loading indicator */}
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto mb-4"></div>
          <div className="text-cyan-400 font-semibold">Loading Referral System...</div>
          <div className="text-gray-400 text-sm mt-2">Preparing wallet integration</div>
        </div>
      </main>
    </div>
  );
}