"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** Opens a create dialog when the page is reached with ?new=1 (⌘K actions). */
export function useNewParam() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(sp.get("new") === "1");

  useEffect(() => {
    if (sp.get("new") === "1") setOpen(true);
  }, [sp]);

  const close = () => {
    setOpen(false);
    if (sp.get("new")) router.replace(pathname);
  };

  return { open, openDialog: () => setOpen(true), close };
}
