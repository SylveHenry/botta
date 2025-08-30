"use client";
import { useState, useEffect } from "react";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export default function Countdown() {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const targetDate = new Date('2025-09-25T13:00:00.000Z'); // September 25, 2025, 1:00 PM UTC

    const calculateTimeLeft = () => {
      const now = new Date().getTime();
      const difference = targetDate.getTime() - now;

      if (difference > 0) {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);

        setTimeLeft({ days, hours, minutes, seconds });
      } else {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, []);

  if (!mounted) {
    return null;
  }

  const timeUnits = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hours', value: timeLeft.hours },
    { label: 'Minutes', value: timeLeft.minutes },
    { label: 'Seconds', value: timeLeft.seconds },
  ];

  return (
    <div className="countdown-container">
      <div className="countdown-background">
        <div className="countdown-particle countdown-particle-1"></div>
        <div className="countdown-particle countdown-particle-2"></div>
        <div className="countdown-particle countdown-particle-3"></div>
      </div>
      
      <div className="countdown-content">
        <div className="text-lg text-yellow-400 text-center token-address-countdown" style={{
          marginBottom: '16px'
        }}>
          Token Address: 0x5E75E70ca0C232Af30aD9A7Cc679998588191b06
        </div>
        
        <h2 className="countdown-title">
          <span className="countdown-char">L</span>
          <span className="countdown-char">I</span>
          <span className="countdown-char">S</span>
          <span className="countdown-char">T</span>
          <span className="countdown-char">I</span>
          <span className="countdown-char">N</span>
          <span className="countdown-char">G</span>
          <span className="countdown-spacer"></span>
          <span className="countdown-char">I</span>
          <span className="countdown-char">N</span>
          <span className="countdown-char">.</span>
          <span className="countdown-char">.</span>
          <span className="countdown-char">.</span>
        </h2>
        
        <div className="countdown-timer">
          {timeUnits.map((unit) => (
            <div key={unit.label} className="countdown-unit">
              <div className="flip-card">
                <div className="flip-card-inner">
                  <div className="flip-card-front">
                    <div className="countdown-number">
                      {unit.value.toString().padStart(2, '0')}
                    </div>
                  </div>
                  <div className="flip-card-back">
                    <div className="countdown-number">
                      {unit.value.toString().padStart(2, '0')}
                    </div>
                  </div>
                </div>
                <div className="flip-card-divider"></div>
              </div>
              <div className="countdown-label">{unit.label}</div>
            </div>
          ))}
        </div>
        
        <div className="countdown-subtitle">
          September 25, 2025 • 1:00 PM UTC
        </div>
      </div>
    </div>
  );
}