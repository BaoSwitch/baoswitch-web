import type { Metadata } from "next";
import { BillForm } from "@/components/app/bill-form";

export const metadata: Metadata = { title: "Electricity" };

export default function Page() {
  return <BillForm kind="ELECTRICITY" />;
}
