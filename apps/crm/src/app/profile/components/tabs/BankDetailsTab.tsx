import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@repo/ui/card";
import { Button } from "@repo/ui/button";
import { Input } from "@repo/ui/input";
import { Label } from "@repo/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@repo/ui/select";
import { useUpdateVendorProfileMutation, useUpdateSupplierProfileMutation } from '@repo/store/api';
import { useCrmAuth } from '@/hooks/useCrmAuth';
import { useBankOptions } from '@/hooks/useBankOptions';
import { toast } from 'sonner';

interface BankDetails {
  accountHolder?: string;
  accountNumber?: string;
  bankName?: string;
  ifscCode?: string;
  upiId?: string;
}

interface BankDetailsTabProps {
  bankDetails: BankDetails;
  setVendor: any;
}

export const BankDetailsTab = ({ bankDetails, setVendor }: BankDetailsTabProps) => {
  const [updateVendorProfile] = useUpdateVendorProfileMutation();
  const [updateSupplierProfile] = useUpdateSupplierProfileMutation();
  const { role } = useCrmAuth();
  const { bankOptions, loadingBanks } = useBankOptions();

  const handleSave = async () => {
    try {
      const updateFn = role === 'vendor' ? updateVendorProfile : updateSupplierProfile;
      const result: any = await updateFn({
        _id: typeof window !== 'undefined' ? (JSON.parse(localStorage.getItem('user') || '{}')._id) : undefined,
        bankDetails: bankDetails
      }).unwrap();

      if (result.success) {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (error: any) {
      toast.error(error?.data?.message || 'Failed to update bank details');
    }
  };

  const handleInputChange = (field: string, value: string) => {
    // Validation for account number: only allow numbers
    if (field === 'accountNumber' && value !== '' && !/^\d+$/.test(value)) {
      return; // Ignore non-numeric input
    }

    setVendor((prev: any) => ({
      ...prev,
      bankDetails: {
        ...prev.bankDetails,
        [field]: value
      }
    }));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Bank Details</CardTitle>
        <CardDescription>Manage your bank account for payouts.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="accountHolder">Account Holder Name</Label>
            <Input
              id="accountHolder"
              placeholder="Enter account holder name"
              value={bankDetails?.accountHolder || ''}
              onChange={(e) => handleInputChange('accountHolder', e.target.value)}
              className="h-12 rounded-lg border border-border focus:border-primary text-base"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="accountNumber">Account Number</Label>
            <Input
              id="accountNumber"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Enter account number"
              value={bankDetails?.accountNumber || ''}
              onChange={(e) => handleInputChange('accountNumber', e.target.value)}
              className="h-12 rounded-lg border border-border focus:border-primary text-base"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="bankName">Bank Name</Label>
            <Select
              value={bankDetails?.bankName || ''}
              onValueChange={(value) => handleInputChange('bankName', value)}
            >
              <SelectTrigger id="bankName" className="h-12 rounded-lg border border-border focus:border-primary text-base">
                <SelectValue placeholder={loadingBanks ? "Loading banks..." : "Select bank name"} />
              </SelectTrigger>
              <SelectContent className="max-h-60 overflow-y-auto">
                {bankDetails?.bankName &&
                  !bankOptions.some((b) => b.name === bankDetails.bankName) && (
                    <SelectItem value={bankDetails.bankName}>
                      {bankDetails.bankName}
                    </SelectItem>
                  )}
                {bankOptions.map((bank) => (
                  <SelectItem key={bank._id} value={bank.name}>
                    {bank.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ifscCode">IFSC Code</Label>
            <Input
              id="ifscCode"
              placeholder="Enter IFSC code"
              value={bankDetails?.ifscCode || ''}
              onChange={(e) => handleInputChange('ifscCode', e.target.value)}
              className="h-12 rounded-lg border border-border focus:border-primary text-base"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="upiId">UPI ID <span className="text-muted-foreground text-sm">(Optional)</span></Label>
            <Input
              id="upiId"
              placeholder="Enter UPI ID (e.g., yourname@upi)"
              value={bankDetails?.upiId || ''}
              onChange={(e) => handleInputChange('upiId', e.target.value)}
              className="h-12 rounded-lg border border-border focus:border-primary text-base"
            />
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSave} className="h-12 px-6 rounded-lg bg-primary hover:bg-primary/90">
          Update Bank Details
        </Button>
      </CardFooter>
    </Card>
  );
};