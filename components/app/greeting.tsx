"use client";

import { BadgeCheck } from "lucide-react";
import { useMe } from "@/lib/use-api";

function lagosHour() {
  return Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Africa/Lagos" }).format(new Date()),
  );
}

/** The dashboard heading: the person's own name, and whether their contact is verified. */
export function Greeting() {
  const { user } = useMe();
  const h = lagosHour();
  const part = h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[clamp(1.5rem,1.2rem+1.2vw,2rem)] font-semibold text-primary-text">
          Good {part}
          {user ? `, ${user.first_name}` : ""} <span aria-hidden>👋</span>
        </h1>
        <p className="mt-1 text-[15px] text-muted">What are you paying for today?</p>
      </div>
      {user?.email_verified ? (
        <p className="inline-flex items-center gap-2 text-[13px] text-muted">
          <BadgeCheck aria-hidden className="size-4 text-success" />
          <span className="font-medium text-ink">Email verified</span>
        </p>
      ) : null}
    </header>
  );
}
