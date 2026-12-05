"use client";

import { LinkIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyLinkButton() {
  async function copy() {
    try {
      await navigator.clipboard.writeText(location.href);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Copy the address from your browser instead.");
    }
  }

  return (
    <Button variant="outline" onClick={copy}>
      <LinkIcon data-icon="inline-start" />
      Copy link
    </Button>
  );
}
