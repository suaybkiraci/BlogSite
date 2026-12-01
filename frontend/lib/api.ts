import axios from 'axios';
import type { AdminUser, User } from '@/types';
const API_URL = process.env.NEXT_PUBLIC_API_URL;
const APPROVE_SEGMENT = 'approve';
const UNAPPROVE_SEGMENT = 'unapprove';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const generateFileName = (file: File) => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${fileExt}`;
  return fileName;
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: { username: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  
  login: (data: { username: string; password: string }) =>
    api.post('/auth/login', data),
  
  getMe: () => api.get('/auth/me'),
};

export const geminiAPI = {
  generate: (data: { prompt: string; temperature?: number; max_tokens?: number }) =>
    api.post('/gemini/generate', data),
  
  chat: (data: { messages: Array<{ role: string; content: string }>; temperature?: number }) =>
    api.post('/gemini/chat', data),
};

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

export interface ContactMessageOut extends ContactMessage {
  id: number;
  created_at: string;
  is_read: number;
}

export const contactAPI = {
  async send(data: ContactMessage) {
    const res = await fetch(`${API_URL}/contact/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to send message');
    return res.json();
    
  },

  async getAll(token: string): Promise<ContactMessageOut[]> {
    const res = await fetch(`${API_URL}/contact/`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to fetch messages');
    return res.json();
  },

  async markRead(id: number, token: string) {
    const res = await fetch(`${API_URL}/contact/${id}/read`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to mark as read');
    return res.json();
  },
};

export interface StardewInvite {
  id: number;
  message: string | null;
  play_at: string;
  created_at: string;
  is_seen: boolean;
}

export interface StardewTask {
  id: number;
  day: string;
  time: string | null;
  text: string;
  done: boolean;
  created_at: string;
}

/** Planner to-dos from /stardew/program, as seen from the admin panel. */
export const stardewTasksAPI = {
  async list(token: string): Promise<StardewTask[]> {
    const res = await fetch(`${API_URL}/stardew/admin/tasks/`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('Failed to fetch planner tasks');
    return res.json();
  },

  async remove(id: number, token: string) {
    const res = await fetch(`${API_URL}/stardew/admin/tasks/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete task');
    return res.json();
  },

  async removeMany(onlyDone: boolean, token: string): Promise<{ deleted: number }> {
    const res = await fetch(`${API_URL}/stardew/admin/tasks/?only_done=${onlyDone}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete tasks');
    return res.json();
  },
};

async function errorDetail(res: Response, fallback: string) {
  try {
    const body = await res.json();
    return typeof body?.detail === 'string' ? body.detail : fallback;
  } catch {
    return fallback;
  }
}

export const stardewAPI = {
  async create(data: { message?: string; play_date: string; play_time: string }): Promise<StardewInvite> {
    const res = await fetch(`${API_URL}/stardew/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(await errorDetail(res, 'Gönderilemedi'));
    return res.json();
  },

  async list(token: string): Promise<StardewInvite[]> {
    const res = await fetch(`${API_URL}/stardew/`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error('Failed to fetch invites');
    return res.json();
  },

  async markSeen(id: number, token: string): Promise<StardewInvite> {
    const res = await fetch(`${API_URL}/stardew/${id}/seen`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to update invite');
    return res.json();
  },

  async remove(id: number, token: string) {
    const res = await fetch(`${API_URL}/stardew/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete invite');
    return res.json();
  },
};

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  cover_image?: string;
  is_published: boolean;
  is_approved: boolean;
  views: number;
  author_id: number;
  created_at: string;
  updated_at: string;
  // tags: BlogTag[];
  attachments: BlogAttachment[];
}


export interface BlogAttachment {
  id: number;
  filename: string;
  file_url: string;
  file_type?: string;
  file_size?: number;
}

export interface BlogPostCreate {
  title: string;
  content: string;
  excerpt?: string | null;
  cover_image?: string | null;
  is_published: boolean;
}

type BlogListOptions = {
  skip?: number;
  limit?: number;
  publishedOnly?: boolean;
  token?: string;
};

export interface BlogComment {
  id: number;
  post_id: number;
  content: string;
  author_id: number;
  author_username: string;
  created_at: string;
}

export interface BlogCommentCreate {
  content: string;
}

export const blogAPI = {
  async list(options: BlogListOptions = {}) {
    const {
      skip = 0,
      limit = 10,
      publishedOnly = true,
      token,
    } = options;
    const params = new URLSearchParams({
      skip: skip.toString(),
      limit: limit.toString(),
      published_only: publishedOnly.toString(),
    });
    const headers: Record<string, string> = {};
    if (token){
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${API_URL}/blog/?${params}`, { headers });
    if (!res.ok) throw new Error('Failed to fetch blogs');
    return res.json();
  },

  async get(slug: string, token?: string): Promise<BlogPost> {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_URL}/blog/${slug}`, { headers });
    if (!res.ok) throw new Error('Failed to fetch blog');
    return res.json();
  },

  async getById(id: number, token: string): Promise<BlogPost> {
    const res = await fetch(`${API_URL}/blog/id/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to fetch blog');
    return res.json();
  },

  async create(data: BlogPostCreate, token: string) {
    const res = await fetch(`${API_URL}/blog/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create blog');
    return res.json();
  },

  async update(id: number, data: Partial<BlogPostCreate>, token: string) {
    const res = await fetch(`${API_URL}/blog/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update blog');
    return res.json();
  },

  async delete(id: number, token: string) {
    const res = await fetch(`${API_URL}/blog/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete blog');
    return res.json();
  },

  // Moderation actions
  async approveBlog(id: number, token: string) {
    const res = await fetch(`${API_URL}/blog/${id}/${APPROVE_SEGMENT}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Failed to ${APPROVE_SEGMENT} blog`);
    return res.json();
  },

  async unapproveBlog(id: number, token: string) {
    const res = await fetch(`${API_URL}/blog/${id}/${UNAPPROVE_SEGMENT}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Failed to ${UNAPPROVE_SEGMENT} blog`);
    return res.json();
  },

  // Upload
  async uploadImage(file: File, token: string) {
    const formData = new FormData();
    formData.append('file', file);
    
    const res = await fetch(`${API_URL}/upload/image`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload image');
    return res.json();
  },

  async uploadFile(file: File, token: string) {
    const formData = new FormData();
    formData.append('file', file);
    
    const res = await fetch(`${API_URL}/upload/file`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload file');
    return res.json();
  },

  // Tags (Disabled)
  // async listTags(): Promise<BlogTag[]> {
  //   const res = await fetch(`${API_URL}/blog/tags/`);
  //   if (!res.ok) throw new Error('Failed to fetch tags');
  //   return res.json();
  // },

  // async createTag(name: string, token: string): Promise<BlogTag> {
  //   const res = await fetch(`${API_URL}/blog/tags/?name=${encodeURIComponent(name)}`, {
  //     method: 'POST',
  //     headers: { Authorization: `Bearer ${token}` },
  //   });
  //   if (!res.ok) throw new Error('Failed to create tag');
  //   return res.json();
  // },
  async listComments(post_id: number): Promise<BlogComment[]> {
    const res = await fetch(`${API_URL}/blog/${post_id}/comments`, {
    });
    if (!res.ok) throw new Error('Failed to fetch comments');
    return res.json();
  },

  async createComment(post_id: number, content: string, token: string): Promise<BlogComment> {
    const data = { content };
    const res = await fetch(`${API_URL}/blog/${post_id}/comments`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}` 
      },
      body: JSON.stringify({ content }),
    });
    if (!res.ok) throw new Error('Failed to create comment');
    return res.json();
  },

  async deleteComment(post_id: number, comment_id: number, token: string): Promise<void> {
    const res = await fetch(`${API_URL}/blog/${post_id}/comments/${comment_id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete comment');
  },
};

// Unsplash proxy endpoint
export interface UnsplashPhoto {
  id: string;
  description?: string;
  alt_description?: string;
  width: number;
  height: number;
  color?: string;
  urls: {
    thumb: string;
    small: string;
    regular: string;
    full: string;
  };
  user: {
    name?: string;
    username?: string;
    profile_image?: string;
    links?: string;
  };
  links: {
    html?: string;
  };
}

export interface UnsplashSearchResponse {
  total: number;
  total_pages: number;
  results: UnsplashPhoto[];
}

export const unsplashAPI = {
  async search(query: string, page = 1, perPage = 15): Promise<UnsplashSearchResponse> {
    const params = new URLSearchParams({
      query,
      page: page.toString(),
      per_page: perPage.toString(),
    });

    const res = await fetch(`${API_URL}/unsplash/search?${params.toString()}`);
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || 'Failed to search Unsplash');
    }
    return res.json();
  },
};

export const userAPI = {
  async uploadProfileImage(file: File, token: string): Promise<User> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch(`${API_URL}/upload/profile-image`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || 'Failed to upload profile image');
    }
    return res.json();
  },
};

export const adminAPI = {
  getUsers: () => api.get<AdminUser[]>('/admin/users'),
  approveUser: (userId: number) => api.post(`/admin/users/${userId}/approve`),
  banUser: (userId: number) => api.post(`/admin/users/${userId}/ban`),
  unbanUser: (userId: number) => api.post(`/admin/users/${userId}/unban`),
  getUserBlogs: (userId: number) => api.get<BlogPost[]>(`/admin/users/${userId}/blogs`),
};

// ── Stock Prediction API ──

export interface Prediction {
  id: number;
  prediction_date: string;
  target_date: string;
  ticker: string;
  predicted_log_return: number;
  predicted_close: number;
  last_close: number;
  actual_close: number | null;
  error_pct: number | null;
  is_direction_correct: boolean | null;
}

export interface ComparisonItem {
  id: number;
  target_date: string;
  predicted_close: number;
  actual_close: number;
  last_close: number;
  error_pct: number;
  is_direction_correct: boolean;
  direction_predicted: string;
  direction_actual: string;
}

export interface PredictionStats {
  total_predictions: number;
  predictions_with_actual: number;
  avg_error_pct: number | null;
  direction_accuracy_pct: number | null;
  latest_prediction: {
    target_date: string | null;
    predicted_close: number | null;
    actual_close: number | null;
  } | null;
}

export interface ModelInfo {
  ticker: string;
  backcandles: number;
  n_features: number;
  n_stock_features: number;
  n_macro_features: number;
  scaler_columns: string[] | null;
  configured_macro_cols: string[];
  stock_features: string[];
  tr_interest_rate: number;
  tr_inflation: number;
}

export const predictAPI = {
  async run(): Promise<Prediction> {
    const res = await fetch(`${API_URL}/predict/run`, { method: 'POST' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.detail || 'Tahmin çalıştırılamadı');
    }
    return res.json();
  },

  async updateActuals(): Promise<{ updated: number; message: string }> {
    const res = await fetch(`${API_URL}/predict/update-actuals`, { method: 'POST' });
    if (!res.ok) throw new Error('Gerçek veriler güncellenemedi');
    return res.json();
  },

  async history(limit = 30): Promise<Prediction[]> {
    const res = await fetch(`${API_URL}/predict/history?limit=${limit}`);
    if (!res.ok) throw new Error('Tahmin geçmişi alınamadı');
    return res.json();
  },

  async compare(limit = 30): Promise<ComparisonItem[]> {
    const res = await fetch(`${API_URL}/predict/compare?limit=${limit}`);
    if (!res.ok) throw new Error('Karşılaştırma verisi alınamadı');
    return res.json();
  },

  async stats(): Promise<PredictionStats> {
    const res = await fetch(`${API_URL}/predict/stats`);
    if (!res.ok) throw new Error('İstatistikler alınamadı');
    return res.json();
  },

  async info(): Promise<ModelInfo> {
    const res = await fetch(`${API_URL}/predict/info`);
    if (!res.ok) throw new Error('Model bilgileri alınamadı');
    return res.json();
  },
};