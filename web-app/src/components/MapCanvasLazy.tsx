'use client';

/**
 * Client-only boundary for Leaflet. Leaflet resolves DOM globals at import
 * time, so the map module must never be evaluated on the server.
 */

import dynamic from "next/dynamic";

import { Skeleton } from "./ui";

export const MapCanvasLazy = dynamic(
  () => import("./MapCanvas").then((module) => module.MapCanvas),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[420px] w-full rounded-none" />,
  },
);
