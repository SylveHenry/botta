"use client";
import { useEffect } from "react";
import Image from "next/image";
import SEOStructuredData from "../components/SEOStructuredData";

export default function Roadmap() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
  const pageUrl = `${baseUrl}/roadmap`;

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
    <>
      <SEOStructuredData 
        page="roadmap" 
        title="Roadmap - Botta" 
        description="Development Milestones & Future Vision." 
        url={pageUrl} 
      />
      {/* Reactive Background */}
      <div className="reactive-background">
        <div className="floating-particle particle-1"></div>
        <div className="floating-particle particle-2"></div>
        <div className="floating-particle particle-3"></div>
        <div className="floating-particle particle-4"></div>
        <div className="floating-particle particle-5"></div>
      </div>
      
      <div className="font-sans min-h-screen pt-24 p-8 pb-20 relative z-10">
        <main className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <h1 className="text-6xl font-bold text-bright-cyan tracking-wider title-font mb-6 bouncing-title">
              <span className="bounce-char">R</span><Image 
                  src="/images/logo.png" 
                  alt="O" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                /><span className="bounce-char">A</span><span className="bounce-char">D</span><span className="bounce-char">M</span><span className="bounce-char">A</span><span className="bounce-char">P</span>
            </h1>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-4">
              Project Roadmap.
            </p>
            <p className="text-lg text-yellow-400 max-w-3xl mx-auto token-address">
              Token Address: 0x5E75E70ca0C232Af30aD9A7Cc679998588191b06
            </p>
          </div>

          {/* Timeline */}
          <div className="relative">
            {/* Vertical Line */}
            <div className="absolute left-1/2 transform -translate-x-1/2 w-1 bg-gradient-to-b from-blue-500 via-purple-500 to-green-500 h-full"></div>
            
            {/* Wave 1 - COMMUNITY CLAIM */}
            <div className="relative mb-16">
              <div className="flex items-center justify-center">
                <div className="w-8 h-8 bg-blue-500 rounded-full border-4 border-gray-900 relative z-10 hover:scale-125 hover:shadow-lg hover:shadow-blue-500/50 transition-all duration-300 cursor-pointer"></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="lg:text-right lg:pr-8">
                  <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:bg-gray-800/60 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/20 hover:scale-105 transition-all duration-300 cursor-pointer group">
                    <div className="text-blue-400 font-semibold text-sm mb-2 group-hover:text-blue-300 transition-colors duration-300">Wave I - COMMUNITY CLAIM</div>
                    <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-blue-100 transition-colors duration-300">Botta Genesis</h3>
                    <ul className="space-y-2 text-gray-300">
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        X Community token distribution
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        Kaito Yaps token distribution
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                        Referral Network token distribution
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="lg:pl-8">
                </div>
              </div>
            </div>

            {/* Wave 2 - LAUNCH */}
            <div className="relative mb-16">
              <div className="flex items-center justify-center">
                <div className="w-8 h-8 bg-purple-500 rounded-full border-4 border-gray-900 relative z-10 hover:scale-125 hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 cursor-pointer"></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="lg:order-2 lg:pl-8">
                  <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:bg-gray-800/60 hover:border-purple-500/50 hover:shadow-lg hover:shadow-purple-500/20 hover:scale-105 transition-all duration-300 cursor-pointer group">
                    <div className="text-purple-400 font-semibold text-sm mb-2 group-hover:text-purple-300 transition-colors duration-300">Wave II - LAUNCH</div>
                    <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-purple-100 transition-colors duration-300">Botta Exodus - [25:09:25]</h3>
                    <ul className="space-y-2 text-gray-300">
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        Tokens unlocked and locking mechanism permanently disabled
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        Staged Liquidity injection and trade open
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        Real-world utility initiatives
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        Ambassador Program launch
                      </li>
                      <li className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        Creators Program launch
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="lg:order-1 lg:text-right lg:pr-8">
                </div>
              </div>
            </div>

            {/* Wave 3 - EVOLUTION */}
            <div className="relative mb-16">
              <div className="flex items-center justify-center">
                <div className="w-8 h-8 bg-green-500 rounded-full border-4 border-gray-900 relative z-10 hover:scale-125 hover:shadow-lg hover:shadow-green-500/50 transition-all duration-300 cursor-pointer"></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="lg:text-right lg:pr-8">
                  <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:bg-gray-800/60 hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/20 hover:scale-105 transition-all duration-300 cursor-pointer group">
                    <div className="text-green-400 font-semibold text-sm mb-2 group-hover:text-green-300 transition-colors duration-300">Wave III - EVOLUTION</div>
                    <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-green-100 transition-colors duration-300">DAO Innitiatives</h3>
                    <ul className="space-y-2 text-gray-300">
                      <li className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-gray-500 rounded-full mt-1.5"></div>
                        <span>Market dormination initiatives</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-gray-500 rounded-full mt-1.5"></div>
                        <span>. . .</span>
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="lg:pl-8">
                </div>
              </div>
            </div>

            {/* Wave 4 - DOMINATION */}
            {/* <div className="relative mb-16">
              <div className="flex items-center justify-center">
                <div className="w-8 h-8 bg-yellow-500 rounded-full border-4 border-gray-900 relative z-10 hover:scale-125 hover:shadow-lg hover:shadow-yellow-500/50 transition-all duration-300 cursor-pointer"></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <div className="lg:order-2 lg:pl-8">
                  <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:bg-gray-800/60 hover:border-yellow-500/50 hover:shadow-lg hover:shadow-yellow-500/20 hover:scale-105 transition-all duration-300 cursor-pointer group">
                    <div className="text-yellow-400 font-semibold text-sm mb-2 group-hover:text-yellow-300 transition-colors duration-300">Phase IV - DOMINATION</div>
                    <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-yellow-100 transition-colors duration-300">CHRONICLES</h3>
                    <ul className="space-y-2 text-gray-300">
                      <li className="flex items-start gap-2">
                        <div className="w-2 h-2 bg-gray-500 rounded-full mt-1.5"></div>
                        <span>. . .</span>
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="lg:order-1 lg:text-right lg:pr-8">
                </div>
              </div>
            </div> */}


          </div>

          {/* Call to Action */}
          <div className="text-center mt-16">
            <div className="relative group bg-gradient-to-br from-slate-800 via-gray-800 to-slate-900 rounded-2xl p-8 shadow-2xl hover:shadow-3xl transition-all duration-500 transform hover:scale-[1.02] border border-slate-600/30 hover:border-slate-500/50 overflow-hidden">
              {/* Animated background overlay */}
              <div className="absolute inset-0 bg-gradient-to-br from-slate-700/20 via-gray-700/20 to-slate-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              
              {/* Floating particles */}
              <div className="absolute top-4 left-4 w-2 h-2 bg-blue-400 rounded-full animate-pulse opacity-60"></div>
              <div className="absolute top-8 right-8 w-1 h-1 bg-purple-400 rounded-full animate-ping opacity-40"></div>
              <div className="absolute bottom-6 left-8 w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce opacity-50"></div>
              <div className="absolute bottom-4 right-4 w-2 h-2 bg-blue-300 rounded-full animate-pulse opacity-30"></div>
              
              {/* Content */}
              <div className="relative z-10">
                <h2 className="text-4xl font-bold text-white mb-4 group-hover:text-blue-100 transition-colors duration-300">
                  <span className="bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent group-hover:from-blue-100 group-hover:via-white group-hover:to-indigo-100 transition-all duration-500">
                    Join The Community
                  </span>
                </h2>
                <p className="text-gray-200 mb-8 max-w-2xl mx-auto text-lg leading-relaxed group-hover:text-gray-100 transition-colors duration-300">
                  Be part of the revolution in crypto social engagement. Connect with like-minded individuals and shape the future together.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  {/* Discord Button */}
                  <a 
                    href="https://discord.com/invite/ajm7xKUPNe" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="group/btn relative overflow-hidden bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/25 flex items-center gap-3 min-w-[160px] justify-center"
                  >
                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-indigo-400 to-purple-400 rounded-lg blur opacity-30 group-hover/btn:opacity-50 transition-opacity duration-300"></span>
                    <span className="relative flex items-center gap-2">
                      <svg className="w-5 h-5 group-hover/btn:rotate-12 transition-transform duration-300" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                      </svg>
                      Discord
                    </span>
                  </a>
                  
                  {/* Telegram Button */}
                  <a 
                    href="https://t.me/Botta_Announcements" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="group/btn relative overflow-hidden bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/25 flex items-center gap-3 min-w-[160px] justify-center"
                  >
                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-blue-400 to-cyan-400 rounded-lg blur opacity-30 group-hover/btn:opacity-50 transition-opacity duration-300"></span>
                    <span className="relative flex items-center gap-2">
                      <svg className="w-5 h-5 group-hover/btn:rotate-12 transition-transform duration-300" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                      </svg>
                      Telegram
                    </span>
                  </a>
                  
                  {/* X (Twitter) Button */}
                  <a 
                    href="https://x.com/bottacoin" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="group/btn relative overflow-hidden bg-gradient-to-r from-gray-700 to-gray-900 hover:from-gray-600 hover:to-gray-800 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-gray-500/25 flex items-center gap-3 min-w-[160px] justify-center"
                  >
                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-gray-600 to-gray-800 rounded-lg blur opacity-30 group-hover/btn:opacity-50 transition-opacity duration-300"></span>
                    <span className="relative flex items-center gap-2">
                      <svg className="w-5 h-5 group-hover/btn:rotate-12 transition-transform duration-300" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                      </svg>
                      X (Twitter)
                    </span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}