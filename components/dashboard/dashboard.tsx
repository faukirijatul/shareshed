"use client";

import { useConvexAuth, useMutation } from "convex/react";
import { useEffect, useState } from "react";

import { api } from "@/convex/_generated/api";

import { AllTools } from "./all-tools";
import { IncomingRequests } from "./incoming-requests";
import { MyListings } from "./my-listings";
import { MyRequests } from "./my-requests";

const TABS = [
  "All tools",
  "My listings",
  "My requests",
  "Incoming requests",
] as const;

type Tab = (typeof TABS)[number];

export function Dashboard() {
  if (!process.env.NEXT_PUBLIC_CONVEX_URL) {
    return (
      <p className="text-muted">
        The backend is not connected. Set NEXT_PUBLIC_CONVEX_URL to continue.
      </p>
    );
  }
  return <DashboardInner />;
}

function DashboardInner() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const getOrCreate = useMutation(api.users.getOrCreate);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<Tab>("All tools");

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    let cancelled = false;
    getOrCreate()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, getOrCreate]);

  if (isLoading || !ready) {
    return <p className="text-muted">Loading your shed…</p>;
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTab(item)}
            className={
              item === tab
                ? "bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium"
                : "border-border hover:bg-surface rounded-md border px-3 py-1.5 text-sm font-medium"
            }
          >
            {item}
          </button>
        ))}
      </div>

      {tab === "All tools" && <AllTools />}
      {tab === "My listings" && <MyListings />}
      {tab === "My requests" && <MyRequests />}
      {tab === "Incoming requests" && <IncomingRequests />}
    </div>
  );
}
