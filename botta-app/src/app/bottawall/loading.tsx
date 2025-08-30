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
      
      <main className="max-w-full mx-auto">
        {/* Header Skeleton */}
        <div className="text-center mb-8">
          <div className="animate-pulse">
            <div className="h-16 bg-gray-700 rounded mb-6 w-80 mx-auto"></div>
            <div className="h-6 bg-gray-700 rounded mb-2 w-96 mx-auto"></div>
            <div className="h-6 bg-gray-700 rounded mb-4 w-80 mx-auto"></div>
          </div>
        </div>

        {/* Botta Wall Container Skeleton */}
        <div className="flex justify-center">
          <div className="relative bg-gray-900/30 backdrop-blur-sm border border-gray-700 rounded-lg overflow-hidden animate-pulse" 
               style={{ width: '800px', height: '600px', maxWidth: '100%' }}>
            <div className="absolute inset-0 bg-gradient-to-br from-gray-800/20 to-gray-900/40"></div>
            <div className="absolute inset-4 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400 mx-auto mb-4"></div>
                <div className="text-cyan-400 font-semibold">Loading Community Wall...</div>
                <div className="text-gray-400 text-sm mt-2">Preparing member profiles</div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}