import { Badge } from "@repo/ui/badge";
import { Button } from "@repo/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@repo/ui/card";
import { Dialog, DialogContent } from "@repo/ui/dialog";
import { Calendar, Clock, Scissors, User, Banknote, Info, X, Edit, FileText, Printer, Download } from 'lucide-react';
import { format } from 'date-fns';
import { Appointment, ServiceItem } from '@repo/types';
import { useState, useMemo } from 'react';
import { toast } from 'sonner';
import { useGetVendorProfileQuery } from '@repo/store/services/api';
import { glowvitaApi } from '@repo/store/api';
import { AppointmentInvoice } from '@/components/AppointmentInvoice';

interface AppointmentDetailCardProps {
  appointment: Appointment;
  onEdit: () => void;
  onDelete: () => void;
  onPaymentCollect?: () => void;
  onClose: () => void;
}

export function AppointmentDetailCard({ appointment, onEdit, onDelete, onPaymentCollect, onClose }: AppointmentDetailCardProps) {
  const [showInvoice, setShowInvoice] = useState(false);
  const { data: vendorProfile, isLoading: isVendorLoading } = useGetVendorProfileQuery({});

  // Get vendor ID from profile to fetch vendor-specific services (same IDs stored in appointments)
  const vendorId = (vendorProfile as any)?.data?._id || (vendorProfile as any)?._id || '';
  const { data: vendorServicesResponse } = glowvitaApi.useGetVendorServicesQuery(
    { vendorId, page: 1, limit: 200 },
    { skip: !vendorId }
  );

  // Build a lookup map: serviceId -> catalog price (original/MRP)
  const catalogPriceMap = useMemo(() => {
    // Handle all possible response shapes from /crm/services
    let servicesArr: any[] = [];
    if (vendorServicesResponse?.data?.services) servicesArr = vendorServicesResponse.data.services;
    else if (vendorServicesResponse?.services) servicesArr = vendorServicesResponse.services;
    else if (Array.isArray(vendorServicesResponse?.data)) servicesArr = vendorServicesResponse.data;
    else if (Array.isArray(vendorServicesResponse)) servicesArr = vendorServicesResponse;

    const map: Record<string, number> = {};
    servicesArr.forEach((s: any) => {
      const id = s._id || s.id;
      if (id && s.price != null) map[id] = Number(s.price);
    });
    return map;
  }, [vendorServicesResponse]);

  const statusColors = {
    scheduled: 'bg-yellow-100 text-yellow-800',
    confirmed: 'bg-blue-100 text-blue-800',
    in_progress: 'bg-purple-100 text-purple-800',
    completed: 'bg-green-100 text-green-800',
    'completed without payment': 'bg-orange-100 text-orange-800',
    cancelled: 'bg-red-100 text-red-800',
    no_show: 'bg-gray-100 text-gray-800',
    'partially-completed': 'bg-indigo-100 text-indigo-800',
    pending: 'bg-yellow-100 text-yellow-800',
  };

  const formatStatus = (status: string) => {
    return status.split(/[-_]/).map(word =>
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  // Compute payment-related values consistently with list and modal
  const totalAmount = (appointment as any).finalAmount ?? appointment.totalAmount ?? appointment.amount ?? 0;
  const paidAmount = (appointment as any).amountPaid ?? (appointment as any).payment?.paid ?? 0;
  const remainingAmount = Math.max(0, Number(totalAmount) - Number(paidAmount));
  const discountAmount = Number((appointment as any).discountAmount ?? (appointment as any).discount ?? 0) || 0;
  const couponCode = (appointment as any).couponCode ?? '';
  const serviceTax = (appointment as any).serviceTax ?? 0;
  const platformFee = (appointment as any).platformFee ?? 0;
  const paymentMethod = (appointment as any).paymentMethod ?? (appointment as any).payment?.paymentMethod ?? null;
  const paymentStatus = (appointment as any).paymentStatus ?? (appointment as any).payment?.paymentStatus ?? null;

  // Check if appointment is in the future (after today)
  const isFutureAppointment = new Date(new Date(appointment.date).setHours(0, 0, 0, 0)) > new Date(new Date().setHours(0, 0, 0, 0));

  // Calculate totals for services and add-ons
  const { totalBaseAmount, originalTotalBaseAmount, totalAddOnsAmount } = useMemo(() => {
    if (appointment.serviceItems && appointment.serviceItems.length > 0) {
      const base = appointment.serviceItems.reduce((sum: number, item: any) =>
        sum + (Number(item.amount) || Number(item.price) || 0), 0);
      const originalBase = appointment.serviceItems.reduce((sum: number, item: any) => {
        const catalogPrice = catalogPriceMap[item.service] ?? null;
        const originalPrice = item.originalAmount ?? (item as any).price ?? catalogPrice;
        const charged = Number(item.amount) || Number(item.price) || 0;
        return sum + (originalPrice !== null ? Number(originalPrice) : charged);
      }, 0);
      const addOns = appointment.serviceItems.reduce((sum: number, item: any) => {
        const itemAddOns = Array.isArray(item.addOns) ? item.addOns : [];
        return sum + itemAddOns.reduce((aSum: number, a: any) => aSum + (Number(a.price) || 0), 0);
      }, 0);
      return { totalBaseAmount: base, originalTotalBaseAmount: originalBase, totalAddOnsAmount: addOns };
    }

    const catalogPrice = catalogPriceMap[appointment.service] ?? null;
    const singleOriginal = (appointment as any).originalAmount ?? (appointment as any).price ?? catalogPrice;
    const originalBase = singleOriginal !== null ? Number(singleOriginal) : (Number(appointment.amount) || 0);

    // Fallback: use amount, but if it's 0 fall back to totalAmount / finalAmount
    const singleBase =
      Number(appointment.amount) ||
      Number((appointment as any).totalAmount) ||
      Number((appointment as any).finalAmount) ||
      0;

    return {
      totalBaseAmount: singleBase,
      originalTotalBaseAmount: originalBase,
      totalAddOnsAmount: Number((appointment as any).addOnsAmount) || 0
    };
  }, [appointment, catalogPriceMap]);

  // Invoice Data Memo (Consistently calculated as in AppointmentDetailView)
  const invoiceData = useMemo(() => {
    if (!appointment) return null;

    return {
      invoiceNumber: (appointment as any).invoiceNumber || (() => {
        const dateStr = appointment.date instanceof Date
          ? appointment.date.toISOString().split('T')[0].replace(/-/g, '')
          : String(appointment.date).split('T')[0].replace(/-/g, '');
        const salonName = vendorProfile?.data?.businessName?.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 10) || 'SALON';
        const uniqueId = (appointment as any)._id ? (appointment as any)._id.substring((appointment as any)._id.length - 6).toUpperCase() : '000';
        return `INV-${dateStr}-${salonName}-${uniqueId}`;
      })(),
      date: appointment.date instanceof Date ? appointment.date.toLocaleDateString() : String(appointment.date).split('T')[0],
      time: (() => {
        if (appointment.serviceItems && appointment.serviceItems.length > 0) {
          const firstItem = appointment.serviceItems[0];
          const lastItem = appointment.serviceItems[appointment.serviceItems.length - 1];
          if (firstItem.startTime && lastItem.endTime) {
            return `${firstItem.startTime} - ${lastItem.endTime}`;
          }
        }
        return appointment.startTime;
      })(),
      client: {
        fullName: appointment.clientName,
        phone: (appointment as any).client?.phone || (appointment as any).clientPhone || ''
      },
      status: appointment.status,
      items: appointment.isWeddingService && appointment.weddingPackageDetails?.packageServices?.length ?
        [
          {
            name: appointment.serviceName,
            price: appointment.amount,
            quantity: 1,
            totalPrice: appointment.amount,
            discount: (appointment as any).discountAmount || 0,
            staff: appointment.staffName,
            duration: appointment.duration,
            type: 'service'
          },
          ...appointment.weddingPackageDetails.packageServices.map((pkgService: any) => {
            const catalogPrice = catalogPriceMap[pkgService.serviceId || pkgService.service] ??
              catalogPriceMap[pkgService.service] ??
              catalogPriceMap[pkgService._id] ??
              null;
            const originalPrice = pkgService.originalAmount ?? catalogPrice ?? null;
            const chargedAmount = Number(pkgService.amount || pkgService.price || catalogPrice || 0);
            return {
              name: pkgService.serviceName,
              price: originalPrice !== null ? Number(originalPrice) : chargedAmount,
              discountedPrice: chargedAmount,
              quantity: 1,
              totalPrice: 0,
              discount: 0,
              staff: pkgService.staffName || appointment.staffName || '',
              duration: pkgService.duration,
              type: 'wedding_included_service'
            };
          })
        ]
        : appointment.serviceItems?.length ? (() => {
          const serviceItemsArr = appointment.serviceItems as any[];
          const totalMultiBase = serviceItemsArr.reduce((s, i) => s + (Number(i.amount) || 0), 0);
          return serviceItemsArr.flatMap(item => {
            const itemAmount = Number(item.amount) || 0;
            const allocatedDiscount = totalMultiBase > 0
              ? Number(((discountAmount * itemAmount) / totalMultiBase).toFixed(2))
              : 0;
            return [
              {
                name: item.serviceName,
                price: item.amount,
                quantity: 1,
                totalPrice: item.amount,
                discount: allocatedDiscount,
                staff: item.staffName,
                duration: item.duration,
                type: 'service'
              },
              ...(Array.isArray(item.addOns) ? item.addOns.map((addOn: any) => ({
                name: `${addOn.name} (Add-on)`,
                price: addOn.price,
                quantity: 1,
                totalPrice: addOn.price,
                discount: 0,
                duration: addOn.duration,
                type: 'addon'
              })) : [])
            ];
          });
        })() : [
          {
            name: appointment.serviceName,
            price: appointment.amount,
            quantity: 1,
            totalPrice: appointment.amount,
            discount: discountAmount,
            staff: appointment.staffName,
            duration: appointment.duration,
            type: 'service'
          },
          ...((appointment as any).addOns || []).map((addOn: any) => ({
            name: `${addOn.name} (Add-on)`,
            price: addOn.price,
            quantity: 1,
            totalPrice: addOn.price,
            discount: 0,
            duration: addOn.duration,
            type: 'addon'
          }))
        ],
      subtotal: Number(totalBaseAmount + totalAddOnsAmount),
      originalSubtotal: Number(originalTotalBaseAmount + totalAddOnsAmount),
      discount: Number(discountAmount > 0 ? discountAmount : (originalTotalBaseAmount > totalBaseAmount ? originalTotalBaseAmount - totalBaseAmount : 0)),
      tax: Number(serviceTax),
      platformFee: Number(platformFee),
      total: Number(totalAmount),
      balance: Number(remainingAmount),
      paymentMethod: paymentMethod,
      couponCode: couponCode
    };
  }, [appointment, totalAmount, remainingAmount, vendorProfile, discountAmount, serviceTax, platformFee, paymentMethod, couponCode]);

  const handleDownloadPdf = async () => {
    const toastId = toast.loading('Generating PDF...');
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const element = document.getElementById('invoice-content');

      if (!element) throw new Error('Invoice element not found');

      const clone = element.cloneNode(true) as HTMLElement;
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '800px';
      container.style.backgroundColor = 'white';
      container.appendChild(clone);
      document.body.appendChild(container);

      const buttons = clone.querySelector('[data-html2canvas-ignore="true"]');
      if (buttons) (buttons as HTMLElement).style.display = 'none';

      const opt: any = {
        margin: [10, 10, 10, 10] as [number, number, number, number],
        filename: `Invoice_${invoiceData?.invoiceNumber || (appointment as any)._id?.substring((appointment as any)._id.length - 6).toUpperCase() || 'INV'}.pdf`,
        image: { type: 'jpeg' as 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
      };

      await html2pdf().set(opt).from(clone).save();
      document.body.removeChild(container);
      toast.success('Invoice downloaded successfully');
    } catch (error: any) {
      console.error('Error downloading PDF:', error);
      toast.error('Failed to download invoice', { description: error?.message || 'Please try again.' });
    } finally {
      toast.dismiss(toastId);
    }
  };

  const handlePrintPdf = async () => {
    const toastId = toast.loading('Preparing print preview...');
    try {
      const html2pdf = (await import('html2pdf.js')).default;
      const element = document.getElementById('invoice-content');

      if (!element) throw new Error('Invoice element not found');

      const clone = element.cloneNode(true) as HTMLElement;
      const container = document.createElement('div');
      container.style.position = 'absolute';
      container.style.left = '-9999px';
      container.style.top = '0';
      container.style.width = '800px';
      container.style.backgroundColor = 'white';
      container.appendChild(clone);
      document.body.appendChild(container);

      const buttons = clone.querySelector('[data-html2canvas-ignore="true"]');
      if (buttons) (buttons as HTMLElement).style.display = 'none';

      const opt: any = {
        margin: [10, 10, 10, 10] as [number, number, number, number],
        image: { type: 'jpeg' as 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
      };

      const pdfBlob = await html2pdf().set(opt).from(clone).output('blob');
      const url = URL.createObjectURL(pdfBlob);
      const printWindow = window.open(url, '_blank');

      if (printWindow) {
        printWindow.focus();
      } else {
        toast.error('Pop-up blocked. Please allow pop-ups to view print preview.');
      }

      document.body.removeChild(container);
    } catch (error: any) {
      console.error('Error printing PDF:', error);
      toast.error('Failed to prepare print preview', { description: error?.message || 'Please try again.' });
    } finally {
      toast.dismiss(toastId);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-lg font-semibold">{appointment.clientName}</h3>
          <p className="text-sm text-muted-foreground">
            {(appointment as any).client?.mobileNo ||
              (appointment as any).client?.phone ||
              (appointment as any).client?.mobileNumber ||
              (appointment as any).client?.phoneNumber ||
              appointment.clientPhone ||
              (appointment as any).mobileNo ||
              (appointment as any).phone ||
              'No phone'}
          </p>
          <p className="text-xs text-gray-400 mt-1 uppercase tracking-wider font-medium">Appointment Details</p>
        </div>
        <div className="flex gap-2">
          {(appointment.status === 'completed' || appointment.status === 'completed without payment') && (
            <Button
              variant="outline"
              onClick={() => setShowInvoice(true)}
              className="gap-2"
            >
              <FileText className="h-4 w-4" />
              Invoice
            </Button>
          )}
          {appointment.status !== 'completed' && appointment.status !== 'completed without payment' && !appointment.isWeddingService && !appointment.isHomeService && !(
            ((appointment as any).mode === 'online' || (appointment as any).payment?.bookingSource === 'web' || (appointment as any).bookingSource === 'web' || String((appointment as any).paymentMethod).toLowerCase() === 'pay online' || String((appointment as any).payment?.paymentMethod).toLowerCase() === 'pay online') &&
            (String((appointment as any).paymentStatus).toLowerCase() === 'completed' || String((appointment as any).paymentStatus).toLowerCase() === 'paid' || String((appointment as any).payment?.paymentStatus).toLowerCase() === 'completed' || String((appointment as any).payment?.paymentStatus).toLowerCase() === 'paid')
          ) && (
              <Button variant="outline" size="icon" onClick={onEdit}>
                <Edit className="h-4 w-4" />
              </Button>
            )}

          <Button variant="outline" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 items-stretch">
        <Card className="flex flex-col h-full">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Date & Time
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            <div className="text-lg font-medium">
              {format(new Date(appointment.date), 'MMMM d, yyyy')}
            </div>
            <div className="flex items-center text-sm text-gray-600 mt-1 flex-wrap gap-y-1">
              <Clock className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
              {(() => {
                let start = appointment.startTime;
                let end = appointment.endTime;
                let dur = appointment.duration;
                if (appointment.serviceItems && appointment.serviceItems.length > 0) {
                  const firstItem = appointment.serviceItems[0];
                  const lastItem = appointment.serviceItems[appointment.serviceItems.length - 1];
                  if (firstItem.startTime && lastItem.endTime) {
                    start = firstItem.startTime;
                    end = lastItem.endTime;
                  }
                  dur = appointment.serviceItems.reduce((sum, item) => sum + (Number(item.duration) || 0), 0);
                }
                return <span>{start} - {end} ({dur} min)</span>;
              })()}
              {((appointment as any).travelTime || (appointment as any).weddingPackageDetails?.travelTime) ? (
                <span className="ml-2 text-xs text-muted-foreground font-medium flex items-center bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded border border-gray-200 dark:border-gray-700">
                  🚗 Travel Time: {((appointment as any).travelTime || (appointment as any).weddingPackageDetails?.travelTime)} min
                </span>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col h-full">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <Info className="h-4 w-4 mr-2" />
              Status & Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            <Badge
              className={`mb-3 ${statusColors[appointment.status as keyof typeof statusColors] || 'bg-gray-100 text-gray-800'
                }`}
            >
              {formatStatus(appointment.status)}
            </Badge>
            {appointment.notes && (
              <div className="mt-2 text-sm bg-gray-50 p-3 rounded-md">
                <p className="font-medium text-gray-700 mb-1">Notes:</p>
                <p className="text-gray-600">
                  {appointment.notes.includes('Appointment cancelled:')
                    ? appointment.notes.split('Appointment cancelled:')[1].trim()
                    : appointment.notes}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col h-full">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <User className="h-4 w-4 mr-2" />
              {appointment.serviceItems?.length ? 'Services & Staff' : 'Service & Staff'}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 flex-1">
            {appointment.isWeddingService && appointment.weddingPackageDetails?.packageServices?.length ? (
              <div className="space-y-4">
                <div className="flex items-center text-sm font-semibold">
                  <Scissors className="h-4 w-4 mr-2 text-gray-400" />
                  {appointment.serviceName}
                </div>
                {appointment.weddingPackageDetails.packageServices.map((item: any, index: number) => (
                  <div key={item._id || index} className="border-b pb-3 last:border-b-0 last:pb-0 last:mb-0 ml-6">
                    <div className="flex items-start justify-between text-sm">
                      <div className="flex items-center">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary/50 mr-2 flex-shrink-0" />
                        <div>
                          <div className="font-medium">{item.serviceName}</div>
                          {item.duration ? (
                            <div className="text-gray-600 text-xs mt-1">
                              {item.startTime && item.endTime
                                ? `${item.startTime} - ${item.endTime} • ${item.duration} min`
                                : `${item.duration} min`}
                            </div>
                          ) : item.startTime && item.endTime ? (
                            <div className="text-gray-600 text-xs mt-1">
                              {item.startTime} - {item.endTime}
                            </div>
                          ) : null}
                        </div>
                      </div>
                      <div className="text-right ml-4 flex-shrink-0">
                        {(() => {
                          // Try multiple ID fields for catalog lookup
                          const catalogPrice = catalogPriceMap[item.serviceId || item.service] ??
                            catalogPriceMap[item.service] ??
                            catalogPriceMap[item._id] ??
                            null;
                          // Build a robust original price: stored originalAmount > stored price > catalog
                          const originalPrice = item.originalAmount ?? catalogPrice ?? null;
                          // Charged amount: stored amount > stored price > catalog > 0
                          const chargedAmount = Number(item.amount || item.price || catalogPrice || 0);
                          const hasDiscount = originalPrice !== null && Number(originalPrice) > chargedAmount;
                          return hasDiscount ? (
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="text-xs text-gray-400 line-through leading-none">
                                ₹{Number(originalPrice).toFixed(0)}
                              </span>
                              <span className="text-sm font-semibold text-green-700 leading-none">
                                ₹{chargedAmount.toFixed(0)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-medium">₹{chargedAmount.toFixed(2)}</span>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="flex items-center text-sm mt-2 ml-4">
                      <User className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-700">{item.staffName || appointment.staffName}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : appointment.serviceItems?.length ? (
              <div className="space-y-4">
                {appointment.serviceItems.map((item: ServiceItem, index: number) => (
                  <div key={item._id || index} className="border-b pb-3 last:border-b-0 last:pb-0 last:mb-0">
                    <div className="flex items-start justify-between text-sm">
                      <div className="flex items-center">
                        <Scissors className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0 mt-0.5" />
                        <div>
                          <div className="font-medium">{item.serviceName}</div>
                          <div className="text-gray-600 text-xs mt-1">
                            {item.startTime} - {item.endTime} • {item.duration} min
                          </div>
                        </div>
                      </div>
                      {/* Price: show catalog/original (strikethrough) + charged if different */}
                      <div className="text-right ml-4 flex-shrink-0">
                        {(() => {
                          // Priority: stored originalAmount > item.price field > catalog lookup
                          const catalogPrice = catalogPriceMap[item.service] ?? null;
                          const originalPrice =
                            item.originalAmount ??
                            (item as any).price ??
                            catalogPrice;
                          const chargedAmount = Number(item.amount || (item as any).price || originalPrice || 0);
                          const hasDiscount =
                            originalPrice !== null &&
                            Number(originalPrice) > chargedAmount;
                          return hasDiscount ? (
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="text-xs text-gray-400 line-through leading-none">
                                ₹{Number(originalPrice).toFixed(0)}
                              </span>
                              <span className="text-sm font-semibold text-green-700 leading-none">
                                ₹{chargedAmount.toFixed(0)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-medium">₹{chargedAmount.toFixed(2)}</span>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="flex items-center text-sm mt-2 ml-6">
                      <User className="h-4 w-4 mr-2 text-gray-400 flex-shrink-0" />
                      <span className="text-gray-700">{item.staffName}</span>
                    </div>

                    {/* Add-ons for current service */}
                    {Array.isArray(item.addOns) && item.addOns.length > 0 && (
                      <div className="mt-2 pl-6 space-y-1">
                        <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Add-ons</div>
                        {item.addOns.map((addOn: any, aIdx: number) => (
                          <div key={aIdx} className="flex justify-between items-center text-xs text-gray-600">
                            <span>+ {addOn.name}</span>
                            <span>₹{Number(addOn.price || 0).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="flex items-center text-sm">
                  <Scissors className="h-4 w-4 mr-2 text-gray-400" />
                  {appointment.serviceName}
                </div>
                <div className="flex items-center text-sm mt-2">
                  <User className="h-4 w-4 mr-2 text-gray-400" />
                  {appointment.staffName}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="flex flex-col h-full">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500 flex items-center">
              <Banknote className="h-4 w-4 mr-2" />
              Payment
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1">
            <div className="flex justify-between text-sm">
              <span>Service Amount:</span>
              <div className="flex items-center gap-2">
                {originalTotalBaseAmount > totalBaseAmount ? (
                  <span className="text-xs text-gray-400 line-through">₹{Number(originalTotalBaseAmount).toFixed(2)}</span>
                ) : null}
                <span className={originalTotalBaseAmount > totalBaseAmount ? "text-green-700 font-medium" : ""}>
                  ₹{Number(totalBaseAmount).toFixed(2)}
                </span>
              </div>
            </div>
            <div className="flex justify-between text-sm">
              <span>Add-on Amount:</span>
              <span>₹{Number(totalAddOnsAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-700">
              <span>Service Tax:</span>
              <span>₹{Number(serviceTax).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-700">
              <span>Platform Fee:</span>
              <span>₹{Number(platformFee).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-red-600">
              <span>Discount{couponCode ? `(${couponCode})` : ''}:</span>
              <span>-₹{Number(discountAmount > 0 ? discountAmount : (originalTotalBaseAmount > totalBaseAmount ? originalTotalBaseAmount - totalBaseAmount : 0)).toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-medium mt-1 pt-2 border-t">
              <span>Total:</span>
              <span>₹{Number(totalAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span>Already Paid:</span>
              <span className="text-green-700 font-medium">₹{Number(paidAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span>Remaining:</span>
              <span className="text-orange-700 font-semibold">₹{Number(remainingAmount).toFixed(2)}</span>
            </div>
            {(paymentMethod || paymentStatus) && (
              <div className="flex items-center justify-between text-xs text-gray-600 mt-3">
                <span>Method: {paymentMethod ?? '—'}</span>
                <span>Status: {paymentStatus ? String(paymentStatus).toUpperCase() : '—'}</span>
              </div>
            )}
            {remainingAmount > 0 && appointment.status !== 'cancelled' && onPaymentCollect && (
              <Button
                onClick={onPaymentCollect}
                className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={isFutureAppointment}
                title={isFutureAppointment ? "Cannot collect payment before appointment date" : "Collect Payment"}
              >
                Collect Remaining ₹{remainingAmount.toFixed(2)}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={showInvoice} onOpenChange={setShowInvoice}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto w-full p-0">
          <div className="sticky top-0 z-10 flex justify-end gap-2 p-4 bg-background border-b shadow-sm print:hidden">
            <Button size="sm" variant="outline" onClick={handlePrintPdf}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
            <Button size="sm" variant="outline" onClick={handleDownloadPdf}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowInvoice(false)} title="Close Invoice">
              <X className="h-4 w-4 mr-2" />
              Close
            </Button>
          </div>
          <div className="p-6">
            {isVendorLoading ? (
              <div className="flex justify-center items-center h-40">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            ) : (
              showInvoice && vendorProfile && invoiceData && (
                <AppointmentInvoice
                  invoiceData={invoiceData as any}
                  vendorName={vendorProfile?.data?.businessName || 'Salon'}
                  vendorProfile={vendorProfile || {}}
                  taxRate={0}
                  isOrderSaved={true}
                  onEmailClick={() => console.log('Email clicked')}
                  onRebookClick={() => console.log('Rebook clicked')}
                />
              ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}