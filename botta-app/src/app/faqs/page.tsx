"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import SEOStructuredData from "../components/SEOStructuredData";

export default function FAQs() {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL!;
  const pageUrl = `${baseUrl}/faqs`;
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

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

  const faqs = [
    {
      question: "What is Botta?",
      answer: "Botta is a Social layer, fun and rewarding community meme coin created to celebrate the amazing energy of the crypto community! \n Our mission is to recognize and reward the social interactions, collaborations, and hype that keep the crypto world buzzing and alive. \n $BOTTA as a meme coin is designed specifically for fun and entertainment purposes only."
    },
    {
      question: "How do I earn Botta tokens?",
      answer: "Earn Botta tokens just by linking your X (Twitter) account! The older your account and the more yaps and activity in your history, the more Botta tokens you’ll rack up."
    },
    {
      question: "What can I do with Botta tokens?",
      answer: "Trade them, swap them, gift them, stake them—there’s no limit! \n What you do with your Botta is entirely up to you."
    },
    {
      question: "Are there restrictions to Botta token claims?",
      answer: "Not really! \n Each eligible social account can claim once, but a single wallet can claim for multiple eligible social accounts."
    },
    {
      question: "Are there restrictions to Botta Referral Bonus token claims?",
      answer: "Not at all! \n There’s no limit to how many referrals you can make and no cap on how many times you can claim. A single account can claim multiple times as long as it keeps earning referrals. \n The only requirement? You’ll need to claim your initial allocation first before the referral claim button becomes available."
    },
    {
      question: "Are there  claiming fees for Botta tokens?",
      answer: "Just a tiny one! \n To help prevent bots and abuse, each claim transaction has a small fee of only 0.0001 Base ETH."
    },
    {
      question: "Are there claiming fees for Botta Referral Bonus tokens?",
      answer: "Nope! \n Since you’ve already claimed your initial allocation and proven you’re not a bot, there’s no fee for referral bonus claims."
    },
    {
      question: "What blockchain is Botta built on?",
      answer: "Botta is built on Base as an ERC-20 token, giving it full compatibility with the vast DeFi ecosystem. \n We’re also exploring multi-chain solutions to bring even more flexibility and utility to our users."
    },
    {
      question: "Can I claim my Botta tokens anytime?",
      answer: "Absolutely! Your earned tokens are yours to keep. \n Token transfers and trading will unlock on the launch date, and the locking mechanism will be permanently disabled. We’ll always communicate this clearly in advance."
    },
    {
      question: "What's the total supply of Botta tokens?",
      answer: "The total supply is capped at 100 billion Botta tokens. \n Any unclaimed tokens from the initial distribution will be burned to reduce supply."
    },
    {
      question: "How can I stay updated?",
      answer: "Follow our official social media channels. \n Join our Discord, subscribe to Telegram announcements. \n Follow us on X (Twitter). \n Check our website regularly for the latest news and updates."
    },
  ];

  const toggleFAQ = (index: number) => {
    setOpenFAQ(openFAQ === index ? null : index);
  };

  return (
    <>
      <SEOStructuredData 
        page="faqs" 
        title="FAQs - Botta" 
        description="Find comprehensive answers to frequently asked questions about Botta. Learn about our platform, token rewards, X integration, community features, and how to get started earning." 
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
        <main className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-16">
            <h1 className="text-6xl font-bold text-bright-cyan tracking-wider title-font mb-6 bouncing-title">
              <Image 
                  src="/images/logo.png" 
                  alt="Botta Logo" 
                  width={80} 
                  height={80} 
                  className="inline-block w-[1em] h-[1em] object-contain mr-2 bounce-char" 
                  placeholder="blur"
                  blurDataURL="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAIAAoDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAv/xAAhEAACAQMDBQAAAAAAAAAAAAABAgMABAUGIWGRkqGx0f/EABUBAQEAAAAAAAAAAAAAAAAAAAMF/8QAGhEAAgIDAAAAAAAAAAAAAAAAAAECEgMRkf/aAAwDAQACEQMRAD8AltJagyeH0AthI5xdrLcNM91BF5pX2HaH9bcfaSXWGaRmknyJckliyjqTzSlT54b6bk+h0R//2Q=="
                  quality={95}
                /><span className="bounce-char">F</span><span className="bounce-char">.</span><span className="bounce-char">A</span><span className="bounce-char">.</span><span className="bounce-char">Q</span><span className="bounce-char">s</span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-300 max-w-3xl mx-auto mb-4">
              Find answers to the most frequently asked questions about Botta. Can&apos;t find what you&apos;re looking for? Reach out to the community.
            </p>
            <p className="text-lg text-yellow-400 max-w-3xl mx-auto mb-8 sm:mb-0 token-address">
              Token Address: 0x5E75E70ca0C232Af30aD9A7Cc679998588191b06
            </p>
          </div>



          {/* FAQ Accordion */}
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full px-6 py-4 text-left flex justify-between items-center hover:bg-gray-800/50 transition-colors duration-200"
                >
                  <h3 className="text-lg font-semibold text-white pr-4">{faq.question}</h3>
                  <svg
                    className={`w-5 h-5 text-gray-400 transform transition-transform duration-200 ${
                      openFAQ === index ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {openFAQ === index && (
                  <div className="px-6 pb-4">
                    <p className="text-gray-300 leading-relaxed whitespace-pre-line">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Contact Support */}
          <div className="mt-16 text-center">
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
                <h2 className="text-3xl font-bold text-white mb-4 group-hover:text-blue-100 transition-colors duration-300">
                  <span className="bg-gradient-to-r from-white via-blue-100 to-purple-100 bg-clip-text text-transparent group-hover:from-blue-100 group-hover:via-white group-hover:to-indigo-100 transition-all duration-500">
                    Still Have Questions?
                  </span>
                </h2>
                <p className="text-gray-200 mb-8 max-w-2xl mx-auto leading-relaxed group-hover:text-gray-100 transition-colors duration-300">
                  The community is here to help! Join us on Discord, follow our Telegram announcements, or connect with us on X (Twitter) for assistance.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  {/* Discord Link */}
                  <a href="https://discord.com/invite/ajm7xKUPNe" target="_blank" rel="noopener noreferrer" className="group relative inline-flex items-center justify-center px-6 py-3 text-base font-bold text-white transition-all duration-300 ease-in-out transform bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 rounded-xl shadow-lg hover:shadow-2xl hover:shadow-blue-500/25 hover:scale-105 hover:from-blue-500 hover:via-purple-500 hover:to-indigo-500 focus:outline-none focus:ring-4 focus:ring-blue-500/50 active:scale-95">
                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-blue-400 via-purple-400 to-indigo-400 rounded-xl blur opacity-30 group-hover:opacity-50 transition-opacity duration-300"></span>
                    <span className="relative flex items-center gap-2">
                      <svg className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                      </svg>
                      Discord
                    </span>
                  </a>
                  
                  {/* Telegram Link */}
                  <a href="https://t.me/Botta_Announcements" target="_blank" rel="noopener noreferrer" className="group relative inline-flex items-center justify-center px-6 py-3 text-base font-bold text-white transition-all duration-300 ease-in-out transform bg-gradient-to-r from-cyan-600 via-blue-600 to-cyan-600 rounded-xl shadow-lg hover:shadow-2xl hover:shadow-cyan-500/25 hover:scale-105 hover:from-cyan-500 hover:via-blue-500 hover:to-cyan-500 focus:outline-none focus:ring-4 focus:ring-cyan-500/50 active:scale-95">
                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-cyan-400 via-blue-400 to-cyan-400 rounded-xl blur opacity-30 group-hover:opacity-50 transition-opacity duration-300"></span>
                    <span className="relative flex items-center gap-2">
                      <svg className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12a12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472c-.18 1.898-.962 6.502-1.36 8.627c-.168.9-.499 1.201-.82 1.23c-.696.065-1.225-.46-1.9-.902c-1.056-.693-1.653-1.124-2.678-1.8c-1.185-.78-.417-1.21.258-1.91c.177-.184 3.247-2.977 3.307-3.23c.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345c-.48.33-.913.49-1.302.48c-.428-.008-1.252-.241-1.865-.44c-.752-.245-1.349-.374-1.297-.789c.027-.216.325-.437.893-.663c3.498-1.524 5.83-2.529 6.998-3.014c3.332-1.386 4.025-1.627 4.476-1.635z"/>
                      </svg>
                      Telegram
                    </span>
                  </a>
                  
                  {/* X (Twitter) Link */}
                  <a href="https://x.com/BottaCoin" target="_blank" rel="noopener noreferrer" className="group relative inline-flex items-center justify-center px-6 py-3 text-base font-bold text-white transition-all duration-300 ease-in-out transform bg-gradient-to-r from-gray-700 via-gray-800 to-black rounded-xl shadow-lg hover:shadow-2xl hover:shadow-gray-500/25 hover:scale-105 hover:from-gray-600 hover:via-gray-700 hover:to-gray-900 focus:outline-none focus:ring-4 focus:ring-gray-500/50 active:scale-95">
                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-gray-600 via-gray-700 to-gray-800 rounded-xl blur opacity-30 group-hover:opacity-50 transition-opacity duration-300"></span>
                    <span className="relative flex items-center gap-2">
                      <svg className="w-5 h-5 transition-transform duration-300 group-hover:rotate-12" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18.244 2.25h3.308l-7.227 8.26l8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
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