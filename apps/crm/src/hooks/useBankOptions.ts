"use client";

import { useState, useEffect } from "react";

export interface BankOption {
  _id: string;
  name: string;
}

let cachedBankOptions: BankOption[] | null = null;
let bankFetchPromise: Promise<BankOption[]> | null = null;

async function loadBankOptions(): Promise<BankOption[]> {
  if (cachedBankOptions) return cachedBankOptions;
  if (!bankFetchPromise) {
    bankFetchPromise = fetch("/api/crm/superdata?type=bank")
      .then(async (res) => {
        if (!res.ok) return [];
        const data = await res.json();
        if (Array.isArray(data)) {
          cachedBankOptions = data;
          return data;
        }
        return [];
      })
      .catch((err) => {
        console.error("Error fetching bank list:", err);
        return [];
      })
      .finally(() => {
        bankFetchPromise = null;
      });
  }
  return bankFetchPromise;
}

/**
 * Fetches and caches SuperData bank options (`type: "bank"`) across CRM forms.
 */
export function useBankOptions(trigger?: unknown) {
  const [bankOptions, setBankOptions] = useState<BankOption[]>(
    () => cachedBankOptions || []
  );
  const [loadingBanks, setLoadingBanks] = useState(false);

  useEffect(() => {
    if (cachedBankOptions) {
      setBankOptions(cachedBankOptions);
      return;
    }
    let active = true;
    setLoadingBanks(true);
    loadBankOptions().then((data) => {
      if (active) {
        setBankOptions(data);
        setLoadingBanks(false);
      }
    });
    return () => {
      active = false;
    };
  }, [trigger]);

  return { bankOptions, loadingBanks };
}
