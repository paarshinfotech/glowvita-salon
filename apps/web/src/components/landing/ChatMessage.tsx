"use client";

import React from "react";
import { Sparkles, User } from "lucide-react";

export interface MessageItem {
  id: string;
  role: "user" | "bot";
  text: string;
  time?: string;
}

interface ChatMessageProps {
  message: MessageItem;
}

export const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.role === "user";

  // Formatter to render **text** as bold <strong> tags, and partner links as bold clickable links
  const renderFormattedText = (rawText: string) => {
    // Split by **bold** markdown patterns or URL patterns
    const parts = rawText.split(/(\*\*[^*]+\*\*|partners\.glowvitasalon\.com[^\s]*)/g);

    return parts.map((part, index) => {
      if (!part) return null;

      // Handle **bold** blocks
      if (part.startsWith("**") && part.endsWith("**")) {
        const cleanContent = part.slice(2, -2);
        if (cleanContent.includes("partners.glowvitasalon.com")) {
          const href = cleanContent.startsWith("http") ? cleanContent : `https://${cleanContent}`;
          return (
            <a
              key={index}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline text-[#422A3C] hover:opacity-80"
            >
              {cleanContent}
            </a>
          );
        }
        return (
          <strong key={index} className="font-semibold text-gray-900">
            {cleanContent}
          </strong>
        );
      }

      // Handle raw partners link if not enclosed in **
      if (part.includes("partners.glowvitasalon.com")) {
        const href = part.startsWith("http") ? part : `https://${part}`;
        return (
          <a
            key={index}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold underline text-[#422A3C] hover:opacity-80"
          >
            {part}
          </a>
        );
      }

      return part.replace(/\*/g, ""); // strip any leftover stray asterisks
    });
  };

  return (
    <div
      className={`flex items-end gap-2 my-2.5 transition-all ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#422A3C] to-[#6E425E] text-amber-200 flex items-center justify-center flex-shrink-0 shadow-sm border border-amber-200/20">
          <Sparkles className="w-3.5 h-3.5" />
        </div>
      )}

      <div
        className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed shadow-sm ${
          isUser
            ? "bg-[#422A3C] text-white rounded-br-xs"
            : "bg-gray-100 text-gray-800 rounded-bl-xs border border-gray-200/70"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">
          {renderFormattedText(message.text)}
        </p>
        {message.time && (
          <span
            className={`block text-[10px] mt-1 text-right ${
              isUser ? "text-gray-300" : "text-gray-400"
            }`}
          >
            {message.time}
          </span>
        )}
      </div>

      {isUser && (
        <div className="w-7 h-7 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center flex-shrink-0 text-xs">
          <User className="w-3.5 h-3.5" />
        </div>
      )}
    </div>
  );
};
