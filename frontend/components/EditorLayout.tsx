"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Monitor, Save, Settings, Upload, X } from "lucide-react";
import TiptapEditor from "@/components/TiptapEditor";
import { Logo } from "@/components/Navbar";
import ThemeToggle from "@/components/ThemeToggle";

interface EditorLayoutProps {
  mode: "new" | "edit";
  backHref: string;
  content: string;
  onContentChange: (html: string) => void;
  onImageUpload: (file: File) => Promise<string>;
  coverImage: string;
  onCoverRemove: () => void;
  onCoverUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  uploading: boolean;
  excerpt: string;
  onExcerptChange: (value: string) => void;
  busy: boolean;
  onSaveDraft: () => void;
  onPublish: () => void;
  publishLabel: string;
}

/** Full-screen writing mode shared by the new-post and edit-post pages. */
export default function EditorLayout({
  mode,
  backHref,
  content,
  onContentChange,
  onImageUpload,
  coverImage,
  onCoverRemove,
  onCoverUpload,
  uploading,
  excerpt,
  onExcerptChange,
  busy,
  onSaveDraft,
  onPublish,
  publishLabel,
}: EditorLayoutProps) {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      {/* The editor needs a wide screen */}
      <div className="fixed inset-0 z-50 flex flex-col items-start justify-center gap-5 bg-background px-6 md:hidden">
        <Monitor size={32} className="text-primary" />
        <p className="font-mono text-sm text-muted-foreground">
          <span className="text-destructive">error:</span> screen too narrow
        </p>
        <h1 className="font-mono text-2xl font-bold">The editor needs a desktop screen</h1>
        <p className="max-w-xs text-muted-foreground">
          Writing and editing posts isn’t supported on mobile. Please open this page on a computer.
        </p>
        <Link href={backHref} className="btn-outline">
          <ArrowLeft size={16} /> go back
        </Link>
      </div>

      <div className="fixed inset-0 z-20 hidden overflow-y-auto bg-background md:block">
        <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-6 lg:px-10 py-3">
            <div className="flex items-center gap-5">
              <Logo />
              <Link
                href={backHref}
                className="inline-flex items-center gap-2 font-mono text-sm text-muted-foreground transition hover:text-foreground"
              >
                <ArrowLeft size={15} /> back
              </Link>
              <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                {mode === "new" ? "new draft" : "editing"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-border transition hover:border-primary/60"
                aria-label="Post settings"
                title="Post settings"
              >
                <Settings size={18} />
              </button>
              <button type="button" onClick={onSaveDraft} disabled={busy} className="btn-outline">
                <Save size={15} /> save draft
              </button>
              <button type="button" onClick={onPublish} disabled={busy} className="btn-primary">
                {publishLabel}
              </button>
            </div>
          </div>
        </header>

        <main className="pb-16 pt-12">
          <TiptapEditor content={content} onChange={onContentChange} onImageUpload={onImageUpload} />
        </main>

        <AnimatePresence>
          {showSettings && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-black/50"
                onClick={() => setShowSettings(false)}
              />
              <motion.aside
                aria-label="Post settings"
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 240 }}
                className="fixed right-0 top-0 z-50 flex h-full w-96 flex-col gap-7 overflow-y-auto border-l border-border bg-card p-6"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-mono text-lg font-bold">
                    <span className="text-primary">##</span> post settings
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowSettings(false)}
                    className="flex h-10 w-10 items-center justify-center rounded-md transition hover:bg-muted"
                    aria-label="Close settings"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="font-mono text-[13px] text-muted-foreground">cover image</span>
                  {coverImage ? (
                    <div className="relative">
                      <img src={coverImage} alt="Cover" className="h-48 w-full rounded-lg border border-border object-cover" />
                      <button
                        type="button"
                        onClick={onCoverRemove}
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md bg-background/90 text-destructive"
                        aria-label="Remove cover image"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <label className="flex h-48 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border transition hover:border-primary">
                      <Upload size={24} className="text-muted-foreground" />
                      <span className="font-mono text-sm text-muted-foreground">
                        {uploading ? "uploading…" : "upload cover image"}
                      </span>
                      <input type="file" accept="image/*" className="hidden" onChange={onCoverUpload} disabled={uploading} />
                    </label>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <label htmlFor="post-excerpt" className="font-mono text-[13px] text-muted-foreground">
                    excerpt
                  </label>
                  <textarea
                    id="post-excerpt"
                    value={excerpt}
                    onChange={(e) => onExcerptChange(e.target.value)}
                    rows={4}
                    maxLength={300}
                    className="text-field resize-none"
                    placeholder="Short description shown in the post list…"
                  />
                  <p className="text-right font-mono text-xs text-muted-foreground">{excerpt.length}/300</p>
                </div>
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
