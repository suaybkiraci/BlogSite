"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Edit, Paperclip, Trash2 } from "lucide-react";
import hljs from "highlight.js";
import toast from "react-hot-toast";
import { blogAPI, BlogComment, BlogCommentCreate } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  cover_image?: string;
  is_published: boolean;
  views: number;
  created_at: string;
  updated_at: string;
  tags?: Array<{ id: number; name: string; slug: string }>;
  author_username?: string;
  author_id?: number;
  attachments: Array<{
    id: number;
    filename: string;
    file_url: string;
    file_type?: string;
    file_size?: number;
  }>;
}

interface TocItem {
  id: string;
  text: string;
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/**
 * Prepares stored post HTML for reading:
 * - drops the leading title block (rendered separately as <h1>)
 * - wraps captioned images in <figure>
 * - gives every h2 an id and returns them as a table of contents
 */
function prepareContent(html: string, title: string): { html: string; toc: TocItem[]; words: number } {
  const doc = new DOMParser().parseFromString(html, "text/html");

  const first = doc.body.firstElementChild;
  if (first && /^(H1|P)$/.test(first.tagName) && first.textContent?.trim() === title.trim()) {
    first.remove();
  }

  doc.querySelectorAll("img").forEach((img) => {
    const caption =
      img.getAttribute("caption") ||
      img.getAttribute("data-caption") ||
      img.getAttribute("alt") ||
      img.getAttribute("title") ||
      "";
    if (!caption.trim()) return;

    const existingFigure = img.closest("figure");
    if (existingFigure) {
      if (!existingFigure.querySelector("figcaption")) {
        const figcaption = doc.createElement("figcaption");
        figcaption.textContent = caption;
        existingFigure.appendChild(figcaption);
      }
      return;
    }

    const wrapper = img.parentElement;
    const isWrapperParagraph =
      wrapper?.tagName === "P" &&
      Array.from(wrapper.childNodes).every((node) =>
        node.nodeType === Node.TEXT_NODE ? (node.textContent || "").trim() === "" : (node as Element).tagName === "IMG"
      );

    const figure = doc.createElement("figure");
    const figcaption = doc.createElement("figcaption");
    figcaption.textContent = caption;

    if (wrapper && isWrapperParagraph && wrapper.parentElement) {
      wrapper.parentElement.insertBefore(figure, wrapper);
      figure.appendChild(img);
      figure.appendChild(figcaption);
      wrapper.remove();
    } else if (img.parentElement) {
      img.parentElement.insertBefore(figure, img);
      figure.appendChild(img);
      figure.appendChild(figcaption);
    }
  });

  const toc: TocItem[] = [];
  const used = new Set<string>();
  doc.querySelectorAll("h2").forEach((heading) => {
    const text = heading.textContent?.trim() || "";
    if (!text) return;
    let id = slugify(text) || "section";
    while (used.has(id)) id = `${id}-x`;
    used.add(id);
    heading.id = id;
    toc.push({ id, text });
  });

  const words = (doc.body.textContent || "").trim().split(/\s+/).filter(Boolean).length;
  return { html: doc.body.innerHTML, toc, words };
}

export default function BlogDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const { user, token } = useAuthStore();
  const contentRef = useRef<HTMLDivElement>(null);
  const [comments, setComments] = useState<BlogComment[]>([]);
  const [newComment, setNewComment] = useState<BlogCommentCreate>({ content: "" });

  const prepared = useMemo(() => {
    if (!post?.content) return { html: "", toc: [] as TocItem[], words: 0 };
    try {
      return prepareContent(post.content, post.title);
    } catch {
      return { html: post.content, toc: [] as TocItem[], words: 0 };
    }
  }, [post?.content, post?.title]);

