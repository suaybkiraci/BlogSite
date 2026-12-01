'use client';

import { useEffect, useMemo, useState } from 'react';
import { Ban, CheckCircle2, RefreshCw, Trash2 } from 'lucide-react';
import ProtectedRoute from '@/components/ProtectedRoute';
import { adminAPI, blogAPI, BlogPost, stardewAPI, StardewInvite, stardewTasksAPI, StardewTask } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import type { AdminUser } from '@/types';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/ui';

type Filter = 'all' | 'pending' | 'banned';

const formatDate = (value?: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toISOString().slice(0, 10);
};

type Tone = 'primary' | 'warn' | 'danger' | 'muted';

const toneClass: Record<Tone, string> = {
  primary: 'bg-primary/15 text-primary',
  warn: 'bg-warning/15 text-warning',
  danger: 'bg-destructive/15 text-destructive',
  muted: 'bg-muted text-muted-foreground',
};

function Badge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return <span className={`rounded px-2 py-0.5 font-mono text-xs ${toneClass[tone]}`}>{children}</span>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[10px] border border-dashed border-border p-8 font-mono text-sm text-muted-foreground">
      {children}
    </div>
  );
}

const iconButton =
  'flex h-9 w-9 items-center justify-center rounded-md border border-border transition disabled:opacity-50';

type Tab = 'users' | 'blogs' | 'stardew' | 'planner';

const formatPlayAt = (iso: string) => iso.slice(0, 16).replace('T', ' ');

