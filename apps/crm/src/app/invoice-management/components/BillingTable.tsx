"use client";

import { Card, CardContent } from "@repo/ui/card";
import { Button } from "@repo/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@repo/ui/table";
import { Eye, Download, Scissors, Package } from "lucide-react";
import { Billing, BillingItem } from './types';
import { formatDate, formatCurrency } from './utils';

interface BillingTableProps {
  billings: Billing[];
  onViewInvoice: (billing: Billing) => void;
  onDownloadInvoice: (billing: Billing) => void;
}

// Get item type for display
const getItemTypeDisplay = (itemType: 'Service' | 'Product') => {
  return itemType === 'Service' ? (
    <span className="inline-flex items-center text-blue-600">
      <Scissors className="w-4 h-4 mr-1" />
      Service
    </span>
  ) : (
    <span className="inline-flex items-center text-green-600">
      <Package className="w-4 h-4 mr-1" />
      Product
    </span>
  );
};

export default function BillingTable({ billings, onViewInvoice, onDownloadInvoice }: BillingTableProps) {
  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden lg:block">
        <div
          className="overflow-x-auto overflow-y-auto max-h-[600px] rounded-2xl border border-border/50"
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 #f1f5f9' }}
        >
          <Table>
            <TableHeader className="bg-gradient-to-r from-muted/50 to-muted/30">
              <TableRow className="border-border/50">
                <TableHead className="font-semibold whitespace-nowrap">Invoice No</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Date</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Client</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Phone</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Items</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Paid By</TableHead>
                <TableHead className="font-semibold whitespace-nowrap">Billing Type</TableHead>
                <TableHead className="text-right font-semibold whitespace-nowrap">Amount</TableHead>
                <TableHead className="text-right font-semibold whitespace-nowrap">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {billings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    <div>No billing records found</div>
                    <div className="text-sm mt-1">Try adjusting your filters</div>
                  </TableCell>
                </TableRow>
              ) : (
                billings.map((billing: Billing, index) => (
                  <TableRow
                    key={billing._id}
                    className="hover:bg-muted/30 transition-colors border-border/30"
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium" title={billing.invoiceNumber}>{billing.invoiceNumber}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div title={formatDate(billing.createdAt)}>{formatDate(billing.createdAt)}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="font-medium max-w-[160px] truncate" title={billing.clientInfo.fullName}>{billing.clientInfo.fullName}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-sm" title={billing.clientInfo.phone}>{billing.clientInfo.phone}</div>
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <div className="space-y-1" title={billing.items.map(item => `${item.itemType}: ${item.name} (x${item.quantity})`).join(', ')}>
                        {billing.items.slice(0, 2).map((item: BillingItem, index: number) => (
                          <div key={index} className="text-sm flex items-center max-w-[240px]">
                            <span className="inline-flex items-center text-sm flex-shrink-0">
                              {getItemTypeDisplay(item.itemType)}
                            </span>
                            <span className="ml-1 min-w-0 flex-1 truncate" title={item.name}>: {item.name}</span>
                            <span className="ml-2 text-sm flex-shrink-0">(x{item.quantity})</span>
                          </div>
                        ))}
                        {billing.items.length > 2 && (
                          <div className="text-xs text-muted-foreground">
                            +{billing.items.length - 2} more items
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-sm" title={billing.paymentMethod}>{billing.paymentMethod}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-sm" title={billing.billingType}>{billing.billingType}</div>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="font-medium">{formatCurrency(billing.totalAmount)}</div>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1">
                        <div className="relative group/tip">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onViewInvoice(billing)}
                            className="rounded-lg hover:bg-primary/10 hover:border-primary/30 h-8 w-8 p-0"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 whitespace-nowrap rounded bg-foreground px-2 py-0.5 text-[10px] font-medium text-background opacity-0 group-hover/tip:opacity-100 transition-opacity duration-150 z-50">
                            View Invoice
                          </span>
                        </div>
                        <div className="relative group/tip">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onDownloadInvoice(billing)}
                            className="rounded-lg hover:bg-primary/10 hover:border-primary/30 h-8 w-8 p-0"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 whitespace-nowrap rounded bg-foreground px-2 py-0.5 text-[10px] font-medium text-background opacity-0 group-hover/tip:opacity-100 transition-opacity duration-150 z-50">
                            Download Invoice
                          </span>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4 scrollbar-hide overflow-y-auto">
        <style jsx>{`
          .scrollbar-hide::-webkit-scrollbar {
            display: none;
          }
          .scrollbar-hide {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
        `}</style>
        {billings.map((billing: Billing, index) => (
          <Card
            key={billing._id}
            className="overflow-hidden border-border/50 hover:shadow-lg transition-all duration-300 bg-gradient-to-r from-background to-muted/20"
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <CardContent className="p-0">
              {/* Card Header */}
              <div className="p-4 bg-gradient-to-r from-muted/30 to-muted/20 border-b border-border/30">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-mono text-sm font-bold text-primary">{billing.invoiceNumber}</p>
                    <div className="text-xs text-muted-foreground mt-1">
                      {new Date(billing.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="bg-gradient-to-r from-muted/30 to-muted/10 px-2 py-1 rounded-full text-xs font-medium">
                    {billing.paymentStatus}
                  </div>
                </div>
              </div>

              {/* Card Content */}
              <div className="p-4 space-y-4">
                {/* Client Info */}
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <p className="font-medium">{billing.clientInfo.fullName}</p>
                    <p className="text-sm text-muted-foreground">
                      {billing.clientInfo.phone}
                    </p>
                  </div>
                </div>

                {/* Items and Price */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Billing Type:</span>
                    <span className="font-medium">{billing.billingType}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Paid By:</span>
                    <span className="font-medium">{billing.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Items:</span>
                    <span>{billing.items.length}</span>
                  </div>
                  {/* Display individual items */}
                  <div className="space-y-1">
                    {billing.items.slice(0, 2).map((item: BillingItem, index: number) => (
                      <div key={index} className="text-sm flex items-center min-w-0">
                        <span className="inline-flex items-center text-sm flex-shrink-0">
                          {getItemTypeDisplay(item.itemType)}
                        </span>
                        <span className="ml-1 min-w-0 flex-1 truncate" title={item.name}>: {item.name}</span>
                        <span className="ml-2 text-sm flex-shrink-0">(x{item.quantity})</span>
                      </div>
                    ))}
                    {billing.items.length > 2 && (
                      <div className="text-xs text-muted-foreground">
                        +{billing.items.length - 2} more items
                      </div>
                    )}
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Payment Status:</span>
                    <span>{billing.paymentStatus}</span>
                  </div>
                </div>

                {/* Price and Actions */}
                <div className="flex justify-between items-center pt-2 border-t border-border/20">
                  <div>
                    <p className="text-xl font-bold text-primary">₹{billing.totalAmount.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">Total Amount</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onViewInvoice(billing)}
                      className="rounded-lg"
                    >
                      <Eye className="mr-1 h-4 w-4" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onDownloadInvoice(billing)}
                      className="rounded-lg"
                    >
                      <Download className="mr-1 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
