import { blogAPI } from '@/lib/api';
import { supabase } from '@/lib/supabase';

const BUCKET = 'blog-images';

const randomFileName = (file: File) => {
  const ext = file.name.split('.').pop();
  return `${Math.random().toString(36).substring(2, 15)}_${Date.now()}.${ext}`;
};

/**
 * Uploads a blog image and returns its public URL.
 * Uses Supabase Storage when it is configured, otherwise the backend's /upload/image endpoint.
 */
export async function uploadBlogImage(file: File, token: string | null): Promise<string> {
  if (supabase) {
    const fileName = randomFileName(file);
    const { error } = await supabase.storage.from(BUCKET).upload(fileName, file);
    if (error) throw error;
    return supabase.storage.from(BUCKET).getPublicUrl(fileName).data.publicUrl;
  }

  if (!token) throw new Error('Not signed in');
  const { url } = (await blogAPI.uploadImage(file, token)) as { url: string };
  if (url.startsWith('http')) return url;
  const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/$/, '');
  return `${base}${url}`;
}