export default function AdminPage() {
  const { token } = useAuthStore();
  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [allBlogs, setAllBlogs] = useState<BlogPost[]>([]);
  const [filter, setFilter] = useState<Filter>('pending');
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [userBlogs, setUserBlogs] = useState<BlogPost[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingBlogs, setLoadingBlogs] = useState(false);
  const [actionUserId, setActionUserId] = useState<number | null>(null);

  const fetchUsers = async () => {
    setLoadingUsers(true);
    try {
      const res = await adminAPI.getUsers();
      setUsers(res.data);
      setSelectedUser((prev) => {
        if (!prev) return null;
        return res.data.find((u) => u.id === prev.id) ?? null;
      });
    } catch {
      toast.error('Users could not be loaded');
    } finally {
      setLoadingUsers(false);
    }
  };

  const fetchUserBlogs = async (userId: number) => {
    setLoadingBlogs(true);
    try {
      const res = await adminAPI.getUserBlogs(userId);
      setUserBlogs(res.data);
    } catch {
      toast.error('Posts could not be loaded');
    } finally {
      setLoadingBlogs(false);
    }
  };

  const [invites, setInvites] = useState<StardewInvite[]>([]);

  const fetchInvites = async () => {
    if (!token) return;
    try {
      setInvites(await stardewAPI.list(token));
    } catch {
      toast.error('Stardew invites could not be loaded');
    }
  };

  const handleInviteSeen = async (id: number) => {
    if (!token) return;
    try {
      const updated = await stardewAPI.markSeen(id, token);
      setInvites((prev) => prev.map((i) => (i.id === id ? updated : i)));
    } catch {
      toast.error('Action failed');
    }
  };

  const handleInviteDelete = async (id: number) => {
    if (!token || !window.confirm('Delete this invite?')) return;
    try {
      await stardewAPI.remove(id, token);
      setInvites((prev) => prev.filter((i) => i.id !== id));
    } catch {
      toast.error('Action failed');
    }
  };

  const [tasks, setTasks] = useState<StardewTask[]>([]);

  const fetchTasks = async () => {
    if (!token) return;
    try {
      setTasks(await stardewTasksAPI.list(token));
    } catch {
      toast.error('Planner tasks could not be loaded');
    }
  };

  const handleTaskDelete = async (task: StardewTask) => {
    if (!token || !window.confirm(`Delete "${task.text}"?`)) return;
    try {
      await stardewTasksAPI.remove(task.id, token);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
    } catch {
      toast.error('Action failed');
    }
  };

  const handleTasksClear = async (onlyDone: boolean) => {
    const count = onlyDone ? tasks.filter((t) => t.done).length : tasks.length;
    const what = onlyDone ? `${count} completed task(s)` : `all ${count} task(s)`;
    if (!token || !window.confirm(`Delete ${what}? This cannot be undone.`)) return;
    try {
      const { deleted } = await stardewTasksAPI.removeMany(onlyDone, token);
      setTasks((prev) => (onlyDone ? prev.filter((t) => !t.done) : []));
      toast.success(`${deleted} task(s) deleted`);
    } catch {
      toast.error('Action failed');
    }
  };

  const tasksByDay = useMemo(() => {
    const groups = new Map<string, StardewTask[]>();
    for (const t of tasks) groups.set(t.day, [...(groups.get(t.day) ?? []), t]);
    return [...groups.entries()];
  }, [tasks]);

  const fetchAllBlogs = async () => {
    if (!token) return;
    setLoadingBlogs(true);
    try {
      // Admin için token ile tüm blogları çek (approved olmayan da dahil)
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/blog/`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch blogs');
      const blogs = await res.json();
      setAllBlogs(blogs);
    } catch (error) {
      console.error('Blog fetch error:', error);
      toast.error('Failed to load blogs');
    } finally {
      setLoadingBlogs(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    fetchAllBlogs();
    fetchInvites();
    fetchTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchUserBlogs(selectedUser.id);
    } else {
      setUserBlogs([]);
    }
  }, [selectedUser]);

  const filteredUsers = useMemo(() => {
    switch (filter) {
      case 'pending':
        return users.filter((u) => !u.is_approved && !u.is_banned);
      case 'banned':
        return users.filter((u) => u.is_banned);
      default:
        return users;
    }
  }, [filter, users]);

  const stats = useMemo(() => ({
    total: users.length,
    pending: users.filter((u) => !u.is_approved && !u.is_banned).length,
    banned: users.filter((u) => u.is_banned).length,
    totalBlogs: users.reduce((acc, user) => acc + user.blog_count, 0),
  }), [users]);

  const statHighlights = [
    { label: 'users', value: stats.total },
    { label: 'pending approval', value: stats.pending },
    { label: 'banned', value: stats.banned },
    { label: 'blog posts', value: stats.totalBlogs },
  ];

  const handleApprove = async (userId: number) => {
    setActionUserId(userId);
    try {
      await adminAPI.approveUser(userId);
      toast.success('User approved');
      await fetchUsers();
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Action failed';
      toast.error(msg);
    } finally {
      setActionUserId(null);
    }
  };

  const handleBanToggle = async (user: AdminUser) => {
    setActionUserId(user.id);
    try {
      if (user.is_banned) {
        await adminAPI.unbanUser(user.id);
        toast.success('Ban removed');
      } else {
        await adminAPI.banUser(user.id);
        toast.success('User banned');
      }
      await fetchUsers();
    } catch (error: unknown) {
      const msg = (error as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Action failed';
      toast.error(msg);
    } finally {
      setActionUserId(null);
    }
  };

  const handleSelectUser = (user: AdminUser) => {
    setSelectedUser(user);
  };

  const handleDeleteBlog = async (postId: number) => {
    if (!token) {
      toast.error('Session token not found');
      return;
    }
    const confirmDelete = window.confirm('Are you sure you want to delete this blog post?');
    if (!confirmDelete) return;
    try {
      await blogAPI.delete(postId, token);
      toast.success('Blog deleted');
      setUserBlogs((prev) => prev.filter((post) => post.id !== postId));
      setAllBlogs((prev) => prev.filter((post) => post.id !== postId));
      await fetchUsers();
    } catch {
      toast.error('Failed to delete blog');
    }
  };

  const handleApproveBlog = async (postId: number) => {
    if (!token) return;
    try {
      await blogAPI.approveBlog(postId, token);
      toast.success('Blog approved!');
      setAllBlogs((prev) => prev.map(b => b.id === postId ? { ...b, is_approved: true } : b));
      setUserBlogs((prev) => prev.map(b => b.id === postId ? { ...b, is_approved: true } : b));
    } catch (error) {
      console.error('Approve error:', error);
      toast.error('Failed to approve blog: ' + (error as Error).message);
    }
  };

  const handleUnapproveBlog = async (postId: number) => {
    if (!token) return;
    try {
      await blogAPI.unapproveBlog(postId, token);
      toast.success('Blog approval removed');
      setAllBlogs((prev) => prev.map(b => b.id === postId ? { ...b, is_approved: false } : b));
      setUserBlogs((prev) => prev.map(b => b.id === postId ? { ...b, is_approved: false } : b));
    } catch (error) {
      console.error('Unapprove error:', error);
      toast.error('Failed to unapprove blog: ' + (error as Error).message);
    }
  };

  const pendingBlogs = useMemo(() => allBlogs.filter(b => !b.is_approved), [allBlogs]);
  const approvedBlogs = useMemo(() => allBlogs.filter(b => b.is_approved), [allBlogs]);

  const filterButtons: { label: string; value: Filter }[] = [
    { label: 'all', value: 'all' },
    { label: 'pending', value: 'pending' },
    { label: 'banned', value: 'banned' },
  ];

  const pillClass = (active: boolean) =>
    `min-h-10 rounded-md border px-3.5 font-mono text-[13px] transition ${
      active
        ? 'border-primary bg-primary text-primary-foreground'
        : 'border-border text-muted-foreground hover:text-foreground'
    }`;

  const refreshing = loadingUsers || loadingBlogs;

  const blogRow = (post: BlogPost, approved: boolean) => (
    <li key={post.id} className="flex items-start justify-between gap-4 border-b border-border py-5">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{post.title}</p>
        {post.excerpt && <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>}
        <p className="mt-2 flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
          <span>{formatDate(post.created_at)}</span>
          <span>{post.views} views</span>
          {post.is_published ? <Badge tone="primary">published</Badge> : <Badge tone="warn">draft</Badge>}
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        {approved ? (
          <button
            type="button"
            onClick={() => handleUnapproveBlog(post.id)}
            className={`${iconButton} text-warning hover:border-warning`}
            aria-label={`Remove approval: ${post.title}`}
            title="Remove approval"
          >
            <Ban size={16} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleApproveBlog(post.id)}
            className={`${iconButton} text-primary hover:border-primary`}
            aria-label={`Approve: ${post.title}`}
            title="Approve"
          >
            <CheckCircle2 size={16} />
          </button>
        )}
        <button
          type="button"
          onClick={() => handleDeleteBlog(post.id)}
          className={`${iconButton} text-destructive hover:border-destructive`}
          aria-label={`Delete: ${post.title}`}
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </li>
  );

  return (
    <ProtectedRoute requireAdmin>
      <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-18">
        <PageHeader
          prompt="sudo admin"
          title="Admin panel"
          description="Moderate users and review their posts."
          action={
            <button
              type="button"
              onClick={() => {
                fetchUsers();
                fetchAllBlogs();
                fetchInvites();
                fetchTasks();
              }}
              className="btn-outline"
              disabled={refreshing}
            >
              <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
              {refreshing ? 'refreshing…' : 'refresh'}
            </button>
          }
        />

        <section aria-label="Stats" className="mb-10 grid border-y border-border sm:grid-cols-2 lg:grid-cols-4">
          {statHighlights.map((item) => (
            <div
              key={item.label}
              className="flex flex-col gap-1.5 border-border py-5 pr-6 sm:[&:nth-child(even)]:border-l sm:[&:nth-child(even)]:pl-6 lg:[&:not(:first-child)]:border-l lg:[&:not(:first-child)]:pl-6"
            >
              <span className="font-mono text-[13px] text-muted-foreground">{item.label}</span>
              <span className="font-mono text-3xl font-bold">{item.value}</span>
            </div>
          ))}
        </section>

        <div role="tablist" aria-label="Admin sections" className="mb-8 flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'users'}
            onClick={() => setActiveTab('users')}
            className={pillClass(activeTab === 'users')}
          >
            users
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'blogs'}
            onClick={() => setActiveTab('blogs')}
            className={pillClass(activeTab === 'blogs')}
          >
            blogs ({pendingBlogs.length} pending)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stardew'}
            onClick={() => setActiveTab('stardew')}
            className={pillClass(activeTab === 'stardew')}
          >
            stardew ({invites.filter((i) => !i.is_seen).length} new)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'planner'}
            onClick={() => setActiveTab('planner')}
            className={pillClass(activeTab === 'planner')}
          >
            planner ({tasks.length})
          </button>
        </div>

        {activeTab === 'users' && (
          <div className="flex flex-wrap gap-x-12 gap-y-10">
            <section aria-labelledby="queue-h" className="min-w-0 flex-[1_1_480px]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 id="queue-h" className="font-mono text-xl font-bold">
                  <span className="text-primary">##</span> moderation queue
                </h2>
                <div role="group" aria-label="Filter users" className="flex gap-2">
                  {filterButtons.map((btn) => (
                    <button
                      key={btn.value}
                      type="button"
                      aria-pressed={filter === btn.value}
                      onClick={() => setFilter(btn.value)}
                      className={pillClass(filter === btn.value)}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {loadingUsers ? (
                <p className="animate-pulse py-8 font-mono text-sm text-muted-foreground">loading users…</p>
              ) : filteredUsers.length === 0 ? (
                <Empty>no entries found.</Empty>
              ) : (
                <ul className="max-h-[36rem] overflow-y-auto border-t border-border">
                  {filteredUsers.map((user) => {
                    const selected = selectedUser?.id === user.id;
                    return (
                      <li
                        key={user.id}
                        className={`border-b border-l-2 border-b-border py-4 pl-4 pr-2 transition ${
                          selected ? 'border-l-primary bg-muted/60' : 'border-l-transparent'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <button
                            type="button"
                            onClick={() => handleSelectUser(user)}
                            aria-pressed={selected}
                            className="min-w-0 text-left"
                          >
                            <span className="block font-semibold hover:text-primary">{user.username}</span>
                            <span className="block truncate font-mono text-xs text-muted-foreground">{user.email}</span>
                          </button>
                          <div className="flex flex-wrap items-center gap-2">
                            {user.role === 'admin' && <Badge tone="primary">admin</Badge>}
                            {!user.is_approved && !user.is_banned && <Badge tone="warn">awaiting approval</Badge>}
                            {user.is_banned && <Badge tone="danger">banned</Badge>}
                          </div>
                        </div>
                        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                          <span>{user.blog_count} posts</span>
                          <span>joined {formatDate(user.created_at)}</span>
                          {user.approved_at && <span>approved {formatDate(user.approved_at)}</span>}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {!user.is_approved && !user.is_banned && (
                            <button
                              type="button"
                              onClick={() => handleApprove(user.id)}
                              className="btn-primary min-h-9 px-3.5 text-[13px]"
                              disabled={actionUserId === user.id}
                            >
                              {actionUserId === user.id ? 'approving…' : 'approve'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleBanToggle(user)}
                            className={`btn-outline min-h-9 px-3.5 text-[13px] ${
                              user.is_banned ? '' : 'text-destructive hover:border-destructive'
                            }`}
                            disabled={actionUserId === user.id}
                          >
                            {user.is_banned ? 'unban' : 'ban'}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section aria-labelledby="details-h" className="min-w-0 flex-[1_1_380px]">
              <h2 id="details-h" className="mb-4 font-mono text-xl font-bold">
                <span className="text-primary">##</span> {selectedUser ? `${selectedUser.username}'s posts` : 'details'}
              </h2>
              {!selectedUser ? (
                <Empty>select a user to review their posts.</Empty>
              ) : (
                <>
                  <div className="card mb-6 p-5 hover:border-border">
                    <div className="flex items-center gap-4">
                      <span className="flex h-12 w-12 items-center justify-center rounded-md bg-muted font-mono text-lg font-bold text-primary">
                        {selectedUser.username?.slice(0, 2).toUpperCase() ?? '?'}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold">{selectedUser.username}</p>
                        <p className="truncate font-mono text-xs text-muted-foreground">{selectedUser.email}</p>
                      </div>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 font-mono text-xs">
                      {[
                        ['status', selectedUser.is_banned ? 'banned' : selectedUser.is_approved ? 'approved' : 'pending'],
                        ['role', selectedUser.role],
                        ['joined', formatDate(selectedUser.created_at)],
                        ['approved', selectedUser.approved_at ? formatDate(selectedUser.approved_at) : '—'],
                        ['posts', selectedUser.blog_count],
                      ].map(([label, value]) => (
                        <div key={String(label)}>
                          <dt className="text-muted-foreground">{label}</dt>
                          <dd className="mt-0.5 text-sm text-foreground">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  {loadingBlogs ? (
                    <p className="animate-pulse font-mono text-sm text-muted-foreground">loading posts…</p>
                  ) : userBlogs.length === 0 ? (
                    <Empty>no posts found.</Empty>
                  ) : (
                    <ul className="max-h-[32rem] overflow-y-auto border-t border-border">
                      {userBlogs.map((post) => (
                        <li key={post.id} className="flex items-start justify-between gap-4 border-b border-border py-4">
                          <div className="min-w-0">
                            <p className="font-semibold">{post.title}</p>
                            <p className="mt-1 font-mono text-xs text-muted-foreground">
                              {formatDate(post.created_at)} · {post.views} views
                            </p>
                            {post.excerpt && (
                              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{post.excerpt}</p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {!post.is_published && <Badge tone="warn">draft</Badge>}
                            <button
                              type="button"
                              onClick={() => handleDeleteBlog(post.id)}
                              className={`${iconButton} text-destructive hover:border-destructive`}
                              aria-label={`Delete: ${post.title}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {activeTab === 'blogs' && (
          <div className="flex flex-col gap-12">
            {loadingBlogs ? (
              <p className="animate-pulse font-mono text-sm text-muted-foreground">loading blogs…</p>
            ) : (
              <>
                <section aria-labelledby="pending-h">
                  <h2 id="pending-h" className="mb-4 font-mono text-xl font-bold">
                    <span className="text-primary">##</span> pending approval ({pendingBlogs.length})
                  </h2>
                  {pendingBlogs.length === 0 ? (
                    <Empty>no pending blogs.</Empty>
                  ) : (
                    <ul className="border-t border-border">{pendingBlogs.map((post) => blogRow(post, false))}</ul>
                  )}
                </section>
                <section aria-labelledby="approved-h">
                  <h2 id="approved-h" className="mb-4 font-mono text-xl font-bold">
                    <span className="text-primary">##</span> approved ({approvedBlogs.length})
                  </h2>
                  {approvedBlogs.length === 0 ? (
                    <Empty>no approved blogs.</Empty>
                  ) : (
                    <ul className="max-h-[600px] overflow-y-auto border-t border-border">
                      {approvedBlogs.map((post) => blogRow(post, true))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </div>
        )}

        {activeTab === 'stardew' && (
          <section aria-labelledby="stardew-h">
            <h2 id="stardew-h" className="mb-2 font-mono text-xl font-bold">
              <span className="text-primary">##</span> stardew invites ({invites.length})
            </h2>
            <p className="mb-4 text-sm text-muted-foreground">
              Times picked on <a href="/stardew" className="text-primary underline-offset-4 hover:underline">/stardew</a>, Istanbul local time.
            </p>
            {invites.length === 0 ? (
              <Empty>no invites yet.</Empty>
            ) : (
              <ul className="border-t border-border">
                {invites.map((invite) => (
                  <li key={invite.id} className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-3 font-mono text-lg font-bold">
                        {formatPlayAt(invite.play_at)}
                        {!invite.is_seen && <Badge tone="primary">new</Badge>}
                      </p>
                      {invite.message && (
                        <p className="mt-2 max-w-[720px] whitespace-pre-wrap break-words text-prose">{invite.message}</p>
                      )}
                      <p className="mt-1 font-mono text-xs text-muted-foreground">sent {formatDate(invite.created_at)}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      {!invite.is_seen && (
                        <button
                          type="button"
                          onClick={() => handleInviteSeen(invite.id)}
                          className={`${iconButton} text-primary hover:border-primary`}
                          aria-label="Mark as seen"
                          title="Mark as seen"
                        >
                          <CheckCircle2 size={16} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleInviteDelete(invite.id)}
                        className={`${iconButton} text-destructive hover:border-destructive`}
                        aria-label="Delete invite"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {activeTab === 'planner' && (
          <section aria-labelledby="planner-h">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <h2 id="planner-h" className="font-mono text-xl font-bold">
                <span className="text-primary">##</span> planner tasks ({tasks.length})
              </h2>
              {tasks.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tasks.some((t) => t.done) && (
                    <button type="button" onClick={() => handleTasksClear(true)} className="btn-outline">
                      <Trash2 size={15} /> delete completed ({tasks.filter((t) => t.done).length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTasksClear(false)}
                    className="btn-outline text-destructive hover:border-destructive"
                  >
                    <Trash2 size={15} /> delete all
                  </button>
                </div>
              )}
            </div>
            <p className="mb-4 text-sm text-muted-foreground">
              To-dos from <a href="/stardew/program" className="text-primary underline-offset-4 hover:underline">/stardew/program</a>, newest day first.
            </p>
            {tasks.length === 0 ? (
              <Empty>no planner tasks.</Empty>
            ) : (
              <div className="flex flex-col gap-6">
                {tasksByDay.map(([day, list]) => (
                  <div key={day}>
                    <h3 className="mb-1 font-mono text-sm text-muted-foreground">
                      {day} · {list.filter((t) => t.done).length}/{list.length} done
                    </h3>
                    <ul className="border-t border-border">
                      {list.map((task) => (
                        <li key={task.id} className="flex items-center justify-between gap-4 border-b border-border py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            {task.done ? <Badge tone="primary">done</Badge> : <Badge tone="muted">todo</Badge>}
                            {task.time && <span className="font-mono text-sm text-muted-foreground">{task.time}</span>}
                            <span className={`break-words ${task.done ? 'text-muted-foreground line-through' : ''}`}>{task.text}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleTaskDelete(task)}
                            className={`${iconButton} shrink-0 text-destructive hover:border-destructive`}
                            aria-label={`Delete task: ${task.text}`}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </ProtectedRoute>
  );
}
