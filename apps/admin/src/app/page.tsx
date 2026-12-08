'use client';
import { useState, useEffect, useRef, useMemo } from 'react';
import { useAppSelector } from '@repo/store/hooks';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@repo/ui/card";
import { FaRupeeSign, FaShoppingCart } from "react-icons/fa";
import { FiUsers, FiActivity, FiXCircle, FiPercent } from "react-icons/fi";
import { SalesOfServicesChart } from '@/components/charts/SalesOfServicesChart';
import { SalesOfProductsChart } from '@/components/charts/SalesOfProductsChart';
import { BusinessBreakdownChart } from '@/components/charts/BusinessBreakdownChart';
import { CityWiseSalesTable } from '@/components/CityWiseSalesTable';

import { Skeleton } from "@repo/ui/skeleton";
import { useGetAdminDashboardStatsQuery } from '@repo/store/api';
import { useSelector } from 'react-redux';
import { selectSelectedRegion } from '@repo/store/slices/adminAuthSlice';
import { Button } from "@repo/ui/button";
import { Calendar } from "lucide-react";

export default function AdminPage() {
  const [filterType, setFilterType] = useState<string>(''); // 'day', 'month', 'year', or ''
  const [filterValue, setFilterValue] = useState<string>(''); // specific date value
  const selectedRegion = useSelector(selectSelectedRegion);

  // Reset filter value when filter type changes
  useEffect(() => {
    setFilterValue('');
  }, [filterType]);

  // Prepare query parameters
  const queryParams = useMemo(() => {
    const params: any = {};

    if (filterType && filterValue) {
      params.filterType = filterType;
      params.filterValue = filterValue;
    } else if (filterType) {
      return null; // Don't fetch if filter type is selected but no value
    }

    if (selectedRegion && selectedRegion !== 'all') {
      params.regionId = selectedRegion;
    }

    return params;
  }, [filterType, filterValue, selectedRegion]);

  const { data: dashboardData, isLoading: isDashboardLoading, isFetching, isError, error, refetch } = useGetAdminDashboardStatsQuery(
    queryParams !== null ? queryParams : undefined,
    { skip: queryParams === null }
  );

  // Total Business — from Consolidated Sales Report aggregatedTotals.totalBusiness (source of truth)
  const totalBusinessValue = useMemo(() => {
    return dashboardData?.totalBusiness || 0;
  }, [dashboardData]);

  // Total Revenue — Revenue Report formula: taxes + platform fees + subscription + SMS
  // Uses same consolidated report aggregatedTotals fields as the Revenue Report page.
  const totalRevenueValue = useMemo(() => {
    return (dashboardData?.serviceTax || 0) +
      (dashboardData?.productTax || 0) +
      (dashboardData?.productPlatformFee || 0) +
      (dashboardData?.servicePlatformFees || 0) +
      (dashboardData?.subscriptionAmount || 0) +
      (dashboardData?.smsAmount || 0);
  }, [dashboardData]);

  // Show placeholder data when filter is selected but no value chosen
  const showPlaceholder = Boolean(filterType && !filterValue);

  // Aggregate data for Business Breakdown Chart
  const businessBreakdownData = useMemo(() => {
    if (!dashboardData || showPlaceholder) return {
      serviceAmount: 0,
      productAmount: 0,
      platformFees: 0,
      taxes: 0,
      subscriptionAmount: 0,
      smsAmount: 0
    };

    return {
      serviceAmount: Math.max(0, (dashboardData.serviceAmount || 0) - (dashboardData.totalDiscount || 0)),
      productAmount: dashboardData.productAmount || 0,
      platformFees: (dashboardData.servicePlatformFees || 0) + (dashboardData.productPlatformFee || 0),
      taxes: (dashboardData.serviceTax || 0) + (dashboardData.productTax || 0),
      subscriptionAmount: dashboardData.subscriptionAmount || 0,
      smsAmount: dashboardData.smsAmount || 0
    };
  }, [dashboardData, showPlaceholder]);

  // Combine loading states
  const isLoading = isDashboardLoading;

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  };

  // Handle filter change with auto-refetch
  const handleFilterTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const type = e.target.value;
    setFilterType(type);
    // Reset filter value when type changes
    setFilterValue('');
  };

  const handleFilterValueChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFilterValue(e.target.value);
  };

  // Reset filters
  const resetFilters = () => {
    setFilterType('');
    setFilterValue('');
  };


  // Render skeleton loaders when data is loading
  if (isLoading) {
    return (
      <div className="flex-1 space-y-6 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        </div>

        {/* Date Filter Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6 p-4 bg-card rounded-xl border border-border shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground shrink-0">
            <Calendar className="h-4 w-4" />
            <span className="text-sm font-medium">Filter by:</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto flex-wrap">
            <select
              className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-[130px]"
              value={filterType}
              onChange={handleFilterTypeChange}
            >
              <option value="">All Time</option>
              <option value="day">Day</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
            </select>

            {filterType === 'day' && (
              <input
                type="date"
                className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-auto"
                value={filterValue}
                onChange={handleFilterValueChange}
              />
            )}

            {filterType === 'month' && (
              <input
                type="month"
                className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-auto"
                value={filterValue}
                onChange={handleFilterValueChange}
              />
            )}

            {filterType === 'year' && (
              <select
                className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-[130px]"
                value={filterValue}
                onChange={handleFilterValueChange}
              >
                <option value="">Select a year</option>
                {Array.from({ length: new Date().getFullYear() - 2019 }, (_, i) => {
                  const year = 2020 + i;
                  return <option key={year} value={year}>{year}</option>;
                })}
              </select>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              className="w-full sm:w-auto"
            >
              Reset Filters
            </Button>
          </div>
        </div>

        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="bg-primary/5 border border-primary/20">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <Skeleton className="h-4 w-24 mb-2" />
                    <Skeleton className="h-8 w-32 mb-2" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 mt-6">
          {[...Array(6)].map((_, i) => (
            <Card key={i + 4} className="bg-primary/5 border border-primary/20">
              <CardContent className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <Skeleton className="h-4 w-24 mb-2" />
                    <Skeleton className="h-8 w-32 mb-2" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6">
          <Card className="bg-primary/5 border border-primary/20">
            <CardHeader>
              <Skeleton className="h-6 w-40 mb-2" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-64 w-full" />
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 mt-6">
          <Card className="bg-primary/5 border border-primary/20">
            <CardHeader>
              <Skeleton className="h-6 w-48 mb-2" />
              <Skeleton className="h-4 w-64" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-4 w-full" />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Show error message if there was an error
  if (isError) {
    return (
      <div className="flex-1 space-y-6 p-4 md:p-8">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        </div>
        <div className="text-red-500 p-4 bg-destructive/10 rounded-lg border border-destructive/20">
          Error: Failed to fetch dashboard data
        </div>
      </div>
    );
  }


  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 min-h-screen bg-background">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-3xl font-bold font-headline mb-1 bg-gradient-to-r from-foreground via-primary to-primary/80 bg-clip-text text-transparent">
          Admin Dashboard
        </h1>
      </div>

      {/* Date Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6 p-4 bg-card rounded-xl border border-border shadow-sm">
        <div className="flex items-center gap-2 text-muted-foreground shrink-0">
          <Calendar className="h-4 w-4" />
          <span className="text-sm font-medium">Filter by:</span>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto flex-wrap">
          <select
            className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-[130px]"
            value={filterType}
            onChange={handleFilterTypeChange}
          >
            <option value="">All Time</option>
            <option value="day">Day</option>
            <option value="month">Month</option>
            <option value="year">Year</option>
          </select>

          {filterType === 'day' && (
            <input
              type="date"
              className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-auto"
              value={filterValue}
              onChange={handleFilterValueChange}
            />
          )}

          {filterType === 'month' && (
            <input
              type="month"
              className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-auto"
              value={filterValue}
              onChange={handleFilterValueChange}
            />
          )}

          {filterType === 'year' && (
            <select
              className="border rounded-lg p-2 text-sm bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary w-full sm:w-[130px]"
              value={filterValue}
              onChange={handleFilterValueChange}
            >
              <option value="">Select a year</option>
              {Array.from({ length: new Date().getFullYear() - 2019 }, (_, i) => {
                const year = 2020 + i;
                return <option key={year} value={year}>{year}</option>;
              })}
            </select>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={resetFilters}
            className="w-full sm:w-auto"
          >
            Reset Filters
          </Button>
        </div>
      </div>

      {/* First Row: Business & Financial Overview */}
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Total Business (Sum of all revenue components) */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Total Business</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency(totalBusinessValue)}
                </div>
                <div className="text-[10px] text-secondary-foreground/70 mt-1 line-clamp-2">
                  Total Service Amount + Total Product Amount + Service Tax + Product Tax/GST + Product Platform Fee + Service Platform Fees + Subscription Amount + SMS Amount - Discounts
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaRupeeSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Total Revenue */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Total Revenue</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency(totalRevenueValue)}
                </div>
                <div className="text-[10px] text-secondary-foreground/70 mt-1 line-clamp-2">
                  Service Tax + Product Tax/GST + Product Platform Fee + Service Platform Fees + Subscription Amount + SMS Amount
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaRupeeSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Total Service Amount */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Total Service Amount</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency(Math.max(0, (dashboardData?.serviceAmount || 0) - (dashboardData?.totalDiscount || 0)))}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Vendor: {showPlaceholder ? "₹0.00" : formatCurrency(Math.max(0, (dashboardData?.serviceAmount || 0) - (dashboardData?.totalDiscount || 0)))}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaRupeeSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 4: Total Product Amount */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Total Product Amount</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.productAmount || 0)}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Vendor: {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.productAmount || 0)}</span>
                  <span className="font-medium shrink-0">Supplier: {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.supplierProductAmount || 0)}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaRupeeSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Second Row: Detailed Performance Cards */}
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 mt-6">
        {/* Card 5: Platform Fees */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Platform Fees</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency((dashboardData?.servicePlatformFees || 0) + (dashboardData?.productPlatformFee || 0))}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Service: {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.servicePlatformFees || 0)}</span>
                  <span className="font-medium shrink-0">Product: {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.productPlatformFee || 0)}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FiPercent className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 6: Tax Collected */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Tax Collected</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency((dashboardData?.serviceTax || 0) + (dashboardData?.productTax || 0))}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Service Tax: {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.serviceTax || 0)}</span>
                  <span className="font-medium shrink-0">Product GST: {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.productTax || 0)}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaRupeeSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 7: Subscription Amount */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Subscription Amount</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.subscriptionAmount || 0)}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Active: {showPlaceholder ? "0" : (dashboardData?.subscriptionStats?.active || 0).toLocaleString()}</span>
                  <span className="font-medium shrink-0">Inactive: {showPlaceholder ? "0" : (dashboardData?.subscriptionStats?.inactive || 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaRupeeSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 8: SMS Amount */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">SMS Amount</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "₹0.00" : formatCurrency(dashboardData?.smsAmount || 0)}
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaRupeeSign className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 9: Total Bookings */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Total Bookings</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "0" : (dashboardData?.totalBookings?.current || 0).toLocaleString()}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Online: {showPlaceholder ? "0" : (dashboardData?.totalBookings?.online || 0).toLocaleString()}</span>
                  <span className="font-medium shrink-0">Offline: {showPlaceholder ? "0" : (dashboardData?.totalBookings?.offline || 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FaShoppingCart className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 10: Completed Appointments */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Completed Appointments</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "0" : (dashboardData?.totalBookings?.completed || 0).toLocaleString()}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Online: {showPlaceholder ? "0" : (dashboardData?.totalBookings?.completedOnline || 0).toLocaleString()}</span>
                  <span className="font-medium shrink-0">Offline: {showPlaceholder ? "0" : (dashboardData?.totalBookings?.completedOffline || 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FiActivity className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 11: Cancelled Bookings */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Cancelled Bookings</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "0" : (dashboardData?.cancelledBookings?.current || 0).toLocaleString()}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium text-primary/80 shrink-0">Online: {showPlaceholder ? "0" : (dashboardData?.cancelledBookings?.online || 0).toLocaleString()}</span>
                  <span className="font-medium shrink-0">Offline: {showPlaceholder ? "0" : (dashboardData?.cancelledBookings?.offline || 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FiXCircle className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 12: Total Business User (Merged Vendors & Suppliers) */}
        <Card className="group relative overflow-hidden bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-secondary-foreground mb-1 truncate">Total Business User</p>
                <div className="text-2xl font-bold text-secondary-foreground truncate">
                  {showPlaceholder ? "0" : ((dashboardData?.totalVendors?.current || 0) + (dashboardData?.totalSuppliers?.current || 0)).toLocaleString()}
                </div>
                <div className="flex flex-wrap text-xs text-secondary-foreground/70 mt-1 gap-x-3 gap-y-0.5">
                  <span className="font-medium shrink-0">Vendors: {showPlaceholder ? "0" : (dashboardData?.totalVendors?.current || 0).toLocaleString()}</span>
                  <span className="font-medium shrink-0">Suppliers: {showPlaceholder ? "0" : (dashboardData?.totalSuppliers?.current || 0).toLocaleString()}</span>
                </div>
              </div>
              <div className="p-3 bg-primary/10 rounded-full shrink-0">
                <FiUsers className="h-6 w-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardHeader>
            <CardTitle className="font-headline text-xl">Service sales</CardTitle>
            <CardDescription>Popular services across all salons</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <div className="overflow-x-auto">
              <SalesOfServicesChart servicesData={dashboardData?.services || []} filterType={filterType} filterValue={filterValue} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-primary/5 border border-primary/20 transition-all duration-300">
          <CardHeader>
            <CardTitle className="font-headline text-xl">Product sales</CardTitle>
            <CardDescription>Popular products across all vendors</CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            <SalesOfProductsChart productsData={dashboardData?.products || []} filterType={filterType} filterValue={filterValue} />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <div className="lg:col-span-1">
          <CityWiseSalesTable
            data={dashboardData?.cityWiseSales || []}
            isLoading={isLoading || isFetching}
            filterType={filterType}
            filterValue={filterValue}
            className="h-full"
          />
        </div>
        <div className="lg:col-span-1">
          <Card className="bg-primary/5 border border-primary/20 transition-all duration-300 h-full">
            <CardHeader>
              <CardTitle className="font-headline text-xl">Business Breakdown</CardTitle>
              <CardDescription>Revenue composition across all categories</CardDescription>
            </CardHeader>
            <CardContent>
              <BusinessBreakdownChart data={businessBreakdownData} />
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Total Business Value:</span>
                  <span className="font-bold text-foreground">{showPlaceholder ? "₹0.00" : formatCurrency(totalBusinessValue)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}