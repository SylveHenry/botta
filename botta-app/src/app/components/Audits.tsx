"use client";
import { useEffect } from "react";
import Image from "next/image";

export default function Audits() {
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const background = document.querySelector('.reactive-background') as HTMLElement;
      if (background) {
        const x = (e.clientX / window.innerWidth) * 100;
        const y = (e.clientY / window.innerHeight) * 100;
        background.style.setProperty('--mouse-x', `${x}%`);
        background.style.setProperty('--mouse-y', `${y}%`);
        background.classList.add('active');
      }
    };

    const handleMouseLeave = () => {
      const background = document.querySelector('.reactive-background') as HTMLElement;
      if (background) {
        background.classList.remove('active');
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  return (
    <section className="font-sans py-20 px-6 sm:px-20 relative z-10">
      <div className="max-w-4xl mx-auto text-center">
        {/* Title */}
        <h2 className="text-4xl sm:text-5xl font-bold text-bright-cyan tracking-wider title-font mb-8">
          Security Audits
        </h2>
        
        {/* Subtitle */}
        <p className="text-lg sm:text-xl text-gray-300 leading-relaxed mb-12 max-w-2xl mx-auto">
          Our smart contracts have been thoroughly audited by industry experts to ensure the highest security standards for our community.
        </p>
        
        {/* Audit Cards Container */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:bg-gray-800/60 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Token Contract Audit */}
            <a
              href="https://solidityscan.com/qs-report/76515582df01e7d9f70cd7645bc16bc7/58da9202f739ba68/2d90e33f7c7ef8c1"
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-gray-800/40 backdrop-blur-sm border border-gray-600/50 rounded-lg p-4 hover:bg-gray-700/60 hover:border-bright-cyan/50 hover:shadow-lg hover:shadow-bright-cyan/20 transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-4 p-4 rounded-full bg-gradient-to-br from-bright-cyan/10 to-blue-500/10 border border-bright-cyan/20 group-hover:border-bright-cyan/40 transition-all duration-300 group-hover:shadow-lg group-hover:shadow-bright-cyan/25">
                   <Image
                     src="/icons/shield-icon.png"
                     alt="Security Shield"
                     width={48}
                     height={48}
                     className="w-12 h-12 object-contain opacity-80 group-hover:opacity-100 transition-all duration-300"
                   />
                  {/* Glow effect */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-bright-cyan/5 to-blue-500/5 group-hover:from-bright-cyan/10 group-hover:to-blue-500/10 transition-all duration-300"></div>
                </div>
                
                <h3 className="text-lg font-bold text-white group-hover:text-bright-cyan transition-colors duration-300 mb-2">
                   Token Contract Audit
                 </h3>
                 
                 <div className="space-y-1 mb-3">
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span>Verified & Secure</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Audited by SolidityScan
                  </div>
                </div>
                
                <div className="inline-flex items-center gap-2 text-bright-cyan text-sm font-medium group-hover:text-white transition-colors duration-300">
                  <span>View Full Report</span>
                  <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </div>
              </div>
            </a>

            {/* Airdrop Contract Audit */}
            <a
              href="https://solidityscan.com/qs-report/e8e6c1c22ce61313ebfaed7797117dc8/9928450e4ea30fbf/f15aae9b3d22008a"
              target="_blank"
              rel="noopener noreferrer"
              className="group bg-gray-800/40 backdrop-blur-sm border border-gray-600/50 rounded-lg p-4 hover:bg-gray-700/60 hover:border-bright-cyan/50 hover:shadow-lg hover:shadow-bright-cyan/20 transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="flex flex-col items-center text-center">
                <div className="relative mb-4 p-4 rounded-full bg-gradient-to-br from-bright-cyan/10 to-blue-500/10 border border-bright-cyan/20 group-hover:border-bright-cyan/40 transition-all duration-300 group-hover:shadow-lg group-hover:shadow-bright-cyan/25">
                   <Image
                     src="/icons/shield-icon.png"
                     alt="Security Shield"
                     width={48}
                     height={48}
                     className="w-12 h-12 object-contain opacity-80 group-hover:opacity-100 transition-all duration-300"
                   />
                  {/* Glow effect */}
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-bright-cyan/5 to-blue-500/5 group-hover:from-bright-cyan/10 group-hover:to-blue-500/10 transition-all duration-300"></div>
                </div>
                
                <h3 className="text-lg font-bold text-white group-hover:text-bright-cyan transition-colors duration-300 mb-2">
                   Airdrop Contract Audit
                 </h3>
                 
                 <div className="space-y-1 mb-3">
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
                    <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                    <span>Verified & Secure</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Audited by SolidityScan
                  </div>
                </div>
                
                <div className="inline-flex items-center gap-2 text-bright-cyan text-sm font-medium group-hover:text-white transition-colors duration-300">
                  <span>View Full Report</span>
                  <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </div>
              </div>
            </a>
          </div>
          
          {/* Trust indicators */}
           <div className="mt-6 pt-4 border-t border-gray-700/50">
             <div className="flex flex-wrap justify-center items-center gap-4 text-sm text-gray-400">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                <span>No Critical Issues Found</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                <span>Industry Standard Security</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                <span>Community Verified</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}