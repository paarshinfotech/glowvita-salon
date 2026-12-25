"use client";

import React, { useState, useRef, useEffect, useCallback, forwardRef, useImperativeHandle, useMemo } from "react";
import { Input } from "@repo/ui/input";
import { Textarea } from "@repo/ui/textarea";
import {
  Type, Image as ImageIcon, Download, Save, Trash2, Move, AlignLeft, AlignCenter, AlignRight,
  MousePointer2, Pencil, Square, Circle, Triangle, Star, Minus, ArrowRight, Table2,
  PenTool, Undo2, Redo2, Copy, Layers, ArrowUp, ArrowDown, Lock, Unlock,
  Sparkles, Heart, Crown, Gift, Tag, Percent, Phone, MapPin, Calendar, Clock,
  Instagram, MessageCircle, Award, Flame, Flower2, Scissors, ZoomIn, ZoomOut,
  Bold, Italic, Underline, FlipHorizontal, FlipVertical, X, Plus, Palette, Maximize2,
  Diamond, Hexagon, Octagon, Sparkle, MessageSquare, Bookmark,
  Facebook, Youtube, Linkedin, Twitter, Globe, Mail, Share2, Zap, ThumbsUp, Users, Bell, ShieldCheck,
  Snowflake, Moon, Sun, Cake, Music, Gem, PartyPopper, TreePine
} from "lucide-react";
import { toast } from "sonner";

// Google Fonts to load (includes premium, display, script & Marathi/Devanagari fonts)
const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?" +
  "family=Poppins:wght@400;700&family=Montserrat:wght@400;700&family=Inter:wght@400;700" +
  "&family=Raleway:wght@400;700&family=Nunito:wght@400;700&family=Lato:wght@400;700" +
  "&family=Outfit:wght@400;700&family=DM+Sans:wght@400;700&family=Josefin+Sans:wght@400;700" +
  "&family=Quicksand:wght@400;700&family=Rubik:wght@400;700" +
  "&family=Playfair+Display:wght@400;700&family=Lora:wght@400;700&family=Cormorant+Garamond:wght@400;700" +
  "&family=EB+Garamond:wght@400;700&family=Libre+Baskerville:wght@400;700&family=Merriweather:wght@400;700" +
  "&family=Crimson+Text:wght@400;700" +
  "&family=Bebas+Neue&family=Oswald:wght@400;700&family=Righteous" +
  "&family=Fredoka+One&family=Boogaloo&family=Acme" +
  "&family=Lilita+One&family=Black+Han+Sans" +
  "&family=Dancing+Script:wght@400;700&family=Pacifico&family=Great+Vibes" +
  "&family=Sacramento&family=Satisfy&family=Cookie" +
  "&family=Caveat:wght@400;700&family=Kaushan+Script&family=Courgette" +
  "&family=Mukta:wght@400;700&family=Khand:wght@400;700&family=Yatra+One" +
  "&family=Rozha+One&family=Noto+Sans+Devanagari:wght@400;700&family=Tiro+Devanagari+Sanskrit" +
  "&display=swap";

const CANVAS_PRESETS = [
  { label: "Square (1:1)", w: 680, h: 680 },
  { label: "Portrait (4:5)", w: 640, h: 800 },
  { label: "Story / Reel (9:16)", w: 540, h: 960 },
  { label: "Landscape (16:9)", w: 800, h: 450 },
  { label: "Standard (680×500)", w: 680, h: 500 },
];

const EXTRA_PROPS = [
  "name",
  "customType",
  "tableData",
  "selectable",
  "evented",
  "lockMovementX",
  "lockMovementY",
  "lockScalingX",
  "lockScalingY",
  "lockRotation",
  "hasBorders",
  "hasControls",
  "hoverCursor",
  "strokeUniform",
  "_originalSrc",
];

// Curated vector SVG icons for salon & social media posts
const VECTOR_ICONS: { id: string; label: string; category?: "festival" | "other"; Icon: any; svg: string }[] = [
  {
    id: "scissors",
    label: "Scissors",
    Icon: Scissors,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`
  },
  {
    id: "sparkles",
    label: "Sparkles",
    Icon: Sparkles,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z"/></svg>`
  },
  {
    id: "heart",
    label: "Heart",
    Icon: Heart,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`
  },
  {
    id: "crown",
    label: "Crown",
    Icon: Crown,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M2 19h20v2H2v-2zm0-3l2-11 5 4 3-6 3 6 5-4 2 11H2z"/></svg>`
  },
  {
    id: "gift",
    label: "Gift",
    Icon: Gift,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>`
  },
  {
    id: "tag",
    label: "Offer Tag",
    Icon: Tag,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`
  },
  {
    id: "percent",
    label: "Discount",
    Icon: Percent,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>`
  },
  {
    id: "phone",
    label: "Phone",
    Icon: Phone,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2z"/></svg>`
  },
  {
    id: "mappin",
    label: "Location",
    Icon: MapPin,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>`
  },
  {
    id: "calendar",
    label: "Calendar",
    Icon: Calendar,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`
  },
  {
    id: "clock",
    label: "Clock",
    Icon: Clock,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`
  },
  {
    id: "instagram",
    label: "Instagram",
    Icon: Instagram,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>`
  },
  {
    id: "message",
    label: "Chat",
    Icon: MessageCircle,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>`
  },
  {
    id: "award",
    label: "Award",
    Icon: Award,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>`
  },
  {
    id: "flame",
    label: "Trending",
    Icon: Flame,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z"/></svg>`
  },
  {
    id: "flower",
    label: "Spa / Floral",
    Icon: Flower2,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5"/></svg>`
  },
  {
    id: "facebook",
    label: "Facebook Logo",
    Icon: Facebook,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>`
  },
  {
    id: "youtube",
    label: "YouTube Logo",
    Icon: Youtube,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="#111827"/></svg>`
  },
  {
    id: "twitter",
    label: "Twitter / X Logo",
    Icon: Twitter,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"/></svg>`
  },
  {
    id: "linkedin",
    label: "LinkedIn Logo",
    Icon: Linkedin,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>`
  },
  {
    id: "whatsapp",
    label: "WhatsApp Logo",
    Icon: Phone,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21"/><path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/></svg>`
  },
  {
    id: "globe",
    label: "Website",
    Icon: Globe,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`
  },
  {
    id: "mail",
    label: "Email",
    Icon: Mail,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><polyline points="22,6 12,13 2,6"/></svg>`
  },
  {
    id: "share",
    label: "Share",
    Icon: Share2,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`
  },
  {
    id: "verified",
    label: "Verified Badge",
    Icon: ShieldCheck,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`
  },
  {
    id: "zap",
    label: "Flash Sale",
    Icon: Zap,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
  },
  {
    id: "thumbsup",
    label: "Like / Top Rated",
    Icon: ThumbsUp,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2h0a3.13 3.13 0 0 1 3 3.88Z"/></svg>`
  },
  {
    id: "bookmark",
    label: "Save / Bookmark",
    Icon: Bookmark,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>`
  },
  {
    id: "bell",
    label: "Notification",
    Icon: Bell,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`
  },
  {
    id: "users",
    label: "Team / Clients",
    Icon: Users,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`
  },
  // Festival & Celebration Icons
  {
    id: "christmastree",
    label: "Xmas Tree",
    category: "festival",
    Icon: TreePine,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M12 2 6.5 9h3L5 15h4l-2 4h10l-2-4h4l-4.5-6h3L12 2zm-1 17h2v3h-2v-3z"/></svg>`
  },
  {
    id: "santahat",
    label: "Santa Hat",
    category: "festival",
    Icon: Crown,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16c0-5.5 3.5-10 8-11 3.5 1 6 4.5 6 8v3"/><rect x="3" y="16" width="16" height="4" rx="2"/><circle cx="19" cy="11" r="2"/></svg>`
  },
  {
    id: "snowman",
    label: "Snowman",
    category: "festival",
    Icon: Sparkles,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3"/><circle cx="12" cy="16" r="5"/><path d="M9 5h6"/><path d="M10 3h4v2h-4z"/><circle cx="11" cy="7.5" r=".5" fill="#111827"/><circle cx="13" cy="7.5" r=".5" fill="#111827"/></svg>`
  },
  {
    id: "snowflake",
    label: "Snowflake",
    category: "festival",
    Icon: Snowflake,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/></svg>`
  },
  {
    id: "ornament",
    label: "Xmas Bauble",
    category: "festival",
    Icon: Gift,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="7"/><path d="M9 7h6v2H9z"/><path d="M12 3v4"/><path d="M6 14h12"/></svg>`
  },
  {
    id: "jinglebell",
    label: "Jingle Bell",
    category: "festival",
    Icon: Bell,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/><circle cx="12" cy="3" r="1"/></svg>`
  },
  {
    id: "candycane",
    label: "Candy Cane",
    category: "festival",
    Icon: Sparkles,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2.5" stroke-linecap="round"><path d="M15 21V9a4 4 0 0 0-8 0v1"/></svg>`
  },
  {
    id: "stocking",
    label: "Xmas Sock",
    category: "festival",
    Icon: Gift,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8v4H8z"/><path d="M9 7v6l-3.5 3.5a2.5 2.5 0 0 0 3.5 3.5L15 15V7"/></svg>`
  },
  {
    id: "wreath",
    label: "Xmas Wreath",
    category: "festival",
    Icon: Flower2,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2.5"><circle cx="12" cy="13" r="7"/><path d="M9 5l3 2 3-2"/></svg>`
  },
  {
    id: "diya",
    label: "Diya / Lamp",
    category: "festival",
    Icon: Flame,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M12 2c1.5 2.2 2.5 3.8 2.5 5.2A2.5 2.5 0 0 1 12 9.7a2.5 2.5 0 0 1-2.5-2.5C9.5 5.8 10.5 4.2 12 2zm-8 10h16c0 4.2-3.6 7-8 7s-8-2.8-8-7zm4 8h8v2H8v-2z"/></svg>`
  },
  {
    id: "partypopper",
    label: "New Year",
    category: "festival",
    Icon: PartyPopper,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.8 11.3 2 22l10.7-3.79"/><path d="M4 3h.01"/><path d="M22 8h.01"/><path d="M15 2h.01"/><path d="M22 20h.01"/><path d="m14 10 5-5"/><path d="m11 13 6 6"/></svg>`
  },
  {
    id: "moonstar",
    label: "Eid Moon",
    category: "festival",
    Icon: Moon,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="#111827"><path d="M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/><polygon points="19 2 19.7 3.8 21.5 4.5 19.7 5.2 19 7 18.3 5.2 16.5 4.5 18.3 3.8 19 2"/></svg>`
  },
  {
    id: "sunfest",
    label: "Sun / Glow",
    category: "festival",
    Icon: Sun,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`
  },
  {
    id: "cake",
    label: "Cake",
    category: "festival",
    Icon: Cake,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><path d="M2 21h20"/><path d="M7 8v3"/><path d="M12 8v3"/><path d="M17 8v3"/></svg>`
  },
  {
    id: "gem",
    label: "Bridal Gem",
    category: "festival",
    Icon: Gem,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/></svg>`
  },
  {
    id: "music",
    label: "Sangeet",
    category: "festival",
    Icon: Music,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`
  },
  {
    id: "rangoli",
    label: "Rangoli",
    category: "festival",
    Icon: Sparkles,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/><line x1="18.4" y1="5.6" x2="5.6" y2="18.4"/></svg>`
  },
  {
    id: "fireworks",
    label: "Fireworks",
    category: "festival",
    Icon: Sparkles,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round"><line x1="12" y1="2" x2="12" y2="7"/><line x1="12" y1="17" x2="12" y2="22"/><line x1="2" y1="12" x2="7" y2="12"/><line x1="17" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="8.5" y2="8.5"/><line x1="15.5" y1="15.5" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="15.5" y2="8.5"/><line x1="8.5" y1="15.5" x2="4.9" y2="19.1"/><circle cx="12" cy="12" r="2" fill="#111827"/></svg>`
  },
];

