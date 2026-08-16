import { revalidatePath } from "next/cache";

/**
 * Three users, low write volume: revalidating the whole app shell after a
 * mutation keeps every dashboard figure and the unread badge honest.
 * Documented trade-off in docs/ARCHITECTURE.md.
 */
export function revalidateApp() {
  revalidatePath("/", "layout");
}
