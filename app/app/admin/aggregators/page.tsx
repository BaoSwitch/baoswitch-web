import type { Metadata } from "next";
import { PageHeader } from "@/components/app/ui";
import { AggregatorAdmin } from "@/components/app/aggregator-admin";

export const metadata: Metadata = { title: "Aggregator" };

export default function Page() {
  return (
    <>
      <PageHeader
        back="Overview"
        backHref="/app"
        title="Aggregator"
        lead="Choose which provider fulfils new airtime, data, cable TV and electricity orders."
      />
      <AggregatorAdmin />
    </>
  );
}
