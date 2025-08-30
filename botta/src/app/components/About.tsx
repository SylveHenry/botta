"use client";
import { useEffect } from "react";

export default function About() {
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
          What is BOTTA
        </h2>
        
        {/* Content */}
        <div className="bg-gray-900/50 backdrop-blur-sm border border-gray-700 rounded-lg p-8 hover:bg-gray-800/60 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300">
          <p className="text-lg sm:text-xl text-gray-300 leading-relaxed">
            Botta is a Social layer, fun and rewarding community meme coin created to celebrate the amazing energy of the crypto community!
          </p>
          <p className="text-lg sm:text-xl text-gray-300 leading-relaxed mt-4">
            Our mission is to recognize and reward the social interactions, collaborations, and hype that keep the crypto world buzzing and alive.
          </p>
          <p className="text-lg sm:text-xl text-gray-300 leading-relaxed mt-4">
            $BOTTA as a meme coin is designed specifically for fun and entertainment purposes only.

          </p>
        </div>
      </div>
    </section>
  );
}