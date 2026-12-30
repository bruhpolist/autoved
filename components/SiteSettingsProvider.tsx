"use client";
import { createContext, useContext, useMemo } from "react";
import {
  defaultSiteSettings,
  operationsFromSettings,
  type SiteSettings,
} from "@/lib/domain/crm/settings";
const SettingsContext = createContext<SiteSettings>(defaultSiteSettings);
export function useSiteSettings() {
  return useContext(SettingsContext);
}
export function useImportOperations() {
  const settings = useSiteSettings();
  return useMemo(() => operationsFromSettings(settings), [settings]);
}
export default function SiteSettingsProvider({
  settings,
  children,
}: {
  settings: SiteSettings;
  children: React.ReactNode;
}) {
  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
}
