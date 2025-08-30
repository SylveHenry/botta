"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import SEOStructuredData from '../components/SEOStructuredData';



interface UserProfile {
  _id?: string;
  twitterId: string;
  username: string;
  profilePicture: string;
  profileLink: string;
  createdAt: Date;
  updatedAt: Date;
}

interface DisplayProfile extends UserProfile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  zIndex: number;
}

export default function Bottawall() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
  const pageUrl = `${baseUrl}/bottawall`;
  const [displayedProfiles, setDisplayedProfiles] = useState<DisplayProfile[]>([]);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);
  const [containerDimensions, setContainerDimensions] = useState({ width: 0, height: 0 });
  const [maxDisplayed, setMaxDisplayed] = useState(150);
  
  const MIN_SIZE = 50;
  const MAX_SIZE = 70;
  const SPEED = 2;

  // Update container dimensions and max displayed based on screen width
  useEffect(() => {
    const updateDimensions = () => {
      if (typeof window !== 'undefined') {
        const width = window.innerWidth;
        const height = window.innerHeight - 150; // Reduced header space for more height
        const isPortrait = height > width;
        
        let containerWidth, containerHeight;
        
        if (isPortrait) {
          // Portrait mode: use most of the screen width and height
          containerWidth = width - 32; // 16px padding on each side
          containerHeight = Math.max(height * 0.8, 600); // At least 600px height
        } else {
          // Landscape mode: maintain aspect ratio but increase height
          containerWidth = width - 64; // 32px padding on each side
          containerHeight = Math.max(height * 0.85, 500); // Increased height multiplier
        }
        
        setContainerDimensions({ width: containerWidth, height: containerHeight });
        
        // Set max displayed based on breakpoints
        if (width <= 500) {
          setMaxDisplayed(150);
        } else if (width <= 800) {
          setMaxDisplayed(300);
        } else if (width <= 1050) {
          setMaxDisplayed(500);
        } else if (width <= 1450) {
          setMaxDisplayed(700);
        } else {
          setMaxDisplayed(1000);
        }
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Initialize displayed profiles with random positions, velocities, and z-indexes
  const initializeDisplayedProfiles = useCallback((profiles: UserProfile[]) => {
    if (profiles.length === 0 || containerDimensions.width === 0) return;

    const shuffled = [...profiles].sort(() => Math.random() - 0.5);
    const toDisplay = shuffled.slice(0, Math.min(maxDisplayed, profiles.length));

    const displayed = toDisplay.map((profile) => ({
      ...profile,
      x: Math.random() * (containerDimensions.width - MAX_SIZE),
      y: Math.random() * (containerDimensions.height - MAX_SIZE - 20),
      vx: (Math.random() - 0.5) * SPEED * 2,
      vy: (Math.random() - 0.5) * SPEED * 2,
      size: MIN_SIZE + Math.random() * (MAX_SIZE - MIN_SIZE),
      zIndex: Math.floor(Math.random() * 1000) // Random initial z-index
    }));

    setDisplayedProfiles(displayed);
  }, [containerDimensions.width, containerDimensions.height, maxDisplayed]);

  // Fetch profiles from API
  const fetchProfiles = useCallback(async () => {
    try {
      const response = await fetch('/api/user-profiles?type=all');
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.profiles) {
          setAllProfiles(data.profiles);
          initializeDisplayedProfiles(data.profiles);
        }
      }
    } catch (error) {
      console.error('Error fetching profiles:', error);
    }
  }, [initializeDisplayedProfiles]);

  // Animation loop with random z-index changes
  const animate = useCallback(() => {
    setDisplayedProfiles(prevProfiles => 
      prevProfiles.map(profile => {
        let newX = profile.x + profile.vx;
        let newY = profile.y + profile.vy;
        let newVx = profile.vx;
        let newVy = profile.vy;
        let newZIndex = profile.zIndex;

        // Bounce off walls
        if (newX <= 0 || newX >= containerDimensions.width - profile.size) {
          newVx = -newVx;
          newX = Math.max(0, Math.min(containerDimensions.width - profile.size, newX));
          // Randomly change z-index on wall bounce
          newZIndex = Math.floor(Math.random() * 1000);
        }
        if (newY <= 0 || newY >= containerDimensions.height - profile.size - 20) {
          newVy = -newVy;
          newY = Math.max(0, Math.min(containerDimensions.height - profile.size - 20, newY));
          // Randomly change z-index on wall bounce
          newZIndex = Math.floor(Math.random() * 1000);
        }

        // Randomly change z-index during movement (5% chance per frame)
        if (Math.random() < 0.05) {
          newZIndex = Math.floor(Math.random() * 1000);
        }

        return {
          ...profile,
          x: newX,
          y: newY,
          vx: newVx,
          vy: newVy,
          zIndex: newZIndex
        };
      })
    );
    
    animationRef.current = requestAnimationFrame(animate);
  }, [containerDimensions.width, containerDimensions.height]);

  // Handle profile click
  const handleProfileClick = (profileLink: string) => {
    window.open(profileLink, '_blank', 'noopener,noreferrer');
  };

  // Initialize component
  useEffect(() => {
    fetchProfiles();
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [fetchProfiles]);

  // Start animation when profiles are loaded
  useEffect(() => {
    if (displayedProfiles.length > 0 && !animationRef.current) {
      animationRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = 0;
      }
    };
  }, [displayedProfiles.length, animate]);

  // Reinitialize profiles when container dimensions or max displayed count changes
  useEffect(() => {
    if (allProfiles.length > 0 && containerDimensions.width > 0) {
      initializeDisplayedProfiles(allProfiles);
    }
  }, [containerDimensions, allProfiles, maxDisplayed, initializeDisplayedProfiles]);

  return (
    <>
      <SEOStructuredData 
        page="bottawall"
        title="Botta Wall - Community Showcase"
        description="Explore the Botta community wall."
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
        <main className="max-w-full mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-6xl font-bold text-bright-cyan tracking-wider title-font mb-6 bouncing-title">
              <span className="bounce-char">B</span><Image 
                  src="/images/logo.png" 
                  alt="O" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                /><span className="bounce-char">T</span><span className="bounce-char">T</span><span className="bounce-char">A</span><span className="bounce-char">-</span><span className="bounce-char">W</span><span className="bounce-char">A</span><span className="bounce-char">L</span><span className="bounce-char">L</span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto mb-2">
              Community Members Showcase.
            </p>
            <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto mb-4">
              Displayed members are randomly selected, refresh page to refresh display.

            </p>
          </div>

          {/* Botta Wall Container */}
          <div className="flex justify-center">
            <div 
              ref={containerRef}
              className="relative rounded-lg overflow-hidden backdrop-blur-sm"
              style={{ 
                width: containerDimensions.width, 
                height: containerDimensions.height,
                background: 'rgba(10, 10, 10, 0.9)',
                border: '2px solid rgba(0, 255, 204, 0.3)',
                boxShadow: '0 0 40px rgba(0, 255, 204, 0.2), inset 0 0 40px rgba(0, 255, 204, 0.1)'
              }}
            >
              {displayedProfiles.map((profile, index) => (
                <div
                  key={`${profile.twitterId}-${index}`}
                  className="absolute cursor-pointer transition-transform hover:scale-110"
                  style={{
                    left: profile.x,
                    top: profile.y,
                    width: profile.size,
                    height: profile.size + 20,
                    zIndex: profile.zIndex
                  }}
                  onClick={() => handleProfileClick(profile.profileLink)}
                  title={`@${profile.username}`}
                >
                  <div 
                    className="relative overflow-hidden transition-all duration-300 rounded-lg"
                    style={{
                      width: profile.size,
                      height: profile.size,
                      border: '2px solid rgba(0, 255, 204, 0.4)',
                      boxShadow: '0 0 20px rgba(0, 255, 204, 0.3), 0 0 40px rgba(0, 255, 204, 0.1)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'scale(1.2)';
                      e.currentTarget.style.border = '2px solid rgba(0, 255, 204, 0.8)';
                      e.currentTarget.style.boxShadow = '0 0 30px rgba(0, 255, 204, 0.5), 0 0 60px rgba(0, 255, 204, 0.3)';
                      e.currentTarget.style.zIndex = '9999';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'scale(1)';
                      e.currentTarget.style.border = '2px solid rgba(0, 255, 204, 0.4)';
                      e.currentTarget.style.boxShadow = '0 0 20px rgba(0, 255, 204, 0.3), 0 0 40px rgba(0, 255, 204, 0.1)';
                      e.currentTarget.style.zIndex = profile.zIndex.toString();
                    }}
                  >
                    {profile.profilePicture ? (
                      <Image
                        src={profile.profilePicture}
                        alt={`@${profile.username}`}
                        fill
                        className="object-cover"
                        sizes="70px"
                        style={{
                          filter: 'brightness(1.1) contrast(1.1)'
                        }}
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.username)}&background=1f2937&color=ffffff&size=400`;
                        }}
                      />
                    ) : (
                      <div 
                        className="w-full h-full flex items-center justify-center text-white text-xs font-bold"
                        style={{
                          background: 'linear-gradient(135deg, rgba(0, 255, 204, 0.8) 0%, rgba(0, 150, 255, 0.8) 100%)'
                        }}
                      >
                        {profile.username.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div 
                    className="absolute left-1/2 transform -translate-x-1/2 text-xs px-1 py-1 rounded whitespace-nowrap text-center"
                    style={{
                      top: profile.size + 2,
                      color: 'var(--bright-cyan)',
                      textShadow: '0 0 10px rgba(0, 255, 204, 0.5)',
                      fontSize: '9px',
                      fontWeight: 'bold',
                      maxWidth: profile.size + 'px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    @{profile.username}
                  </div>
                </div>
              ))}
              
              {displayedProfiles.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <div 
                      className="animate-spin rounded-full h-16 w-16 mx-auto mb-4"
                      style={{
                        border: '3px solid rgba(0, 255, 204, 0.2)',
                        borderTop: '3px solid var(--bright-cyan)',
                        boxShadow: '0 0 30px rgba(0, 255, 204, 0.4)'
                      }}
                    ></div>
                    <p 
                      style={{
                        color: 'var(--bright-cyan)',
                        textShadow: '0 0 20px rgba(0, 255, 204, 0.5)'
                      }}
                    >
                      Loading community profiles...
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </>
  );
}