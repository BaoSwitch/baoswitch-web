import type { Metadata } from "next";
import { PageHeader } from "@/components/app/ui";
import { TransactionHistory } from "@/components/app/transaction-history";

export const metadata: Metadata = { title: "Transaction history" };

export default function TransactionHistoryPage() {
  return (
    <>
      <PageHeader back="Overview" backHref="/app" title="Transaction history" />
      <TransactionHistory />
    </>
  );
}
