"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PageContainer } from "@repo/ui/page-container";
import { Input } from "@repo/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@repo/ui/select";
import { ArrowRight, ChevronDown, HelpCircle, Search } from "lucide-react";

interface FaqItem {
  _id: string;
  question: string;
  answer: string;
  category: string;
  categoryDescription?: string;
}

export default function WebFaqPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadFaqs = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/faqs");
        const json = await res.json();
        if (active && json?.success && Array.isArray(json.data)) {
          setFaqs(json.data);
          if (json.data.length > 0) {
            setOpenId(json.data[0]._id);
          }
        }
      } catch (err) {
        console.error("Failed to fetch Web FAQs:", err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadFaqs();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(faqs.map((f) => f.category).filter(Boolean))
    );
    return ["All", ...unique];
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return faqs.filter((faq) => {
      const matchesCat =
        selectedCategory === "All" || faq.category === selectedCategory;
      const matchesSearch =
        !q ||
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q) ||
        (faq.category || "").toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [faqs, selectedCategory, searchTerm]);

  return (
    <PageContainer padding="none">
      <div className="flex flex-col min-h-screen text-foreground bg-background">
        <main className="flex-grow">
          {/* Introduction Banner */}
          <section className="relative w-full py-10 md:py-14 px-6 lg:px-8 bg-[#F1F3F2] overflow-hidden">
            <div className="relative z-10 max-w-4xl mx-auto text-center">
              <div className="inline-flex items-center gap-2 mb-5 px-4 py-2 bg-[#DEE5FF36] border border-black/10 rounded-full">
                <span className="w-2 h-2 rounded-full bg-[#1C1C1C]" />
                <p className="text-[#433D48] text-xs font-semibold tracking-[0.2em] uppercase">
                  GlowVita Help Center
                </p>
              </div>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold text-[#1C1C1C] mb-6 leading-tight tracking-tight">
                Frequently Asked <span className="text-[#422A3C]">Questions</span>
              </h1>
              <p className="text-base sm:text-lg text-[#433D48]/80 leading-relaxed max-w-2xl mx-auto font-light">
                Find quick answers about salon bookings, services, offers, payments, and your GlowVita account.
              </p>
            </div>
          </section>

          {/* FAQ Content Section */}
          <section className="py-10 px-6 lg:px-8 max-w-7xl mx-auto">
            <div className="mb-8 pl-1">
              <h2 className="text-2xl md:text-3xl font-bold text-[#1C1C1C] relative inline-block pb-3 mb-2">
                Browse Questions
                <div className="absolute bottom-0 left-0 w-full h-[3px] bg-gradient-to-r from-[#302131] to-transparent" />
              </h2>
              <p className="text-muted-foreground text-[14px] max-w-2xl mt-1">
                Search or filter by category to find answers quickly
              </p>
            </div>

            {/* Search & Category Dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div className="relative w-full sm:max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search questions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-11 bg-white border-[#00000036] rounded-2xl w-full"
                />
              </div>

              {categories.length > 1 && (
                <div className="w-full sm:w-64 shrink-0">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="h-11 bg-white border-[#00000036] rounded-2xl w-full">
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat === "All" ? "All Categories" : cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* FAQ Cards */}
            {loading ? (
              <div className="space-y-4">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="bg-white border border-[#00000036] rounded-3xl rounded-tl-none rounded-br-none p-6 animate-pulse"
                  >
                    <div className="h-5 w-2/3 bg-muted rounded mb-3" />
                    <div className="h-4 w-full bg-muted rounded" />
                  </div>
                ))}
              </div>
            ) : filteredFaqs.length === 0 ? (
              <div className="bg-white border border-[#00000036] rounded-3xl rounded-tl-none rounded-br-none p-10 text-center">
                <HelpCircle className="w-10 h-10 text-[#422A3C]/40 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-[#1C1C1C] mb-1">
                  No FAQs Found
                </h3>
                <p className="text-sm text-[#6B6B6B]">
                  {searchTerm || selectedCategory !== "All"
                    ? "Try clearing your search or selecting a different category."
                    : "Frequently asked questions will appear here soon."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredFaqs.map((faq, index) => {
                  const isOpen = openId === faq._id;
                  return (
                    <div
                      key={faq._id}
                      className="bg-white border border-[#00000036] rounded-3xl rounded-tl-none rounded-br-none shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : faq._id)}
                        className="w-full p-6 flex items-start justify-between gap-4 text-left"
                      >
                        <div className="flex items-start gap-4 flex-1">
                          <div className="bg-[#EEF2FC] text-[#422A3C] rounded-[14px] w-11 h-11 flex items-center justify-center flex-shrink-0 font-bold text-sm">
                            {index + 1}
                          </div>
                          <div className="flex-1">
                            {faq.category && (
                              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F0F7FF] text-[#1C1C1C] border border-[#00000020] mb-1.5">
                                {faq.category}
                              </span>
                            )}
                            <h3 className="font-bold text-[#1C1C1C] text-[17px] leading-snug">
                              {faq.question}
                            </h3>
                          </div>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-[#422A3C] flex-shrink-0 mt-1 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-6 pt-0 pl-[5.25rem]">
                          <p className="text-[#6B6B6B] text-[14px] leading-relaxed whitespace-pre-line">
                            {faq.answer}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* CTA Section */}
            <div className="mt-12 bg-gradient-to-br from-primary to-primary/80 rounded-3xl rounded-tl-none rounded-br-none p-8 md:p-10 text-center text-primary-foreground">
              <h2 className="text-2xl md:text-3xl font-serif font-bold mb-3">
                Still Have Questions?
              </h2>
              <p className="text-primary-foreground/90 text-sm md:text-base max-w-2xl mx-auto mb-6">
                Can&apos;t find the answer you&apos;re looking for? Our support team is happy to help.
              </p>
              <Link
                href="/contact"
                className="bg-white hover:bg-white/90 text-primary px-7 py-3 rounded-xl font-semibold text-sm transition-all duration-300 inline-flex items-center gap-2 shadow-sm"
              >
                Reach Us
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        </main>
      </div>
    </PageContainer>
  );
}
