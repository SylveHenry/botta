"use client";
import { useEffect } from "react";
import Image from "next/image";
import SEOStructuredData from "../components/SEOStructuredData";

export default function Tokenomics() {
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

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
  const pageUrl = `${baseUrl}/tokenomics`;

  return (
    <>
      <SEOStructuredData 
        page="tokenomics" 
        title="Tokenomics - Botta" 
        description="Botta tokenomics, distribution model, and economic framework." 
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
              <span className="bounce-char">T</span><Image 
                  src="/images/logo.png" 
                  alt="O" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                /><span className="bounce-char">K</span><span className="bounce-char">E</span><span className="bounce-char">N</span><Image 
                  src="/images/logo.png" 
                  alt="O" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                /><span className="bounce-char">M</span><span className="bounce-char">I</span><span className="bounce-char">C</span><span className="bounce-char">S</span>
            </h1>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto mb-4">
              The economic model behind BOTTA&apos;s token distribution and its value for its community.
            </p>
            <p className="text-lg text-yellow-400 max-w-3xl mx-auto token-address token-address-mobile-spacing">
              Token Address: 0x5E75E70ca0C232Af30aD9A7Cc679998588191b06
            </p>
          </div>

          {/* Token Overview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8">
              <h2 className="text-3xl font-semibold text-blue-400 mb-6">Token Overview</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center py-3 border-b border-gray-700">
                  <span className="text-gray-300">Token Name:</span>
                  <span className="text-white font-semibold">BOTTA</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-gray-700">
                  <span className="text-gray-300">Symbol:</span>
                  <span className="text-white font-semibold">BOTTA</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-gray-700">
                  <span className="text-gray-300">Total Supply:</span>
                  <span className="text-white font-semibold">100,000,000,000</span>
                </div>
                <div className="flex justify-between items-center py-3 border-b border-gray-700">
                  <span className="text-gray-300">Blockchain:</span>
                  <span className="text-white font-semibold">Base (ERC-20)</span>
                </div>
                <div className="flex justify-between items-center py-3">
                  <span className="text-gray-300">Launch Price:</span>
                  <span className="text-white font-semibold">Undisclosed</span>
                </div>
              </div>
            </div>

            {/* Token Distribution Chart */}
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8">
              <h2 className="text-3xl font-semibold text-green-400 mb-6">Token Distribution</h2>
              <div className="space-y-4">

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-blue-500 rounded-full"></div>
                    <span className="text-gray-300">X Community Rewards</span>
                  </div>
                  <span className="text-white font-semibold">30%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-purple-500 rounded-full"></div>
                    <span className="text-gray-300">Kaito Yaps Rewards</span>
                  </div>
                  <span className="text-white font-semibold">10%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-yellow-500 rounded-full"></div>
                    <span className="text-gray-300">Referral Network</span>
                  </div>
                  <span className="text-white font-semibold">10%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-cyan-500 rounded-full"></div>
                    <span className="text-gray-300">Creators Program</span>
                  </div>
                  <span className="text-white font-semibold">5%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-orange-500 rounded-full"></div>
                    <span className="text-gray-300">Ambassador Program</span>
                  </div>
                  <span className="text-white font-semibold">5%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-red-500 rounded-full"></div>
                    <span className="text-gray-300">Holders Rewards</span>
                  </div>
                  <span className="text-white font-semibold">10%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                    <span className="text-gray-300">Liquidity Pool</span>
                  </div>
                  <span className="text-white font-semibold">25%</span>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-pink-500 rounded-full"></div>
                    <span className="text-gray-300">Development & Marketing</span>
                  </div>
                  <span className="text-white font-semibold">5%</span>
                </div>

              </div>
            </div>
          </div>

          {/* Token Distribution Dynamics */}
          <div className="mb-16">
            <h2 className="text-4xl font-semibold text-center text-yellow-400 mb-12">Distribution Dynamics</h2>
            <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8">
              <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-semibold text-green-400 mb-4">Allocation Mechanism</h3>
                  <p className="text-lg text-gray-300 mb-6">
                    The tokenomics structure allocates tokens across multiple reward programs and initiatives. 
                    This modest approach ensures fair distribution and sustainable growth while maintaining community engagement through various reward mechanisms.
                  </p>
                </div>
                

                
                <div className="bg-gradient-to-r from-blue-900/30 to-green-900/30 rounded-lg p-6">
                  <h4 className="text-xl font-semibold text-yellow-400 mb-4">Examples</h4>
                  <div className="space-y-4">
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-gray-300">
                        <span className="text-green-400 font-semibold">Community Engagement:</span> X Community Rewards (30%) and Kaito Yaps Rewards (10%) are based on past activities  within the X (Twitter) and Kaito ecosystem.
                      </p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-gray-300">
                        <span className="text-blue-400 font-semibold">Growth Incentives:</span> Referral Network (10%), Creators Program (5%), and Ambassador Program (5%) foster organic growth and community expansion.
                      </p>
                    </div>
                    <div className="bg-gray-800/50 rounded-lg p-4">
                      <p className="text-gray-300">
                        <span className="text-purple-400 font-semibold">Ecosystem Stability:</span> Liquidity Pool (25%) ensures market stability while Holders Rewards (10%) incentivize long-term commitment (CEX targeted).
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Vesting Schedule */}
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8">
            <h2 className="text-3xl font-semibold text-blue-400 mb-6 text-center">Vesting Schedule</h2>
            
            {/* Token Locking Explanation */}
            <div className="bg-gradient-to-r from-blue-900/30 to-purple-900/30 rounded-lg p-6 mb-8">
              <h3 className="text-xl font-semibold text-green-400 mb-4 text-center">Pre-Launch Token Locking</h3>
              <div className="max-w-4xl mx-auto">
                <p className="text-gray-300 text-center mb-6">
                  All claimed tokens will be locked and unable to be traded or transferred until Token Launch Event. 
                  Upon Launch, all tokens will be unlocked, liquidity will be added to the market, trading will be enabled, 
                  and the locking attribute will be permanently disabled.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                    <div className="text-red-400 font-semibold mb-2">Pre-Launch</div>
                    <div className="text-sm text-gray-300">Tokens Locked</div>
                    <div className="text-xs text-gray-400 mt-1">No Trading/Transfer</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                    <div className="text-yellow-400 font-semibold mb-2">Launch Event</div>
                    <div className="text-sm text-gray-300">Liquidity Added</div>
                    <div className="text-xs text-gray-400 mt-1">Trading Enabled</div>
                  </div>
                  <div className="bg-gray-800/50 rounded-lg p-4 text-center">
                    <div className="text-green-400 font-semibold mb-2">Post-Launch</div>
                    <div className="text-sm text-gray-300">Tokens Unlocked</div>
                    <div className="text-xs text-gray-400 mt-1">Full Functionality</div>
                  </div>
                </div>
              </div>
            </div>
            

          </div>

          {/* Still Have Questions Card */}
          <div className="mt-16">
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-pink-600 to-purple-600 rounded-lg blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200 animate-tilt"></div>
              <div className="relative bg-gray-900 rounded-lg p-8 hover:scale-105 transition-all duration-300 hover:shadow-2xl hover:shadow-cyan-500/25">
                {/* Animated background overlay */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                
                {/* Floating particles */}
                <div className="absolute top-4 left-4 w-2 h-2 bg-cyan-400 rounded-full animate-pulse opacity-60"></div>
                <div className="absolute top-8 right-8 w-1 h-1 bg-pink-400 rounded-full animate-ping opacity-40"></div>
                <div className="absolute bottom-6 left-8 w-1.5 h-1.5 bg-yellow-400 rounded-full animate-bounce opacity-50"></div>
                <div className="absolute bottom-4 right-4 w-1 h-1 bg-green-400 rounded-full animate-pulse opacity-60"></div>
                
                <div className="relative z-10 text-center">
                  <h3 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent mb-4 group-hover:from-pink-400 group-hover:to-purple-400 transition-all duration-300">
                    Still Have Questions?
                  </h3>
                  <p className="text-gray-300 mb-8 text-lg">
                    Join our community on Discord, Telegram, or follow us on X for the latest updates and support!
                  </p>
                  
                  <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                    {/* Discord Button */}
                    <a 
                      href="https://discord.com/invite/ajm7xKUPNe" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group/btn relative overflow-hidden bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-purple-500/25 flex items-center gap-3 min-w-[160px] justify-center"
                    >
                      <svg className="w-5 h-5 group-hover/btn:rotate-12 transition-transform duration-300" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                      </svg>
                      Discord
                    </a>
                    
                    {/* Telegram Button */}
                    <a 
                      href="https://t.me/Botta_Announcements" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group/btn relative overflow-hidden bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-400 hover:to-cyan-400 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-cyan-500/25 flex items-center gap-3 min-w-[160px] justify-center"
                    >
                      <svg className="w-5 h-5 group-hover/btn:rotate-12 transition-transform duration-300" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                      </svg>
                      Telegram
                    </a>
                    
                    {/* X (Twitter) Button */}
                    <a 
                      href="https://x.com/bottacoin" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group/btn relative overflow-hidden bg-gradient-to-r from-gray-700 to-gray-900 hover:from-gray-600 hover:to-gray-800 text-white px-6 py-3 rounded-lg font-semibold transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-gray-500/25 flex items-center gap-3 min-w-[160px] justify-center"
                    >
                      <svg className="w-5 h-5 group-hover/btn:rotate-12 transition-transform duration-300" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                      </svg>
                      X (Twitter)
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}