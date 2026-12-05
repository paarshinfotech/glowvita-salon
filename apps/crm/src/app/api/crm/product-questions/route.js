import { NextResponse } from "next/server";
import _db from "../../../../../../../packages/lib/src/db.js";
import ProductQuestion from "@repo/lib/models/Vendor/ProductQuestion.model";
import ProductModel from '@repo/lib/models/Vendor/Product.model';
import UserModel from '@repo/lib/models/user/User.model';
import { authMiddlewareCrm } from "../../../../middlewareCrm";

await _db();

// GET - Fetch all questions for vendor's products
export const GET = authMiddlewareCrm(async (request) => {
  try {
    const vendorId = request.user.userId;
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter') || 'all'; // all, answered, unanswered

    // Build query
    let query = { vendorId };
    
    if (filter === 'answered') {
      query.isAnswered = true;
    } else if (filter === 'unanswered') {
      query.isAnswered = false;
    }

    // Get all questions for vendor's products
    const questions = await ProductQuestion.find(query)
      .populate({
        path: 'productId',
        select: 'productName productImages price category',
      })
      .sort({ createdAt: -1 })
      .lean();

    // Resolve actual customer names from UserModel when userName is missing or 'Anonymous'
    const userIds = [...new Set(questions.map(q => q.userId).filter(Boolean))];
    const userEmails = [...new Set(questions.map(q => q.userEmail).filter(Boolean))];
    const users = (userIds.length > 0 || userEmails.length > 0)
      ? await UserModel.find({
          $or: [
            ...(userIds.length > 0 ? [{ _id: { $in: userIds } }] : []),
            ...(userEmails.length > 0 ? [{ emailAddress: { $in: userEmails } }] : []),
          ]
        }).select('firstName lastName emailAddress').lean()
      : [];

    const userById = new Map(users.map(u => [String(u._id), u]));
    const userByEmail = new Map(users.filter(u => u.emailAddress).map(u => [u.emailAddress.toLowerCase(), u]));

    const enrichedQuestions = questions.map(q => {
      const currentName = (q.userName || '').trim();
      if (!currentName || currentName.toLowerCase() === 'anonymous') {
        const matchedUser =
          (q.userId && userById.get(String(q.userId))) ||
          (q.userEmail && userByEmail.get(q.userEmail.toLowerCase()));
        const fullName = matchedUser
          ? [matchedUser.firstName, matchedUser.lastName].filter(Boolean).join(' ').trim()
          : '';
        return {
          ...q,
          userName: fullName || (q.userEmail ? q.userEmail.split('@')[0] : 'Customer'),
        };
      }
      return q;
    });

    return NextResponse.json({
      success: true,
      questions: enrichedQuestions,
    }, { status: 200 });

  } catch (error) {
    console.error("Error fetching product questions:", error);
    return NextResponse.json({
      success: false,
      message: "Failed to fetch questions",
      error: error.message
    }, { status: 500 });
  }
});
