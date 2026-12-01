import { handleDesktopStart } from "@/lib/desktop";
import { r2 } from "@/lib/r2";

export const POST = (request: Request) => handleDesktopStart(r2, request);
