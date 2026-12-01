"use client";

import { Share2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** The phone's share sheet where there is one, otherwise copy the link. */
export function ShareButton({ title }: { title: string }) {
  async function share() {
    const url = location.href;
    if (navigator.share) {
      try {
        return await navigator.share({ title, url });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return; // closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Copy the address from your browser instead.");
    }
  }

  return (
    <Button variant="outline" onClick={share}>
      <Share2Icon data-icon="inline-start" />
      Share
    </Button>
  );
}
