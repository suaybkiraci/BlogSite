"use client";
import { useEffect, useState } from "react";
import { CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { contactAPI, ContactMessageOut } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import ProtectedRoute from "@/components/ProtectedRoute";
import { PageHeader } from "@/components/ui";

export default function MessagesPage() {
  const [messages, setMessages] = useState<ContactMessageOut[]>([]);
  const [loading, setLoading] = useState(true);
  const { token } = useAuthStore();

  useEffect(() => {
    if (token) {
      contactAPI
        .getAll(token)
        .then(setMessages)
        .catch(() => toast.error("Messages could not be loaded"))
        .finally(() => setLoading(false));
    }
  }, [token]);

  const handleMarkRead = async (id: number) => {
    if (!token) return;
    try {
      await contactAPI.markRead(id, token);
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, is_read: 1 } : m)));
      toast.success("Marked as read");
    } catch {
      toast.error("Something went wrong");
    }
  };

  const unread = messages.filter((m) => !m.is_read).length;

  return (
    <ProtectedRoute requireAdmin>
      <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-18">
        <PageHeader
          prompt="mail --inbox"
          title="Messages"
          description={loading ? "loading…" : `${messages.length} messages · ${unread} unread`}
        />

        {!loading && (
          <ul className="flex flex-col gap-4">
            {messages.map((msg) => (
              <li key={msg.id} className={`card p-6 ${!msg.is_read ? "border-primary/60" : ""}`}>
                <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-semibold">{msg.name}</h2>
                      {!msg.is_read && (
                        <span className="rounded bg-primary/15 px-2 py-0.5 font-mono text-xs text-primary">new</span>
                      )}
                    </div>
                    <a href={`mailto:${msg.email}`} className="font-mono text-sm text-primary underline-offset-4 hover:underline">
                      {msg.email}
                    </a>
                  </div>
                  <span className="font-mono text-xs text-muted-foreground">{msg.created_at.slice(0, 10)}</span>
                </div>
                <p className="whitespace-pre-wrap break-words text-prose">{msg.message}</p>
                {!msg.is_read && (
                  <button
                    type="button"
                    onClick={() => handleMarkRead(msg.id)}
                    className="mt-4 inline-flex items-center gap-1.5 py-1 font-mono text-sm text-primary hover:underline"
                  >
                    <CheckCircle size={14} /> mark as read
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        {!loading && messages.length === 0 && (
          <div className="rounded-[10px] border border-dashed border-border p-8 font-mono text-sm text-muted-foreground">
            inbox empty. no messages yet.
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
