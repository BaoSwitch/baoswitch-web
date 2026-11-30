import type { Metadata } from "next";
import { BuyForm } from "@/components/app/buy-form";

export const metadata: Metadata = { title: "Buy data" };

export default function BuyDataPage() {
  return <BuyForm kind="DATA" />;
}
