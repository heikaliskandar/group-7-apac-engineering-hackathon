"use client";

import { ChevronLeft, ChevronRight, FileText, FolderOpen, ImageOff } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { cn } from "@/lib/cn";
import { describeFileUrl } from "@/lib/claims/documents";

/**
 * Photos and documents on a claim. Photos show as thumbnails and open larger in a dialog
 * (arrow buttons move between them); other files show their name.
 */
export function DocumentViewer({ urls, emptyText }: { urls: string[]; emptyText: string }) {
  const files = urls.map((url, index) => ({ url, ...describeFileUrl(url, index) }));
  const images = files.filter((file) => file.kind === "image");
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const open = openIndex === null ? undefined : images[openIndex];

  return (
    <Card aria-labelledby="documents-title">
      <CardTitle
        id="documents-title"
        aside={<span className="text-muted">{files.length} files</span>}
      >
        Photos and documents
      </CardTitle>

      {files.length === 0 ? (
        <EmptyState icon={FolderOpen} title="Nothing attached">
          {emptyText}
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {files.map((file) => (
            <li key={file.url} className="min-w-0">
              {file.kind === "image" ? (
                <button
                  type="button"
                  onClick={() => setOpenIndex(images.indexOf(file))}
                  className="group flex w-full cursor-pointer flex-col gap-2 text-left"
                >
                  <Thumbnail url={file.url} name={file.name} />
                  <span className="truncate text-muted group-hover:text-text">
                    <span className="sr-only">Open photo: </span>
                    {file.name}
                  </span>
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <span className="grid aspect-4/3 place-items-center rounded-control bg-surface-2 text-muted ring-1 ring-border">
                    <FileText className="size-8" aria-hidden="true" />
                  </span>
                  <span className="truncate text-muted">{file.name}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={open !== undefined}
        title={open?.name ?? ""}
        size="lg"
        onClose={() => setOpenIndex(null)}
      >
        {open && openIndex !== null && (
          <div className="flex flex-col gap-4">
            <FullImage key={open.url} url={open.url} name={open.name} />
            {images.length > 1 && (
              <div className="flex items-center justify-between gap-3">
                <Button
                  variant="outline"
                  onClick={() => setOpenIndex((openIndex - 1 + images.length) % images.length)}
                >
                  <ChevronLeft className="size-5" aria-hidden="true" />
                  Previous
                </Button>
                <span className="text-muted" aria-live="polite">
                  Photo {openIndex + 1} of {images.length}
                </span>
                <Button
                  variant="outline"
                  onClick={() => setOpenIndex((openIndex + 1) % images.length)}
                >
                  Next
                  <ChevronRight className="size-5" aria-hidden="true" />
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </Card>
  );
}

function Thumbnail({ url, name }: { url: string; name: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <Unavailable />;
  return (
    // Photos can be data URLs or come from the API host, so next/image's optimiser doesn't apply.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      loading="lazy"
      onError={() => setBroken(true)}
      className="aspect-4/3 w-full rounded-control bg-surface-2 object-cover ring-1 ring-border"
    />
  );
}

function FullImage({ url, name }: { url: string; name: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <Unavailable large />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={name}
      onError={() => setBroken(true)}
      className="max-h-[70dvh] w-full rounded-control bg-surface-2 object-contain"
    />
  );
}

function Unavailable({ large = false }: { large?: boolean }) {
  return (
    <span
      className={cn(
        "grid w-full place-items-center rounded-control bg-surface-2 p-3 text-center text-muted ring-1 ring-border",
        large ? "min-h-64" : "aspect-4/3",
      )}
    >
      <span className="flex flex-col items-center gap-1">
        <ImageOff className="size-7" aria-hidden="true" />
        Preview not available
      </span>
    </span>
  );
}
