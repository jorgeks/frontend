'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Play, ArrowDown } from 'lucide-react';

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  /**
   * Demo video. Not recorded yet: until it is, the window shows a
   * placeholder and points to the live demo on the page. Drop the file in
   * /public (e.g. '/demo/confuse-demo.mp4') and pass it here.
   */
  videoSrc?: string;
  poster?: string;
}

export function DemoModal({ isOpen, onClose, videoSrc, poster }: DemoModalProps) {
  const goToLiveDemo = () => {
    onClose();
    window.setTimeout(() => {
      document.getElementById('live-demo')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[95vw] max-w-5xl overflow-hidden border-border bg-background p-0 text-foreground sm:max-w-5xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Product demo video</DialogTitle>
          <DialogDescription>A walkthrough of ConFuse.</DialogDescription>
        </DialogHeader>

        <div className="window-bar bg-card/70">
          <span className="traffic" aria-hidden="true"><i /><i /><i /></span>
          <span className="flex-1 pr-14 text-center text-[13px] text-muted-foreground">ConFuse demo</span>
        </div>

        <div className="relative aspect-video w-full bg-[hsl(var(--window))]">
          {videoSrc ? (
            <video
              src={videoSrc}
              poster={poster}
              controls
              autoPlay
              playsInline
              className="h-full w-full bg-black object-contain"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-card shadow-card">
                <Play className="ml-0.5 h-5 w-5 text-foreground/70" aria-hidden="true" />
              </span>
              <p className="text-[15px] text-muted-foreground">Video coming soon.</p>
              <button
                type="button"
                onClick={goToLiveDemo}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-foreground/10 px-3 text-[14px] text-foreground transition-colors hover:bg-foreground/[0.04]"
              >
                Try the live demo
                <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
