import type { Metadata } from "next";
import { BuyForm } from "@/components/app/buy-form";

export const metadata: Metadata = { title: "Buy airtime" };

export default function BuyAirtimePage() {
  return <BuyForm kind="AIRTIME" />;
}
