"use client";
import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ConnectButton } from '@rainbow-me/rainbowkit';

const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const pathname = usePathname();
  const isAirdropPage = pathname === '/airdrop';
  const isReferralPage = pathname === '/referrals';
  const showConnectWallet = isAirdropPage || isReferralPage;
  const navRef = useRef<HTMLElement>(null);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      setIsScrolled(scrollTop > 10);
    };

    const handleResize = () => {
      setIsMobile(window.innerWidth < 840);
    };

    // Set initial state
    handleResize();

    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: Event) => {
      if (isMobileMenuOpen && navRef.current && !navRef.current.contains(event.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    if (isMobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobileMenuOpen]);
  return (
    <nav ref={navRef} className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      isScrolled 
        ? 'bg-black/20 backdrop-blur-md border-b border-white/10' 
        : 'bg-transparent border-b border-transparent'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/" className="flex items-end space-x-3 hover:opacity-80 transition-opacity duration-200 cursor-pointer">
              <Image 
                src="/images/logo.png" 
                alt="Botta Logo" 
                width={40} 
                height={40} 
                className="object-contain"
              />
              <span className="text-3xl font-bold text-bright-cyan title-font leading-none">
                 BOTTA
               </span>
            </Link>
          </div>
          
          {/* Navigation Links */}
          {!isMobile && (
            <div className="block">
              <div className="ml-10 flex items-baseline space-x-8">
                <Link href="/referrals" className="text-gray-300 hover:text-green-400 px-3 py-2 text-base font-bold transition-colors duration-200">
                  Referrals
                </Link>
                <Link href="/tokenomics" className="text-gray-300 hover:text-green-400 px-3 py-2 text-base font-bold transition-colors duration-200">
                  Tokenomics
                </Link>
                <Link href="/roadmap" className="text-gray-300 hover:text-green-400 px-3 py-2 text-base font-bold transition-colors duration-200">
                  Roadmap
                </Link>
                <Link href="/faqs" className="text-gray-300 hover:text-green-400 px-3 py-2 text-base font-bold transition-colors duration-200">
                  F.A.Qs
                </Link>
                {showConnectWallet && (
                  <div className="ml-4">
                    <ConnectButton.Custom>
                      {({
                        account,
                        chain,
                        openAccountModal,
                        openChainModal,
                        openConnectModal,
                        authenticationStatus,
                        mounted,
                      }) => {
                        const ready = mounted && authenticationStatus !== 'loading';
                        const connected =
                          ready &&
                          account &&
                          chain &&
                          (!authenticationStatus ||
                            authenticationStatus === 'authenticated');

                        return (
                          <div
                            {...(!ready && {
                              'aria-hidden': true,
                              'style': {
                                opacity: 0,
                                pointerEvents: 'none',
                                userSelect: 'none',
                              },
                            })}
                          >
                            {(() => {
                              if (!connected) {
                                return (
                                  <button
                                    onClick={openConnectModal}
                                    type="button"
                                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                                  >
                                    Connect Wallet
                                  </button>
                                );
                              }

                              if (chain.unsupported) {
                                return (
                                  <button
                                    onClick={openChainModal}
                                    type="button"
                                    className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
                                  >
                                    Wrong network
                                  </button>
                                );
                              }

                              return (
                                <button
                                  onClick={openAccountModal}
                                  type="button"
                                  className="bg-gray-800 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 border border-gray-600"
                                >
                                  {account.displayName}
                                </button>
                              );
                            })()}
                          </div>
                        );
                      }}
                    </ConnectButton.Custom>
                  </div>
                )}
              </div>
            </div>
          )}
          

          
          {/* Mobile menu button */}
          {isMobile && (
            <div>
            <button 
              onClick={toggleMobileMenu}
              className="text-gray-300 hover:text-white p-2 transition-colors duration-200"
              aria-label="Toggle mobile menu"
            >
              {isMobileMenuOpen ? (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
            </div>
          )}
        </div>
        
        {/* Mobile menu */}
         {isMobileMenuOpen && isMobile && (
           <div className="bg-black/30 backdrop-blur-md border-t border-white/10">
            <div className="px-2 pt-2 pb-3 space-y-1">
              <Link 
                href="/referrals" 
                className="text-gray-300 hover:text-green-400 block px-3 py-2 text-lg font-bold transition-colors duration-200"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Referrals
              </Link>
              <Link 
                href="/tokenomics" 
                className="text-gray-300 hover:text-green-400 block px-3 py-2 text-lg font-bold transition-colors duration-200"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Tokenomics
              </Link>
              <Link 
                href="/roadmap" 
                className="text-gray-300 hover:text-green-400 block px-3 py-2 text-lg font-bold transition-colors duration-200"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                Roadmap
              </Link>
              <Link 
                href="/faqs" 
                className="text-gray-300 hover:text-green-400 block px-3 py-2 text-lg font-bold transition-colors duration-200"
                onClick={() => setIsMobileMenuOpen(false)}
              >
                F.A.Qs
              </Link>
              {showConnectWallet && (
                <div className="px-3 py-2">
                  <ConnectButton.Custom>
                    {({
                      account,
                      chain,
                      openAccountModal,
                      openChainModal,
                      openConnectModal,
                      authenticationStatus,
                      mounted,
                    }) => {
                      const ready = mounted && authenticationStatus !== 'loading';
                      const connected =
                        ready &&
                        account &&
                        chain &&
                        (!authenticationStatus ||
                          authenticationStatus === 'authenticated');

                      return (
                        <div
                          {...(!ready && {
                            'aria-hidden': true,
                            'style': {
                              opacity: 0,
                              pointerEvents: 'none',
                              userSelect: 'none',
                            },
                          })}
                        >
                          {(() => {
                            if (!connected) {
                              return (
                                <button
                                  onClick={openConnectModal}
                                  type="button"
                                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 w-full"
                                >
                                  Connect Wallet
                                </button>
                              );
                            }

                            if (chain.unsupported) {
                              return (
                                <button
                                  onClick={openChainModal}
                                  type="button"
                                  className="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 w-full"
                                >
                                  Wrong network
                                </button>
                              );
                            }

                            return (
                              <button
                                onClick={openAccountModal}
                                type="button"
                                className="bg-gray-800 hover:bg-gray-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200 border border-gray-600 w-full"
                              >
                                {account.displayName}
                              </button>
                            );
                          })()}
                        </div>
                      );
                    }}
                  </ConnectButton.Custom>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;