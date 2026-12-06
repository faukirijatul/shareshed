"use client";

import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { useEffect, useState } from "react";

import { api } from "@/convex/_generated/api";

import { AdminPanel } from "./admin-panel";
import { AllTools } from "./all-tools";
import { IncomingRequests } from "./incoming-requests";
import { MyListings } from "./my-listings";
import { MyRequests } from "./my-requests";

const BASE_TABS = [
  "All tools",
  "My listings",
  "My requests",
  "Incoming requests",
];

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
  const me = useQuery(api.users.current);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState("All tools");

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

  const tabs = me?.role === "admin" ? [...BASE_TABS, "Admin"] : BASE_TABS;

  return (
    <div>
      <div className="mb-6 flex flex-wrap gap-2">
        {tabs.map((item) => (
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
      {tab === "Admin" && <AdminPanel />}
    </div>
  );
}
