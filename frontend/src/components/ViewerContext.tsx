"use client";

import { createContext, useContext } from "react";

/**
 * Who is looking at the dashboard. The layout already knows this, and the loading skeletons use
 * it to match what the page will show this viewer (admin-only sections, the greeting's name),
 * so nothing pops in or changes when the page replaces its skeleton.
 */
export interface Viewer {
  isAdmin: boolean;
  /** Display name as the layout shows it (the username). */
  name: string;
}

const ViewerContext = createContext<Viewer>({ isAdmin: false, name: "" });

export function ViewerProvider({ value, children }: { value: Viewer; children: React.ReactNode }) {
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>;
}

export function useViewer(): Viewer {
  return useContext(ViewerContext);
}
