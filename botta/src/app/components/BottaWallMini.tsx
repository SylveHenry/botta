"use client";
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';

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
}

const BottaWall = () => {
  const [displayedProfiles, setDisplayedProfiles] = useState<DisplayProfile[]>([]);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<number>(0);

  // Update container dimensions on resize
  useEffect(() => {
    const updateDimensions = () => {
      if (typeof window !== 'undefined') {
        const padding = 32; // 16px padding on each side
        const maxWidth = Math.min(window.innerWidth - padding, WALL_WIDTH);
        const aspectRatio = WALL_HEIGHT / WALL_WIDTH;
        const height = maxWidth * aspectRatio;
        setContainerDimensions({ width: maxWidth, height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  const WALL_WIDTH = 800;
  const WALL_HEIGHT = 400;
  const [containerDimensions, setContainerDimensions] = useState({ width: WALL_WIDTH, height: WALL_HEIGHT });
  const [maxDisplayed, setMaxDisplayed] = useState(100); // Dynamic based on screen width
  const MIN_SIZE = 60;
  const MAX_SIZE = 80;
  const SPEED = 1.8;

  // Update max displayed profiles based on screen width
  useEffect(() => {
    const updateMaxDisplayed = () => {
      if (typeof window !== 'undefined') {
        setMaxDisplayed(window.innerWidth <= 500 ? 50 : 100);
      }
    };

    updateMaxDisplayed();
    window.addEventListener('resize', updateMaxDisplayed);
    return () => window.removeEventListener('resize', updateMaxDisplayed);
  }, []);

  // Initialize displayed profiles with random positions and velocities
  const initializeDisplayedProfiles = useCallback((profiles: UserProfile[]) => {
    if (profiles.length === 0) return;

    const shuffled = [...profiles].sort(() => Math.random() - 0.5);
    const toDisplay = shuffled.slice(0, Math.min(maxDisplayed, profiles.length));

    const displayed = toDisplay.map((profile) => ({
      ...profile,
      x: Math.random() * (containerDimensions.width - MAX_SIZE),
      y: Math.random() * (containerDimensions.height - MAX_SIZE - 20), // Account for username space
      vx: (Math.random() - 0.5) * SPEED * 2,
      vy: (Math.random() - 0.5) * SPEED * 2,
      size: MIN_SIZE + Math.random() * (MAX_SIZE - MIN_SIZE)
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



  // Animation loop for moving profiles
  const animate = useCallback(() => {
    setDisplayedProfiles(prevProfiles => 
      prevProfiles.map(profile => {
        let newX = profile.x + profile.vx;
        let newY = profile.y + profile.vy;
        let newVx = profile.vx;
        let newVy = profile.vy;

        // Bounce off walls
        if (newX <= 0 || newX >= containerDimensions.width - profile.size) {
          newVx = -newVx;
          newX = Math.max(0, Math.min(containerDimensions.width - profile.size, newX));
        }
        if (newY <= 0 || newY >= containerDimensions.height - profile.size - 20) { // Account for username space
          newVy = -newVy;
          newY = Math.max(0, Math.min(containerDimensions.height - profile.size - 20, newY));
        }

        return {
          ...profile,
          x: newX,
          y: newY,
          vx: newVx,
          vy: newVy
        };
      })
    );
    
    // Continue the animation loop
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
    <div className="w-full py-16 relative overflow-hidden" style={{
      background: 'linear-gradient(135deg, rgba(0, 255, 204, 0.02) 0%, rgba(0, 100, 255, 0.03) 50%, rgba(100, 200, 255, 0.02) 100%)',
      borderTop: '1px solid rgba(0, 255, 204, 0.1)',
      borderBottom: '1px solid rgba(0, 255, 204, 0.1)'
    }}>
      {/* Background particles */}
       <div className="absolute inset-0 pointer-events-none">
         <div className="absolute w-0 h-0 top-1/4 left-1/4" style={{
          boxShadow: '0 0 40px 20px rgba(0, 255, 204, 0.1), 0 0 80px 40px rgba(0, 255, 204, 0.05)',
          animation: 'float 8s ease-in-out infinite'
        }}></div>
        <div className="absolute w-0 h-0 top-3/4 right-1/4" style={{
          boxShadow: '0 0 35px 17px rgba(0, 150, 255, 0.15), 0 0 70px 35px rgba(0, 150, 255, 0.08)',
          animation: 'float 10s ease-in-out infinite',
          animationDelay: '2s'
        }}></div>
      </div>
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="text-center mb-8">
          <h2 className="text-6xl font-bold mb-4" style={{
            fontFamily: 'Ginfitanle, sans-serif',
            color: 'var(--bright-cyan)',
            letterSpacing: '0.2em',
            textShadow: '0 0 20px rgba(0, 255, 204, 0.5), 0 0 40px rgba(0, 255, 204, 0.3), 0 0 60px rgba(0, 255, 204, 0.1)'
          }}>BOTTA WALL MINI</h2>
          <p className="text-lg" style={{ color: 'rgba(237, 237, 237, 0.8)' }}>
            Meet the community! <a href="/bottawall" className="text-yellow-400 hover:text-bright-cyan transition-colors duration-300 no-underline cursor-pointer relative after:content-[''] after:absolute after:w-full after:h-[1px] after:bg-yellow-400 after:bottom-0 after:left-0 after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-300 after:origin-bottom-right hover:after:origin-bottom-left">Click here to view entire wall.</a><br />
            Claiming your allocation will add your profile to the wall.
          </p>
        </div>
        
        <div className="flex justify-center">
          <div 
            ref={containerRef}
            className="relative rounded-lg overflow-hidden backdrop-blur-sm max-w-full"
            style={{ 
              width: containerDimensions.width, 
              height: containerDimensions.height,
              background: 'rgba(10, 10, 10, 0.8)',
              border: '2px solid rgba(0, 255, 204, 0.2)',
              boxShadow: '0 0 30px rgba(0, 255, 204, 0.1), inset 0 0 30px rgba(0, 255, 204, 0.05)'
            }}
          >
            {displayedProfiles.map((profile, index) => (
              <div
                key={`${profile.twitterId}-${index}`}
                className="absolute cursor-pointer transition-transform hover:scale-110 hover:z-10"
                style={{
                  left: profile.x,
                  top: profile.y,
                  width: profile.size,
                  height: profile.size + 20 // Extra space for username
                }}
                onClick={() => handleProfileClick(profile.profileLink)}
                title={`@${profile.username}`}
              >
                <div 
                  className="relative overflow-hidden transition-all duration-300 rounded-lg"
                  style={{
                    width: profile.size,
                    height: profile.size,
                    border: '2px solid rgba(0, 255, 204, 0.3)',
                    boxShadow: '0 0 15px rgba(0, 255, 204, 0.2), 0 0 30px rgba(0, 255, 204, 0.1)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'scale(1.15)';
                    e.currentTarget.style.border = '2px solid rgba(0, 255, 204, 0.6)';
                    e.currentTarget.style.boxShadow = '0 0 25px rgba(0, 255, 204, 0.4), 0 0 50px rgba(0, 255, 204, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'scale(1)';
                    e.currentTarget.style.border = '2px solid rgba(0, 255, 204, 0.3)';
                    e.currentTarget.style.boxShadow = '0 0 15px rgba(0, 255, 204, 0.2), 0 0 30px rgba(0, 255, 204, 0.1)';
                  }}
                >
                  {profile.profilePicture ? (
                    <Image
                      src={profile.profilePicture}
                      alt={`@${profile.username}`}
                      fill
                      className="object-cover"
                      sizes="60px"
                      style={{
                        filter: 'brightness(1.1) contrast(1.1)'
                      }}
                      onError={(e) => {
                        // Fallback to default avatar if image fails to load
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
                     fontSize: '10px',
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
                    className="animate-spin rounded-full h-12 w-12 mx-auto mb-4"
                    style={{
                      border: '2px solid rgba(0, 255, 204, 0.2)',
                      borderTop: '2px solid var(--bright-cyan)',
                      boxShadow: '0 0 20px rgba(0, 255, 204, 0.3)'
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
        
      </div>
    </div>
  );
};

export default BottaWall;