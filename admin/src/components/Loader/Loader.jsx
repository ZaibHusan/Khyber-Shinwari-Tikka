import React from "react";
import "./Loader.css";

export default function Loader({ fullScreen = true, label = "Preparing your kitchen..." }) {
  return (
    <div className={`loader-wrap ${fullScreen ? "loader-fullscreen" : ""}`}>
      <div className="loader-stage">

        {/* Rotating orbit rings */}
        <div className="loader-orbit loader-orbit-outer">
          <span className="loader-orbit-dot" />
        </div>
        <div className="loader-orbit loader-orbit-inner">
          <span className="loader-orbit-dot" />
        </div>

        {/* Center flame / tikka icon */}
        <div className="loader-core">
          <svg
            className="loader-flame"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12 2C12 2 9 6 9 9C9 10.5 9.8 11.5 11 12C10.4 10.6 10.6 9 12 8C13.4 9 13.6 10.6 13 12C14.2 11.5 15 10.5 15 9C15 6 12 2 12 2Z"
              fill="url(#flameGrad)"
            />
            <path
              d="M12 22C16.4 22 19 19.2 19 15.5C19 12.4 17 10 15 8.5C15.6 10 15.4 11.5 14.5 12.5C14.5 10.5 13.5 9 12 8C10.5 9 9.5 10.5 9.5 12.5C8.6 11.5 8.4 10 9 8.5C7 10 5 12.4 5 15.5C5 19.2 7.6 22 12 22Z"
              fill="url(#flameGrad2)"
              opacity="0.85"
            />
            <defs>
              <linearGradient id="flameGrad" x1="12" y1="2" x2="12" y2="22">
                <stop offset="0%" stopColor="#fbbf24" />
                <stop offset="100%" stopColor="#e63946" />
              </linearGradient>
              <linearGradient id="flameGrad2" x1="12" y1="8" x2="12" y2="22">
                <stop offset="0%" stopColor="#f97316" />
                <stop offset="100%" stopColor="#b91c1c" />
              </linearGradient>
            </defs>
          </svg>

          {/* Pulsing glow behind icon */}
          <span className="loader-pulse" />
        </div>
      </div>

      {/* Brand text */}
      <div className="loader-text">
        <strong>KHYBER SHINWARI</strong>
        <span className="loader-sub">{label}</span>
      </div>

      {/* Animated dots */}
      <div className="loader-dots">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}