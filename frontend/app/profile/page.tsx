"use client";
import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import Image from "next/image";
import { useAuthStore } from "@/store/authStore";
import ProtectedRoute from "@/components/ProtectedRoute";
import toast from "react-hot-toast";
import { Camera, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { userAPI } from "@/lib/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function ProfilePage() {
  const { user, token, setUser } = useAuthStore();
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleProfileImageClick = () => {
    fileInputRef.current?.click();
  };

  const handleProfileImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!token) {
      toast.error('Session not found');
      return;
    }
    setUploading(true);
    try {
      const updatedUser = await userAPI.uploadProfileImage(file, token);
      setUser(updatedUser);
      toast.success('Profile image updated');
    } catch (error: unknown) {
      console.error(error);
      toast.error((error as Error)?.message || 'Profile image not uploaded');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const initials = (user?.username || 'User').slice(0,2).toUpperCase();
  const profileImageUrl = useMemo(() => {
    if (!user?.profile_image) return null;
    if (user.profile_image.startsWith('http')) return user.profile_image;
    const normalizedBase = API_URL.endsWith('/') ? API_URL.slice(0, -1) : API_URL;
    return `${normalizedBase}${user.profile_image.startsWith('/') ? '' : '/'}${user.profile_image}`;
  }, [user?.profile_image]);

  const rows = [
    { label: "username", value: user?.username },
    { label: "email", value: user?.email },
    { label: "role", value: user?.role === "admin" ? "admin" : "member" },
    { label: "id", value: user?.id },
    { label: "joined", value: user?.created_at?.slice(0, 10) },
  ];

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-[1440px] px-4 pb-24 pt-16 sm:px-6 lg:px-10 md:pt-18">
        <PageHeader prompt="cat ~/.profile" title="Profile" />

        <div className="flex flex-wrap gap-x-16 gap-y-10">
          <div className="flex flex-col items-start gap-5">
            <div className="relative h-40 w-40 overflow-hidden rounded-[10px] border border-border bg-muted">
              {profileImageUrl ? (
                <Image src={profileImageUrl} alt="Profile photo" fill sizes="160px" className="object-cover" priority unoptimized />
              ) : (
                <div className="grid h-full w-full place-items-center font-mono text-4xl font-extrabold text-primary">
                  {initials}
                </div>
              )}
            </div>
            <button type="button" onClick={handleProfileImageClick} disabled={uploading} className="btn-outline">
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
              {uploading ? "uploading…" : "change photo"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              aria-label="Upload profile photo"
              onChange={handleProfileImageChange}
            />
          </div>

          <dl className="min-w-0 flex-[1_1_420px] border-t border-border">
            {rows.map((row) => (
              <div key={row.label} className="flex flex-wrap gap-x-8 gap-y-1 border-b border-border py-4">
                <dt className="w-28 font-mono text-[13px] text-muted-foreground">{row.label}</dt>
                <dd className="min-w-0 flex-1 break-all text-lg">{row.value ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </ProtectedRoute>
  );
}
