"use client";
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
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

interface BlogPost {
  id: number;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  cover_image?: string;
  is_published: boolean;
  is_approved: boolean;
  // tags: BlogTag[];
}

export default function EditBlogPage() {
  const router = useRouter();
  const params = useParams();
  const postId = parseInt(params.id as string);
  const { token } = useAuthStore();
  
  const [content, setContent] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [coverImage, setCoverImage] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  // const [selectedTags, setSelectedTags] = useState<number[]>([]);
  // const [tags, setTags] = useState<BlogTag[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    // ProtectedRoute handles signed-out users; wait until the token is available.
    // The API only returns the post to its author or an admin (403 otherwise → back to /blog).
    if (!token) return;

    blogAPI.getById(postId, token)
      .then((post: BlogPost) => {
        setContent(post.content);
        setExcerpt(post.excerpt || '');
        setCoverImage(post.cover_image || '');
        setIsPublished(post.is_published);
        // setSelectedTags(post.tags.map(t => t.id));
      })
      .catch(() => {
        toast.error('Failed to load post');
        router.push('/blog');
      })
      .finally(() => setLoading(false));

    // blogAPI.listTags().then(setTags).catch(() => {});
  }, [router, postId, token]);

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

  const extractTitle = (html: string): string => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const firstP = doc.querySelector('p');
    return firstP?.textContent || '';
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

    setSaving(true);

    try {
      await blogAPI.update(
        postId,
        {
          title,
          content,
          excerpt: excerpt || null,
          cover_image: coverImage || null,
          is_published: publish,
          // tag_ids: selectedTags.length > 0 ? selectedTags : [],
        },
        token
      );
      
      toast.success(publish ? 'Blog updated! Waiting for approval.' : 'Draft saved!');
      router.push('/blog');
    } catch (error: unknown) {
      console.error('Failed to update blog:', error);
      const msg = (error as Error)?.message || 'Failed to update blog';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <div className="flex min-h-[60vh] items-center justify-center">
          <p className="animate-pulse font-mono text-sm text-muted-foreground">loading post…</p>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <EditorLayout
        mode="edit"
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
        busy={saving}
        onSaveDraft={() => handleSubmit(false)}
        onPublish={() => handleSubmit(true)}
        publishLabel={isPublished ? 'update' : 'publish'}
      />
    </ProtectedRoute>
  );
}
