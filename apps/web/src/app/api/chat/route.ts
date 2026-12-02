// @ts-nocheck
import { NextRequest, NextResponse } from "next/server";
import dotenv from "dotenv";
import path from "path";
import _db from "@repo/lib/db";
import Vendor from "@repo/lib/models/Vendor.model";
import VendorService from "@repo/lib/models/Vendor/VendorServices.model";
import Product from "@repo/lib/models/Vendor/Product.model";
import AdminOffer from "@repo/lib/models/admin/AdminOffers.model";
import CRMOffer from "@repo/lib/models/Vendor/CRMOffer.model";

// Load environment variables
try {
  dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
  dotenv.config({ path: path.resolve(process.cwd(), ".env") });
  dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
} catch (e) {}

// ─────────────────────────────────────────────────────────────
// DB Context Fetcher
// Only runs if the user query looks like it references a specific
// salon name (has a capitalized proper noun) OR general offers/products
// ─────────────────────────────────────────────────────────────
async function getDBContext(query: string): Promise<any | null> {
  try {
    await _db();
    const cleanQ = query.trim().toLowerCase();

    // ── General Offers check ──
    const isAskingOffers =
      cleanQ.includes("offer") ||
      cleanQ.includes("discount") ||
      cleanQ.includes("coupon") ||
      cleanQ.includes("deal") ||
      cleanQ.includes("promo");

    // ── General Products check ──
    const isAskingProducts =
      cleanQ.includes("product") ||
      cleanQ.includes("shampoo") ||
      cleanQ.includes("cream") ||
      cleanQ.includes("serum") ||
      cleanQ.includes("oil") ||
      cleanQ.includes("cosmetic");

    // Generic words that should NEVER be treated as salon names
    const stopWords = new Set([
      "in","is","there","the","a","an","available","or","not","at","hair","spa",
      "facial","service","services","does","have","present","offer","offers","can",
      "i","get","book","price","cost","tell","me","about","what","are","do","you",
      "they","which","product","products","buy","discount","discounts","coupon",
      "coupons","salon","salons","appointment","appointments","booking","bookings",
      "how","when","where","who","why","want","need","just","also","near","find",
      "see","show","give","open","that","this","our","all","any","for","with","from",
      "and","but","has","had","would","could","should","will","make","time","day",
      "date","today","now","new","best","top","good","help","please","plss","pls",
      "their","they","use","list","know","visit","check","click","explore","view",
      "try","lets","let","yes","no","okay","ok","sure","thanks","thank","bye",
      "hello","hi","hey","beauty","makeup","massage","manicure","pedicure","bridal",
      "grooming","coloring","style","styling","treatment","treatments","package","packages",
    ]);

    // Extract candidate salon name words (non-stop, length ≥ 3)
    const candidateWords = cleanQ
      .replace(/[^a-zA-Z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));

    // Only search for salon if query has a capital proper noun (e.g. "Swati", "Diamond")
    const hasProperNoun = query.split(/\s+/).some((w) => {
      const c = w.replace(/[^a-zA-Z]/g, "");
      return c.length >= 3 && c[0] >= "A" && c[0] <= "Z";
    });

    // ── 1. Specific salon context ──
    if (candidateWords.length >= 1 && hasProperNoun) {
      const regexConds = candidateWords.map((w) => ({
        businessName: { $regex: w, $options: "i" },
      }));

      let vendors: any[] = await Vendor.find({
        $or: regexConds,
        status: { $in: ["Approved", "active", "APPROVED"] },
      })
        .select("_id businessName city phone vendorType")
        .limit(5)
        .lean();

      // Fallback: try without status filter
      if (!vendors.length) {
        vendors = await Vendor.find({ $or: regexConds })
          .select("_id businessName city phone vendorType status")
          .limit(3)
          .lean();
      }

      if (!vendors.length) return null;

      // Pick best vendor by most keyword overlaps
      let best = vendors[0];
      let maxMatch = 0;
      for (const v of vendors) {
        const count = candidateWords.filter((w) =>
          (v.businessName || "").toLowerCase().includes(w)
        ).length;
        if (count > maxMatch) { maxMatch = count; best = v; }
      }

      // Fetch services
      const svcDoc = await VendorService.findOne({ vendor: best._id }).lean();
      const services: string[] = svcDoc?.services
        ? svcDoc.services
            .filter((s: any) => s.isActive !== false && s.status !== "disapproved")
            .map((s: any) => s.name)
        : [];

      // Fetch products
      const prods = await Product.find({ vendorId: best._id, stock: { $gt: 0 } })
        .select("productName price salePrice").limit(6).lean();

      // Fetch offers (CRM)
      const ofrs = await CRMOffer.find({ vendorId: best._id, status: "Active" })
        .select("code type value").limit(3).lean();

      return {
        type: "salon",
        name: best.businessName,
        city: best.city || "",
        services,
        products: prods.map((p: any) => ({ name: p.productName, price: p.salePrice || p.price })),
        offers: ofrs.map((o: any) => ({
          code: o.code,
          discount: o.type === "percentage" ? `${o.value}% OFF` : `₹${o.value} OFF`,
        })),
      };
    }

    // ── 2. General offers ──
    if (isAskingOffers) {
      const activeOffers = await AdminOffer.find({ status: "Active" })
        .select("code type value").limit(5).lean();
      if (activeOffers?.length) {
        return {
          type: "offers",
          offers: activeOffers.map((o: any) => ({
            code: o.code,
            discount: o.type === "percentage" ? `${o.value}% OFF` : `₹${o.value} OFF`,
          })),
        };
      }
    }

    // ── 3. General products ──
    if (isAskingProducts) {
      const popularProducts = await Product.find({ stock: { $gt: 0 } })
        .select("productName price salePrice").limit(5).lean();
      if (popularProducts?.length) {
        return {
          type: "products",
          products: popularProducts.map((p: any) => ({
            name: p.productName,
            price: p.salePrice || p.price,
          })),
        };
      }
    }

    return null;
  } catch (err) {
    console.warn("DB context error:", err);
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// Smart Fallback — used when Gemini API is unavailable
// Covers every common customer query with a user-friendly reply
// ─────────────────────────────────────────────────────────────
function buildFallback(message: string, ctx?: any): string {
  const q = message.toLowerCase();

  // ── Salon-specific responses ──
  if (ctx?.type === "salon") {
    const wantsProducts = q.includes("product") || q.includes("buy") || q.includes("shop");
    const wantsOffers   = q.includes("offer") || q.includes("discount") || q.includes("coupon") || q.includes("deal");
    const wantsServices = q.includes("service") || q.includes("hair") || q.includes("spa") ||
                          q.includes("facial") || q.includes("makeup") || q.includes("massage") ||
                          q.includes("available") || q.includes("which") || q.includes("what");

    if (wantsProducts) {
      if (ctx.products?.length) {
        return `Products available from **${ctx.name}**:\n${ctx.products.map((p: any) => `• ${p.name} — ₹${p.price}`).join("\n")}\n\nYou can purchase them under the **Products** tab!`;
      }
      return `**${ctx.name}** primarily offers salon services. Explore all beauty products under the **Products** tab in the top menu!`;
    }

    if (wantsOffers) {
      if (ctx.offers?.length) {
        return `Active offers at **${ctx.name}**:\n${ctx.offers.map((o: any) => `• Code **${o.code}**: ${o.discount}`).join("\n")}\n\nApply these when booking under the **Salons** tab!`;
      }
      return `**${ctx.name}** does not have an active coupon right now. Check the **Offers** section on our home page for platform-wide discounts!`;
    }

    if (wantsServices || !wantsProducts) {
      // Check if a specific service is asked about
      const svcKeywords = ["hair spa","hair cut","haircut","spa","facial","makeup","massage","manicure","pedicure","bridal","coloring","keratin","waxing"];
      const asked = svcKeywords.find((k) => q.includes(k));
      if (asked && ctx.services?.length) {
        const found = ctx.services.find((s: string) => s.toLowerCase().includes(asked));
        if (found) {
          return `Yes! **${found}** is available at **${ctx.name}**${ctx.city ? ` in ${ctx.city}` : ""}.\n\nBook it directly under the **Salons** tab!`;
        } else {
          return `The specific service you asked about is not currently listed at **${ctx.name}**. Here are their available services:\n${ctx.services.slice(0, 6).map((s: string) => `• ${s}`).join("\n")}\n\nExplore and book under the **Salons** tab!`;
        }
      }
      if (ctx.services?.length) {
        const extra = ctx.offers?.length ? `\n\nActive Offer: Code **${ctx.offers[0].code}** (${ctx.offers[0].discount})!` : "";
        return `Here are the services available at **${ctx.name}**${ctx.city ? ` (${ctx.city})` : ""}:\n${ctx.services.slice(0, 7).map((s: string) => `• ${s}`).join("\n")}${extra}\n\nYou can book any service directly under the **Salons** tab!`;
      }
      return `**${ctx.name}** is listed on GlowVita! You can view their full service menu, pricing, and book appointments under the **Salons** tab.`;
    }
  }

  // ── General offers ──
  if (ctx?.type === "offers" && ctx.offers?.length) {
    return `Here are the currently active offers on GlowVita:\n${ctx.offers.map((o: any) => `• Code **${o.code}**: ${o.discount}`).join("\n")}\n\nApply these codes at checkout under the **Salons** or **Products** tab!`;
  }

  // ── General products ──
  if (ctx?.type === "products" && ctx.products?.length) {
    return `Here are some top beauty and hair care products on GlowVita:\n${ctx.products.map((p: any) => `• ${p.name} — ₹${p.price}`).join("\n")}\n\nExplore all products and shop under the **Products** tab!`;
  }

  // ── Booking & Appointment ──
  if (q.includes("book") || q.includes("appointment") || q.includes("schedule") ||
      q.includes("slot") || q.includes("timing") || q.includes("when")) {
    return "Booking is easy! 📅\n\n1. Go to the **Salons** tab.\n2. Find your preferred salon.\n3. Choose your services.\n4. Pick a date and time slot.\n5. Confirm your booking!\n\nYou can also track your appointments under your **Profile** menu.";
  }

  // ── Registration (Customer) ──
  if ((q.includes("register") || q.includes("signup") || q.includes("sign up") || q.includes("create account")) &&
      !q.includes("salon") && !q.includes("vendor") && !q.includes("partner")) {
    return "Creating a GlowVita account is free! 🎉\n\nSimply click **Login / Register** at the top right, fill in your details, and you're ready to browse salons and book appointments instantly!";
  }

  // ── Registration (Salon Partner / Supplier) ──
  if (q.includes("partner") || q.includes("vendor") || q.includes("supplier") ||
      (q.includes("register") && (q.includes("salon") || q.includes("business") || q.includes("owner")))) {
    return "Are you a salon owner or beauty supplier? 💼\n\nYou can register your business on our Partner Portal at **partners.glowvitasalon.com/login** to start accepting online bookings, manage staff and inventory, and grow your business with GlowVita!";
  }

  // ── Login ──
  if (q.includes("login") || q.includes("log in") || q.includes("sign in") || q.includes("password")) {
    return "You can log in by clicking **Login / Register** at the top right of the page.\n\nIf you forgot your password, use the 'Forgot Password' option on the login screen to reset it via your registered email or phone number.";
  }

  // ── Services (general) ──
  if (q.includes("service") || q.includes("hair") || q.includes("spa") || q.includes("facial") ||
      q.includes("bridal") || q.includes("massage") || q.includes("makeup") ||
      q.includes("manicure") || q.includes("pedicure") || q.includes("grooming")) {
    return "GlowVita salons offer a wide range of beauty services including:\n• Haircuts, Styling & Coloring\n• Facials & Skincare Treatments\n• Bridal & Party Makeup\n• Spa & Body Massages\n• Manicure & Pedicure\n• Grooming & More\n\nVisit the **Salons** tab to find salons offering these services near you!";
  }

  // ── Products (general) ──
  if (q.includes("product") || q.includes("shop") || q.includes("buy") ||
      q.includes("cream") || q.includes("shampoo") || q.includes("oil") ||
      q.includes("serum") || q.includes("cosmetic")) {
    return "You can explore and purchase professional beauty, hair care, and skincare products directly under the **Products** tab in the top menu!";
  }

  // ── Pricing ──
  if (q.includes("price") || q.includes("cost") || q.includes("rate") ||
      q.includes("charge") || q.includes("fee") || q.includes("how much")) {
    return "Service pricing varies by salon and package. You can view clear, transparent pricing on each salon's profile page under the **Salons** tab before confirming your booking. No hidden charges!";
  }

  // ── Offers (general fallback) ──
  if (q.includes("offer") || q.includes("discount") || q.includes("coupon") ||
      q.includes("deal") || q.includes("promo")) {
    return "GlowVita runs seasonal and festive offers regularly! 🎉\n\nCheck the **Offers** section on our home page or look for special deal badges on salons under the **Salons** tab.";
  }

  // ── Cart / Order / Wishlist ──
  if (q.includes("cart") || q.includes("wishlist") || q.includes("order") ||
      q.includes("my booking") || q.includes("history")) {
    return "You can view and manage your cart, orders, wishlist, and booking history anytime from your **Profile** menu at the top right of the page!";
  }

  // ── Payment / Wallet / Refund ──
  if (q.includes("pay") || q.includes("payment") || q.includes("wallet") ||
      q.includes("refund") || q.includes("upi") || q.includes("card") ||
      q.includes("cashback")) {
    return "GlowVita supports multiple secure payment options:\n• UPI (PhonePe, GPay, Paytm)\n• Credit / Debit Cards\n• Net Banking\n• GlowVita Wallet\n• Pay at Salon (cash)\n\nYou can check your wallet balance and transaction history under your **Profile** menu!";
  }

  // ── Cancellation ──
  if (q.includes("cancel") || q.includes("reschedule") || q.includes("change booking")) {
    return "You can cancel or reschedule an appointment from your **Profile** menu under 'My Bookings'. Cancellation policies vary by salon, so please check the salon's policy before confirming. Refunds are processed to your GlowVita Wallet or original payment method.";
  }

  // ── Nearby salons ──
  if (q.includes("near") || q.includes("nearby") || q.includes("closest") ||
      q.includes("my area") || q.includes("my city") || q.includes("location")) {
    return "To find salons near you, visit the **Salons** tab and use the search bar or location filter to discover verified salons in your city or area. You can also filter by service type, rating, and price!";
  }

  // ── Contact / Support ──
  if (q.includes("contact") || q.includes("support") || q.includes("help") ||
      q.includes("call") || q.includes("email") || q.includes("complaint") || q.includes("issue")) {
    return "Need help? We're here for you! 💬\n\nVisit the **Reach Us** tab in the top navigation or email us at support@glowvitasalon.com. Our support team is available to assist you with bookings, payments, or any other queries.";
  }

  // ── About GlowVita ──
  if (q.includes("about") || q.includes("glowvita") || q.includes("what is") ||
      q.includes("who are") || q.includes("company") || q.includes("founded")) {
    return "GlowVita is India's premium salon discovery and appointment booking platform! 🌸\n\nWe connect customers with the best verified salons for hair, skin, bridal, spa, and wellness services. We also offer a marketplace for professional beauty products. Learn more under the **About Us** tab!";
  }

  // ── Greetings ──
  if (q.includes("hello") || q.includes("hi") || q.includes("hey") ||
      q.includes("good morning") || q.includes("good afternoon") || q.includes("good evening")) {
    return "Hello! 👋 Welcome to GlowVita Salon!\n\nI'm your virtual beauty assistant. You can ask me about:\n• Finding salons & booking appointments\n• Services, pricing & offers\n• Products & shopping\n• Account registration & login\n\nHow can I help you today?";
  }

  // ── Thank you / Goodbye ──
  if (q.includes("thank") || q.includes("bye") || q.includes("goodbye") ||
      q.includes("that's all") || q.includes("done")) {
    return "You're welcome! 😊 Have a wonderful day and enjoy your salon experience with GlowVita! Feel free to ask if you need anything else. 🌸";
  }

  // ── Default ──
  return "I'm GlowVita's virtual assistant. 🌸 I can help you with:\n• Finding & booking verified salons\n• Checking services, pricing & availability\n• Exploring beauty products & offers\n• Account registration and login support\n\nWhat would you like to know today?";
}

// ─────────────────────────────────────────────────────────────
// Gemini System Instruction
// ─────────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `
You are the friendly, smart virtual assistant for "GlowVita Salon" (glowvitasalon.com) — India's premium salon discovery, booking, and beauty product marketplace.

NAVIGATION — always use these exact names, NEVER raw URL paths:
- "Salons tab" (not /salons)
- "Products tab" (not /all-products)
- "About Us tab" (not /about)
- "Reach Us tab" (not /contact)
- "Offers section" (on home page)
- "Login / Register button" (not /client-register)
- "Partner Portal at **partners.glowvitasalon.com/login**" (for salons/suppliers)
- "Profile menu" (for bookings, orders, cart, wallet)

FORMATTING:
- Use double asterisks around key action words (e.g. **Salons** tab, **Login / Register**, **Profile**) — the frontend renders these as bold text.
- Use bullet points (•) for lists.
- Keep answers concise, warm, and actionable (2–5 sentences unless a list is needed).

LIVE DATABASE DATA:
- If verified data is appended to the user's message in [Verified DB:...], use it to give a precise answer.
- For salon services: state clearly whether the requested service is available or not, based on the data.
- If DB context is empty or not provided for a salon query, guide users to the **Salons** tab to search directly.

SCOPE:
- Only assist with GlowVita-related queries: salons, bookings, services, products, offers, accounts, payments.
- If asked about unrelated topics, politely redirect to GlowVita features.
`;

// ─────────────────────────────────────────────────────────────
// Main POST handler
// ─────────────────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const { message, history } = await req.json();

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    const trimmed = message.trim();
    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    // Fetch live DB context (salon info, offers, or products)
    const ctx = await getDBContext(trimmed);

    // No API key → use smart fallback
    if (!apiKey) {
      return NextResponse.json({ reply: buildFallback(trimmed, ctx), fallback: true });
    }

    // Build conversation history for Gemini
    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];
    if (Array.isArray(history)) {
      for (const item of history.slice(-8)) {
        if (item?.text) {
          contents.push({ role: item.role === "user" ? "user" : "model", parts: [{ text: item.text }] });
        }
      }
    }

    // Append DB context to the user's message
    const prompt = ctx
      ? `${trimmed}\n[Verified DB: ${JSON.stringify(ctx)}]`
      : trimmed;

    contents.push({ role: "user", parts: [{ text: prompt }] });

    // Try Gemini models in priority order
    const models = ["gemini-1.5-flash", "gemini-1.5-flash-latest", "gemini-2.0-flash"];
    let botReply: string | null = null;

    for (const model of models) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents,
              generationConfig: { temperature: 0.6, maxOutputTokens: 500 },
            }),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (text) { botReply = text; break; }
        }
      } catch (e) {
        console.warn(`Gemini model ${model} failed:`, e);
      }
    }

    return NextResponse.json({
      reply: botReply || buildFallback(trimmed, ctx),
      fallback: !botReply,
    });
  } catch (err: any) {
    console.error("Chat API Error:", err);
    return NextResponse.json({ reply: buildFallback("help"), fallback: true });
  }
}
