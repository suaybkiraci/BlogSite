"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { blogAPI } from "@/lib/api";
import { Edit, Plus, Trash2 } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import toast from "react-hot-toast";

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  excerpt?: string;
  cover_image?: string;
  is_published: boolean;
  views: number;
  author_id: number;
  author_username: string;
  created_at: string;
  tags?: Array<{ id: number; name: string; slug: string }>;
}

export default function BlogListPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("all");
  const { user, token } = useAuthStore();

  useEffect(() => {
    // With a token the API also returns the caller's drafts
    blogAPI
      .list(token ? { token, limit: 100 } : { limit: 100 })
      .then(setPosts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user, token]);

  const handleDelete = async (postId: number) => {
    if (!token || !confirm("Are you sure you want to delete this post?")) return;
    try {
      await blogAPI.delete(postId, token);
      toast.success("Post deleted");
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch {
      toast.error("Failed to delete post");
    }
  };

  const visiblePosts = useMemo(
    () => posts.filter((post) => post.is_published || post.author_id === user?.id || user?.role === "admin"),
    [posts, user]
  );

  const tags = useMemo(() => {
    const names = new Set<string>();
    visiblePosts.forEach((post) => post.tags?.forEach((tag) => names.add(tag.name)));
    return ["all", ...Array.from(names).sort()];
  }, [visiblePosts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visiblePosts.filter((post) => {
      const matchesTag = activeTag === "all" || post.tags?.some((tag) => tag.name === activeTag);
      const matchesQuery =
        !q || post.title.toLowerCase().includes(q) || (post.excerpt || "").toLowerCase().includes(q);
      return matchesTag && matchesQuery;
    });
  }, [visiblePosts, activeTag, query]);

  const canManage = (post: BlogPost) => user?.role === "admin" || user?.id === post.author_id;

  return (
    <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-18">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div className="flex flex-col gap-3.5">
          <p className="font-mono text-sm text-muted-foreground">
            <span className="text-primary">$</span> ls -lt ./blog
          </p>
          <h1 className="font-mono text-5xl font-extrabold leading-none tracking-tighter">
            Writing<span className="text-primary glow-text">_</span>
          </h1>
          <p className="max-w-[620px] text-lg text-muted-foreground">
            Notes on AI, backend systems and the web: what I built, what broke and what I learned.
          </p>
        </div>
        {user && (
          <Link href="/blog/new" className="btn-primary">
            <Plus size={16} /> write a post
          </Link>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
        <div role="group" aria-label="Filter by tag" className="flex flex-wrap gap-2">
          {tags.map((tag) => {
            const active = tag === activeTag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                aria-pressed={active}
                className={`min-h-10 rounded-md border px-3.5 font-mono text-[13px] transition ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {tag === "all" ? "all" : `#${tag}`}
              </button>
            );
          })}
        </div>
        <div className="flex h-11 min-w-[220px] flex-[0_1_340px] items-center gap-2.5 rounded-lg border border-border bg-card px-3.5 focus-within:border-primary">
          <label htmlFor="blog-search" className="font-mono text-[13px] text-primary">
            grep
          </label>
          <input
            id="blog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="search posts"
            className="h-10 min-w-0 flex-1 bg-transparent font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {loading ? (
        <p className="mt-8 animate-pulse font-mono text-sm text-muted-foreground">loading posts…</p>
      ) : (
        <>
          <p className="mt-5 font-mono text-[13px] text-muted-foreground">
            {filteredPosts.length} {filteredPosts.length === 1 ? "post" : "posts"}
            {activeTag !== "all" && ` tagged #${activeTag}`}
          </p>

          <ul className="mt-2">
            {filteredPosts.map((post) => (
              <li key={post.id} className="group relative flex gap-6 border-b border-border py-7">
                <Link href={`/blog/${post.slug}`} className="flex min-w-0 flex-1 flex-wrap gap-x-10 gap-y-2">
                  <span className="flex w-[110px] flex-col gap-0.5 font-mono text-sm text-muted-foreground">
                    <span>{post.created_at.slice(0, 10)}</span>
                    <span className="text-xs">{post.views} views</span>
                  </span>
                  <span className="flex min-w-0 flex-[1_1_420px] flex-col gap-2">
                    <span className="text-[22px] font-semibold leading-snug transition group-hover:text-primary">
                      {post.title}
                    </span>
                    {post.excerpt && (
                      <span className="line-clamp-2 max-w-[680px] text-muted-foreground">{post.excerpt}</span>
                    )}
                    <span className="flex flex-wrap items-center gap-3 font-mono text-[13px]">
                      {!post.is_published && (
                        <span className="rounded bg-muted px-2 py-0.5 text-muted-foreground">draft</span>
                      )}
                      {post.tags && post.tags.length > 0 && (
                        <span className="text-primary">{post.tags.map((tag) => `#${tag.name}`).join(" ")}</span>
                      )}
                    </span>
                  </span>
                </Link>

                {post.cover_image && (
                  <Link href={`/blog/${post.slug}`} className="hidden shrink-0 sm:block" tabIndex={-1} aria-hidden>
                    <img
                      src={post.cover_image}
                      alt=""
                      className="h-28 w-44 rounded-lg border border-border object-cover"
                    />
                  </Link>
                )}

                {canManage(post) && (
                  <div className="flex shrink-0 flex-col gap-1">
                    <Link
                      href={`/blog/edit/${post.id}`}
                      aria-label={`Edit ${post.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <Edit size={15} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id)}
                      aria-label={`Delete ${post.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-md text-destructive transition hover:bg-destructive/10"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          {filteredPosts.length === 0 && (
            <div className="mt-6 rounded-[10px] border border-dashed border-border p-8 font-mono text-sm text-muted-foreground">
              {visiblePosts.length === 0 ? "no posts yet." : "grep: no posts match. Try another word or tag."}
            </div>
          )}
        </>
      )}
    </div>
  );
}
