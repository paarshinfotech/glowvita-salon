"use client";

import React, { useState } from "react";

const FixedBookmark = () => {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) {
    return null;
  }

  return (
    <div className="fixed bottom-6 right-0 z-50">
      <div className="flex flex-col items-end space-y-2">
        {/* Social Media Links */}
        <div
          className="flex flex-col gap-3 border border-border rounded-tl-2xl rounded-bl-2xl shadow-lg py-5 px-2 w-14"
          style={{ backgroundColor: "#E5CEE9" }}
        >
          <a
            href="https://www.instagram.com/glowvitasalon?igsh=MXNneTdjMHo4dzNwdA=="
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 flex items-center justify-center transition-all duration-300 hover:scale-110"
            aria-label="Instagram"
          >
            <img
              src="/images/Frame 2.png"
              alt="Instagram"
              className="w-10 h-10 object-contain"
            />
          </a>
          <a
            href="https://www.linkedin.com/company/glowvitasalon/"
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 flex items-center justify-center transition-all duration-300 hover:scale-110"
            aria-label="LinkedIn"
          >
            <img
              src="/images/Frame 3.png"
              alt="LinkedIn"
              className="w-10 h-10 object-contain"
            />
          </a>
          <a
            href="https://www.facebook.com/glowvitasalon"
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 flex items-center justify-center transition-all duration-300 hover:scale-110"
            aria-label="Facebook"
          >
            <span className="w-[34px] h-[34px] rounded-full bg-[#5B2B5C] shadow-md flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                <path
                  d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z"
                  fill="#FFFFFF"
                />
              </svg>
            </span>
          </a>
          <a
            href="https://www.youtube.com/@glowvitasalon"
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 flex items-center justify-center transition-all duration-300 hover:scale-110"
            aria-label="YouTube"
          >
            <span className="w-[34px] h-[34px] rounded-full bg-[#5B2B5C] shadow-md flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
                <rect x="2" y="5" width="20" height="14" rx="4.5" fill="#FFFFFF" />
                <polygon points="10,9 10,15 15.5,12" fill="#5B2B5C" />
              </svg>
            </span>
          </a>
        </div>
      </div>
    </div>
  );
};

export default FixedBookmark;