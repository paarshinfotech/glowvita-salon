import { NextResponse } from 'next/server';
import _db from '@repo/lib/db';
import AppointmentModel from '@repo/lib/models/Appointment/Appointment.model';
import VendorModel from '@repo/lib/models/Vendor/Vendor.model';
import { authMiddlewareAdmin } from "../../../../../../middlewareAdmin";
import { getRegionQuery } from "@repo/lib/utils/regionQuery";

// Initialize database connection
const initDb = async () => {
  try {
    await _db();
  } catch (error) {
    console.error("Database connection error:", error);
    throw new Error("Failed to connect to database");
  }
};

// GET - Fetch selling services report data
export const GET = authMiddlewareAdmin(async (req) => {
  try {
    await initDb();

    // Extract filter parameters from query
    const { searchParams } = new URL(req.url);
    const filterType = searchParams.get('filterType'); // 'day', 'month', 'year', or null
    const filterValue = searchParams.get('filterValue'); // specific date value
    const startDateParam = searchParams.get('startDate'); // Custom date range start
    const endDateParam = searchParams.get('endDate'); // Custom date range end
    const saleType = searchParams.get('saleType'); // 'online', 'offline', or 'all'
    const city = searchParams.get('city'); // City filter
    const vendor = searchParams.get('vendor'); // Vendor filter
    const service = searchParams.get('service'); // Service filter
    const limit = parseInt(searchParams.get('limit')) || 100; // Limit results for performance
    const page = parseInt(searchParams.get('page')) || 1; // Pagination
    const regionId = searchParams.get('regionId'); // Region filter


    // Build date filter
    const buildDateFilter = (filterType, filterValue, startDateParam, endDateParam) => {
      let startDate, endDate;

      // Handle custom date range first
      if (startDateParam && endDateParam) {
        startDate = new Date(startDateParam);
        endDate = new Date(endDateParam);
        endDate.setHours(23, 59, 59, 999); // Set to end of day
        return { date: { $gte: startDate, $lte: endDate } };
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

      return filterType ? { date: { $gte: startDate, $lte: endDate } } : {};
    };

    const dateFilter = buildDateFilter(filterType, filterValue, startDateParam, endDateParam);

    // Build mode filter
    const buildModeFilter = (saleType) => {
      if (!saleType || saleType === 'all') {
        return {};
      }
      return { mode: saleType };
    };

    const modeFilter = buildModeFilter(saleType);

    const regionQuery = getRegionQuery(req.user, regionId);

    // Combine all filters
    const combinedFilter = {
      ...dateFilter,
      ...modeFilter,
      ...regionQuery,
      status: "completed",
      paymentStatus: "completed"
    };

    // Add city filter to the pipeline instead of combinedFilter

    // Service filter will be applied in the pipeline like city and vendor filters

    // 1. Services usage statistics
    const servicesUsagePipeline = [
      // Match appointments within the date filter and only include completed appointments
      { $match: combinedFilter },

      // Lookup vendor and supplier information
      { $lookup: { from: "vendors", localField: "vendorId", foreignField: "_id", as: "v" } },
      { $lookup: { from: "suppliers", localField: "vendorId", foreignField: "_id", as: "s" } },
      { $unwind: { path: "$v", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$s", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          vendorInfo: { $ifNull: ["$v", "$s"] },
          providerType: { $cond: [{ $ifNull: ["$s._id", false] }, "Supplier", "Vendor"] }
        }
      },
      { $unwind: "$vendorInfo" },

      // Apply city filter if provided
      ...(city && city !== 'all' ? [{ $match: { "vendorInfo.city": city } }] : []),
      // Apply vendor filter if provided
      ...(vendor && vendor !== 'all' ? [{ $match: { "vendorInfo.businessName": vendor } }] : []),

      // Process all appointments using the simple rule based on isMultiService field
      {
        $facet: {
          // Single-service appointments: isMultiService is false or doesn't exist
          singleService: [
            {
              $match: {
                $or: [
                  { isMultiService: { $exists: false } },
                  { isMultiService: false }
                ],
                serviceName: { $exists: true, $ne: null }
              }
            },
            // Apply service filter if provided
            ...(service && service !== 'all' ? [
              { $match: { serviceName: service } }
            ] : []),
            {
              $project: {
                serviceName: "$serviceName",
                service: "$service",
                amount: { $ifNull: ["$amount", "$totalAmount"] },
                vendorId: "$vendorId",
                mode: "$mode",
                vendorCity: "$vendorInfo.city", // Add vendor city
                vendorName: "$vendorInfo.businessName", // Add vendor name
                platformFee: "$platformFee",
                serviceTax: "$serviceTax",
                discount: { $max: [{ $ifNull: ["$discountAmount", 0] }, { $ifNull: ["$discount", 0] }] },
                totalAmount: "$totalAmount",
                // Include service items for multi-service handling
                serviceItems: "$serviceItems",
                isMultiService: "$isMultiService"
              }
            }
          ],
          // Multi-service appointments: isMultiService is true
          multiService: [
            {
              $match: {
                isMultiService: true,
                serviceItems: { $exists: true, $ne: [] }
              }
            },
            {
              $addFields: {
                actualTotalServiceAmount: { $sum: "$serviceItems.amount" }
              }
            },
            { $unwind: "$serviceItems" },
            {
              $match: {
                "serviceItems.serviceName": { $exists: true, $ne: null }
              }
            },
            // Apply service filter if provided
            ...(service && service !== 'all' ? [
              { $match: { "serviceItems.serviceName": service } }
            ] : []),
            {
              $project: {
                serviceName: "$serviceItems.serviceName",
                service: "$serviceItems.service",
                amount: "$serviceItems.amount",
                vendorId: "$vendorId",
                mode: "$mode",
                vendorCity: "$vendorInfo.city", // Add vendor city
                vendorName: "$vendorInfo.businessName", // Add vendor name
                platformFee: "$platformFee",
                serviceTax: "$serviceTax",
                discount: { $max: [{ $ifNull: ["$discountAmount", 0] }, { $ifNull: ["$discount", 0] }] },
                totalAmount: "$totalAmount",
                actualTotalServiceAmount: "$actualTotalServiceAmount",
                // Include service items for multi-service handling
                serviceItems: "$serviceItems",
                isMultiService: "$isMultiService"
              }
            }
          ]
        }
      },
      {
        $project: {
          allServices: { $concatArrays: ["$singleService", "$multiService"] }
        }
      },
      { $unwind: "$allServices" },
      {
        $group: {
          _id: {
            serviceName: "$allServices.serviceName",
            vendorId: "$allServices.vendorId"
          },
          name: { $first: "$allServices.serviceName" },
          serviceId: { $first: "$allServices.service" },
          vendorId: { $first: "$allServices.vendorId" },
          vendorName: { $first: "$allServices.vendorName" }, // Add vendor name
          vendorCity: { $first: "$allServices.vendorCity" }, // Add vendor city
          totalBookings: { $sum: 1 },
          totalRevenue: { $sum: { $ifNull: ["$allServices.amount", 0] } },
          totalAmount: { $sum: { $ifNull: ["$allServices.amount", 0] } },
          mode: { $first: "$allServices.mode" },
          // Group all appointments to calculate platform fees and taxes
          appointments: { $push: "$allServices" }
        }
      },
      // Calculate platform fees and taxes
      {
        $addFields: {
          // Calculate total platform fee and service tax for the service group
          totalPlatformFee: {
            $reduce: {
              input: "$appointments",
              initialValue: 0,
              in: {
                $cond: {
                  if: { $eq: ["$$this.isMultiService", true] },
                  then: {
                    // For multi-service, distribute platform fee proportionally
                    $add: [
                      "$$value",
                      {
                        $cond: {
                          if: { $gt: ["$$this.actualTotalServiceAmount", 0] },
                          then: {
                            $multiply: [
                              { $ifNull: ["$$this.platformFee", 0] },
                              { $divide: [{ $ifNull: ["$$this.amount", 0] }, "$$this.actualTotalServiceAmount"] }
                            ]
                          },
                          else: 0
                        }
                      }
                    ]
                  },
                  else: {
                    // For single-service, use the full platform fee
                    $add: ["$$value", { $ifNull: ["$$this.platformFee", 0] }]
                  }
                }
              }
            }
          },
          totalServiceTax: {
            $reduce: {
              input: "$appointments",
              initialValue: 0,
              in: {
                $cond: {
                  if: { $eq: ["$$this.isMultiService", true] },
                  then: {
                    // For multi-service, distribute service tax proportionally
                    $add: [
                      "$$value",
                      {
                        $cond: {
                          if: { $gt: ["$$this.actualTotalServiceAmount", 0] },
                          then: {
                            $multiply: [
                              { $ifNull: ["$$this.serviceTax", 0] },
                              { $divide: [{ $ifNull: ["$$this.amount", 0] }, "$$this.actualTotalServiceAmount"] }
                            ]
                          },
                          else: 0
                        }
                      }
                    ]
                  },
                  else: {
                    // For single-service, use the full service tax
                    $add: ["$$value", { $ifNull: ["$$this.serviceTax", 0] }]
                  }
                }
              }
            }
          },
          totalDiscount: {
            $reduce: {
              input: "$appointments",
              initialValue: 0,
              in: {
                $cond: {
                  if: { $eq: ["$$this.isMultiService", true] },
                  then: {
                    // For multi-service, distribute discount proportionally without changing tax or platform fees
                    $add: [
                      "$$value",
                      {
                        $cond: {
                          if: { $gt: ["$$this.actualTotalServiceAmount", 0] },
                          then: {
                            $multiply: [
                              { $ifNull: ["$$this.discount", 0] },
                              { $divide: [{ $ifNull: ["$$this.amount", 0] }, "$$this.actualTotalServiceAmount"] }
                            ]
                          },
                          else: 0
                        }
                      }
                    ]
                  },
                  else: {
                    // For single-service, use the full discount
                    $add: ["$$value", { $ifNull: ["$$this.discount", 0] }]
                  }
                }
              }
            }
          }
        }
      },
      { $sort: { totalRevenue: -1 } },
      { $skip: (page - 1) * limit },
      { $limit: limit }
    ];

    // Execute the optimized pipeline
    let servicesUsage = await AppointmentModel.aggregate(servicesUsagePipeline);


    // Format data as requested: Service, Vendor, Total Service Amount (₹), Items Sold, Platform Fee, Service Tax, Discount
    const formattedData = servicesUsage
      .filter(service => {
        // Filter out records with invalid vendor names
        const vendorName = service.vendorName || '';
        return vendorName && vendorName.toLowerCase() !== 'vendor' && vendorName.trim() !== '' && vendorName.toLowerCase() !== 'unknown vendor';
      })
      .map(service => {
        const rawServiceAmount = service.totalRevenue || 0;
        const rawPlatformFee = service.totalPlatformFee || 0;
        const rawServiceTax = service.totalServiceTax || 0;
        const rawServiceDiscount = service.totalDiscount || 0;
        const rawServiceSalesTotal = rawServiceAmount + rawPlatformFee + rawServiceTax - rawServiceDiscount;

        return {
          service: service.name,
          vendor: service.vendorName,
          city: service.vendorCity || 'Unknown City',
          totalServiceAmount: `₹${rawServiceAmount.toFixed(2)}`,
          rawTotalServiceAmount: rawServiceAmount,
          itemsSold: service.totalBookings,
          platformFee: rawPlatformFee ? `₹${rawPlatformFee.toFixed(2)}` : null,
          rawPlatformFee,
          serviceTax: rawServiceTax ? `₹${rawServiceTax.toFixed(2)}` : null,
          rawServiceTax,
          serviceDiscount: rawServiceDiscount ? `₹${rawServiceDiscount.toFixed(2)}` : '₹0.00',
          rawServiceDiscount,
          serviceSalesTotal: `₹${rawServiceSalesTotal.toFixed(2)}`,
          rawServiceSalesTotal,
        };
      });


    // Get all services without pagination for accurate vendor count
    const allServicesPipeline = [
      // Match appointments within the date filter and only include completed appointments
      { $match: combinedFilter },
      // Lookup vendor and supplier information
      { $lookup: { from: "vendors", localField: "vendorId", foreignField: "_id", as: "v" } },
      { $lookup: { from: "suppliers", localField: "vendorId", foreignField: "_id", as: "s" } },
      { $unwind: { path: "$v", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$s", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          vendorInfo: { $ifNull: ["$v", "$s"] },
          providerType: { $cond: [{ $ifNull: ["$s._id", false] }, "Supplier", "Vendor"] }
        }
      },
      { $unwind: "$vendorInfo" },

      // Apply city filter if provided
      ...(city && city !== 'all' ? [{ $match: { "vendorInfo.city": city } }] : []),
      // Apply vendor filter if provided
      ...(vendor && vendor !== 'all' ? [{ $match: { "vendorInfo.businessName": vendor } }] : []),
      // Apply service filter if provided
      ...(service && service !== 'all' ? [
        {
          $match: {
            $or: [
              { serviceName: service },
              { "serviceItems.serviceName": service }
            ]
          }
        }
      ] : []),

      // Process all appointments using the simple rule based on isMultiService field
      {
        $facet: {
          // Single-service appointments: isMultiService is false or doesn't exist
          singleService: [
            {
              $match: {
                $or: [
                  { isMultiService: { $exists: false } },
                  { isMultiService: false }
                ],
                serviceName: { $exists: true, $ne: null }
              }
            },
            // Apply service filter if provided
            ...(service && service !== 'all' ? [
              { $match: { serviceName: service } }
            ] : []),
            {
              $project: {
                serviceName: "$serviceName",
                service: "$service",
                amount: { $ifNull: ["$amount", "$totalAmount"] },
                vendorId: "$vendorId",
                mode: "$mode",
                vendorCity: "$vendorInfo.city", // Add vendor city
                vendorName: "$vendorInfo.businessName", // Add vendor name
                platformFee: "$platformFee",
                serviceTax: "$serviceTax",
                discount: { $max: [{ $ifNull: ["$discountAmount", 0] }, { $ifNull: ["$discount", 0] }] },
                totalAmount: "$totalAmount",
                // Include service items for multi-service handling
                serviceItems: "$serviceItems",
                isMultiService: "$isMultiService",
                providerType: "$providerType"
              }
            }
          ],
          // Multi-service appointments: isMultiService is true
          multiService: [
            {
              $match: {
                isMultiService: true,
                serviceItems: { $exists: true, $ne: [] }
              }
            },
            {
              $addFields: {
                actualTotalServiceAmount: { $sum: "$serviceItems.amount" }
              }
            },
            { $unwind: "$serviceItems" },
            {
              $match: {
                "serviceItems.serviceName": { $exists: true, $ne: null }
              }
            },
            // Apply service filter if provided
            ...(service && service !== 'all' ? [
              { $match: { "serviceItems.serviceName": service } }
            ] : []),
            {
              $project: {
                serviceName: "$serviceItems.serviceName",
                service: "$serviceItems.service",
                amount: "$serviceItems.amount",
                vendorId: "$vendorId",
                mode: "$mode",
                vendorCity: "$vendorInfo.city", // Add vendor city
                vendorName: "$vendorInfo.businessName", // Add vendor name
                platformFee: "$platformFee",
                serviceTax: "$serviceTax",
                discount: { $max: [{ $ifNull: ["$discountAmount", 0] }, { $ifNull: ["$discount", 0] }] },
                totalAmount: "$totalAmount",
                actualTotalServiceAmount: "$actualTotalServiceAmount",
                // Include service items for multi-service handling
                serviceItems: "$serviceItems",
                isMultiService: "$isMultiService",
                providerType: "$providerType"
              }
            }
          ]
        }
      },
      {
        $project: {
          allServices: { $concatArrays: ["$singleService", "$multiService"] }
        }
      },
      { $unwind: "$allServices" },
      {
        $group: {
          _id: {
            serviceName: "$allServices.serviceName",
            vendorId: "$allServices.vendorId"
          },
          name: { $first: "$allServices.serviceName" },
          serviceId: { $first: "$allServices.service" },
          vendorId: { $first: "$allServices.vendorId" },
          vendorName: { $first: "$allServices.vendorName" }, // Add vendor name
          vendorCity: { $first: "$allServices.vendorCity" }, // Add vendor city
          totalBookings: { $sum: 1 },
          totalRevenue: { $sum: { $ifNull: ["$allServices.amount", 0] } },
          totalAmount: { $sum: { $ifNull: ["$allServices.amount", 0] } },
          mode: { $first: "$allServices.mode" },
          providerType: { $first: "$allServices.providerType" }, // Add provider type
          // Group all appointments to calculate platform fees and taxes
          appointments: { $push: "$allServices" }
        }
      },
      // Calculate platform fees and taxes
      {
        $addFields: {
          // Calculate total platform fee and service tax for the service group
          totalPlatformFee: {
            $reduce: {
              input: "$appointments",
              initialValue: 0,
              in: {
                $cond: {
                  if: { $eq: ["$$this.isMultiService", true] },
                  then: {
                    // For multi-service, distribute platform fee proportionally
                    $add: [
                      "$$value",
                      {
                        $cond: {
                          if: { $gt: ["$$this.actualTotalServiceAmount", 0] },
                          then: {
                            $multiply: [
                              { $ifNull: ["$$this.platformFee", 0] },
                              { $divide: [{ $ifNull: ["$$this.amount", 0] }, "$$this.actualTotalServiceAmount"] }
                            ]
                          },
                          else: 0
                        }
                      }
                    ]
                  },
                  else: {
                    // For single-service, use the full platform fee
                    $add: ["$$value", { $ifNull: ["$$this.platformFee", 0] }]
                  }
                }
              }
            }
          },
          totalServiceTax: {
            $reduce: {
              input: "$appointments",
              initialValue: 0,
              in: {
                $cond: {
                  if: { $eq: ["$$this.isMultiService", true] },
                  then: {
                    // For multi-service, distribute service tax proportionally
                    $add: [
                      "$$value",
                      {
                        $cond: {
                          if: { $gt: ["$$this.actualTotalServiceAmount", 0] },
                          then: {
                            $multiply: [
                              { $ifNull: ["$$this.serviceTax", 0] },
                              { $divide: [{ $ifNull: ["$$this.amount", 0] }, "$$this.actualTotalServiceAmount"] }
                            ]
                          },
                          else: 0
                        }
                      }
                    ]
                  },
                  else: {
                    // For single-service, use the full service tax
                    $add: ["$$value", { $ifNull: ["$$this.serviceTax", 0] }]
                  }
                }
              }
            }
          },
          totalDiscount: {
            $reduce: {
              input: "$appointments",
              initialValue: 0,
              in: {
                $cond: {
                  if: { $eq: ["$$this.isMultiService", true] },
                  then: {
                    // For multi-service, distribute discount proportionally without changing tax or platform fees
                    $add: [
                      "$$value",
                      {
                        $cond: {
                          if: { $gt: ["$$this.actualTotalServiceAmount", 0] },
                          then: {
                            $multiply: [
                              { $ifNull: ["$$this.discount", 0] },
                              { $divide: [{ $ifNull: ["$$this.amount", 0] }, "$$this.actualTotalServiceAmount"] }
                            ]
                          },
                          else: 0
                        }
                      }
                    ]
                  },
                  else: {
                    // For single-service, use the full discount
                    $add: ["$$value", { $ifNull: ["$$this.discount", 0] }]
                  }
                }
              }
            }
          }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ];

    // Execute the pipeline to get all services
    let allServices = await AppointmentModel.aggregate(allServicesPipeline);

    // Calculate unique vendors count from all services
    const uniqueVendors = [...new Set(allServices.map(service => service.vendorName))].length;

    // Calculate unique services count from all services
    const uniqueServices = [...new Set(allServices.map(service => service.name))].length;

    // Get total count for pagination (without limit/skip)
    const totalCountPipeline = [
      { $match: combinedFilter },
      // Lookup vendor and supplier information
      { $lookup: { from: "vendors", localField: "vendorId", foreignField: "_id", as: "v" } },
      { $lookup: { from: "suppliers", localField: "vendorId", foreignField: "_id", as: "s" } },
      { $unwind: { path: "$v", preserveNullAndEmptyArrays: true } },
      { $unwind: { path: "$s", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          vendorInfo: { $ifNull: ["$v", "$s"] },
          providerType: { $cond: [{ $ifNull: ["$s._id", false] }, "Supplier", "Vendor"] }
        }
      },
      { $unwind: "$vendorInfo" },
      // Apply city filter if provided for count as well
      ...(city && city !== 'all' ? [{ $match: { "vendorInfo.city": city } }] : []),
      // Apply vendor filter if provided for count as well
      ...(vendor && vendor !== 'all' ? [{ $match: { "vendorInfo.businessName": vendor } }] : []),
      // Apply service filter if provided for count as well
      ...(service && service !== 'all' ? [
        {
          $match: {
            $or: [
              { serviceName: service },
              { "serviceItems.serviceName": service }
            ]
          }
        }
      ] : []),
      {
        $facet: {
          singleService: [
            {
              $match: {
                $or: [
                  { isMultiService: { $exists: false } },
                  { isMultiService: false }
                ],
                serviceName: { $exists: true, $ne: null }
              }
            },
            { $project: { serviceName: "$serviceName", vendorId: "$vendorId", isMultiService: "$isMultiService", providerType: "$providerType" } }
          ],
          multiService: [
            {
              $match: {
                isMultiService: true,
                serviceItems: { $exists: true, $ne: [] }
              }
            },
            { $unwind: "$serviceItems" },
            {
              $match: {
                "serviceItems.serviceName": { $exists: true, $ne: null }
              }
            },
            { $project: { serviceName: "$serviceItems.serviceName", vendorId: "$vendorId", isMultiService: "$isMultiService", providerType: "$providerType" } }
          ]
        }
      },
      {
        $project: {
          allServices: { $concatArrays: ["$singleService", "$multiService"] }
        }
      },
      { $unwind: "$allServices" },
      {
        $group: {
          _id: {
            serviceName: "$allServices.serviceName",
            vendorId: "$allServices.vendorId"
          }
        }
      },
      { $count: "total" }
    ];

    const totalCountResult = await AppointmentModel.aggregate(totalCountPipeline);
    const totalServices = totalCountResult.length > 0 ? totalCountResult[0].total : 0;

    // Get unique cities for the filter dropdown
    const cityPipeline = [
      { $match: { status: "completed", paymentStatus: "completed" } }, // Only completed appointments
      { $lookup: { from: "vendors", localField: "vendorId", foreignField: "_id", as: "vendorInfo" } },
      { $unwind: "$vendorInfo" },
      { $group: { _id: "$vendorInfo.city" } }, // Get unique cities
      { $sort: { _id: 1 } } // Sort alphabetically
    ];

    const citiesResult = await AppointmentModel.aggregate(cityPipeline);
    const cities = citiesResult.map(item => item._id).filter(city => city); // Filter out null/undefined cities

    // Get unique vendors for the filter dropdown
    const vendorPipeline = [
      { $match: { status: "completed", paymentStatus: "completed" } }, // Only completed appointments
      { $lookup: { from: "vendors", localField: "vendorId", foreignField: "_id", as: "vendorInfo" } },
      { $unwind: "$vendorInfo" },
      { $group: { _id: "$vendorInfo.businessName" } }, // Get unique vendor names
      { $sort: { _id: 1 } } // Sort alphabetically
    ];

    const vendorsResult = await AppointmentModel.aggregate(vendorPipeline);
    const vendors = vendorsResult.map(item => item._id).filter(vendor => vendor); // Filter out null/undefined vendors

    // Get unique services for the filter dropdown
    const servicePipeline = [
      { $match: { status: "completed", paymentStatus: "completed" } }, // Only completed appointments
      {
        $facet: {
          // Single-service appointments: isMultiService is false or doesn't exist
          singleService: [
            {
              $match: {
                $or: [
                  { isMultiService: { $exists: false } },
                  { isMultiService: false }
                ],
                serviceName: { $exists: true, $ne: null }
              }
            }
          ],
          // Multi-service appointments: isMultiService is true
          multiService: [
            {
              $match: {
                isMultiService: true,
                serviceItems: { $exists: true, $ne: [] }
              }
            },
            { $unwind: "$serviceItems" },
            {
              $match: {
                "serviceItems.serviceName": { $exists: true, $ne: null }
              }
            }
          ]
        }
      },
      {
        $project: {
          allServices: { $concatArrays: ["$singleService", "$multiService"] }
        }
      },
      { $unwind: "$allServices" },
      { $group: { _id: "$allServices.serviceName" } }, // Get unique service names
      { $sort: { _id: 1 } } // Sort alphabetically
    ];

    const servicesResult = await AppointmentModel.aggregate(servicePipeline);
    const services = servicesResult.map(item => item._id).filter(service => service); // Filter out null/undefined services
    // Calculate aggregated totals (Fixed: Use allServices instead of paginated servicesUsage)
    const aggregatedTotals = allServices.reduce((totals, service) => {
      totals.totalServiceAmount += service.totalRevenue || 0;
      totals.totalItemsSold += service.totalBookings || 0;
      totals.totalPlatformFee += service.totalPlatformFee || 0;
      totals.totalServiceTax += service.totalServiceTax || 0;
      totals.totalDiscount += service.totalDiscount || 0;

      if (service.providerType === 'Vendor') {
        totals.vendorServiceAmount += service.totalRevenue || 0;
      } else if (service.providerType === 'Supplier') {
        totals.supplierServiceAmount += service.totalRevenue || 0;
      }

      return totals;
    }, {
      totalServiceAmount: 0,
      vendorServiceAmount: 0,
      supplierServiceAmount: 0,
      totalItemsSold: 0,
      totalPlatformFee: 0,
      totalServiceTax: 0,
      totalDiscount: 0,
    });

    // Calculate Service Sales Total = Service Amount + Service Platform Fee + Service Tax - Service Discount
    aggregatedTotals.totalBusiness = aggregatedTotals.totalServiceAmount + aggregatedTotals.totalPlatformFee + aggregatedTotals.totalServiceTax - aggregatedTotals.totalDiscount;
    aggregatedTotals.totalBusinessFormatted = `₹${aggregatedTotals.totalBusiness.toFixed(2)}`;

    return NextResponse.json({
      success: true,
      data: {
        services: formattedData,
        cities: cities, // Add cities to the response
        vendors: vendors, // Add vendors to the response
        servicesList: services, // Add services to the response
        totalServices: totalServices,
        uniqueVendors: uniqueVendors, // Add unique vendors count to the response
        uniqueServices: uniqueServices, // Add unique services count to the response
        aggregatedTotals: {
          ...aggregatedTotals,
          totalServiceAmountFormatted: `₹${aggregatedTotals.totalServiceAmount.toFixed(2)}`,
          vendorServiceAmountFormatted: `₹${aggregatedTotals.vendorServiceAmount.toFixed(2)}`,
          supplierServiceAmountFormatted: `₹${aggregatedTotals.supplierServiceAmount.toFixed(2)}`,
          totalPlatformFeeFormatted: aggregatedTotals.totalPlatformFee > 0 ? `₹${aggregatedTotals.totalPlatformFee.toFixed(2)}` : null,
          totalServiceTaxFormatted: aggregatedTotals.totalServiceTax > 0 ? `₹${aggregatedTotals.totalServiceTax.toFixed(2)}` : null,
          totalDiscountFormatted: `₹${aggregatedTotals.totalDiscount.toFixed(2)}`,
        }, // Add aggregated totals to the response
        currentPage: page,
        totalPages: Math.ceil(totalServices / limit),
        limit: limit,
        filter: filterType ? `${filterType}: ${filterValue}` : 'All time',
        saleType: saleType || 'all',
        startDate: startDateParam,
        endDate: endDateParam
      }
    }, { status: 200 });

  } catch (error) {
    console.error("Error fetching selling services report:", error);

    return NextResponse.json({
      success: false,
      message: "Error fetching selling services report",
      error: error.message
    }, { status: 500 });
  }
}, ["SUPER_ADMIN", "REGIONAL_ADMIN", "STAFF"], "reports:view");