interface TableData {
  rows: number;
  cols: number;
  cells: string[][];
  headerBg: string;
  cellBg: string;
  borderColor: string;
  textColor: string;
  headerTextColor: string;
  colWidth: number;
  rowHeight: number;
}

interface CanvasTemplateEditorProps {
  initialImage?: string;
  initialJsonData?: any;
  onSaveTemplate?: (data: { jsonData: any; previewImage: string }) => void;
  width?: number;
  height?: number;
  businessName?: string;
}

export interface CanvasTemplateEditorRef {
  applyDesign: () => { jsonData: any; previewImage: string | null } | null;
}

type ToolTab = "select" | "text" | "shapes" | "icons" | "lines" | "draw" | "table" | "layers" | "canvas";

// Convert a single URL to a data URL (avoids CORS taint on canvas)
async function urlToDataUrl(src: string): Promise<string> {
  if (!src || src.startsWith("data:")) return src;

  let normalizedSrc = src;
  if (src.startsWith("http")) {
    try {
      const u = new URL(src);
      if (u.pathname.includes("/uploads/")) {
        const uploadsIdx = u.pathname.indexOf("/uploads/");
        normalizedSrc = `${window.location.origin}${u.pathname.slice(uploadsIdx)}`;
      }
    } catch {
      normalizedSrc = src;
    }
  } else if (src.includes("/uploads/")) {
    const uploadsIdx = src.indexOf("/uploads/");
    normalizedSrc = `${window.location.origin}${src.slice(uploadsIdx)}`;
  } else if (src.startsWith("/")) {
    normalizedSrc = `${window.location.origin}${src}`;
  }

  const tryFetch = async (targetUrl: string) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(targetUrl, { mode: "cors", signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      return await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      clearTimeout(timeoutId);
      throw e;
    }
  };

  // For /uploads/ on live or localhost, try direct URL first and fall back to /api/local-image
  try {
    return await tryFetch(normalizedSrc);
  } catch {
      if (normalizedSrc.includes("/uploads/") || src.includes("/uploads/")) {
        try {
          const proxyUrl = `/api/local-image?url=${encodeURIComponent(absUrl)}`;
          const proxyUrl = `/api/local-image?url=${encodeURIComponent(normalizedSrc)}`;
          return await tryFetch(proxyUrl);
        } catch {
          // Fall through
        }
      }
      return absUrl;
      return normalizedSrc;
    }
  }

  async function preloadJsonImages(json: any): Promise<any> {
    if (!json) return json;
    const copy = JSON.parse(JSON.stringify(json));

    if (Array.isArray(copy.objects)) {
      copy.objects = await Promise.all(
        copy.objects.map(async (o: any) => {
          if (o.type === "image" && o.src) {
            o._originalSrc = o.src;
            o.src = await urlToDataUrl(o.src);
            delete o.crossOrigin;
          }
          return o;
        })
      );
    }

    if (copy.backgroundImage?.src) {
      copy._originalBgSrc = copy.backgroundImage.src;
      copy._extractedBgSrc = await urlToDataUrl(copy.backgroundImage.src);
      delete copy.backgroundImage;
    }

    return copy;
  }

  function buildTableGroup(fabLib: any, td: TableData, opts: { left?: number; top?: number; scaleX?: number; scaleY?: number; angle?: number } = {}) {
    const items: any[] = [];
    for (let r = 0; r < td.rows; r++) {
      for (let c = 0; c < td.cols; c++) {
        const isHeader = r === 0;
        const cellRect = new fabLib.Rect({
          left: c * td.colWidth,
          top: r * td.rowHeight,
          width: td.colWidth,
          height: td.rowHeight,
          fill: isHeader ? td.headerBg : td.cellBg,
          stroke: td.borderColor,
          strokeWidth: 1,
          originX: "left",
          originY: "top",
        });
        const cellVal = td.cells?.[r]?.[c] ?? "";
        const cellText = new fabLib.Textbox(cellVal, {
          left: c * td.colWidth + td.colWidth / 2,
          top: r * td.rowHeight + td.rowHeight / 2,
          width: td.colWidth - 10,
          fontSize: isHeader ? 13 : 12,
          fontWeight: isHeader ? "bold" : "normal",
          fontFamily: "Poppins",
          fill: isHeader ? td.headerTextColor : td.textColor,
          textAlign: "center",
          originX: "center",
          originY: "center",
        });
        items.push(cellRect, cellText);
      }
    }

    const grp = new fabLib.Group(items, {
      left: opts.left ?? 100,
      top: opts.top ?? 100,
      scaleX: opts.scaleX ?? 1,
      scaleY: opts.scaleY ?? 1,
      angle: opts.angle ?? 0,
      selectable: true,
      name: "Table",
      customType: "table",
      tableData: td,
    });
    return grp;
  }

  const CanvasTemplateEditor = forwardRef<CanvasTemplateEditorRef, CanvasTemplateEditorProps>(({
    initialImage, initialJsonData, onSaveTemplate, width = 680, height = 500, businessName
  }, ref) => {
    const [fab, setFab] = useState<any>(null);
    const [isReady, setIsReady] = useState(false);
    const [sel, setSel] = useState<any>(null);
    const [activeTool, setActiveTool] = useState<ToolTab>("select");
    const [iconFilter, setIconFilter] = useState<"all" | "festival" | "other">("all");
    const [cssScale, setCssScale] = useState(1);
    const [userZoom, setUserZoom] = useState<number>(1);
    const [canvasDims, setCanvasDims] = useState({ w: width, h: height });
    const [bgColor, setBgColor] = useState("#ffffff");
    const [canvasObjects, setCanvasObjects] = useState<any[]>([]);

    // Text properties
    const [text, setText] = useState("");
    const [fontSize, setFontSize] = useState(24);
    const [fill, setFill] = useState("#000000");
    const [textBgColor, setTextBgColor] = useState("");
    const [fontFamily, setFontFamily] = useState("Poppins");
    const [fontWeight, setFontWeight] = useState("normal");
    const [fontStyle, setFontStyle] = useState("normal");
    const [underline, setUnderline] = useState(false);
    const [textAlign, setTextAlign] = useState("center");
    const [charSpacing, setCharSpacing] = useState(0);

    // Generic / Shape / Line / Icon properties
    const [shapeFill, setShapeFill] = useState("#7c3aed");
    const [shapeTransparent, setShapeTransparent] = useState(false);
    const [strokeColor, setStrokeColor] = useState("#111827");
    const [strokeWidth, setStrokeWidth] = useState(2);
    const [opacity, setOpacity] = useState(1);
    const [cornerRadius, setCornerRadius] = useState(8);

    // Freehand Draw settings
    const [drawColor, setDrawColor] = useState("#111827");
    const [drawWidth, setDrawWidth] = useState(4);

    // Table creation settings
    const [newTableRows, setNewTableRows] = useState(3);
    const [newTableCols, setNewTableCols] = useState(3);
    const [selectedTableData, setSelectedTableData] = useState<TableData | null>(null);

    // Signature pad modal
    const [showSigModal, setShowSigModal] = useState(false);
    const [sigColor, setSigColor] = useState("#111827");
    const [sigWidth, setSigWidth] = useState(3);
    const sigCanvasRef = useRef<HTMLCanvasElement>(null);
    const sigDrawingRef = useRef(false);

    // Undo/Redo history
    const historyRef = useRef<string[]>([]);
    const historyIndexRef = useRef<number>(-1);
    const isRestoringRef = useRef<boolean>(false);
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);

    const mountRef = useRef<HTMLDivElement>(null);
    const wrapRef = useRef<HTMLDivElement>(null);
    const fcRef = useRef<any>(null);
    const bgOriginalUrlRef = useRef<string>("");

    const parsedJsonData = useMemo(() => {
      if (!initialJsonData) return null;
      if (typeof initialJsonData === "string") {
        try {
          return JSON.parse(initialJsonData);
        } catch (e) {
          console.error("Failed to parse initialJsonData string:", e);
          return null;
        }
      }
      return initialJsonData;
    }, [initialJsonData]);

    // Load Fabric
    useEffect(() => {
      import("fabric")
        .then((m) => setFab((m as any).fabric || (m as any).default || m))
        .catch(() => toast.error("Could not load design editor."));
    }, []);

    // Load Google Fonts
    useEffect(() => {
      if (typeof document === "undefined") return;
      const id = "gf-canvas-editor";
      if (!document.getElementById(id)) {
        const link = document.createElement("link");
        link.id = id;
        link.rel = "stylesheet";
        link.href = GOOGLE_FONTS_URL;
        document.head.appendChild(link);
      }
    }, []);

    const refreshLayerList = useCallback(() => {
      const c = fcRef.current;
      if (!c) return;
      const objs = (c.getObjects() as any[]).filter((o) => o.name !== "watermark");
      setCanvasObjects([...objs].reverse());
    }, []);

    const syncControls = useCallback((obj: any) => {
      if (!obj) {
        setSelectedTableData(null);
        return;
      }
      setOpacity(obj.opacity ?? 1);
      setStrokeColor(typeof obj.stroke === "string" ? obj.stroke : "#111827");
      setStrokeWidth(obj.strokeWidth ?? 0);

      if (obj.type === "textbox" || obj.type === "i-text" || obj.type === "text") {
        setText(obj.text ?? "");
        setFontSize(obj.fontSize ?? 24);
        setFill(typeof obj.fill === "string" ? obj.fill : "#000000");
        setTextBgColor(typeof obj.backgroundColor === "string" ? obj.backgroundColor : "");
        setFontFamily(obj.fontFamily ?? "Arial");
        setFontWeight(obj.fontWeight ?? "normal");
        setFontStyle(obj.fontStyle ?? "normal");
        setUnderline(Boolean(obj.underline));
        setTextAlign(obj.textAlign ?? "center");
        setCharSpacing(obj.charSpacing ?? 0);
        setSelectedTableData(null);
      } else if (obj.customType === "table" && obj.tableData) {
        setSelectedTableData(JSON.parse(JSON.stringify(obj.tableData)));
      } else {
        setSelectedTableData(null);
        const objFill = obj.fill;
        if (!objFill || objFill === "transparent" || objFill === "none") {
          setShapeTransparent(true);
        } else if (typeof objFill === "string") {
          setShapeTransparent(false);
          setShapeFill(objFill);
        }
        if (obj.type === "rect") {
          setCornerRadius(obj.rx ?? 0);
        }
      }
    }, []);

    // Auto-watermark: ensures glowvitasalon.com/vendor-name is always on canvas
    const ensureWatermark = useCallback((c: any, fabricLib: any) => {
      if (!c || !fabricLib) return;
      const existing = (c.getObjects() as any[]).find((o: any) => o.name === "watermark");
      if (existing) return;

      const vendorSlug = businessName
        ? businessName.trim().replace(/\s+/g, "-").toLowerCase()
        : "your-salon";
      const wmText = `glowvitasalon.com/${vendorSlug}`;

      const watermark = new fabricLib.Textbox(wmText, {
        left: c.getWidth() / 2,
        top: c.getHeight() - 30,
        fontSize: 16,
        fill: "#ffffff",
        textAlign: "center",
        fontFamily: "Poppins",
        fontWeight: "bold",
        originX: "center",
        originY: "center",
        selectable: false,
        evented: false,
        editable: false,
        lockMovementX: true,
        lockMovementY: true,
        lockScalingX: true,
        lockScalingY: true,
        lockRotation: true,
        hasBorders: false,
        hasControls: false,
        hoverCursor: "default",
        name: "watermark",
        opacity: 0.92,
      });

      watermark.set(
        "shadow",
        new fabricLib.Shadow({
          color: "rgba(0,0,0,0.7)",
          blur: 6,
          offsetX: 1,
          offsetY: 1,
        })
      );

      c.add(watermark);
      c.bringToFront(watermark);
    }, [businessName]);

    const pushHistory = useCallback(() => {
      const c = fcRef.current;
      if (!c || isRestoringRef.current) return;
      try {
        const snap = JSON.stringify(c.toJSON(EXTRA_PROPS));
        const stack = historyRef.current.slice(0, historyIndexRef.current + 1);
        if (stack[stack.length - 1] === snap) return;
        stack.push(snap);
        if (stack.length > 40) stack.shift();
        historyRef.current = stack;
        historyIndexRef.current = stack.length - 1;
        setCanUndo(historyIndexRef.current > 0);
        setCanRedo(false);
      } catch {
        // ignore history snapshot errors
      }
    }, []);

    const handleUndo = useCallback(() => {
      const c = fcRef.current;
      if (!c || !fab || historyIndexRef.current <= 0) return;
      isRestoringRef.current = true;
      historyIndexRef.current -= 1;
      const snap = JSON.parse(historyRef.current[historyIndexRef.current]);
      c.loadFromJSON(snap, () => {
        ensureWatermark(c, fab);
        c.renderAll();
        setSel(null);
        refreshLayerList();
        setCanUndo(historyIndexRef.current > 0);
        setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
        isRestoringRef.current = false;
      });
    }, [fab, ensureWatermark, refreshLayerList]);

    const handleRedo = useCallback(() => {
      const c = fcRef.current;
      if (!c || !fab || historyIndexRef.current >= historyRef.current.length - 1) return;
      isRestoringRef.current = true;
      historyIndexRef.current += 1;
      const snap = JSON.parse(historyRef.current[historyIndexRef.current]);
      c.loadFromJSON(snap, () => {
        ensureWatermark(c, fab);
        c.renderAll();
        setSel(null);
        refreshLayerList();
        setCanUndo(historyIndexRef.current > 0);
        setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
        isRestoringRef.current = false;
      });
    }, [fab, ensureWatermark, refreshLayerList]);

    // CSS scale
    const reScale = useCallback(() => {
      const w = wrapRef.current;
      if (!w) return;
      const aw = w.clientWidth - 40;
      const ah = w.clientHeight - 40;
      if (aw > 0 && ah > 0) {
        setCssScale(Math.min(aw / canvasDims.w, ah / canvasDims.h, 1));
      }
    }, [canvasDims.w, canvasDims.h]);

    useEffect(() => {
      const ro = new ResizeObserver(reScale);
      if (wrapRef.current) ro.observe(wrapRef.current);
      reScale();
      return () => ro.disconnect();
    }, [reScale]);

    // Sync drawing mode whenever activeTool / drawColor / drawWidth change
    useEffect(() => {
      const c = fcRef.current;
      if (!c || !fab) return;
      if (activeTool === "draw") {
        c.isDrawingMode = true;
        const brush = new fab.PencilBrush(c);
        brush.color = drawColor;
        brush.width = drawWidth;
        c.freeDrawingBrush = brush;
        c.discardActiveObject();
        setSel(null);
      } else {
        c.isDrawingMode = false;
      }
      c.renderAll();
    }, [activeTool, drawColor, drawWidth, fab]);

    // Build canvas
    useEffect(() => {
      if (!fab || !mountRef.current) return;

      if (fcRef.current) {
        try { fcRef.current.dispose(); } catch (_) { }
        fcRef.current = null;
      }

      const el = document.createElement("canvas");
      mountRef.current.innerHTML = "";
      mountRef.current.appendChild(el);

      const canvas = new fab.Canvas(el, {
        width: canvasDims.w,
        height: canvasDims.h,
        backgroundColor: "#ffffff",
        preserveObjectStacking: true,
      });
      fcRef.current = canvas;

      const attachEvents = () => {
        canvas.on("selection:created", (e: any) => {
          const o = e.selected?.[0];
          setSel(o ?? null);
          syncControls(o);
        });
        canvas.on("selection:updated", (e: any) => {
          const o = e.selected?.[0];
          setSel(o ?? null);
          syncControls(o);
        });
        canvas.on("selection:cleared", () => {
          setSel(null);
          setSelectedTableData(null);
        });
        canvas.on("text:changed", (e: any) => {
          if (e.target?.type === "textbox" || e.target?.type === "i-text") {
            setText(e.target.text ?? "");
          }
        });
        canvas.on("object:added", (e: any) => {
          if (e.target?.name === "watermark") return;
          const wm = (canvas.getObjects() as any[]).find((o: any) => o.name === "watermark");
          if (wm) canvas.bringToFront(wm);
          refreshLayerList();
          pushHistory();
        });
        canvas.on("object:removed", (e: any) => {
          if (e.target?.name === "watermark" && !isRestoringRef.current) {
            setTimeout(() => ensureWatermark(canvas, fab), 0);
          } else {
            refreshLayerList();
            pushHistory();
          }
        });
        canvas.on("object:modified", (e: any) => {
          const obj = e.target;
          if (!obj) return;
          obj.setCoords();
          const bound = obj.getBoundingRect();
          let modified = false;

          if (bound.left < 0) {
            obj.left = obj.left - bound.left;
            modified = true;
          }
          if (bound.top < 0) {
            obj.top = obj.top - bound.top;
            modified = true;
          }
          if (bound.left + bound.width > canvas.getWidth()) {
            obj.left = canvas.getWidth() - bound.width + (obj.left - bound.left);
            modified = true;
          }
          if (bound.top + bound.height > canvas.getHeight()) {
            obj.top = canvas.getHeight() - bound.height + (obj.top - bound.top);
            modified = true;
          }

          if (modified) {
            obj.setCoords();
            canvas.renderAll();
          }

          syncControls(obj);
          refreshLayerList();
          pushHistory();
        });

        ensureWatermark(canvas, fab);
        canvas.renderAll();
        refreshLayerList();
        historyRef.current = [];
        historyIndexRef.current = -1;
        pushHistory();
        setIsReady(true);
        setTimeout(reScale, 80);
      };

      const addBg = (url: string, cb: () => void) => {
        const isExternalOrUpload = url && !url.startsWith("data:");
        if (isExternalOrUpload && !bgOriginalUrlRef.current) {
          bgOriginalUrlRef.current = url;
        }

        urlToDataUrl(url).then((resolvedSrc) => {
          fab.Image.fromURL(
            resolvedSrc,
            (img: any) => {
              if (!img || !img.width || !img.height) {
                cb();
                return;
              }
              const ar = img.height / img.width;
              const targetW = width;
              const targetH = Math.round(targetW * ar);
              canvas.setDimensions({ width: targetW, height: targetH });
              setCanvasDims({ w: targetW, h: targetH });
              const scale = Math.max(targetW / img.width, targetH / img.height);
              canvas.setBackgroundImage(
                img,
                () => {
                  canvas.renderAll();
                  setTimeout(reScale, 50);
                  cb();
                },
                {
                  scaleX: scale,
                  scaleY: scale,
                  originX: "left",
                  originY: "top",
                }
              );
            },
            resolvedSrc.startsWith("data:") ? undefined : { crossOrigin: "anonymous" }
          );
        });
      };

      const addDefaultText = () => {
        const w = canvas.getWidth();
        const h = canvas.getHeight();
        const t1 = new fab.Textbox("Your Title Here", {
          left: w / 2,
          top: h * 0.25,
          fontSize: 32,
          fill: "#000000",
          width: w * 0.8,
          textAlign: "center",
          fontFamily: "Poppins",
          fontWeight: "bold",
          originX: "center",
          originY: "center",
          selectable: true,
          editable: true,
        });
        const t2 = new fab.Textbox("Add your message here", {
          left: w / 2,
          top: h * 0.65,
          fontSize: 20,
          fill: "#333333",
          width: w * 0.7,
          textAlign: "center",
          fontFamily: "Poppins",
          originX: "center",
          originY: "center",
          selectable: true,
          editable: true,
        });
        canvas.add(t1, t2);
      };

      if (parsedJsonData && (parsedJsonData.objects?.length || parsedJsonData.backgroundImage || parsedJsonData.background)) {
        let cancelled = false;
        preloadJsonImages(parsedJsonData)
          .then((cleanJson) => {
            if (cancelled || !fcRef.current) return;

            if (cleanJson._originalBgSrc) {
              bgOriginalUrlRef.current = cleanJson._originalBgSrc;
              delete cleanJson._originalBgSrc;
            }
            const extractedBg = cleanJson._extractedBgSrc;
            delete cleanJson._extractedBgSrc;

            if (cleanJson.background && typeof cleanJson.background === "string") {
              setBgColor(cleanJson.background);
            }

            canvas.loadFromJSON(cleanJson, () => {
              if (cancelled) return;
              const bgSrc = extractedBg || initialImage;
              if (bgSrc) {
                addBg(bgSrc, () => attachEvents());
              } else {
                attachEvents();
              }
            });
          })
          .catch((err) => {
            if (cancelled) return;
            console.error("preloadJsonImages failed:", err);
            if (initialImage) addBg(initialImage, () => { addDefaultText(); attachEvents(); });
            else { addDefaultText(); attachEvents(); }
          });

        return () => {
          cancelled = true;
          if (fcRef.current) { try { fcRef.current.dispose(); } catch (_) { } fcRef.current = null; }
          setIsReady(false);
          setSel(null);
        };
      }

      if (initialImage) {
        addBg(initialImage, () => { addDefaultText(); attachEvents(); });
      } else {
        addDefaultText();
        attachEvents();
      }

      return () => {
        if (fcRef.current) { try { fcRef.current.dispose(); } catch (_) { } fcRef.current = null; }
        setIsReady(false);
        setSel(null);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fab]);

    // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+D, Delete)
    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const c = fcRef.current;
        if (!c) return;
        const activeObj = c.getActiveObject();
        if (activeObj && activeObj.isEditing) return;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
          e.preventDefault();
          handleRedo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
          e.preventDefault();
          duplicateSelected();
        } else if (e.key === "Delete" || e.key === "Backspace") {
          if (activeObj) {
            e.preventDefault();
            removeSelected();
          }
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    });

    // ── Element Creators ────────────────────────────────────────────────────────
    const selectCreated = (obj: any) => {
      const c = fcRef.current;
      if (!c || !obj) return;
      setActiveTool("select");
      c.isDrawingMode = false;
      c.add(obj);
      c.setActiveObject(obj);
      c.renderAll();
      setSel(obj);
      syncControls(obj);
      refreshLayerList();
    };

    const addText = (preset: "heading" | "subheading" | "body" = "body") => {
      if (!fcRef.current || !fab) return;
      const c = fcRef.current;
      const cfg =
        preset === "heading"
          ? { str: "Heading Text", size: 36, weight: "bold" }
          : preset === "subheading"
            ? { str: "Subheading Text", size: 24, weight: "bold" }
            : { str: "Add your text here", size: 18, weight: "normal" };

      const o = new fab.Textbox(cfg.str, {
        left: c.getWidth() / 2,
        top: c.getHeight() / 2,
        fontSize: cfg.size,
        fill: "#111827",
        width: Math.min(300, c.getWidth() * 0.75),
        textAlign: "center",
        fontFamily: "Poppins",
        fontWeight: cfg.weight,
        originX: "center",
        originY: "center",
        selectable: true,
        editable: true,
        name: cfg.str,
      });
      selectCreated(o);
    };

    const addShape = (
      kind:
        | "rect"
        | "rounded"
        | "circle"
        | "triangle"
        | "star"
        | "pill"
        | "diamond"
        | "pentagon"
        | "hexagon"
        | "octagon"
        | "star8"
        | "heart"
        | "speech"
        | "ribbon"
        | "ring"
    ) => {
      if (!fcRef.current || !fab) return;
      const c = fcRef.current;
      const cx = c.getWidth() / 2;
      const cy = c.getHeight() / 2;
      let obj: any = null;

      const makeRegularPolygon = (sides: number, radius: number) => {
        const pts: { x: number; y: number }[] = [];
        for (let i = 0; i < sides; i++) {
          const a = ((Math.PI * 2) / sides) * i - Math.PI / 2;
          pts.push({ x: Math.cos(a) * radius, y: Math.sin(a) * radius });
        }
        return pts;
      };

      if (kind === "rect") {
        obj = new fab.Rect({
          left: cx, top: cy, width: 140, height: 100,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth, rx: 0, ry: 0,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Rectangle", customType: "shape",
        });
      } else if (kind === "rounded") {
        obj = new fab.Rect({
          left: cx, top: cy, width: 150, height: 100,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth, rx: 16, ry: 16,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Rounded Box", customType: "shape",
        });
      } else if (kind === "pill") {
        obj = new fab.Rect({
          left: cx, top: cy, width: 180, height: 52,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth, rx: 26, ry: 26,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Badge / Pill", customType: "shape",
        });
      } else if (kind === "circle") {
        obj = new fab.Circle({
          left: cx, top: cy, radius: 60,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Circle", customType: "shape",
        });
      } else if (kind === "ring") {
        obj = new fab.Circle({
          left: cx, top: cy, radius: 60,
          fill: "transparent",
          stroke: shapeFill, strokeWidth: Math.max(6, strokeWidth),
          originX: "center", originY: "center", strokeUniform: true,
          name: "Ring Frame", customType: "shape",
        });
      } else if (kind === "triangle") {
        obj = new fab.Triangle({
          left: cx, top: cy, width: 120, height: 110,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Triangle", customType: "shape",
        });
      } else if (kind === "diamond") {
        obj = new fab.Polygon(makeRegularPolygon(4, 64), {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Diamond", customType: "shape",
        });
      } else if (kind === "pentagon") {
        obj = new fab.Polygon(makeRegularPolygon(5, 60), {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Pentagon", customType: "shape",
        });
      } else if (kind === "hexagon") {
        obj = new fab.Polygon(makeRegularPolygon(6, 60), {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Hexagon", customType: "shape",
        });
      } else if (kind === "octagon") {
        obj = new fab.Polygon(makeRegularPolygon(8, 60), {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Octagon", customType: "shape",
        });
      } else if (kind === "star") {
        const pts: { x: number; y: number }[] = [];
        const outer = 60, inner = 26;
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outer : inner;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        }
        obj = new fab.Polygon(pts, {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Star", customType: "shape",
        });
      } else if (kind === "star8") {
        const pts: { x: number; y: number }[] = [];
        const outer = 62, inner = 38;
        for (let i = 0; i < 16; i++) {
          const r = i % 2 === 0 ? outer : inner;
          const a = (Math.PI / 8) * i - Math.PI / 2;
          pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
        }
        obj = new fab.Polygon(pts, {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Offer Burst", customType: "shape",
        });
      } else if (kind === "heart") {
        obj = new fab.Path("M 0 -20 C -25 -48 -65 -15 -35 20 L 0 55 L 35 20 C 65 -15 25 -48 0 -20 Z", {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Heart Shape", customType: "shape",
        });
      } else if (kind === "speech") {
        obj = new fab.Path("M -75 -40 L 75 -40 Q 90 -40 90 -25 L 90 20 Q 90 35 75 35 L -20 35 L -45 60 L -40 35 L -75 35 Q -90 35 -90 20 L -90 -25 Q -90 -40 -75 -40 Z", {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Callout Bubble", customType: "shape",
        });
      } else if (kind === "ribbon") {
        obj = new fab.Polygon([
          { x: -95, y: -24 },
          { x: 95, y: -24 },
          { x: 78, y: 0 },
          { x: 95, y: 24 },
          { x: -95, y: 24 },
          { x: -78, y: 0 },
        ], {
          left: cx, top: cy,
          fill: shapeTransparent ? "transparent" : shapeFill,
          stroke: strokeColor, strokeWidth,
          originX: "center", originY: "center", strokeUniform: true,
          name: "Ribbon Banner", customType: "shape",
        });
      }

      if (obj) selectCreated(obj);
    };

    const addLine = (kind: "solid" | "dashed" | "dotted" | "dashdot" | "thick" | "arrow" | "double" | "divider" | "curved") => {
      if (!fcRef.current || !fab) return;
      const c = fcRef.current;
      const cx = c.getWidth() / 2;
      const cy = c.getHeight() / 2;

      if (kind === "solid" || kind === "dashed" || kind === "dotted" || kind === "dashdot" || kind === "thick") {
        const dash =
          kind === "dashed" ? [10, 6]
            : kind === "dotted" ? [2, 7]
              : kind === "dashdot" ? [12, 5, 2, 5]
                : undefined;
        const line = new fab.Line([cx - 95, cy, cx + 95, cy], {
          stroke: strokeColor,
          strokeWidth: kind === "thick" ? 8 : Math.max(2, strokeWidth),
          strokeDashArray: dash,
          strokeLineCap: kind === "dotted" ? "round" : "butt",
          strokeUniform: true,
          originX: "center",
          originY: "center",
          name: kind === "thick" ? "Accent Bar" : `${kind[0].toUpperCase()}${kind.slice(1)} Line`,
          customType: "line",
        });
        selectCreated(line);
      } else if (kind === "curved") {
        const arc = new fab.Path("M -90 20 Q 0 -30 90 20", {
          left: cx, top: cy,
          fill: "",
          stroke: strokeColor,
          strokeWidth: Math.max(2, strokeWidth),
          strokeUniform: true,
          originX: "center",
          originY: "center",
          name: "Curved Line",
          customType: "line",
        });
        selectCreated(arc);
      } else if (kind === "divider") {
        const w = Math.max(2, strokeWidth);
        const l1 = new fab.Line([-100, 0, -14, 0], { stroke: strokeColor, strokeWidth: w, originX: "center", originY: "center" });
        const l2 = new fab.Line([14, 0, 100, 0], { stroke: strokeColor, strokeWidth: w, originX: "center", originY: "center" });
        const gem = new fab.Polygon([
          { x: 0, y: -8 }, { x: 8, y: 0 }, { x: 0, y: 8 }, { x: -8, y: 0 }
        ], { left: 0, top: 0, fill: strokeColor, originX: "center", originY: "center" });
        const grp = new fab.Group([l1, l2, gem], {
          left: cx, top: cy, originX: "center", originY: "center",
          name: "Ornament Divider", customType: "arrow",
        });
        selectCreated(grp);
      } else if (kind === "arrow") {
        const w = Math.max(2, strokeWidth);
        const line = new fab.Line([-80, 0, 70, 0], {
          stroke: strokeColor,
          strokeWidth: w,
          originX: "center",
          originY: "center",
        });
        const head = new fab.Triangle({
          left: 76,
          top: 0,
          width: 16 + w * 2,
          height: 18 + w * 2,
          angle: 90,
          fill: strokeColor,
          originX: "center",
          originY: "center",
        });
        const grp = new fab.Group([line, head], {
          left: cx,
          top: cy,
          originX: "center",
          originY: "center",
          name: "Arrow",
          customType: "arrow",
        });
        selectCreated(grp);
      } else if (kind === "double") {
        const w = Math.max(2, strokeWidth);
        const line = new fab.Line([-80, 0, 80, 0], {
          stroke: strokeColor,
          strokeWidth: w,
          originX: "center",
          originY: "center",
        });
        const h1 = new fab.Triangle({
          left: 84, top: 0, width: 14 + w * 2, height: 16 + w * 2, angle: 90,
          fill: strokeColor, originX: "center", originY: "center",
        });
        const h2 = new fab.Triangle({
          left: -84, top: 0, width: 14 + w * 2, height: 16 + w * 2, angle: -90,
          fill: strokeColor, originX: "center", originY: "center",
        });
        const grp = new fab.Group([line, h1, h2], {
          left: cx, top: cy, originX: "center", originY: "center",
          name: "Double Arrow", customType: "arrow",
        });
        selectCreated(grp);
      }
    };

    const addVectorIcon = (iconItem: typeof VECTOR_ICONS[number]) => {
      if (!fcRef.current || !fab) return;
      const c = fcRef.current;
      fab.loadSVGFromString(iconItem.svg, (objects: any[], options: any) => {
        const svgObj = fab.util.groupSVGElements(objects, options);
        const applyCol = (target: any) => {
          if (target.fill && target.fill !== "none") target.set("fill", shapeFill);
          if (target.stroke && target.stroke !== "none") target.set("stroke", shapeFill);
        };
        if (svgObj.getObjects) {
          svgObj.getObjects().forEach(applyCol);
        } else {
          applyCol(svgObj);
        }
        const maxDim = Math.max(svgObj.width || 24, svgObj.height || 24);
        const targetScale = 64 / maxDim;
        svgObj.set({
          left: c.getWidth() / 2,
          top: c.getHeight() / 2,
          originX: "center",
          originY: "center",
          scaleX: targetScale,
          scaleY: targetScale,
          name: iconItem.label,
          customType: "icon",
        });
        selectCreated(svgObj);
      });
    };

    const addTable = () => {
      if (!fcRef.current || !fab) return;
      const c = fcRef.current;
      const rows = Math.max(1, Math.min(8, newTableRows));
      const cols = Math.max(1, Math.min(6, newTableCols));
      const cells: string[][] = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, col) => (r === 0 ? `Header ${col + 1}` : `Item ${r}.${col + 1}`))
      );
      const td: TableData = {
        rows,
        cols,
        cells,
        headerBg: "#3D2645",
        cellBg: "#ffffff",
        borderColor: "#cbd5e1",
        textColor: "#1e293b",
        headerTextColor: "#ffffff",
        colWidth: Math.min(115, Math.floor((c.getWidth() * 0.8) / cols)),
        rowHeight: 34,
      };
      const grp = buildTableGroup(fab, td, {
        left: Math.max(20, (c.getWidth() - td.colWidth * cols) / 2),
        top: Math.max(20, (c.getHeight() - td.rowHeight * rows) / 2),
      });
      selectCreated(grp);
    };

    const updateSelectedTable = (updatedTd: TableData) => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (!c || !fab || !o || o.customType !== "table") return;
      setSelectedTableData(updatedTd);

      const newGrp = buildTableGroup(fab, updatedTd, {
        left: o.left,
        top: o.top,
        scaleX: o.scaleX,
        scaleY: o.scaleY,
        angle: o.angle,
      });

      isRestoringRef.current = true;
      const idx = c.getObjects().indexOf(o);
      c.remove(o);
      c.insertAt(newGrp, idx >= 0 ? idx : c.getObjects().length, false);
      c.setActiveObject(newGrp);
      c.renderAll();
      isRestoringRef.current = false;
      setSel(newGrp);
      refreshLayerList();
      pushHistory();
    };

    const uploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !fcRef.current || !fab) return;
      const r = new FileReader();
      r.onload = (ev) => {
        fab.Image.fromURL(ev.target!.result as string, (img: any) => {
          if (img.width > 200 || img.height > 200) {
            img.scale(Math.min(200 / img.width, 200 / img.height));
          }
          img.set({
            left: fcRef.current.getWidth() / 2,
            top: fcRef.current.getHeight() / 2,
            originX: "center",
            originY: "center",
            selectable: true,
            name: file.name || "Image",
          });
          selectCreated(img);
        });
      };
      r.readAsDataURL(file);
      e.target.value = "";
    };

    const uploadBackgroundImage = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !fcRef.current || !fab) return;
      const c = fcRef.current;
      const r = new FileReader();
      r.onload = (ev) => {
        const dataUrl = ev.target!.result as string;
        bgOriginalUrlRef.current = "";
        fab.Image.fromURL(dataUrl, (img: any) => {
          if (!img || !img.width || !img.height) return;
          const scale = Math.max(c.getWidth() / img.width, c.getHeight() / img.height);
          c.setBackgroundImage(
            img,
            () => {
              c.renderAll();
              pushHistory();
              toast.success("Background image updated");
            },
            { scaleX: scale, scaleY: scale, originX: "left", originY: "top" }
          );
        });
      };
      r.readAsDataURL(file);
      e.target.value = "";
    };

    const clearBackgroundImage = () => {
      const c = fcRef.current;
      if (!c) return;
      bgOriginalUrlRef.current = "";
      c.setBackgroundImage(null, () => {
        c.setBackgroundColor(bgColor, () => {
          c.renderAll();
          pushHistory();
        });
      });
    };

    const applyCanvasSizePreset = (newW: number, newH: number) => {
      const c = fcRef.current;
      if (!c) return;
      c.setDimensions({ width: newW, height: newH });
      setCanvasDims({ w: newW, h: newH });
      if (c.backgroundImage) {
        const img = c.backgroundImage as any;
        const scale = Math.max(newW / img.width, newH / img.height);
        img.set({ scaleX: scale, scaleY: scale });
      }
      const wm = (c.getObjects() as any[]).find((o: any) => o.name === "watermark");
      if (wm) {
        wm.set({ left: newW / 2, top: newH - 30 });
        wm.setCoords();
      }
      c.renderAll();
      setTimeout(reScale, 50);
      pushHistory();
    };

    // ── Signature Pad handlers ─────────────────────────────────────────────────
    const getSigPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = sigCanvasRef.current!;
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    };

    const handleSigPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = sigCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      sigDrawingRef.current = true;
      const { x, y } = getSigPos(e);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.strokeStyle = sigColor;
      ctx.lineWidth = sigWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
    };

    const handleSigPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!sigDrawingRef.current) return;
      const canvas = sigCanvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!ctx) return;
      const { x, y } = getSigPos(e);
      ctx.lineTo(x, y);
      ctx.stroke();
    };

    const handleSigPointerUp = () => {
      sigDrawingRef.current = false;
    };

    const clearSignaturePad = () => {
      const canvas = sigCanvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    const insertSignatureToCanvas = () => {
      const canvas = sigCanvasRef.current;
      if (!canvas || !fcRef.current || !fab) return;
      const dataUrl = canvas.toDataURL("image/png");
      fab.Image.fromURL(dataUrl, (img: any) => {
        img.scale(0.5);
        img.set({
          left: fcRef.current.getWidth() / 2,
          top: fcRef.current.getHeight() * 0.75,
          originX: "center",
          originY: "center",
          selectable: true,
          name: "Signature",
          customType: "signature",
        });
        selectCreated(img);
        setShowSigModal(false);
      });
    };

    // ── Object Property & Layer Actions ─────────────────────────────────────────
    const setProp = (prop: string, val: any) => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (o && c) {
        o.set(prop, val);
        c.renderAll();
      }
    };

    const setIconColor = (newColor: string) => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (!o || !c) return;
      const applyCol = (target: any) => {
        if (target.fill && target.fill !== "none") target.set("fill", newColor);
        if (target.stroke && target.stroke !== "none") target.set("stroke", newColor);
      };
      if (o.getObjects) o.getObjects().forEach(applyCol);
      else applyCol(o);
      o.set("fill", newColor);
      c.renderAll();
      pushHistory();
    };

    const duplicateSelected = () => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (!c || !o || o.name === "watermark") return;
      o.clone((cloned: any) => {
        cloned.set({
          left: (o.left || 0) + 20,
          top: (o.top || 0) + 20,
          evented: true,
        });
        if (o.tableData) cloned.tableData = JSON.parse(JSON.stringify(o.tableData));
        if (o.customType) cloned.customType = o.customType;
        if (o.name) cloned.name = `${o.name} Copy`;
        c.add(cloned);
        c.setActiveObject(cloned);
        c.renderAll();
        setSel(cloned);
        syncControls(cloned);
        refreshLayerList();
      }, EXTRA_PROPS);
    };

    const removeSelected = () => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (o && o.name === "watermark") {
        toast.info("The watermark cannot be removed.");
        return;
      }
      if (o && c) {
        c.remove(o);
        c.discardActiveObject();
        c.renderAll();
        setSel(null);
        refreshLayerList();
      }
    };

    const moveLayer = (dir: "front" | "back" | "forward" | "backward") => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (!c || !o || o.name === "watermark") return;
      if (dir === "front") c.bringToFront(o);
      else if (dir === "forward") c.bringForward(o);
      else if (dir === "backward") c.sendBackwards(o);
      else if (dir === "back") c.sendToBack(o);
      const wm = (c.getObjects() as any[]).find((obj: any) => obj.name === "watermark");
      if (wm) c.bringToFront(wm);
      c.renderAll();
      refreshLayerList();
      pushHistory();
    };

    const alignObject = (axis: "centerH" | "centerV") => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (!c || !o) return;
      if (axis === "centerH") o.centerH();
      else o.centerV();
      o.setCoords();
      c.renderAll();
      pushHistory();
    };

    const toggleLock = () => {
      const c = fcRef.current;
      const o = c?.getActiveObject();
      if (!c || !o || o.name === "watermark") return;
      const locked = !o.lockMovementX;
      o.set({
        lockMovementX: locked,
        lockMovementY: locked,
        lockScalingX: locked,
        lockScalingY: locked,
        lockRotation: locked,
        hasControls: !locked,
      });
      c.renderAll();
      setSel({ ...o });
      syncControls(o);
    };

    // ── Serialization & Export ─────────────────────────────────────────────────
    const getDesignData = useCallback(() => {
      const c = fcRef.current;
      if (!c) return null;

      try { c.discardActiveObject(); } catch (_) { }
      try { c.renderAll(); } catch (_) { }

      let jsonData: any = null;
      try {
        const objects: any[] = [];
        for (const obj of c.getObjects() as any[]) {
          try {
            const serialized = obj.toObject(EXTRA_PROPS);
            if (serialized.type === "image" && serialized.src?.startsWith("data:") && serialized._originalSrc) {
              serialized.src = serialized._originalSrc;
            }
            delete serialized._originalSrc;
            objects.push(serialized);
          } catch (objErr: any) {
            console.warn(`Skipping unserializable object (${obj.type}):`, objErr?.message);
          }
        }

        let backgroundImage: any = null;
        if (c.backgroundImage) {
          try {
            backgroundImage = (c.backgroundImage as any).toObject(EXTRA_PROPS);
            if (backgroundImage?.src?.startsWith("data:") && bgOriginalUrlRef.current) {
              backgroundImage.src = bgOriginalUrlRef.current;
            }
          } catch {
            if (bgOriginalUrlRef.current) {
              backgroundImage = { type: "image", src: bgOriginalUrlRef.current, version: "5.3.0" };
            }
          }
        }

        jsonData = {
          version: (c as any).version ?? "5.3.0",
          objects,
          background: c.backgroundColor ?? "#ffffff",
          ...(backgroundImage ? { backgroundImage } : {}),
        };
      } catch (e: any) {
        console.error("Manual canvas serialization failed:", e);
      }

      if (!jsonData) return null;

      let previewImage: string | null = null;
      try {
        let multiplier = 1;
        if (c.width && c.width > 800) multiplier = 800 / c.width;
        previewImage = c.toDataURL({ format: "jpeg", quality: 0.85, multiplier });
      } catch (e) {
        console.warn("toDataURL failed:", e);
      }

      return { jsonData, previewImage };
    }, []);

    useImperativeHandle(ref, () => ({
      applyDesign: () => {
        try { return getDesignData(); } catch (e) { console.error("applyDesign:", e); return null; }
      },
    }));

    const applyDesignBtn = () => {
      const c = fcRef.current;
      if (!c) { toast.error("Canvas is not ready yet. Please wait."); return; }
      const data = getDesignData();
      if (data && data.jsonData) {
        onSaveTemplate?.({ jsonData: data.jsonData, previewImage: data.previewImage ?? "" });
        toast.success("Design applied! You can now save the template.");
      } else {
        toast.error("Could not capture canvas state. Please close and reopen the editor.");
      }
    };

    const download = (format: "jpeg" | "png" = "jpeg") => {
      const c = fcRef.current;
      if (!c) return;
      c.discardActiveObject();
      c.renderAll();
      const url = c.toDataURL({ format, quality: 0.92, multiplier: 2 });
      const a = document.createElement("a");
      a.href = url;
      a.download = `social-post.${format === "jpeg" ? "jpg" : "png"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success(`Downloaded ${format.toUpperCase()}!`);
    };

    // ── UI Helpers ─────────────────────────────────────────────────────────────
    const toolRailItems: { id: ToolTab; label: string; Icon: any }[] = [
      { id: "select", label: "Select", Icon: MousePointer2 },
      { id: "text", label: "Text", Icon: Type },
      { id: "shapes", label: "Shapes", Icon: Square },
      { id: "icons", label: "Logos", Icon: Sparkles },
      { id: "lines", label: "Lines", Icon: Minus },
      { id: "draw", label: "Draw", Icon: Pencil },
      { id: "table", label: "Table", Icon: Table2 },
      { id: "layers", label: "Layers", Icon: Layers },
      { id: "canvas", label: "Canvas", Icon: Maximize2 },
    ];

    const selectStyle: React.CSSProperties = {
      width: "100%", padding: "6px 8px", fontSize: 12, borderRadius: 6,
      border: "1px solid var(--input)", background: "var(--background)", color: "var(--foreground)",
    };

    const effectiveScale = cssScale * userZoom;

    return (
      <div style={{ display: "flex", height: "100%", minHeight: 520, overflow: "hidden", background: "var(--background)", position: "relative" }}>

        {/* ── Far-left Tool Rail ── */}
        <div style={{
          width: 64, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center",
          padding: "8px 4px", gap: 4, borderRight: "1px solid var(--border)", background: "var(--background)", overflowY: "auto"
        }}>
          {toolRailItems.map(({ id, label, Icon }) => {
            const active = activeTool === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTool(id)}
                disabled={!isReady}
                style={{
                  width: 54, padding: "7px 2px", borderRadius: 8, border: "none",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                  background: active ? "var(--primary)" : "transparent",
                  color: active ? "var(--primary-foreground)" : "var(--muted-foreground)",
                  cursor: isReady ? "pointer" : "not-allowed",
                  fontSize: 10, fontWeight: 500, transition: "all 0.15s",
                }}
              >
                <Icon style={{ width: 17, height: 17 }} />
                <span>{label}</span>
              </button>
            );
          })}

          <div style={{ width: "80%", height: 1, background: "var(--border)", margin: "4px 0" }} />

          <button
            type="button"
            onClick={() => setShowSigModal(true)}
            disabled={!isReady}
            style={{
              width: 54, padding: "7px 2px", borderRadius: 8, border: "none",
              display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
              background: "transparent", color: "var(--muted-foreground)",
              cursor: isReady ? "pointer" : "not-allowed", fontSize: 10, fontWeight: 500,
            }}
          >
            <PenTool style={{ width: 17, height: 17 }} />
            <span>Sign</span>
          </button>

          <label style={{
            width: 54, padding: "7px 2px", borderRadius: 8,
            display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            color: "var(--muted-foreground)", cursor: isReady ? "pointer" : "not-allowed", fontSize: 10, fontWeight: 500,
          }}>
            <ImageIcon style={{ width: 17, height: 17 }} />
            <span>Image</span>
            <input type="file" accept="image/*" style={{ display: "none" }} onChange={uploadLogo} disabled={!isReady} />
          </label>
        </div>

        {/* ── Left Properties / Tools Drawer ── */}
        <div style={{
          width: 256, flexShrink: 0, display: "flex", flexDirection: "column",
          borderRight: "1px solid var(--border)", background: "var(--muted)", overflowY: "auto"
        }}>
          {/* Contextual Tool Panel */}
          <div style={{ padding: "12px", borderBottom: "1px solid var(--border)" }}>
            <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-foreground)", marginBottom: 8 }}>
              {activeTool === "select" ? "Quick Add" : `${activeTool} Tool`}
            </p>

            {activeTool === "select" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <button type="button" onClick={() => addText("heading")} disabled={!isReady}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border bg-background hover:bg-accent text-xs font-medium">
                  <Type className="w-3.5 h-3.5 text-primary" /> Heading
                </button>
                <button type="button" onClick={() => addShape("rounded")} disabled={!isReady}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border bg-background hover:bg-accent text-xs font-medium">
                  <Square className="w-3.5 h-3.5 text-primary" /> Shape
                </button>
                <button type="button" onClick={() => setActiveTool("icons")} disabled={!isReady}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border bg-background hover:bg-accent text-xs font-medium">
                  <Sparkles className="w-3.5 h-3.5 text-primary" /> Icons
                </button>
                <button type="button" onClick={() => setShowSigModal(true)} disabled={!isReady}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border bg-background hover:bg-accent text-xs font-medium">
                  <PenTool className="w-3.5 h-3.5 text-primary" /> Signature
                </button>
                <button type="button" onClick={() => setActiveTool("draw")} disabled={!isReady}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border bg-background hover:bg-accent text-xs font-medium">
                  <Pencil className="w-3.5 h-3.5 text-primary" /> Draw
                </button>
                <button type="button" onClick={() => setActiveTool("table")} disabled={!isReady}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-md border bg-background hover:bg-accent text-xs font-medium">
                  <Table2 className="w-3.5 h-3.5 text-primary" /> Table
                </button>
              </div>
            )}

            {activeTool === "text" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <button type="button" onClick={() => addText("heading")}
                  className="w-full text-left px-3 py-2 rounded-md border bg-background hover:bg-accent font-bold text-base">
                  + Add Heading
                </button>
                <button type="button" onClick={() => addText("subheading")}
                  className="w-full text-left px-3 py-2 rounded-md border bg-background hover:bg-accent font-semibold text-sm">
                  + Add Subheading
                </button>
                <button type="button" onClick={() => addText("body")}
                  className="w-full text-left px-3 py-2 rounded-md border bg-background hover:bg-accent text-xs">
                  + Add Body Text
                </button>
              </div>
            )}

            {activeTool === "shapes" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5, maxHeight: 220, overflowY: "auto" }}>
                  <button type="button" onClick={() => addShape("rect")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Square className="w-4 h-4" /> Rect
                  </button>
                  <button type="button" onClick={() => addShape("rounded")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Square className="w-4 h-4 rounded" /> Round
                  </button>
                  <button type="button" onClick={() => addShape("circle")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Circle className="w-4 h-4" /> Circle
                  </button>
                  <button type="button" onClick={() => addShape("ring")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Circle className="w-4 h-4 stroke-[3]" /> Ring
                  </button>
                  <button type="button" onClick={() => addShape("triangle")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Triangle className="w-4 h-4" /> Triangle
                  </button>
                  <button type="button" onClick={() => addShape("diamond")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Diamond className="w-4 h-4" /> Diamond
                  </button>
                  <button type="button" onClick={() => addShape("pentagon")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Hexagon className="w-4 h-4" /> Pentagon
                  </button>
                  <button type="button" onClick={() => addShape("hexagon")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Hexagon className="w-4 h-4" /> Hexagon
                  </button>
                  <button type="button" onClick={() => addShape("octagon")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Octagon className="w-4 h-4" /> Octagon
                  </button>
                  <button type="button" onClick={() => addShape("star")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Star className="w-4 h-4" /> Star
                  </button>
                  <button type="button" onClick={() => addShape("star8")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Sparkle className="w-4 h-4" /> Burst
                  </button>
                  <button type="button" onClick={() => addShape("heart")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Heart className="w-4 h-4" /> Heart
                  </button>
                  <button type="button" onClick={() => addShape("pill")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Tag className="w-4 h-4" /> Pill
                  </button>
                  <button type="button" onClick={() => addShape("ribbon")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <Bookmark className="w-4 h-4" /> Ribbon
                  </button>
                  <button type="button" onClick={() => addShape("speech")} className="flex flex-col items-center gap-1 p-2 rounded-md border bg-background hover:bg-accent text-[10px]">
                    <MessageSquare className="w-4 h-4" /> Callout
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span>Fill</span>
                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1 text-[11px] cursor-pointer">
                      <input type="checkbox" checked={shapeTransparent} onChange={(e) => setShapeTransparent(e.target.checked)} />
                      None
                    </label>
                    <input type="color" value={shapeFill} onChange={(e) => { setShapeFill(e.target.value); setShapeTransparent(false); }} className="w-6 h-6 cursor-pointer border rounded" />
                  </div>
                </div>
              </div>
            )}

            {activeTool === "icons" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="flex gap-1">
                  {(["all", "festival", "other"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setIconFilter(f)}
                      className={`flex-1 py-1 px-1.5 rounded text-[10px] font-medium border ${iconFilter === f ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent"
                        }`}
                    >
                      {f === "all" ? "All" : f === "festival" ? "Festival" : "Social/Salon"}
                    </button>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5, maxHeight: 250, overflowY: "auto" }}>
                  {VECTOR_ICONS.filter((item: any) =>
                    iconFilter === "all"
                      ? true
                      : iconFilter === "festival"
                        ? item.category === "festival"
                        : item.category !== "festival"
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      onClick={() => addVectorIcon(item)}
                      className="flex flex-col items-center justify-center gap-1 p-1.5 rounded-md border bg-background hover:bg-accent hover:border-primary transition-colors"
                    >
                      <span
                        className="w-5 h-5 flex items-center justify-center [&>svg]:w-5 [&>svg]:h-5"
                        dangerouslySetInnerHTML={{ __html: item.svg }}
                      />
                      <span className="text-[9px] text-muted-foreground truncate w-full text-center">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTool === "lines" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                <button type="button" onClick={() => addLine("solid")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <Minus className="w-4 h-4" /> Solid Line
                </button>
                <button type="button" onClick={() => addLine("dashed")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <Minus className="w-4 h-4" /> Dashed
                </button>
                <button type="button" onClick={() => addLine("dotted")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <Minus className="w-4 h-4" /> Dotted
                </button>
                <button type="button" onClick={() => addLine("dashdot")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <Minus className="w-4 h-4" /> Dash-Dot
                </button>
                <button type="button" onClick={() => addLine("thick")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <Minus className="w-4 h-4 stroke-[3]" /> Accent Bar
                </button>
                <button type="button" onClick={() => addLine("curved")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <Sparkles className="w-4 h-4" /> Curved
                </button>
                <button type="button" onClick={() => addLine("arrow")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <ArrowRight className="w-4 h-4" /> Arrow
                </button>
                <button type="button" onClick={() => addLine("double")} className="flex items-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <ArrowRight className="w-4 h-4" /> 2-Way
                </button>
                <button type="button" onClick={() => addLine("divider")} className="col-span-2 flex items-center justify-center gap-1.5 p-2 rounded-md border bg-background hover:bg-accent text-xs">
                  <Diamond className="w-3.5 h-3.5" /> Ornament Divider
                </button>
              </div>
            )}

            {activeTool === "draw" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <p className="text-[11px] text-muted-foreground">Drag directly on the canvas to draw freehand.</p>
                <div className="flex items-center justify-between text-xs">
                  <span>Brush Color</span>
                  <input type="color" value={drawColor} onChange={(e) => setDrawColor(e.target.value)} className="w-7 h-7 cursor-pointer border rounded" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span>Brush Size</span>
                    <span>{drawWidth}px</span>
                  </div>
                  <input type="range" min={1} max={30} value={drawWidth} onChange={(e) => setDrawWidth(Number(e.target.value))} className="w-full" />
                </div>
                <button type="button" onClick={() => setActiveTool("select")}
                  className="w-full py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium">
                  Done Drawing (Select Mode)
                </button>
              </div>
            )}

            {activeTool === "table" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-medium block mb-1">Rows</label>
                    <Input type="number" min={1} max={8} value={newTableRows} onChange={(e) => setNewTableRows(Number(e.target.value) || 2)} className="h-8 text-xs" />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium block mb-1">Columns</label>
                    <Input type="number" min={1} max={6} value={newTableCols} onChange={(e) => setNewTableCols(Number(e.target.value) || 2)} className="h-8 text-xs" />
                  </div>
                </div>
                <button type="button" onClick={addTable}
                  className="w-full py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium flex items-center justify-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> Insert Table
                </button>
              </div>
            )}

            {activeTool === "layers" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 210, overflowY: "auto" }}>
                {canvasObjects.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-2">No layers yet.</p>
                ) : (
                  canvasObjects.map((obj, idx) => {
                    const isSel = sel === obj;
                    const label = obj.name || (obj.type === "textbox" ? (obj.text || "Text").slice(0, 18) : obj.type);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          fcRef.current?.setActiveObject(obj);
                          fcRef.current?.renderAll();
                          setSel(obj);
                          syncControls(obj);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded text-xs flex items-center justify-between border ${isSel ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-accent"
                          }`}
                      >
                        <span className="truncate">{label}</span>
                        {obj.lockMovementX && <Lock className="w-3 h-3 shrink-0 opacity-70" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {activeTool === "canvas" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div>
                  <label className="text-[11px] font-medium block mb-1">Social Media Size</label>
                  <div className="flex flex-col gap-1">
                    {CANVAS_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => applyCanvasSizePreset(p.w, p.h)}
                        className="text-left px-2.5 py-1.5 rounded border bg-background hover:bg-accent text-xs flex justify-between"
                      >
                        <span>{p.label}</span>
                        <span className="text-muted-foreground">{p.w}×{p.h}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  <span>Background Color</span>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => {
                      const col = e.target.value;
                      setBgColor(col);
                      if (fcRef.current) {
                        fcRef.current.setBackgroundColor(col, () => fcRef.current.renderAll());
                      }
                    }}
                    className="w-7 h-7 cursor-pointer border rounded"
                  />
                </div>
                <div className="flex gap-1.5">
                  <label className="flex-1 text-center py-1.5 px-2 rounded border bg-background hover:bg-accent text-xs cursor-pointer">
                    Bg Image
                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={uploadBackgroundImage} />
                  </label>
                  <button type="button" onClick={clearBackgroundImage} className="py-1.5 px-2 rounded border bg-background hover:bg-accent text-xs text-destructive">
                    Clear Bg
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* ── Edit Selected Element Panel ── */}
          <div style={{ padding: "12px", borderBottom: "1px solid var(--border)", flex: 1 }}>
            <p style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--muted-foreground)", marginBottom: 8 }}>
              Edit Selected
            </p>

            {!sel ? (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "18px 0", textAlign: "center", color: "var(--muted-foreground)" }}>
                <Move style={{ width: 24, height: 24, opacity: 0.35, marginBottom: 6 }} />
                <p style={{ fontSize: 12 }}>Select an element on the canvas to edit properties &amp; layers</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Common Arrangement & Action Bar */}
                <div className="grid grid-cols-5 gap-1">
                  <button type="button" title="Duplicate (Ctrl+D)" onClick={duplicateSelected} className="p-1.5 rounded border bg-background hover:bg-accent flex justify-center">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" title="Bring Forward" onClick={() => moveLayer("forward")} className="p-1.5 rounded border bg-background hover:bg-accent flex justify-center">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" title="Send Backward" onClick={() => moveLayer("backward")} className="p-1.5 rounded border bg-background hover:bg-accent flex justify-center">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" title={sel.lockMovementX ? "Unlock" : "Lock"} onClick={toggleLock} className="p-1.5 rounded border bg-background hover:bg-accent flex justify-center">
                    {sel.lockMovementX ? <Lock className="w-3.5 h-3.5 text-amber-600" /> : <Unlock className="w-3.5 h-3.5" />}
                  </button>
                  <button type="button" title="Delete" onClick={removeSelected} className="p-1.5 rounded border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 flex justify-center">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1">
                  <button type="button" onClick={() => alignObject("centerH")} className="py-1 px-2 rounded border bg-background hover:bg-accent text-[11px]">
                    Center H
                  </button>
                  <button type="button" onClick={() => alignObject("centerV")} className="py-1 px-2 rounded border bg-background hover:bg-accent text-[11px]">
                    Center V
                  </button>
                </div>

                {/* Opacity Slider (All elements) */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span>Opacity</span>
                    <span>{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range" min={0.1} max={1} step={0.05} value={opacity}
                    onChange={(e) => { const v = Number(e.target.value); setOpacity(v); setProp("opacity", v); }}
                    className="w-full"
                  />
                </div>

                {/* TEXTBOX PROPERTIES */}
                {(sel.type === "textbox" || sel.type === "i-text" || sel.type === "text") && (
                  <>
                    <div>
                      <label className="text-[11px] font-medium block mb-1">Content</label>
                      <Textarea value={text} onChange={(e) => { setText(e.target.value); setProp("text", e.target.value); }} rows={2} className="text-xs resize-none" />
                    </div>
                    <div>
                      <label className="text-[11px] font-medium block mb-1">Font Family</label>
                      <select value={fontFamily} onChange={(e) => { setFontFamily(e.target.value); setProp("fontFamily", e.target.value); }} style={{ ...selectStyle, fontFamily }}>
                        <optgroup label="── Standard">
                          {["Arial", "Times New Roman", "Helvetica", "Georgia", "Verdana", "Impact", "Courier New", "Trebuchet MS"].map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}
                        </optgroup>
                        <optgroup label="── Modern Sans">
                          {["Poppins", "Montserrat", "Inter", "Raleway", "Nunito", "Lato", "Outfit", "DM Sans", "Josefin Sans", "Quicksand", "Rubik"].map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}
                        </optgroup>
                        <optgroup label="── Serif & Elegance">
                          {["Playfair Display", "Lora", "Cormorant Garamond", "EB Garamond", "Libre Baskerville", "Merriweather", "Crimson Text"].map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}
                        </optgroup>
                        <optgroup label="── Display & Decorative">
                          {["Bebas Neue", "Oswald", "Righteous", "Fredoka One", "Boogaloo", "Acme", "Lilita One"].map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}
                        </optgroup>
                        <optgroup label="── Script & Handwriting">
                          {["Dancing Script", "Pacifico", "Great Vibes", "Sacramento", "Satisfy", "Cookie", "Caveat", "Kaushan Script", "Courgette"].map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}
                        </optgroup>
                        <optgroup label="── मराठी / Devanagari">
                          {["Mukta", "Khand", "Yatra One", "Rozha One", "Noto Sans Devanagari", "Tiro Devanagari Sanskrit"].map(f => <option key={f} style={{ fontFamily: f }}>{f}</option>)}
                        </optgroup>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[11px] font-medium block mb-1">Size</label>
                        <Input type="number" value={fontSize} min={8} max={300} className="h-8 text-xs"
                          onChange={(e) => { const v = parseInt(e.target.value) || 12; setFontSize(v); setProp("fontSize", v); }} />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium block mb-1">Text Color</label>
                        <div className="flex items-center gap-1.5 border rounded px-2 h-8 bg-background">
                          <input type="color" value={fill} onChange={(e) => { setFill(e.target.value); setProp("fill", e.target.value); }} className="w-5 h-5 border-0 bg-transparent cursor-pointer p-0" />
                          <span className="text-[10px] font-mono text-muted-foreground">{fill}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => { const v = fontWeight === "bold" ? "normal" : "bold"; setFontWeight(v); setProp("fontWeight", v); }}
                        className={`flex-1 py-1.5 rounded border flex justify-center ${fontWeight === "bold" ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => { const v = fontStyle === "italic" ? "normal" : "italic"; setFontStyle(v); setProp("fontStyle", v); }}
                        className={`flex-1 py-1.5 rounded border flex justify-center ${fontStyle === "italic" ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => { const v = !underline; setUnderline(v); setProp("underline", v); }}
                        className={`flex-1 py-1.5 rounded border flex justify-center ${underline ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                        <Underline className="w-3.5 h-3.5" />
                      </button>
                      {(["left", "center", "right"] as const).map((a) => (
                        <button key={a} type="button" onClick={() => { setTextAlign(a); setProp("textAlign", a); }}
                          className={`flex-1 py-1.5 rounded border flex justify-center ${textAlign === a ? "bg-primary text-primary-foreground" : "bg-background"}`}>
                          {a === "left" ? <AlignLeft className="w-3.5 h-3.5" /> : a === "center" ? <AlignCenter className="w-3.5 h-3.5" /> : <AlignRight className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span>Highlight Bg</span>
                      <div className="flex items-center gap-1.5">
                        <input type="color" value={textBgColor || "#ffffff"} onChange={(e) => { setTextBgColor(e.target.value); setProp("backgroundColor", e.target.value); }} className="w-6 h-6 border rounded cursor-pointer" />
                        {textBgColor && (
                          <button type="button" onClick={() => { setTextBgColor(""); setProp("backgroundColor", ""); }} className="text-[10px] text-destructive underline">Clear</button>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {/* TABLE PROPERTIES & CELL EDITOR */}
                {sel.customType === "table" && selectedTableData && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <label className="flex items-center justify-between border rounded px-2 py-1 bg-background">
                        <span>Header</span>
                        <input type="color" value={selectedTableData.headerBg} onChange={(e) => updateSelectedTable({ ...selectedTableData, headerBg: e.target.value })} className="w-5 h-5 cursor-pointer" />
                      </label>
                      <label className="flex items-center justify-between border rounded px-2 py-1 bg-background">
                        <span>Cell Bg</span>
                        <input type="color" value={selectedTableData.cellBg} onChange={(e) => updateSelectedTable({ ...selectedTableData, cellBg: e.target.value })} className="w-5 h-5 cursor-pointer" />
                      </label>
                      <label className="flex items-center justify-between border rounded px-2 py-1 bg-background">
                        <span>Border</span>
                        <input type="color" value={selectedTableData.borderColor} onChange={(e) => updateSelectedTable({ ...selectedTableData, borderColor: e.target.value })} className="w-5 h-5 cursor-pointer" />
                      </label>
                      <label className="flex items-center justify-between border rounded px-2 py-1 bg-background">
                        <span>Text</span>
                        <input type="color" value={selectedTableData.textColor} onChange={(e) => updateSelectedTable({ ...selectedTableData, textColor: e.target.value })} className="w-5 h-5 cursor-pointer" />
                      </label>
                    </div>
                    <div>
                      <label className="text-[11px] font-medium block mb-1">Edit Table Cells</label>
                      <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                        {selectedTableData.cells.map((row, rIdx) => (
                          <div key={rIdx} className="grid gap-1" style={{ gridTemplateColumns: `repeat(${selectedTableData.cols}, 1fr)` }}>
                            {row.map((val, cIdx) => (
                              <input
                                key={cIdx}
                                value={val}
                                onChange={(e) => {
                                  const nextCells = selectedTableData.cells.map((r, ri) =>
                                    ri === rIdx ? r.map((cVal, ci) => (ci === cIdx ? e.target.value : cVal)) : r
                                  );
                                  updateSelectedTable({ ...selectedTableData, cells: nextCells });
                                }}
                                className="px-1.5 py-1 text-[10px] border rounded bg-background w-full min-w-0"
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ICON PROPERTIES */}
                {sel.customType === "icon" && (
                  <div className="flex items-center justify-between text-xs">
                    <span>Icon Color</span>
                    <input type="color" value={shapeFill} onChange={(e) => { setShapeFill(e.target.value); setIconColor(e.target.value); }} className="w-7 h-7 border rounded cursor-pointer" />
                  </div>
                )}

                {/* SHAPE / LINE / PATH PROPERTIES */}
                {sel.type !== "textbox" && sel.type !== "i-text" && sel.type !== "text" && sel.type !== "image" && sel.customType !== "table" && sel.customType !== "icon" && (
                  <div className="space-y-2 text-xs">
                    {sel.type !== "line" && sel.type !== "path" && sel.customType !== "arrow" && (
                      <div className="flex items-center justify-between">
                        <span>Fill Color</span>
                        <div className="flex items-center gap-2">
                          <label className="flex items-center gap-1 text-[11px] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={shapeTransparent}
                              onChange={(e) => {
                                setShapeTransparent(e.target.checked);
                                setProp("fill", e.target.checked ? "transparent" : shapeFill);
                              }}
                            />
                            None
                          </label>
                          <input
                            type="color"
                            value={shapeFill}
                            onChange={(e) => {
                              setShapeFill(e.target.value);
                              setShapeTransparent(false);
                              setProp("fill", e.target.value);
                            }}
                            className="w-6 h-6 border rounded cursor-pointer"
                          />
                        </div>
                      </div>
                    )}

                    {sel.customType !== "arrow" && (
                      <>
                        <div className="flex items-center justify-between">
                          <span>Stroke Color</span>
                          <input type="color" value={strokeColor} onChange={(e) => { setStrokeColor(e.target.value); setProp("stroke", e.target.value); }} className="w-6 h-6 border rounded cursor-pointer" />
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] mb-1">
                            <span>Stroke Width</span>
                            <span>{strokeWidth}px</span>
                          </div>
                          <input type="range" min={0} max={20} value={strokeWidth} onChange={(e) => { const v = Number(e.target.value); setStrokeWidth(v); setProp("strokeWidth", v); }} className="w-full" />
                        </div>
                      </>
                    )}

                    {sel.type === "rect" && (
                      <div>
                        <div className="flex justify-between text-[11px] mb-1">
                          <span>Corner Radius</span>
                          <span>{cornerRadius}px</span>
                        </div>
                        <input type="range" min={0} max={60} value={cornerRadius} onChange={(e) => { const v = Number(e.target.value); setCornerRadius(v); setProp("rx", v); setProp("ry", v); }} className="w-full" />
                      </div>
                    )}
                  </div>
                )}

                {/* IMAGE / SIGNATURE PROPERTIES */}
                {sel.type === "image" && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button type="button" onClick={() => setProp("flipX", !sel.flipX)} className="py-1.5 px-2 rounded border bg-background hover:bg-accent text-xs flex items-center justify-center gap-1">
                      <FlipHorizontal className="w-3.5 h-3.5" /> Flip X
                    </button>
                    <button type="button" onClick={() => setProp("flipY", !sel.flipY)} className="py-1.5 px-2 rounded border bg-background hover:bg-accent text-xs flex items-center justify-center gap-1">
                      <FlipVertical className="w-3.5 h-3.5" /> Flip Y
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Save / Download Actions */}
          <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 6 }}>
            <button
              type="button"
              onClick={applyDesignBtn}
              disabled={!isReady}
              className="w-full py-2.5 px-3 rounded-lg bg-primary text-primary-foreground text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Apply Design
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <button type="button" onClick={() => download("jpeg")} disabled={!isReady}
                className="py-2 px-2 rounded-lg border bg-background hover:bg-accent text-xs font-medium flex items-center justify-center gap-1 disabled:opacity-40">
                <Download className="w-3.5 h-3.5" /> JPG
              </button>
              <button type="button" onClick={() => download("png")} disabled={!isReady}
                className="py-2 px-2 rounded-lg border bg-background hover:bg-accent text-xs font-medium flex items-center justify-center gap-1 disabled:opacity-40">
                <Download className="w-3.5 h-3.5" /> PNG
              </button>
            </div>
          </div>
        </div>

        {/* ── Main Canvas Workspace ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, background: "#eceef2" }}>
          {/* Top Studio Toolbar */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "7px 14px", borderBottom: "1px solid var(--border)", background: "var(--background)", flexShrink: 0, gap: 8
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: isReady ? "#22c55e" : "#f59e0b", display: "inline-block" }} />
              <span style={{ fontSize: 12, color: "var(--muted-foreground)", fontWeight: 500 }}>
                {Math.round(canvasDims.w)} × {Math.round(canvasDims.h)}{!isReady ? " · Loading…" : ""}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <button type="button" onClick={handleUndo} disabled={!canUndo} title="Undo (Ctrl+Z)"
                className="p-1.5 rounded border bg-background hover:bg-accent disabled:opacity-35">
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={handleRedo} disabled={!canRedo} title="Redo (Ctrl+Y)"
                className="p-1.5 rounded border bg-background hover:bg-accent disabled:opacity-35">
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <div className="h-4 w-px bg-border mx-1" />
              <button type="button" onClick={() => setUserZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))} title="Zoom Out"
                className="p-1.5 rounded border bg-background hover:bg-accent">
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => setUserZoom(1)} className="px-2 py-1 rounded border bg-background hover:bg-accent text-[11px] font-medium">
                {Math.round(userZoom * 100)}%
              </button>
              <button type="button" onClick={() => setUserZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))} title="Zoom In"
                className="p-1.5 rounded border bg-background hover:bg-accent">
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Scrollable Canvas Viewport */}
          <div ref={wrapRef} style={{ flex: 1, overflow: "auto", display: "flex", padding: 20, minHeight: 420 }}>
            <div style={{
              margin: "auto",
              width: canvasDims.w * effectiveScale,
              height: canvasDims.h * effectiveScale,
              position: "relative",
              flexShrink: 0,
              boxShadow: "0 10px 36px rgba(0,0,0,0.18)",
              overflow: "hidden",
            }}>
              <div ref={mountRef} style={{
                width: canvasDims.w,
                height: canvasDims.h,
                background: "#fff",
                transform: `scale(${effectiveScale})`,
                transformOrigin: "top left",
                position: "absolute",
                top: 0,
                left: 0,
              }} />
            </div>
          </div>
        </div>

        {/* ── Signature Pad Modal ── */}
        {showSigModal && (
          <div className="absolute inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-background border rounded-xl shadow-2xl w-full max-w-md p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-primary" /> Draw Your Signature
                </h3>
                <button type="button" onClick={() => setShowSigModal(false)} className="p-1 rounded hover:bg-accent">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="border-2 border-dashed rounded-lg bg-white overflow-hidden">
                <canvas
                  ref={sigCanvasRef}
                  width={420}
                  height={180}
                  onPointerDown={handleSigPointerDown}
                  onPointerMove={handleSigPointerMove}
                  onPointerUp={handleSigPointerUp}
                  onPointerLeave={handleSigPointerUp}
                  className="w-full h-[180px] cursor-crosshair touch-none block"
                />
              </div>
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5">
                    <span>Ink:</span>
                    <input type="color" value={sigColor} onChange={(e) => setSigColor(e.target.value)} className="w-6 h-6 border rounded cursor-pointer" />
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span>Size:</span>
                    <input type="range" min={1} max={8} value={sigWidth} onChange={(e) => setSigWidth(Number(e.target.value))} className="w-20" />
                  </label>
                </div>
                <button type="button" onClick={clearSignaturePad} className="px-2.5 py-1 rounded border hover:bg-accent">
                  Clear
                </button>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setShowSigModal(false)} className="px-3 py-1.5 rounded-md border text-xs font-medium hover:bg-accent">
                  Cancel
                </button>
                <button type="button" onClick={insertSignatureToCanvas} className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium">
                  Add Signature
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  });

  export default CanvasTemplateEditor;
