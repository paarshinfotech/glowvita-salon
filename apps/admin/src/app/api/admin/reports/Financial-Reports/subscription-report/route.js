import { NextResponse } from 'next/server';
import _db from '@repo/lib/db';
import VendorModel from '@repo/lib/models/Vendor/Vendor.model';
import SubscriptionPlanModel from '@repo/lib/models/admin/SubscriptionPlan.model';
import DoctorModel from '@repo/lib/models/Vendor/Docters.model';
import { authMiddlewareAdmin } from "../../../../../../middlewareAdmin";
import { buildRegionQueryFromRequest } from "@repo/lib";

// Initialize database connection
const initDb = async () => {
  try {
    await _db();
  } catch (error) {
    console.error("Database connection error:", error);
    throw new Error("Failed to connect to database");
  }
};

// GET - Fetch subscription report data
export const GET = authMiddlewareAdmin(async (req) => {
  try {
    await initDb();

    // Extract filter parameters from query
    const { searchParams } = new URL(req.url);
    const filterType = searchParams.get('filterType'); // 'day', 'month', 'year', or null
    const filterValue = searchParams.get('filterValue'); // specific date value
    const startDateParam = searchParams.get('startDate'); // Custom date range start
    const endDateParam = searchParams.get('endDate'); // Custom date range end
    const userType = searchParams.get('userType'); // 'vendor', 'supplier', 'doctor', or 'all'
    const city = searchParams.get('city'); // City filter
    const businessName = searchParams.get('businessName'); // Business name filter
    const planStatus = searchParams.get('planStatus'); // Plan status filter


    // Build date filter
    const buildDateFilter = (filterType, filterValue, startDateParam, endDateParam) => {
      let startDate, endDate;

      // Handle custom date range first
      if (startDateParam && endDateParam) {
        startDate = new Date(startDateParam);
        endDate = new Date(endDateParam);
        endDate.setHours(23, 59, 59, 999); // Set to end of day
        return { createdAt: { $gte: startDate, $lte: endDate } };
      }

      switch (filterType) {
        case 'day':
          // Specific day - format: YYYY-MM-DD
          const [year, month, day] = filterValue.split('-').map(Number);
          startDate = new Date(year, month - 1, day);
          endDate = new Date(year, month - 1, day, 23, 59, 59, 999);
          break;

        case 'month':
          // Specific month - format: YYYY-MM
          const [monthYear, monthNum] = filterValue.split('-').map(Number);
          startDate = new Date(monthYear, monthNum - 1, 1);
          endDate = new Date(monthYear, monthNum, 1);
          endDate.setTime(endDate.getTime() - 1);
          break;

        case 'year':
          // Specific year - format: YYYY
          const trimmedYearValue = filterValue.trim();
          const yearValue = parseInt(trimmedYearValue);
          startDate = new Date(yearValue, 0, 1);
          endDate = new Date(yearValue, 11, 31, 23, 59, 59, 999);
          break;

        default:
          // No filter - use all time
          startDate = new Date(0);
          endDate = new Date();
      }

      return filterType ? { createdAt: { $gte: startDate, $lte: endDate } } : {};
    };

    const dateFilter = buildDateFilter(filterType, filterValue, startDateParam, endDateParam);

    // Build user type filter
    const buildUserTypeFilter = (userType) => {
      // This function now controls which user types we fetch data for
      // Instead of filtering at the database level, we control which collections we query
      return userType || 'all';
    };

    const userTypeFilter = buildUserTypeFilter(userType);

    // Get subscription data from vendors and suppliers based on filter
    // Get all vendors with subscriptions
    let vendorsWithSubscriptions = [];
    let suppliersWithSubscriptions = [];

    const subscriptionMatch = {
      $or: [
        { "subscription.plan": { $exists: true, $ne: null } },
        { "subscription.history.0": { $exists: true } }
      ]
    };

    if (userTypeFilter === 'all' || userTypeFilter === 'vendor') {
      const regionQuery = buildRegionQueryFromRequest(req);
      vendorsWithSubscriptions = await VendorModel.find({
        ...regionQuery,
        ...subscriptionMatch
      }).populate([
        { path: 'subscription.plan', model: 'SubscriptionPlan' },
        { path: 'subscription.history.plan', model: 'SubscriptionPlan' }
      ]);
    }

    // Get all suppliers with subscriptions
    const SupplierModel = (await import('@repo/lib/models/Vendor/Supplier.model')).default;
    if (userTypeFilter === 'all' || userTypeFilter === 'supplier') {
      const regionQuery = buildRegionQueryFromRequest(req);
      suppliersWithSubscriptions = await SupplierModel.find({
        ...regionQuery,
        ...subscriptionMatch
      }).populate([
        { path: 'subscription.plan', model: 'SubscriptionPlan' },
        { path: 'subscription.history.plan', model: 'SubscriptionPlan' }
      ]);
    }

    // Get all doctors with subscriptions
    let doctorsWithSubscriptions = [];
    if (userTypeFilter === 'all' || userTypeFilter === 'doctor') {
      const regionQuery = buildRegionQueryFromRequest(req);
      doctorsWithSubscriptions = await DoctorModel.find({
        ...regionQuery,
        ...subscriptionMatch
      }).populate([
        { path: 'subscription.plan', model: 'SubscriptionPlan' },
        { path: 'subscription.history.plan', model: 'SubscriptionPlan' }
      ]);
    }

    // Helper to determine real-time subscription status based on date
    const getDerivedStatus = (status, endDate) => {
      const rawStatus = (status || 'Pending').toString().trim();
      const normalizedStatus = rawStatus.toLowerCase();

      if (endDate) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const expiryDate = new Date(endDate);

        // Ensure expiryDate is at the start of its day for comparison
        const expiryDateNormalized = new Date(expiryDate.getFullYear(), expiryDate.getMonth(), expiryDate.getDate());

        if (!isNaN(expiryDateNormalized.getTime()) && today > expiryDateNormalized) {
          return 'Expired';
        }
      }

      if (normalizedStatus === 'active') return 'Active';
      if (normalizedStatus === 'expired') return 'Expired';
      return rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase();
    };

    // Process subscriptions - Ensuring 1 single entry per vendor (latest)
    const processSubscriptions = (users, userType) => {
      return users
        .filter(user => user.subscription && (user.subscription.plan || (user.subscription.history && user.subscription.history.length > 0)))
        .map(user => {
          const sub = user.subscription;
          const historyList = Array.isArray(sub.history) ? sub.history : [];
          const fallbackHistoryPlan = [...historyList].reverse().find(h => h.plan && typeof h.plan === 'object')?.plan;
          const plan = (sub.plan && typeof sub.plan === 'object') ? sub.plan : fallbackHistoryPlan;

          const derivedStatus = getDerivedStatus(sub.status || plan?.status, sub.endDate);
          const price = plan ? (plan.discountedPrice || plan.price || 0) : 0;
          const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');

          return {
            purchaseDate: sub.purchaseDate || sub.startDate,
            vendor: user.businessName || user.shopName || user.name || fullName || 'N/A',
            city: user.city || 'N/A',
            subscription: plan?.name || 'Unknown Plan',
            startDate: sub.startDate,
            endDate: sub.endDate,
            price: price,
            planStatus: derivedStatus,
            paymentMode: sub.paymentMode || sub.paymentMethod || 'Online',
            userType: userType,
            type: userType,
            vendorId: user._id,
            vendorEmail: user.email || 'N/A',
            vendorPhone: user.phone || user.mobile || 'N/A',
            vendorAddress: user.address || 'N/A',
            vendorRegistrationDate: user.createdAt || 'N/A',
            rawSubscription: sub // Keep raw for revenue calc
          };
        })
        .filter(Boolean);
    };

    // Process subscriptions for each user type
    const vendorSubscriptions = (userTypeFilter === 'all' || userTypeFilter === 'vendor')
      ? processSubscriptions(vendorsWithSubscriptions, 'vendor')
      : [];
    const supplierSubscriptions = (userTypeFilter === 'all' || userTypeFilter === 'supplier')
      ? processSubscriptions(suppliersWithSubscriptions, 'supplier')
      : [];
    const doctorSubscriptions = (userTypeFilter === 'all' || userTypeFilter === 'doctor')
      ? processSubscriptions(doctorsWithSubscriptions, 'doctor')
      : [];

    // Combine all unique vendor records
    let allSubscriptions = [
      ...vendorSubscriptions,
      ...supplierSubscriptions,
      ...doctorSubscriptions
    ];

    // Apply query filters (date range, city, businessName, planStatus)
    const hasDateRange = Boolean((startDateParam && endDateParam) || (filterType && filterValue));
    let filterStartDate = null;
    let filterEndDate = null;
    if (hasDateRange) {
      if (startDateParam && endDateParam) {
        filterStartDate = new Date(startDateParam);
        filterStartDate.setHours(0, 0, 0, 0);
        filterEndDate = new Date(endDateParam);
        filterEndDate.setHours(23, 59, 59, 999);
      } else if (dateFilter?.createdAt) {
        filterStartDate = dateFilter.createdAt.$gte;
        filterEndDate = dateFilter.createdAt.$lte;
      }
    }

    if (filterStartDate && filterEndDate && !isNaN(filterStartDate.getTime()) && !isNaN(filterEndDate.getTime())) {
      const inRange = (d) => {
        if (!d) return false;
        const dt = new Date(d);
        return !isNaN(dt.getTime()) && dt >= filterStartDate && dt <= filterEndDate;
      };
      allSubscriptions = allSubscriptions.filter((sub) => {
        if (inRange(sub.purchaseDate || sub.startDate)) return true;
        return Array.isArray(sub.rawSubscription?.history) &&
          sub.rawSubscription.history.some((h) => inRange(h.purchaseDate || h.startDate));
      });
    }

    if (city && city !== 'all') {
      const targetCity = city.trim().toLowerCase();
      allSubscriptions = allSubscriptions.filter(
        (sub) => (sub.city || '').trim().toLowerCase() === targetCity
      );
    }

    if (businessName && businessName !== 'all') {
      const targetName = businessName.trim().toLowerCase();
      allSubscriptions = allSubscriptions.filter(
        (sub) => (sub.vendor || '').trim().toLowerCase() === targetName
      );
    }

    if (planStatus && planStatus !== 'all') {
      const targetStatus = planStatus.trim().toLowerCase();
      allSubscriptions = allSubscriptions.filter((sub) => {
        if ((sub.planStatus || '').trim().toLowerCase() === targetStatus) return true;
        return Array.isArray(sub.rawSubscription?.history) &&
          sub.rawSubscription.history.some(
            (h) => getDerivedStatus(h.status, h.endDate).toLowerCase() === targetStatus
          );
      });
    }

    // Sort by purchase date (newest first)
    allSubscriptions.sort((a, b) => new Date(b.purchaseDate) - new Date(a.purchaseDate));

    // Calculate totals with strict business rules
    let totalRevenue = 0;
    let activePlans = 0;
    let inactivePlans = 0;

    allSubscriptions.forEach(sub => {
      // 1. Plan Status Counts (already derived)
      if (sub.planStatus === 'Active') {
        activePlans++;
      } else {
        inactivePlans++;
      }

      // 2. Revenue calculation
      const currentSub = sub.rawSubscription;
      const plansToCount = [];

      if (sub.price > 0) {
        plansToCount.push({
          price: sub.price,
          start: sub.startDate ? new Date(sub.startDate).getTime() : null,
          end: sub.endDate ? new Date(sub.endDate).getTime() : null
        });
      }

      if (currentSub.history && currentSub.history.length > 0) {
        currentSub.history.forEach(hItem => {
          const hPrice = (hItem.plan?.discountedPrice || hItem.plan?.price || 0);
          if (hPrice > 0) {
            plansToCount.push({
              price: hPrice,
              start: hItem.startDate ? new Date(hItem.startDate).getTime() : null,
              end: hItem.endDate ? new Date(hItem.endDate).getTime() : null
            });
          }
        });
      }

      // Deduplicate exact date matches to prevent double-counting active plans
      const uniquePlans = plansToCount.filter((p, index, self) => {
        if (!p.start || !p.end) return true; // Keep plans without valid dates
        return index === self.findIndex(t => t.start === p.start && t.end === p.end);
      });

      totalRevenue += uniquePlans.reduce((sum, p) => sum + p.price, 0);
    });

    const totalSubscriptions = allSubscriptions.length;

    // Get unique subscription plans
    const subscriptionPlans = [...new Set(allSubscriptions.map(sub => sub.subscription))];

    // Count subscriptions by plan
    const subscriptionsByPlan = {};
    allSubscriptions.forEach(sub => {
      if (!subscriptionsByPlan[sub.subscription]) {
        subscriptionsByPlan[sub.subscription] = 0;
      }
      subscriptionsByPlan[sub.subscription]++;
    });

    // Get unique cities from all users (not just subscriptions) for the filter
    let allCities = [];
    let vendorCities = [];
    let supplierCities = [];

    // Get unique business names for the filter
    let allBusinessNames = [];
    let vendorBusinessNames = [];
    let supplierBusinessNames = [];

    if (userTypeFilter === 'all' || userTypeFilter === 'vendor') {
      const regionQuery = buildRegionQueryFromRequest(req);
      const allVendors = await VendorModel.find(regionQuery);
      vendorCities = [...new Set(allVendors.map(vendor => vendor.city))];
      vendorBusinessNames = [...new Set(allVendors.map(vendor => vendor.businessName || vendor.shopName || vendor.name))]
        .filter(name => name && name !== 'N/A');
    }

    if (userTypeFilter === 'all' || userTypeFilter === 'supplier') {
      const regionQuery = buildRegionQueryFromRequest(req);
      const allSuppliers = await SupplierModel.find(regionQuery);
      supplierCities = [...new Set(allSuppliers.map(supplier => supplier.city))];
      supplierBusinessNames = [...new Set(allSuppliers.map(supplier => supplier.businessName || supplier.shopName || supplier.name))]
        .filter(name => name && name !== 'N/A');
    }

    // Combine cities and business names based on the filter
    let doctorCities = [];
    let doctorBusinessNames = [];

    if (userTypeFilter === 'all' || userTypeFilter === 'doctor') {
      const regionQuery = buildRegionQueryFromRequest(req);
      const allDoctors = await DoctorModel.find(regionQuery);
      doctorCities = [...new Set(allDoctors.map(doctor => doctor.city))];
      doctorBusinessNames = [...new Set(allDoctors.map(doctor => doctor.name))]
        .filter(name => name && name !== 'N/A');
    }

    if (userTypeFilter === 'vendor') {
      allCities = vendorCities;
      allBusinessNames = vendorBusinessNames;
    } else if (userTypeFilter === 'supplier') {
      allCities = supplierCities;
      allBusinessNames = supplierBusinessNames;
    } else if (userTypeFilter === 'doctor') {
      allCities = doctorCities;
      allBusinessNames = doctorBusinessNames;
    } else {
      // 'all' case - combine all cities and names
      allCities = [...new Set([...vendorCities, ...supplierCities, ...doctorCities])];
      allBusinessNames = [...new Set([...vendorBusinessNames, ...supplierBusinessNames, ...doctorBusinessNames])];
    }

    allCities = allCities.filter(city => city && city !== 'N/A');

    return NextResponse.json({
      success: true,
      data: {
        subscriptions: allSubscriptions,
        totalSubscriptions,
        totalRevenue,
        activePlans,
        inactivePlans,
        subscriptionPlans,
        subscriptionsByPlan,
        cities: allCities,
        filter: filterType ? `${filterType}: ${filterValue}` : 'All time'
      }
    }, { status: 200 });

  } catch (error) {
    console.error("Error fetching subscription report:", error);

    return NextResponse.json({
      success: false,
      message: "Error fetching subscription report",
      error: error.message
    }, { status: 500 });
  }
}, ["SUPER_ADMIN", "REGIONAL_ADMIN", "STAFF"], "reports:view");