'use client';

import { useCallback, useEffect, useRef } from 'react';
import { Minimize2 } from 'lucide-react';
import { BracketVisualization } from '@/entities/bracket';
import type { BracketDto } from '@/entities/bracket';
import { Button } from '@/shared/ui/button';

type BracketFullscreenProps = {
  bracket: Pick<BracketDto, 'id' | 'bracketSize' | 'fights'>;
  title: string;
  meta?: string;
  highlightQuery?: string;
  highlightMatId?: string | null;
  onClose: () => void;
  onFightClick?: (fightId: string) => void;
};

/** Full-viewport bracket view for hall screens / TV. */
export function BracketFullscreen({
  bracket,
  title,
  meta,
  highlightQuery,
  highlightMatId,
  onClose,
  onFightClick,
}: BracketFullscreenProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);

  const close = useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;
    onClose();
  }, [onClose]);

  useEffect(() => {
    const el = rootRef.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    void (async () => {
      try {
        if (el && !document.fullscreenElement) {
          await el.requestFullscreen();
        }
      } catch {
        /* CSS fixed overlay is enough when native FS is blocked */
      }
    })();

    const onFsChange = () => {
      if (!document.fullscreenElement) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('keydown', onKey);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [close]);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex flex-col bg-background"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <header className="flex shrink-0 items-start gap-3 border-b border-border px-4 py-3 sm:px-6">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold tracking-tight sm:text-xl">
            {title}
          </h2>
          {meta ? (
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {meta}
            </p>
          ) : null}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="shrink-0 gap-1.5"
          onClick={close}
        >
          <Minimize2 className="h-3.5 w-3.5" />
          Свернуть
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
        <BracketVisualization
          bracket={bracket}
          highlightQuery={highlightQuery}
          highlightMatId={highlightMatId}
          onFightClick={onFightClick}
        />
      </div>
    </div>
  );
}
