import type { Metadata } from "next";
import { TransactionDetail } from "@/components/app/transaction-detail";

export const metadata: Metadata = { title: "Transaction" };

export default async function TransactionPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <TransactionDetail id={decodeURIComponent(reference)} />;
}
