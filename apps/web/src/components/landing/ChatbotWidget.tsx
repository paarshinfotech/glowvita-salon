"use client";

import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles, Loader2, RefreshCw } from "lucide-react";
import { ChatMessage, MessageItem } from "./ChatMessage";

const INITIAL_GREETING: MessageItem = {
  id: "greeting",
  role: "bot",
  text: "Welcome to GlowVita Salon! ✨\n\nI'm your virtual assistant, here to help with salon services, beauty products, offers, pricing, bookings, and partner registration.",
  time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
};

const SUGGESTED_QUESTIONS = [
  "How do I book an appointment?",
  "What services are available?",
  "How to join as a salon partner?",
  "Are there any offers?",
];

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<MessageItem[]>([INITIAL_GREETING]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Auto scroll to latest message
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg: MessageItem = {
      id: Date.now().toString(),
      role: "user",
      text,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputMessage("");
    setIsLoading(true);

    try {
      // Build history payload without the greeting message
      const historyPayload = newMessages
        .filter((m) => m.id !== "greeting")
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
        }),
      });

      const data = await res.json();
      const botReply = data?.reply || "I'm having trouble processing that right now. Please try again or check our /salons page!";

      const botMsg: MessageItem = {
        id: (Date.now() + 1).toString(),
        role: "bot",
        text: botReply,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error("Chat error:", err);
      const errMsg: MessageItem = {
        id: (Date.now() + 1).toString(),
        role: "bot",
        text: "I'm having trouble connecting right now. Please check your internet or try asking again in a moment!",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const resetChat = () => {
    setMessages([
      {
        ...INITIAL_GREETING,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <div className="fixed bottom-6 right-6 z-[9999] print:hidden">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-label={isOpen ? "Close GlowVita Assistant" : "Open GlowVita Assistant"}
          className="relative group flex items-center justify-center w-14 h-14 rounded-full shadow-2xl transition-all duration-300 transform hover:scale-105 active:scale-95 focus:outline-none focus:ring-4 focus:ring-purple-300"
          style={{ backgroundColor: "#422A3C" }}
        >
          {isOpen ? (
            <X className="w-6 h-6 text-amber-200 transition-transform duration-200" />
          ) : (
            <>
              <MessageSquare className="w-6 h-6 text-amber-200 transition-transform duration-200 group-hover:scale-110" />
              {/* Pulsing online indicator */}
              <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white"></span>
              </span>
            </>
          )}
        </button>
      </div>

      {/* Chat Window */}
      {isOpen && (
        <div
          role="dialog"
          aria-labelledby="chatbot-heading"
          className="fixed bottom-24 right-4 sm:right-6 z-[9999] w-[calc(100vw-2rem)] sm:w-[380px] h-[520px] max-h-[80vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-gray-200/80 overflow-hidden transition-all duration-200 animate-in fade-in slide-in-from-bottom-5"
        >
          {/* Header */}
          <div
            className="flex items-center justify-between px-4 py-3.5 text-white"
            style={{ backgroundColor: "#422A3C" }}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-amber-200 border border-amber-200/30">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 id="chatbot-heading" className="text-sm font-semibold text-amber-100 flex items-center gap-1.5">
                  GlowVita Assistant
                </h3>
                <p className="text-[11px] text-gray-200 flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  Online • Instant answers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetChat}
                title="Restart chat"
                className="p-1.5 text-gray-300 hover:text-white rounded-full hover:bg-white/10 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-gray-300 hover:text-white rounded-full hover:bg-white/10 transition-colors"
                aria-label="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto px-4 py-3 bg-gradient-to-b from-purple-50/20 via-white to-white">
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} />
            ))}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex items-center gap-2 my-2">
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#422A3C] to-[#6E425E] text-amber-200 flex items-center justify-center flex-shrink-0">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <div className="bg-gray-100 border border-gray-200 text-gray-500 rounded-2xl rounded-bl-xs px-3.5 py-2 text-xs flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#422A3C]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Quick Questions (shown when conversation is fresh) */}
          {messages.length <= 2 && !isLoading && (
            <div className="px-3 py-2 bg-gray-50/80 border-t border-gray-100 flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(q)}
                  className="text-[11px] bg-white hover:bg-purple-50 text-gray-700 hover:text-[#422A3C] border border-gray-200 hover:border-[#422A3C]/40 rounded-full px-2.5 py-1 transition-all text-left truncate max-w-full"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div className="p-3 bg-white border-t border-gray-200">
            <div className="flex items-center gap-2 bg-gray-100 rounded-full px-3.5 py-1.5 focus-within:ring-2 focus-within:ring-[#422A3C]/50 transition-all border border-gray-200">
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about salons, services..."
                className="flex-1 bg-transparent text-xs sm:text-sm text-gray-800 placeholder-gray-400 focus:outline-none"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isLoading}
                className={`p-1.5 rounded-full transition-all ${inputMessage.trim() && !isLoading
                  ? "bg-[#422A3C] text-amber-200 hover:opacity-90 cursor-pointer shadow-sm"
                  : "text-gray-400 cursor-not-allowed"
                  }`}
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[10px] text-gray-400 text-center mt-1.5">
              Powered by GlowVita AI
            </p>
          </div>
        </div>
      )}
    </>
  );
}
