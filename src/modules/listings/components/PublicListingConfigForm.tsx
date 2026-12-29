"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
} from "lucide-react";
import { LISTING_AMENITY_PRESETS } from "@/lib/presets";
import { upsertPublicListingAction } from "@/modules/listings/actions";

interface PublicListingConfigFormProps {
  roomId: string;
  roomCode: string;
  propertyId: string;
  propertyName: string;
  appUrl: string;
  initial: {
    slug: string;
    isPublished: boolean;
    areaM2: string;
    maxOccupants: number;
    depositAmount: number;
    availableFrom: string;
    amenities: string[];
    mapsUrl: string;
    contactPhone: string;
    description: string;
  };
}

export function PublicListingConfigForm({
  roomId,
  roomCode,
  propertyId,
  propertyName,
  appUrl,
  initial,
}: PublicListingConfigFormProps) {
  const [slug, setSlug] = useState(initial.slug);
  const [isPublished, setIsPublished] = useState(initial.isPublished);
  const [areaM2, setAreaM2] = useState(initial.areaM2);
  const [maxOccupants, setMaxOccupants] = useState(initial.maxOccupants);
  const [depositAmount, setDepositAmount] = useState(initial.depositAmount);
  const [availableFrom, setAvailableFrom] = useState(initial.availableFrom);
  const [amenities, setAmenities] = useState<string[]>(initial.amenities);
  const [mapsUrl, setMapsUrl] = useState(initial.mapsUrl);
  const [contactPhone, setContactPhone] = useState(initial.contactPhone);
  const [description, setDescription] = useState(initial.description);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  const publicUrl = `${appUrl.replace(/\/$/, "")}/cho-thue/${slug}`;

  function toggleAmenity(item: string) {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    startTransition(async () => {
      const res = await upsertPublicListingAction({
        roomId,
        slug,
        isPublished,
        areaM2: areaM2 ? Number(areaM2) : undefined,
        maxOccupants,
        depositAmount,
        availableFrom,
        amenities,
        mapsUrl,
        contactPhone,
        description,
      });
      if (res.error) setFeedback({ error: res.error });
      else {
        if (res.slug) setSlug(res.slug);
        setFeedback({ success: res.success });
      }
    });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/app/nha?property=${propertyId}&room=${roomId}`}
          className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-emerald-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Quay lại Phòng {roomCode}
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">
          Đăng phòng tìm khách · P.{roomCode}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {propertyName} · Giá phòng & đơn giá điện nước được đồng bộ tự động từ sổ nhà.
        </p>
      </div>

      {feedback.error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {feedback.error}
        </div>
      )}
      {feedback.success && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback.success}
        </div>
      )}

      {/* Thanh link công khai */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900">
            <Globe className="h-4 w-4 text-emerald-600" />
            Link trang cho thuê công khai
          </span>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-emerald-900">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-emerald-600"
            />
            {isPublished ? "Đang bật công khai" : "Trang đang tắt"}
          </label>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <code className="flex-1 truncate rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs text-gray-800">
            {publicUrl}
          </code>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(publicUrl);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            {copied ? "Đã chép" : "Chép link"}
          </button>
          {isPublished && (
            <Link
              href={`/cho-thue/${slug}`}
              target="_blank"
              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Xem trang
            </Link>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Tên trên link (slug) *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) =>
                setSlug(
                  e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, "-")
                )
              }
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 font-mono text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Số điện thoại / Zalo khách liên hệ
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="0901234567"
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Diện tích (m²)
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              value={areaM2}
              onChange={(e) => setAreaM2(e.target.value)}
              placeholder="25"
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Ở tối đa (người)
            </label>
            <input
              type="number"
              min={1}
              max={20}
              value={maxOccupants}
              onChange={(e) => setMaxOccupants(Number(e.target.value) || 2)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Tiền cọc (đ)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={depositAmount}
              onChange={(e) => setDepositAmount(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Trống từ ngày
            </label>
            <input
              type="date"
              value={availableFrom}
              onChange={(e) => setAvailableFrom(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* 13 tiện ích kiểu MONA House */}
        <div>
          <span className="mb-2 block text-xs font-semibold text-gray-700">
            Tiện ích nổi bật
          </span>
          <div className="flex flex-wrap gap-2">
            {LISTING_AMENITY_PRESETS.map((item) => {
              const selected = amenities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {selected ? "✓ " : "+ "}
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Link Google Maps (tuỳ chọn)
          </label>
          <input
            type="url"
            value={mapsUrl}
            onChange={(e) => setMapsUrl(e.target.value)}
            placeholder="https://maps.google.com/..."
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-gray-700">
            Mô tả thêm
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Phòng mới sơn, cửa sổ thoáng mát, gần trường đại học & chợ..."
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Lưu trang cho thuê
          </button>
        </div>
      </form>
    </div>
  );
}
