"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@repo/ui/card";
import { Button } from "@repo/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@repo/ui/dialog";

export interface StaffCommissionRow {
  staffId: string;
  staffName: string;
  totalSale: number;
  totalCommission: number;
}

export interface TeamMemberRow {
  staffId: string;
  staffName: string;
  thisMonthSale: number;
  previousMonthSale: number;
}

export interface StaffPerformanceResponse {
  staffCommission: StaffCommissionRow[];
  teamMembers: TeamMemberRow[];
  labels: {
    thisMonth: string;
    previousMonth: string;
  };
}

export interface DateFilterParams {
  filterType?: "preset" | "custom";
  presetPeriod?: "day" | "month" | "year" | "all";
  startDate?: string;
  endDate?: string;
}

const inflightRequests = new Map<string, Promise<StaffPerformanceResponse>>();

async function fetchStaffPerformanceOnce(url: string): Promise<StaffPerformanceResponse> {
  const existing = inflightRequests.get(url);
  if (existing) return existing;

  const promise = (async () => {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Failed to fetch staff performance (${res.status})`);
    }
    const result = await res.json();
    if (!result.success) {
      throw new Error(result.message || "Failed to load staff performance");
    }
    return result.data as StaffPerformanceResponse;
  })().finally(() => {
    inflightRequests.delete(url);
  });

  inflightRequests.set(url, promise);
  return promise;
}

export function useStaffPerformanceMetrics({
  filterType = "preset",
  presetPeriod = "all",
  startDate = "",
  endDate = "",
}: DateFilterParams) {
  const [data, setData] = useState<StaffPerformanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        let url = "/api/crm/vendor/metrics/staff-performance";
        const params = new URLSearchParams();
        if (filterType === "custom" && startDate && endDate) {
          params.append("startDate", startDate);
          params.append("endDate", endDate);
        } else if (presetPeriod && presetPeriod !== "all") {
          params.append("period", presetPeriod);
        }
        const qs = params.toString();
        if (qs) url += `?${qs}`;

        const payload = await fetchStaffPerformanceOnce(url);
        if (active) setData(payload);
      } catch (err: any) {
        if (active) {
          console.error("Error fetching staff performance metrics:", err);
          setError(err?.message || "Failed to load data");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [filterType, presetPeriod, startDate, endDate]);

  return { data, loading, error };
}

export const formatInrCurrency = (amount: number): string =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount || 0);

interface StaffMetricsTableCardProps<T> {
  title: string;
  description: string;
  dialogTitle: string;
  emptyMessage: string;
  rows: T[];
  loading: boolean;
  error: string | null;
  columns: Array<{
    header: string;
    align?: "left" | "right";
    renderCell: (row: T) => React.ReactNode;
    renderTotal?: (rows: T[]) => React.ReactNode;
  }>;
  getRowKey: (row: T) => string;
  maxVisibleRows?: number;
}

/**
 * Shared dashboard card displaying a summarized 5-row staff metrics table
 * with a View All modal when there are more rows than fit in the container.
 */
export function StaffMetricsTableCard<T>({
  title,
  description,
  dialogTitle,
  emptyMessage,
  rows,
  loading,
  error,
  columns,
  getRowKey,
  maxVisibleRows = 5,
}: StaffMetricsTableCardProps<T>) {
  const [isViewAllOpen, setIsViewAllOpen] = useState(false);

  const renderTable = (items: T[], allRowsForTotals: T[]) => (
    <div className="overflow-x-auto">
      <Table className="min-w-full">
        <TableHeader>
          <TableRow>
            {columns.map((col, idx) => (
              <TableHead
                key={idx}
                className={col.align === "right" ? "text-right whitespace-nowrap" : "whitespace-nowrap"}
              >
                {col.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((row) => (
            <TableRow key={getRowKey(row)}>
              {columns.map((col, idx) => (
                <TableCell
                  key={idx}
                  className={col.align === "right" ? "text-right whitespace-nowrap" : "whitespace-nowrap"}
                >
                  {col.renderCell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
        {allRowsForTotals.length > 0 && columns.some((c) => c.renderTotal) && (
          <TableFooter>
            <TableRow>
              {columns.map((col, idx) => (
                <TableCell
                  key={idx}
                  className={
                    col.align === "right"
                      ? "text-right font-semibold whitespace-nowrap"
                      : "font-semibold whitespace-nowrap"
                  }
                >
                  {col.renderTotal ? col.renderTotal(allRowsForTotals) : idx === 0 ? "Total" : ""}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </div>
  );

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>Loading data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[300px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="h-full">
        <CardHeader>
          <div className="flex justify-between items-center gap-2">
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
            {rows.length > maxVisibleRows && (
              <Button variant="outline" size="sm" onClick={() => setIsViewAllOpen(true)}>
                View All
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {error ? (
            <div className="flex items-center justify-center h-[300px] text-destructive">
              {error}
            </div>
          ) : rows.length > 0 ? (
            renderTable(rows.slice(0, maxVisibleRows), rows)
          ) : (
            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
              {emptyMessage}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isViewAllOpen} onOpenChange={setIsViewAllOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{dialogTitle}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto">{renderTable(rows, rows)}</div>
        </DialogContent>
      </Dialog>
    </>
  );
}
