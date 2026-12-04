import { videosChanged } from "@/app/videos-changed";
import { handleDesktopConfirm } from "@/lib/desktop";
import { r2 } from "@/lib/r2";

export async function POST(request: Request) {
  const response = await handleDesktopConfirm(r2, request);
  if (response.ok) videosChanged();
  return response;
}
