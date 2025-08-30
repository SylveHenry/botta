"use client";
import { useEffect, useCallback, useMemo, useRef } from "react";
import Image from "next/image";
import { blurDataUrls, imageConfig } from "../utils/imageUtils";

export default function Hero() {
  const backgroundRef = useRef<HTMLElement | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Memoize social icons array to prevent recreation on every render
  const socialIcons = useMemo(() => ['kaito', 'botta', 'twitter'], []);
  
  // Debounced mouse move handler for better performance
  const debouncedHandleMouseMove = useCallback((e: MouseEvent) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      if (!backgroundRef.current) {
        backgroundRef.current = document.querySelector('.reactive-background') as HTMLElement;
      }
      
      if (backgroundRef.current) {
        const x = (e.clientX / window.innerWidth) * 100;
        const y = (e.clientY / window.innerHeight) * 100;
        backgroundRef.current.style.setProperty('--mouse-x', `${x}%`);
        backgroundRef.current.style.setProperty('--mouse-y', `${y}%`);
        backgroundRef.current.classList.add('active');
      }
    }, 16); // ~60fps
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (!backgroundRef.current) {
      backgroundRef.current = document.querySelector('.reactive-background') as HTMLElement;
    }
    
    if (backgroundRef.current) {
      backgroundRef.current.classList.remove('active');
    }
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', debouncedHandleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      document.removeEventListener('mousemove', debouncedHandleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [debouncedHandleMouseMove, handleMouseLeave]);

  // Memoized particle creation function
  const createParticles = useCallback((element: Element) => {
    const rect = element.getBoundingClientRect();
    const particleCount = 15 + Math.floor(Math.random() * 11);
    
    // Use requestAnimationFrame for better performance
    requestAnimationFrame(() => {
      for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle ' + socialIcons[Math.floor(Math.random() * socialIcons.length)];
        
        const dx = (Math.random() - 0.5) * window.innerWidth;
        const dy = (Math.random() - 0.5) * window.innerHeight;
        const rotation = Math.random() * 720 - 360;
        
        particle.style.cssText = `
          left: ${rect.left + rect.width/2}px;
          top: ${rect.top + rect.height/2}px;
          --dx: ${dx}px;
          --dy: ${dy}px;
          --rotation: ${rotation}deg;
        `;
        
        document.body.appendChild(particle);
        
        // Use requestAnimationFrame for smoother animations
        requestAnimationFrame(() => {
          particle.classList.add('animate');
        });
        
        setTimeout(() => {
          if (particle.parentNode) {
            particle.remove();
          }
        }, 1800);
      }
    });
  }, [socialIcons]);

  useEffect(() => {
    const chars = document.querySelectorAll('.char');
    
    // Pulsing social icon cycling
    const socialSvgs = document.querySelectorAll('.social-svg');
    let currentIconIndex = 0;
    
    const cycleSocialIcon = () => {
      // Remove active class from all icons
      socialSvgs.forEach(svg => svg.classList.remove('active'));
      
      // Add active class to current icon
      if (socialSvgs[currentIconIndex]) {
        socialSvgs[currentIconIndex].classList.add('active');
      }
      
      // Move to next icon
      currentIconIndex = (currentIconIndex + 1) % socialSvgs.length;
    };
    
    // Initialize first icon as active
    if (socialSvgs.length > 0) {
      socialSvgs[0].classList.add('active');
    }
    
    // Start cycling icons every 2 seconds (matching the pulse animation)
    const intervalId = setInterval(cycleSocialIcon, 2000);
    
    // Store particle intervals for cleanup
    const particleIntervals = new Map();
    
    // Store event handlers for proper cleanup
    const eventHandlers = new Map();
    
    chars.forEach(char => {
      const handleMouseEnter = function(this: Element) {
        // Create initial particles
        createParticles(this);
        
        // Start continuous particle generation with throttling
        const particleInterval = setInterval(() => {
          createParticles(this);
        }, 200); // Reduced frequency for better performance
        
        particleIntervals.set(this, particleInterval);
      };
      
      const handleMouseLeave = function(this: Element) {
        // Stop continuous particle generation
        const particleInterval = particleIntervals.get(this);
        if (particleInterval) {
          clearInterval(particleInterval);
          particleIntervals.delete(this);
        }
      };
      
      // Store handlers for cleanup
      eventHandlers.set(char, { handleMouseEnter, handleMouseLeave });
      
      char.addEventListener('mouseenter', handleMouseEnter);
      char.addEventListener('mouseleave', handleMouseLeave);
    });
    
    // Cleanup function
    return () => {
      clearInterval(intervalId);
      chars.forEach(char => {
        const handlers = eventHandlers.get(char);
        if (handlers) {
          char.removeEventListener('mouseenter', handlers.handleMouseEnter);
          char.removeEventListener('mouseleave', handlers.handleMouseLeave);
        }
      });
      eventHandlers.clear();
      particleIntervals.forEach(interval => clearInterval(interval));
      particleIntervals.clear();
    };
  }, [createParticles]);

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
      
      <div className="font-sans flex items-center justify-center h-auto min-h-[100vh] pt-8 p-6 pb-4 gap-8 sm:gap-16 sm:p-20 sm:pt-12 sm:pb-6 relative z-10">
      <main className="flex flex-col gap-[32px] sm:gap-[32px] gap-[20px] items-center">
        {/* Social Media Icons */}
        <div className="flex gap-8 sm:gap-8 gap-4 mb-8 sm:mb-8 mb-4 justify-center">
          {/* Kaito AI Logo */}
          <div className="social-icon">
            <Image 
              src="/images/kaito.png" 
              alt="Kaito AI" 
              width={55} 
              height={55} 
              className="w-14 h-14 object-contain rounded-none bg-transparent"
              style={{filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.5))'}} 
              priority
              placeholder="blur"
              blurDataURL={blurDataUrls.kaito}
              quality={imageConfig.quality.logo}
              sizes={imageConfig.sizes.socialIcon}
            />
          </div>
          
          {/* botta Logo */}
          <div className="social-icon">
            <Image 
              src="/images/logo2.png" 
              alt="botta" 
              width={55} 
              height={55} 
              className="w-14 h-14 object-contain rounded-none bg-transparent"
              style={{filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.5))'}} 
              priority
              placeholder="blur"
              blurDataURL={blurDataUrls.logo2}
              quality={imageConfig.quality.logo}
              sizes={imageConfig.sizes.socialIcon}
            />
          </div>
          
          {/* X (Twitter) Icon */}
          <div className="social-icon" onClick={() => window.open('https://x.com/BottaCoin', '_blank')} style={{cursor: 'pointer'}}>
            <svg width="50" height="50" viewBox="0 0 24 24" fill="#ffffff">
              <path d="M18.244 2.25h3.308l-7.227 8.26l8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.80l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
            </svg>
          </div>
        </div>
        
        <div className="title-container">
          <h1 className="text-9xl font-bold text-center text-bright-cyan tracking-wider vertical-text title-font scatter-title">
            <span className="char" data-char="B">B</span>
            <span className="char logo-char" data-char="O">
              <Image 
                src="/images/logo.png" 
                alt="O" 
                width={120} 
                height={120} 
                className="inline-block w-[0.8em] h-[0.8em] object-contain" 
                style={{filter: 'drop-shadow(0 0 4px rgba(0,255,204,0.5))'}} 
                priority
                placeholder="blur"
                blurDataURL={blurDataUrls.logo}
                quality={imageConfig.quality.hero}
                sizes={imageConfig.sizes.heroLogo}
              />
            </span>
            <span className="char" data-char="T">T</span>
            <span className="char" data-char="T">T</span>
            <span className="char" data-char="A">A</span>
          </h1>
          <p className="subtitle text-xl text-gray-300 text-center mt-4 tracking-wide">
            <span className="desktop-text">Yapping for the Yappers Community</span>
            <span className="mobile-text">Rewarding yapping Yappers</span>
          </p>
          
          {/* Pulsing Social Icon with Rotating Text */}
          <div className="pulsing-social-icon" onClick={() => window.location.href = '/airdrop'} style={{cursor: 'pointer'}}>
            <div className="rotating-text-container">
              <div className="rotating-text">
                <span className="text-char">C</span>
                <span className="text-char">h</span>
                <span className="text-char">e</span>
                <span className="text-char">c</span>
                <span className="text-char">k</span>
                <span className="text-char">•</span>
                <span className="text-char">E</span>
                <span className="text-char">l</span>
                <span className="text-char">i</span>
                <span className="text-char">g</span>
                <span className="text-char">i</span>
                <span className="text-char">b</span>
                <span className="text-char">i</span>
                <span className="text-char">l</span>
                <span className="text-char">i</span>
                <span className="text-char">t</span>
                <span className="text-char">y</span>
                <span className="text-char">•</span>
              </div>
            </div>
            <div className="pulsing-icon-container">
              <Image 
                className="social-svg w-14 h-14 sm:w-12 sm:h-12" 
                src="/images/kaito.png" 
                alt="Kaito AI" 
                width={56} 
                height={56} 
                style={{filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.5))'}} 
                priority
                placeholder="blur"
                blurDataURL={blurDataUrls.kaito}
                quality={imageConfig.quality.logo}
                sizes={imageConfig.sizes.socialIcon}
              />
              <Image 
                className="social-svg w-14 h-14 sm:w-12 sm:h-12" 
                src="/images/logo2.png" 
                alt="botta" 
                width={56} 
                height={56} 
                style={{filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.5))'}} 
                priority
                placeholder="blur"
                blurDataURL={blurDataUrls.logo2}
                quality={imageConfig.quality.logo}
                sizes={imageConfig.sizes.socialIcon}
              />
              <svg className="social-svg" width="40" height="40" viewBox="0 0 24 24" fill="#ffffff">
                <path d="M18.244 2.25h3.308l-7.227 8.26l8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.80l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
              </svg>
            </div>
          </div>
        </div>
      </main>

      </div>
    </>
  );
}