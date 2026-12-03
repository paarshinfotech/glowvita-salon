import { NextResponse } from "next/server";
import mongoose from "mongoose";
import _db from "@repo/lib/db";
import AppointmentModel from "@repo/lib/models/Appointment/Appointment.model";
import StaffModel from "@repo/lib/models/Vendor/Staff.model";
import StaffTransactionsModel from "@repo/lib/models/Vendor/StaffTransaction.model";
import VendorServicesModel from "@repo/lib/models/Vendor/VendorServices.model";
import { authMiddlewareCrm } from "@/middlewareCrm.js";

await _db();

const getDateRanges = (period) => {
  const now = new Date();

  if (period === "day") {
    return {
      startDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0),
      endDate: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999),
    };
  }
  if (period === "month") {
    return {
      startDate: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      endDate: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
    };
  }
  if (period === "year") {
    return {
      startDate: new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0),
      endDate: new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999),
    };
  }

  return {
    startDate: new Date(2020, 0, 1, 0, 0, 0, 0),
    endDate: new Date(now.getFullYear() + 1, 0, 1, 23, 59, 59, 999),
  };
};

const getCustomDateRanges = (startDateStr, endDateStr) => {
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);
  return { startDate, endDate };
};

/**
 * Computes per-staff total sales from completed appointments using the final
 * service price (discounted service price / booked amount + add-ons - coupon/discount),
 * matching StaffAccounting commissionable service amounts (excluding tax & platform fee).
 */
function accumulateStaffSales(
  appointments,
  staffIdSet,
  staffIdByName,
  servicePriceMap,
  serviceNamePriceMap
) {
  const salesMap = new Map();

  const resolveStaffId = (rawId, rawName) => {
    const idStr = rawId ? rawId.toString() : "";
    if (idStr && staffIdSet.has(idStr)) return idStr;
    const normName = typeof rawName === "string" ? rawName.trim().toLowerCase() : "";
    if (normName && staffIdByName.has(normName)) return staffIdByName.get(normName);
    return null;
  };

  const addSale = (staffId, amount) => {
    if (!staffId || !Number.isFinite(amount)) return;
    salesMap.set(staffId, (salesMap.get(staffId) || 0) + amount);
  };

  for (const appt of appointments) {
    if (appt.isMultiService && Array.isArray(appt.serviceItems) && appt.serviceItems.length > 0) {
      const itemEntries = appt.serviceItems.map((item) => {
        const serviceId = (item.service?._id || item.service)?.toString();
        const serviceName = item.service?.name || item.serviceName || "Unknown Service";
        const servicePrice =
          item.amount > 0
            ? item.amount
            : servicePriceMap[serviceId] || serviceNamePriceMap[serviceName] || 0;
        const addOnsTotal = (item.addOns || []).reduce((s, a) => s + (a.price || 0), 0);
        return {
          item,
          itemBase: servicePrice + addOnsTotal,
        };
      });

      const totalBase = itemEntries.reduce((sum, entry) => sum + entry.itemBase, 0);
      const totalDiscount = appt.discountAmount || appt.discount || 0;

      for (const { item, itemBase } of itemEntries) {
        const itemDiscount =
          totalBase > 0 && totalDiscount > 0 ? (itemBase / totalBase) * totalDiscount : 0;
        const itemFinalSale = Math.max(0, itemBase - itemDiscount);
        const staffId = resolveStaffId(item.staff?._id || item.staff, item.staffName);
        addSale(staffId, itemFinalSale);
      }
      continue;
    }

    const serviceId = (appt.service?._id || appt.service)?.toString();
    const serviceName = appt.service?.name || appt.serviceName || "Unknown Service";
    const servicePrice =
      appt.amount > 0
        ? appt.amount
        : servicePriceMap[serviceId] || serviceNamePriceMap[serviceName] || 0;
    const baseAmount = servicePrice + (appt.addOnsAmount || 0);
    const discount = appt.discountAmount || appt.discount || 0;
    const finalServiceSale = Math.max(0, baseAmount - discount);

    if (
      appt.isWeddingService &&
      Array.isArray(appt.weddingPackageDetails?.teamMembers) &&
      appt.weddingPackageDetails.teamMembers.length > 0
    ) {
      const members = appt.weddingPackageDetails.teamMembers;
      const share = finalServiceSale / members.length;
      for (const m of members) {
        const staffId = resolveStaffId(m?._id || m, m?.fullName || m?.name);
        addSale(staffId, share);
      }
    } else {
      const staffId = resolveStaffId(appt.staff?._id || appt.staff, appt.staffName);
      addSale(staffId, finalServiceSale);
    }
  }

  return salesMap;
}

