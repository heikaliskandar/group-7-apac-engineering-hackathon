"use client";

import { CircleCheck, FileText, Upload, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ProgressBar } from "@/components/ui/progress-bar";
import { errorMessage, type UploadOptions } from "@/lib/api";
import { cn } from "@/lib/cn";
import {
  ACCEPT_ATTRIBUTE,
  fileProblem,
  FILE_RULES_TEXT,
  type UploadedFile,
} from "@/lib/claims/documents";
import { formatBytes } from "@/lib/format";

interface Pending {
  key: string;
  file: File;
  progress: number;
  previewUrl?: string;
  error?: string;
  controller: AbortController;
}

export interface FileUploadProps {
  /** Files that have finished uploading. */
  files: UploadedFile[];
  onAdd: (file: UploadedFile) => void;
  onRemove: (url: string) => void;
  /** Sends one file and reports progress, e.g. `api.uploadFile`. */
  upload: (file: File, options: UploadOptions) => Promise<UploadedFile>;
  /** Tells the parent whether any file is still uploading, e.g. to hold the "Continue" button. */
  onBusyChange?: (busy: boolean) => void;
}

/**
 * Add photos or documents: drag them onto the box or use the big "Choose files" button.
 * Each file shows a preview, its name and size, a progress bar and a remove button.
 * The allowed types and sizes are shown before anything is picked; progress and problems
 * are announced to screen readers.
 */
function sameFileKey(name: string, size: number) {
  return `${name}:${size}`;
}

