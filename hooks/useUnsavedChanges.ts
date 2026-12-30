"use client";
import { useEffect } from "react";
export function useUnsavedChanges(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const confirm = () =>
      window.confirm("Есть несохранённые изменения. Покинуть редактор?");
    const before = (event: BeforeUnloadEvent) => event.preventDefault();
    const click = (event: MouseEvent) => {
      const element = event.target as HTMLElement;
      const link = element.closest("a");
      if (
        link?.getAttribute("href") &&
        !link.getAttribute("href")?.startsWith("#") &&
        !confirm()
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    // The Navigation API allows cancellation of browser back/forward within the SPA.
    // beforeunload covers document navigation on browsers without that API.
    const navigation = (window as unknown as { navigation?: EventTarget })
      .navigation;
    const traverse = (event: Event) => {
      if (
        (event as Event & { navigationType?: string }).navigationType ===
          "traverse" &&
        event.cancelable &&
        !confirm()
      )
        event.preventDefault();
    };
    window.addEventListener("beforeunload", before);
    document.addEventListener("click", click, true);
    navigation?.addEventListener("navigate", traverse);
    return () => {
      window.removeEventListener("beforeunload", before);
      document.removeEventListener("click", click, true);
      navigation?.removeEventListener("navigate", traverse);
    };
  }, [dirty]);
}