async function getStaffPerformanceHandler(req) {
  try {
    const vendorId = (req.user.vendorId || req.user.userId || req.user.id).toString();
    const { searchParams } = new URL(req.url);
    const period = searchParams.get("period") || "all";
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    const hasCustomRange = Boolean(startDateParam && endDateParam);
    const hasDateFilter = hasCustomRange || (period && period !== "all");

    const { startDate, endDate } = hasCustomRange
      ? getCustomDateRanges(startDateParam, endDateParam)
      : getDateRanges(period);

    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const thisMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
    const prevMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

    const vendorObjectId = mongoose.Types.ObjectId.isValid(vendorId)
      ? new mongoose.Types.ObjectId(vendorId)
      : null;
    const vendorMatchValues = vendorObjectId ? [vendorId, vendorObjectId] : [vendorId];

    // Fetch staff, vendor service price catalog, and appointments in parallel
    const [allStaff, vendorServicesDoc, filteredAppointments, twoMonthAppointments, commissionStats] =
      await Promise.all([
        StaffModel.find({ vendorId: { $in: vendorMatchValues } })
          .select("_id fullName commissionRate accumulatedEarnings")
          .lean(),
        VendorServicesModel.findOne({ vendor: { $in: vendorMatchValues } }).lean(),
        AppointmentModel.find({
          vendorId: { $in: vendorMatchValues },
          status: { $in: ["completed", "completed without payment"] },
          date: { $gte: startDate, $lte: endDate },
        }).lean(),
        AppointmentModel.find({
          vendorId: { $in: vendorMatchValues },
          status: { $in: ["completed", "completed without payment"] },
          date: { $gte: prevMonthStart, $lte: thisMonthEnd },
        }).lean(),
        StaffTransactionsModel.aggregate([
          {
            $match: {
              vendorId: { $in: vendorMatchValues },
              type: "CREDIT",
              ...(hasDateFilter ? { transactionDate: { $gte: startDate, $lte: endDate } } : {}),
            },
          },
          {
            $group: {
              _id: "$staffId",
              totalCommissionEarned: { $sum: "$amount" },
            },
          },
        ]),
      ]);

    const servicePriceMap = {};
    const serviceNamePriceMap = {};
    if (vendorServicesDoc?.services) {
      for (const s of vendorServicesDoc.services) {
        const price = s.price || 0;
        servicePriceMap[s._id.toString()] = price;
        serviceNamePriceMap[s.name] = price;
      }
    }

    const staffIdSet = new Set(allStaff.map((s) => s._id.toString()));
    const staffIdByName = new Map();
    for (const s of allStaff) {
      if (s.fullName) {
        staffIdByName.set(s.fullName.trim().toLowerCase(), s._id.toString());
      }
    }

    // Filtered sales for Staff Commission Dashboard
    const filteredSalesMap = accumulateStaffSales(
      filteredAppointments,
      staffIdSet,
      staffIdByName,
      servicePriceMap,
      serviceNamePriceMap
    );

    // Split two-month completed appointments into this month vs previous month
    const thisMonthAppts = [];
    const prevMonthAppts = [];
    for (const appt of twoMonthAppointments) {
      const d = new Date(appt.date);
      if (d >= thisMonthStart && d <= thisMonthEnd) {
        thisMonthAppts.push(appt);
      } else if (d >= prevMonthStart && d <= prevMonthEnd) {
        prevMonthAppts.push(appt);
      }
    }

    const thisMonthSalesMap = accumulateStaffSales(
      thisMonthAppts,
      staffIdSet,
      staffIdByName,
      servicePriceMap,
      serviceNamePriceMap
    );
    const prevMonthSalesMap = accumulateStaffSales(
      prevMonthAppts,
      staffIdSet,
      staffIdByName,
      servicePriceMap,
      serviceNamePriceMap
    );

    const commissionMap = new Map();
    for (const stat of commissionStats) {
      commissionMap.set(String(stat._id), stat.totalCommissionEarned || 0);
    }

    const staffCommission = allStaff
      .map((staff) => {
        const id = staff._id.toString();
        const totalSale = Number((filteredSalesMap.get(id) || 0).toFixed(2));
        const hasTx = commissionMap.has(id);
        const totalCommission = hasTx
          ? Number(commissionMap.get(id).toFixed(2))
          : !hasDateFilter
          ? Number((staff.accumulatedEarnings || 0).toFixed(2))
          : 0;

        return {
          staffId: id,
          staffName: staff.fullName,
          totalSale,
          totalCommission,
        };
      })
      .sort((a, b) => b.totalSale - a.totalSale || b.totalCommission - a.totalCommission);

    const teamMembers = allStaff
      .map((staff) => {
        const id = staff._id.toString();
        return {
          staffId: id,
          staffName: staff.fullName,
          thisMonthSale: Number((thisMonthSalesMap.get(id) || 0).toFixed(2)),
          previousMonthSale: Number((prevMonthSalesMap.get(id) || 0).toFixed(2)),
        };
      })
      .sort((a, b) => b.thisMonthSale - a.thisMonthSale || b.previousMonthSale - a.previousMonthSale);

    const thisMonthLabel = thisMonthStart.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    const previousMonthLabel = prevMonthStart.toLocaleDateString("en-US", { month: "short", year: "numeric" });

    return NextResponse.json({
      success: true,
      data: {
        staffCommission,
        teamMembers,
        labels: {
          thisMonth: thisMonthLabel,
          previousMonth: previousMonthLabel,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching staff performance metrics:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

export const GET = authMiddlewareCrm(getStaffPerformanceHandler);