export function FileUpload({ files, onAdd, onRemove, upload, onBusyChange }: FileUploadProps) {
  const inputId = useId();
  const rulesId = `${inputId}-rules`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [problems, setProblems] = useState<string[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const [dragging, setDragging] = useState(false);
  const pendingRef = useRef(pending);

  const busy = pending.some((item) => !item.error);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  useEffect(() => onBusyChange?.(busy), [busy, onBusyChange]);
  // Stop uploads and free previews when the component goes away.
  useEffect(
    () => () =>
      pendingRef.current.forEach((item) => {
        item.controller.abort();
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }),
    [],
  );

  function update(key: string, change: Partial<Pending>) {
    setPending((items) => items.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  function drop(key: string) {
    setPending((items) => {
      const item = items.find((candidate) => candidate.key === key);
      item?.controller.abort();
      if (item?.previewUrl) URL.revokeObjectURL(item.previewUrl);
      return items.filter((candidate) => candidate.key !== key);
    });
  }

  function add(incoming: File[]) {
    const found: string[] = [];
    let count = files.length + pending.filter((item) => !item.error).length;
    const accepted: Pending[] = [];
    // The same file picked twice would upload to the same address, so it is added only once.
    const seen = new Set([
      ...files.map((file) => sameFileKey(file.name, file.size)),
      ...pending.filter((item) => !item.error).map((item) => sameFileKey(item.file.name, item.file.size)),
    ]);

    for (const file of incoming) {
      if (seen.has(sameFileKey(file.name, file.size))) {
        found.push(`${file.name} is already added.`);
        continue;
      }
      const problem = fileProblem(file, count);
      if (problem) {
        found.push(problem);
        continue;
      }
      seen.add(sameFileKey(file.name, file.size));
      count += 1;
      accepted.push({
        key: `${file.name}-${file.size}-${crypto.randomUUID()}`,
        file,
        progress: 0,
        previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        controller: new AbortController(),
      });
    }

    setProblems(found);
    if (accepted.length === 0) return;
    setPending((items) => [...items, ...accepted]);
    setAnnouncement(
      `Uploading ${accepted.length === 1 ? accepted[0]!.file.name : `${accepted.length} files`}.`,
    );

    for (const item of accepted) {
      upload(item.file, {
        signal: item.controller.signal,
        onProgress: (progress) => update(item.key, { progress }),
      })
        .then((uploaded) => {
          if (item.controller.signal.aborted) return;
          drop(item.key);
          onAdd(uploaded);
          setAnnouncement(`${item.file.name} uploaded.`);
        })
        .catch((error: unknown) => {
          if (item.controller.signal.aborted) return;
          const message = errorMessage(error);
          update(item.key, { error: message });
          setAnnouncement(`${item.file.name} couldn't be uploaded. ${message}`);
        });
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    add(Array.from(event.dataTransfer.files));
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center gap-3 rounded-card border-2 border-dashed px-4 py-8 text-center transition-colors",
          dragging ? "border-primary bg-primary-soft" : "border-line",
        )}
      >
        <Upload className="size-8 text-primary-strong" aria-hidden="true" />
        <p className="hidden font-semibold text-heading sm:block">Drag photos or documents here</p>
        <p className="hidden text-muted sm:block">or</p>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPT_ATTRIBUTE}
          aria-label="Choose files"
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            add(Array.from(event.target.files ?? []));
            event.target.value = ""; // Lets the same file be chosen again after removing it.
          }}
        />
        <Button size="lg" onClick={() => inputRef.current?.click()} aria-describedby={rulesId}>
          <Upload className="size-5" aria-hidden="true" />
          Choose files
        </Button>
        <p id={rulesId} className="text-muted">
          {FILE_RULES_TEXT}
        </p>
      </div>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>
      <div aria-live="assertive">
        {problems.map((problem) => (
          <p key={problem} className="text-danger">
            {problem}
          </p>
        ))}
      </div>

      {(files.length > 0 || pending.length > 0) && (
        <ul
          className="flex flex-col divide-y divide-border rounded-control border border-border"
          aria-label="Your files"
        >
          {files.map((file, index) => (
            <FileRow
              // A draft saved before duplicates were blocked can still hold the same file twice.
              key={`${index}-${file.name}-${file.size}`}
              name={file.name}
              size={file.size}
              previewUrl={file.type.startsWith("image/") ? file.url : undefined}
              status={
                <span className="inline-flex items-center gap-1.5 text-success">
                  <CircleCheck className="size-4.5" aria-hidden="true" />
                  Uploaded
                </span>
              }
              onRemove={() => {
                onRemove(file.url);
                setAnnouncement(`${file.name} removed.`);
              }}
            />
          ))}
          {pending.map((item) => (
            <FileRow
              key={item.key}
              name={item.file.name}
              size={item.file.size}
              previewUrl={item.previewUrl}
              status={
                item.error ? (
                  <span className="text-danger">{item.error}</span>
                ) : (
                  <span className="flex flex-col gap-1.5">
                    <span className="text-muted">Uploading… {item.progress}%</span>
                    <ProgressBar value={item.progress} label={`Uploading ${item.file.name}`} />
                  </span>
                )
              }
              onRemove={() => {
                drop(item.key);
                setAnnouncement(`${item.file.name} removed.`);
              }}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function FileRow({
  name,
  size,
  previewUrl,
  status,
  onRemove,
}: {
  name: string;
  size: number;
  previewUrl?: string;
  status: ReactNode;
  onRemove: () => void;
}) {
  return (
    <li className="flex items-center gap-3 px-3 py-3">
      {previewUrl ? (
        // Local previews (blob: and data: URLs) can't go through next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt=""
          className="size-14 flex-none rounded-control object-cover ring-1 ring-border"
        />
      ) : (
        <span className="grid size-14 flex-none place-items-center rounded-control bg-surface-2 text-muted">
          <FileText className="size-6" aria-hidden="true" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <strong className="truncate text-heading">{name}</strong>
        <span className="text-muted">{formatBytes(size)}</span>
        {status}
      </span>
      <Button variant="ghost" size="icon" aria-label={`Remove ${name}`} onClick={onRemove}>
        <X className="size-5" aria-hidden="true" />
      </Button>
    </li>
  );
}
