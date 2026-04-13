"use client";

import { useEffect, useRef, useState } from "react";
import { Car } from "lucide-react";
import { apiFetchBlob } from "@/lib/api-client";
import { cn } from "@/lib/cn";

type DriverPhotoAvatarProps = {
  driverId: string;
  hasPhoto: boolean;
  name: string;
  className?: string;
};

export function DriverPhotoAvatar({
  driverId,
  hasPhoto,
  name,
  className,
}: DriverPhotoAvatarProps) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    setPhotoUrl(null);
    if (!hasPhoto) {
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const blob = await apiFetchBlob(`/api/drivers/${driverId}/photo`);
        if (cancelled || !blob || blob.size === 0) {
          return;
        }
        const objectUrl = URL.createObjectURL(blob);
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        blobUrlRef.current = objectUrl;
        setPhotoUrl(objectUrl);
      } catch {
        if (!cancelled) {
          setPhotoUrl(null);
        }
      }
    })();
    return () => {
      cancelled = true;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [driverId, hasPhoto]);

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt=""
        className={cn(
          "shrink-0 rounded-xl object-cover",
          className ?? "h-11 w-11"
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl bg-slate-900 text-xs font-semibold text-white",
        className ?? "h-11 w-11"
      )}
      aria-hidden={!initials}
    >
      {initials ? <span>{initials}</span> : <Car className="h-5 w-5" aria-hidden />}
    </div>
  );
}
