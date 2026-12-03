"use client";

import {
  DateFilterParams,
  formatInrCurrency,
  StaffCommissionRow,
  StaffMetricsTableCard,
  useStaffPerformanceMetrics,
} from "./StaffMetricsTableCard";

export function StaffCommissionDashboard({
  filterType = "preset",
  presetPeriod = "all",
  startDate = "",
  endDate = "",
}: DateFilterParams) {
  const { data, loading, error } = useStaffPerformanceMetrics({
    filterType,
    presetPeriod,
    startDate,
    endDate,
  });

  const rows = data?.staffCommission || [];

  return (
    <StaffMetricsTableCard<StaffCommissionRow>
      title="Staff Commission Dashboard"
      description="Total sales and total commission earned by each staff member."
      dialogTitle="All Staff Commissions"
      emptyMessage="No staff commission data available"
      rows={rows}
      loading={loading}
      error={error}
      getRowKey={(row) => row.staffId}
      columns={[
        {
          header: "Staff Name",
          renderCell: (row) => (
            <div className="font-medium truncate max-w-[160px]">{row.staffName}</div>
          ),
          renderTotal: () => "Total",
        },
        {
          header: "Sale",
          align: "right",
          renderCell: (row) => formatInrCurrency(row.totalSale),
          renderTotal: (all) =>
            formatInrCurrency(all.reduce((sum, r) => sum + (r.totalSale || 0), 0)),
        },
        {
          header: "Commission",
          align: "right",
          renderCell: (row) => (
            <span className="font-medium">{formatInrCurrency(row.totalCommission)}</span>
          ),
          renderTotal: (all) =>
            formatInrCurrency(all.reduce((sum, r) => sum + (r.totalCommission || 0), 0)),
        },
      ]}
    />
  );
}
