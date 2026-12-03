"use client";

import {
  formatInrCurrency,
  StaffMetricsTableCard,
  TeamMemberRow,
  useStaffPerformanceMetrics,
} from "./StaffMetricsTableCard";

export function TeamMemberDashboard() {
  const { data, loading, error } = useStaffPerformanceMetrics({
    filterType: "preset",
    presetPeriod: "all",
  });

  const rows = data?.teamMembers || [];
  const thisMonthLabel = data?.labels?.thisMonth;
  const previousMonthLabel = data?.labels?.previousMonth;

  const description =
    thisMonthLabel && previousMonthLabel
      ? `Monthly service sales comparison (${thisMonthLabel} vs ${previousMonthLabel}).`
      : "Monthly service sales comparison (this month vs previous month).";

  return (
    <StaffMetricsTableCard<TeamMemberRow>
      title="Team Member Dashboard"
      description={description}
      dialogTitle="All Team Member Sales"
      emptyMessage="No team member sales data available"
      rows={rows}
      loading={loading}
      error={error}
      getRowKey={(row) => row.staffId}
      columns={[
        {
          header: "Team Member",
          renderCell: (row) => (
            <div className="font-medium truncate max-w-[160px]">{row.staffName}</div>
          ),
          renderTotal: () => "Total",
        },
        {
          header: thisMonthLabel ? `This Month (${thisMonthLabel})` : "This Month Sale",
          align: "right",
          renderCell: (row) => (
            <span className="font-medium">{formatInrCurrency(row.thisMonthSale)}</span>
          ),
          renderTotal: (all) =>
            formatInrCurrency(all.reduce((sum, r) => sum + (r.thisMonthSale || 0), 0)),
        },
        {
          header: previousMonthLabel
            ? `Previous Month (${previousMonthLabel})`
            : "Previous Month Sale",
          align: "right",
          renderCell: (row) => formatInrCurrency(row.previousMonthSale),
          renderTotal: (all) =>
            formatInrCurrency(all.reduce((sum, r) => sum + (r.previousMonthSale || 0), 0)),
        },
      ]}
    />
  );
}
