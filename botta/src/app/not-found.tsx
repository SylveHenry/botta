"use client";
import { useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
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

  useEffect(() => {
    const chars = document.querySelectorAll('.char-404');
    
    function createErrorParticles(element: Element) {
      const rect = element.getBoundingClientRect();
      const particleCount = 6 + Math.floor(Math.random() * 4);
      
      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'error-particle';
        
        const dx = (Math.random() - 0.5) * 300;
        const dy = (Math.random() - 0.5) * 300;
        const rotation = Math.random() * 720 - 360;
        
        particle.style.cssText = `
          position: fixed;
          left: ${rect.left + rect.width/2}px;
          top: ${rect.top + rect.height/2}px;
          width: 4px;
          height: 4px;
          background: linear-gradient(45deg, #ef4444, #f97316);
          border-radius: 50%;
          pointer-events: none;
          z-index: 1000;
          box-shadow: 0 0 10px rgba(239, 68, 68, 0.6);
          transform: translate(-50%, -50%);
          transition: all 1.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
        `;
        
        document.body.appendChild(particle);
        
        setTimeout(() => {
          particle.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${rotation}deg) scale(0)`;
          particle.style.opacity = '0';
        }, 10);
        
        setTimeout(() => {
          particle.remove();
        }, 1600);
      }
    }
    
    chars.forEach(char => {
      const handleMouseEnter = function(this: Element) {
        createErrorParticles(this);
      };
      
      char.addEventListener('mouseenter', handleMouseEnter);
    });
    
    return () => {
      chars.forEach(char => {
        char.removeEventListener('mouseenter', () => {});
      });
    };
  }, []);

  return (
    <>
      {/* Reactive Background */}
      <div className="reactive-background">
        <div className="floating-particle particle-1"></div>
        <div className="floating-particle particle-2"></div>
        <div className="floating-particle particle-3"></div>
        <div className="floating-particle particle-4"></div>
        <div className="floating-particle particle-5"></div>
      </div>
      
      <div className="font-sans min-h-screen pt-24 p-8 pb-20 relative z-10">
        <main className="max-w-4xl mx-auto text-center">
          {/* 404 Error Display */}
          <div className="mb-12">
            <h1 className="text-8xl sm:text-9xl font-bold text-red-500 tracking-wider title-font mb-4">
              <span className="char-404 inline-block hover:scale-110 hover:rotate-12 transition-all duration-300 cursor-pointer" data-char="4">4</span>
              <span className="char-404 inline-block hover:scale-110 hover:-rotate-12 transition-all duration-300 cursor-pointer mx-4" data-char="0">0</span>
              <span className="char-404 inline-block hover:scale-110 hover:rotate-12 transition-all duration-300 cursor-pointer" data-char="4">4</span>
            </h1>
            <div className="w-32 h-1 bg-gradient-to-r from-red-500 to-orange-500 mx-auto mb-8 rounded-full"></div>
          </div>

          {/* Error Message */}
          <div className="mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4 tracking-wide">
              Page Not Found
            </h2>
            <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto leading-relaxed">
              Looks like you&apos;ve ventured into uncharted territory of the Botta universe. 
              The page you&apos;re looking for doesn&apos;t exist in our realm.
            </p>
          </div>

          {/* Glowing Discord-style Card */}
          <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8 mb-12 hover:bg-gray-800/60 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 max-w-2xl mx-auto">
            <div className="flex items-center justify-center mb-6">
              <div className="w-20 h-20 flex items-center justify-center">
                <Image 
                  src="/images/logo.png" 
                  alt="Botta Logo" 
                  width={80} 
                  height={80} 
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-white mb-4">Lost in the Void?</h3>
            <p className="text-gray-300 mb-6">
              Don&apos;t worry! Even the best explorers sometimes take a wrong turn. 
              Let&apos;s get you back to familiar territory.
            </p>
            
            {/* Navigation Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <Link 
                href="/" 
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-blue-500/30"
              >
                🏠 Return Home
              </Link>
              <Link 
                href="/airdrop" 
                className="bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-500/30"
              >
                🎁 Check Airdrop
              </Link>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Link 
                href="/tokenomics" 
                className="bg-purple-600 hover:bg-purple-700 text-white font-semibold py-2 px-4 rounded-lg transition-all duration-300 hover:scale-105 text-sm"
              >
                📊 Tokenomics
              </Link>
              <Link 
                href="/roadmap" 
                className="bg-yellow-600 hover:bg-yellow-700 text-white font-semibold py-2 px-4 rounded-lg transition-all duration-300 hover:scale-105 text-sm"
              >
                🗺️ Roadmap
              </Link>
              <Link 
                href="/faqs" 
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-lg transition-all duration-300 hover:scale-105 text-sm"
              >
                ❓ FAQs
              </Link>
            </div>
          </div>

          {/* Fun Error Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
            <div className="bg-gray-900/30 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-red-500/50 transition-all duration-300">
              <div className="text-3xl font-bold text-red-500 mb-2">404</div>
              <div className="text-gray-300 text-sm">Error Code</div>
            </div>
            <div className="bg-gray-900/30 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-orange-500/50 transition-all duration-300">
              <div className="text-3xl font-bold text-orange-500 mb-2">∞</div>
              <div className="text-gray-300 text-sm">Possibilities</div>
            </div>
            <div className="bg-gray-900/30 backdrop-blur-sm border border-gray-700 rounded-lg p-6 hover:border-blue-500/50 transition-all duration-300">
              <div className="text-3xl font-bold text-blue-500 mb-2">1</div>
              <div className="text-gray-300 text-sm">Way Back</div>
            </div>
          </div>

          {/* Motivational Quote */}
          <div className="text-center">
            <blockquote className="text-lg text-gray-400 italic mb-4 max-w-xl mx-auto">
              &ldquo;Not all who wander are lost, but this page definitely is.&rdquo;
            </blockquote>
            <cite className="text-sm text-gray-500">- Botta Explorer&apos;s Guide</cite>
          </div>
        </main>
      </div>
    </>
  );
}