  useEffect(() => {
    const fetchPost = async () => {
      try {
        setPost(await blogAPI.get(slug, token || undefined));
      } catch (error) {
        console.error("Failed to load post:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPost();
  }, [slug, user, token]);

  useEffect(() => {
    if (!contentRef.current) return;
    contentRef.current.querySelectorAll("pre code").forEach((block) => hljs.highlightElement(block as HTMLElement));
  }, [prepared.html]);

  useEffect(() => {
    if (!post) return;
    blogAPI.listComments(post.id).then(setComments).catch(() => {});
  }, [post]);

  const handleDelete = async () => {
    if (!token || !post || !confirm("Are you sure you want to delete this post?")) return;
    try {
      await blogAPI.delete(post.id, token);
      toast.success("Post deleted");
      router.push("/blog");
    } catch {
      toast.error("Failed to delete post");
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !post || !newComment.content.trim()) return;
    try {
      const comment = await blogAPI.createComment(post.id, newComment.content, token);
      setComments((prev) => [...prev, comment]);
      setNewComment({ content: "" });
      toast.success("Comment added");
    } catch {
      toast.error("Failed to add comment");
    }
  };

  const handleCommentDelete = async (commentId: number) => {
    if (!token || !post || !confirm("Are you sure you want to delete this comment?")) return;
    try {
      await blogAPI.deleteComment(post.id, commentId, token);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      toast.success("Comment deleted");
    } catch {
      toast.error("Failed to delete comment");
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-24 sm:px-6 lg:px-10">
        <p className="animate-pulse font-mono text-sm text-muted-foreground">loading post…</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-5 px-4 py-24 sm:px-6 lg:px-10">
        <p className="font-mono text-sm text-muted-foreground">
          <span className="text-primary">$</span> cat {slug}.md
        </p>
        <p className="font-mono text-2xl font-bold">post not found</p>
        <Link href="/blog" className="btn-outline">
          <ArrowLeft size={16} /> back to blog
        </Link>
      </div>
    );
  }

  const canManage = user?.role === "admin" || user?.id === post.author_id;
  const minutes = Math.max(1, Math.round(prepared.words / 220));
  const initials = (post.author_username || "?").slice(0, 2).toUpperCase();

  return (
    <div className="mx-auto flex max-w-[1440px] flex-wrap items-start gap-16 px-4 pb-24 pt-14 sm:px-6 lg:px-10 md:pt-16">
      <article className="min-w-0 max-w-[720px] flex-[999_1_560px]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 truncate font-mono text-sm text-muted-foreground">
            <Link href="/blog" className="transition hover:text-foreground">
              ~/blog/
            </Link>
            <span className="text-primary">{post.slug}</span>
          </p>
          {canManage && (
            <div className="flex gap-2">
              <Link href={`/blog/edit/${post.id}`} className="btn-outline min-h-10 px-3.5">
                <Edit size={15} /> edit
              </Link>
              <button
                type="button"
                onClick={handleDelete}
                className="btn-outline min-h-10 border-destructive/40 px-3.5 text-destructive hover:border-destructive"
              >
                <Trash2 size={15} /> delete
              </button>
            </div>
          )}
        </div>

        <h1 className="font-mono text-[32px] font-bold leading-[1.15] tracking-tighter sm:text-[40px]">
          {post.title}
        </h1>

        <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2.5 border-b border-border pb-7 text-sm text-muted-foreground">
          {post.author_username && (
            <span className="flex items-center gap-2.5 text-foreground">
              <span
                aria-hidden
                className="flex h-8 w-8 items-center justify-center rounded-md bg-muted font-mono text-xs font-bold text-primary"
              >
                {initials}
              </span>
              {post.author_username}
            </span>
          )}
          <span className="font-mono">{post.created_at.slice(0, 10)}</span>
          <span className="font-mono">{minutes} min read</span>
          <span className="font-mono">{post.views} views</span>
          {!post.is_published && <span className="rounded bg-muted px-2 py-0.5 font-mono">draft</span>}
          {post.tags && post.tags.length > 0 && (
            <span className="font-mono text-primary">{post.tags.map((tag) => `#${tag.name}`).join(" ")}</span>
          )}
        </div>

        <div className="medium-editor post-body mt-8">
          <div className="ProseMirror" ref={contentRef} dangerouslySetInnerHTML={{ __html: prepared.html }} />
        </div>

        {post.attachments && post.attachments.length > 0 && (
          <section aria-labelledby="attachments-h" className="mt-12">
            <h2 id="attachments-h" className="mb-4 font-mono text-lg font-bold">
              <span className="text-primary">##</span> attachments
            </h2>
            <ul className="flex flex-col gap-2">
              {post.attachments.map((att) => (
                <li key={att.id}>
                  <a
                    href={att.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="card flex items-center gap-3 px-4 py-3 text-sm"
                  >
                    <Paperclip size={16} className="text-primary" />
                    <span className="min-w-0 flex-1 truncate font-medium">{att.filename}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {att.file_type?.toUpperCase()} · {att.file_size ? (att.file_size / 1024).toFixed(1) : "0"} KB
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="comments-h" className="mt-16 border-t border-border pt-12">
          <h2 id="comments-h" className="mb-6 font-mono text-xl font-bold">
            <span className="text-primary">##</span> comments ({comments.length})
          </h2>

          {user ? (
            <form onSubmit={handleCommentSubmit} className="mb-8 flex flex-col gap-3">
              <label htmlFor="comment" className="sr-only">
                Write a comment
              </label>
              <textarea
                id="comment"
                value={newComment.content}
                onChange={(e) => setNewComment({ content: e.target.value })}
                placeholder="Write a comment…"
                className="text-field resize-none p-4 text-base"
                rows={3}
              />
              <button type="submit" disabled={!newComment.content.trim()} className="btn-primary self-end">
                post comment
              </button>
            </form>
          ) : (
            <p className="mb-8 rounded-[10px] bg-muted p-6 text-muted-foreground">
              Please{" "}
              <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">
                log in
              </Link>{" "}
              to leave a comment.
            </p>
          )}

          <ul className="flex flex-col gap-4">
            {comments.map((comment) => (
              <li key={comment.id} className="group rounded-[10px] border border-border p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="flex h-8 w-8 items-center justify-center rounded-md bg-muted font-mono text-xs font-bold text-primary"
                    >
                      {comment.author_username.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="font-medium">{comment.author_username}</span>
                    <span className="font-mono text-xs text-muted-foreground">{comment.created_at.slice(0, 10)}</span>
                  </div>
                  {(user?.role === "admin" || user?.id === comment.author_id) && (
                    <button
                      type="button"
                      onClick={() => handleCommentDelete(comment.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      aria-label="Delete comment"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
                <p className="whitespace-pre-line break-words leading-relaxed text-prose">{comment.content}</p>
              </li>
            ))}
          </ul>
          {comments.length === 0 && (
            <p className="py-6 font-mono text-sm text-muted-foreground">no comments yet. be the first.</p>
          )}
        </section>

        <Link
          href="/blog"
          className="mt-12 inline-flex items-center gap-2 py-2.5 font-mono text-sm text-muted-foreground transition hover:text-primary"
        >
          <ArrowLeft size={15} /> all posts
        </Link>
      </article>

      {prepared.toc.length > 1 && (
        <aside aria-label="On this page" className="hidden min-w-0 flex-[1_1_200px] pt-2 lg:sticky lg:top-24 lg:block">
          <p className="mb-3 font-mono text-xs uppercase tracking-[0.08em] text-muted-foreground">on this page</p>
          <ul className="flex flex-col font-mono text-sm">
            {prepared.toc.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`} className="block py-2 text-muted-foreground transition hover:text-primary">
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </div>
  );
}
