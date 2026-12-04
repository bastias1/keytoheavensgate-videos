import { revalidatePath } from "next/cache";

/** Refreshes every page that lists Videos: the Dashboard and the Admin's tabs. Call after a Video is created or deleted. */
export function videosChanged() {
  revalidatePath("/");
  revalidatePath("/admin", "layout");
}
