import { NextResponse } from "next/server";
import _db from "@repo/lib/db";
import Faq from "@repo/lib/models/admin/Faq";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await _db();
    const faqs = await Faq.find({
      visible: true,
      $or: [{ platform: "web" }, { platform: { $exists: false } }],
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ success: true, data: faqs }, { status: 200 });
  } catch (error) {
    console.error("Error fetching Web FAQs:", error);
    return NextResponse.json(
      { success: false, message: "Error fetching FAQs", error: error.message },
      { status: 500 }
    );
  }
}
