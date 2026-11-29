"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { blogAPI } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import ProtectedRoute from '@/components/ProtectedRoute';
import EditorLayout from '@/components/EditorLayout';
import toast from 'react-hot-toast';
import { uploadBlogImage } from '@/lib/uploadImage';

interface BlogTag {
  id: number;
  name: string;
  slug: string;
}

export default function NewBlogPage() {
  const router = useRouter();
  const { token } = useAuthStore();
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverImage, setCoverImage] = useState('');
  // const [selectedTags, setSelectedTags] = useState<number[]>([]);
  // const [tags, setTags] = useState<BlogTag[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    // blogAPI.listTags().then(setTags).catch(() => {});
  }, []);

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      setCoverImage(await uploadBlogImage(file, token));
      toast.success('Cover image uploaded!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleEditorImageUpload = async (file: File): Promise<string> => {
    try {
      return await uploadBlogImage(file, token);
    } catch (error) {
      console.error('Editor upload error:', error);
      throw new Error('Upload failed');
    }
  };

  // Extract only the headline text, do not mutate the rest of the content
  const extractTitle = (html: string): string => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Try the first H1 first
    const h1 = doc.querySelector('h1');
    if (h1?.textContent?.trim()) {
      return h1.textContent.trim();
    }

    // Sonra ilk paragraf
    const firstP = doc.querySelector('p');
    if (firstP?.textContent?.trim()) {
      return firstP.textContent.trim();
    }

    // Fall back to the first non-empty line of raw text if needed
    const raw = doc.body.textContent || '';
    const firstLine = raw
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 0);

    return firstLine || '';
  };

  const handleSubmit = async (publish: boolean) => {
    if (!token) return;

    const title = extractTitle(content);
    
    if (!title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!content.trim()) {
      toast.error('Content is required');
      return;
    }

    setLoading(true);

    try {
      await blogAPI.create({
        title,
        content,
        excerpt: excerpt || null,
        cover_image: coverImage || null,
        is_published: publish,
        // tag_ids: selectedTags,
      }, token);
      
      toast.success(publish ? 'Blog published! Waiting for approval.' : 'Draft saved!');
      router.push('/blog');
    } catch (error: unknown) {
      console.error('Failed to create blog:', error);
      const msg = (error as Error)?.message || 'Failed to create blog';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <EditorLayout
        mode="new"
        backHref="/blog"
        content={content}
        onContentChange={setContent}
        onImageUpload={handleEditorImageUpload}
        coverImage={coverImage}
        onCoverRemove={() => setCoverImage('')}
        onCoverUpload={handleCoverImageUpload}
        uploading={uploading}
        excerpt={excerpt}
        onExcerptChange={setExcerpt}
        busy={loading}
        onSaveDraft={() => handleSubmit(false)}
        onPublish={() => handleSubmit(true)}
        publishLabel="publish"
      />
    </ProtectedRoute>
  );
}
