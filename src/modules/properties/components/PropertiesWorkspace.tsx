"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Building2,
  CreditCard,
  Plus,
  Settings2,
  User,
  Wrench,
  Zap,
} from "lucide-react";
import { formatVnd } from "@/lib/format";
import { AddRoomsModal } from "@/modules/rooms/components/AddRoomsModal";
import {
  RoomDetailPanel,
  type SerializedPropertyFees,
  type SerializedRoom,
} from "@/modules/rooms/components/RoomDetailPanel";

export interface SerializedProperty {
  id: string;
  name: string;
  address: string | null;
  dueDay: number;
  isSubleased: boolean;
  masterLandlordRent: number;
  fees: SerializedPropertyFees;
  rooms: SerializedRoom[];
}

interface PropertiesWorkspaceProps {
  greetingName: string;
  periodLabel: string;
  missingBank: boolean;
  properties: SerializedProperty[];
  initialPropertyId?: string;
  initialRoomId?: string;
}

type FilterStatus = "all" | "occupied" | "vacant" | "expiring" | "maintenance";

function isExpiringSoon(contractEndDate: string | null): boolean {
  if (!contractEndDate) return false;
  const end = new Date(contractEndDate).getTime();
  const now = Date.now();
  const thirtyDays = 30 * 24 * 60 * 60 * 1000;
  return end >= now && end - now <= thirtyDays;
}

export function PropertiesWorkspace({
  greetingName,
  periodLabel,
  missingBank,
  properties,
  initialPropertyId,
  initialRoomId,
}: PropertiesWorkspaceProps) {
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(
    initialPropertyId && properties.some((p) => p.id === initialPropertyId)
      ? initialPropertyId
      : (properties[0]?.id ?? "")
  );
  const [filter, setFilter] = useState<FilterStatus>("all");
  const [showAddRooms, setShowAddRooms] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(
    initialRoomId ?? null
  );

  const activeProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) ?? properties[0],
    [properties, selectedPropertyId]
  );

  const stats = useMemo(() => {
    const rooms = activeProperty?.rooms ?? [];
    const total = rooms.length;
    const occupied = rooms.filter((r) => r.status === "occupied").length;
    const vacant = rooms.filter((r) => r.status === "vacant").length;
    const expiring = rooms.filter(
      (r) =>
        r.status === "occupied" &&
        isExpiringSoon(r.activeLease?.contractEndDate ?? null)
    ).length;
    const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;
    return { total, occupied, vacant, expiring, rate };
  }, [activeProperty]);

  const filteredRooms = useMemo(() => {
    const rooms = activeProperty?.rooms ?? [];
    return rooms.filter((room) => {
      if (filter === "occupied") return room.status === "occupied";
      if (filter === "vacant") return room.status === "vacant";
      if (filter === "maintenance") return room.status === "maintenance";
      if (filter === "expiring") {
        return (
          room.status === "occupied" &&
          isExpiringSoon(room.activeLease?.contractEndDate ?? null)
        );
      }
      return true;
    });
  }, [activeProperty, filter]);

  const groupedByFloor = useMemo(() => {
    const map = new Map<number, SerializedRoom[]>();
    for (const room of filteredRooms) {
      const list = map.get(room.floor) ?? [];
      list.push(room);
      map.set(room.floor, list);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a - b);
  }, [filteredRooms]);

  const selectedRoom = useMemo(() => {
    if (!selectedRoomId || !activeProperty) return null;
    return activeProperty.rooms.find((r) => r.id === selectedRoomId) ?? null;
  }, [activeProperty, selectedRoomId]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header kiểu MONA House */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Chào {greetingName}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Quản lý nhà & phòng · Đang xem kỳ{" "}
            <span className="font-semibold text-gray-800">{periodLabel}</span>
          </p>
        </div>

        <Link
          href="/app/nha/them"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Thêm nhà mới
        </Link>
      </div>

      {/* Nhắc cài đặt VietQR */}
      {missingBank && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Chưa cài đặt tài khoản ngân hàng nhận VietQR
              </p>
              <p className="text-xs text-amber-800">
                Thêm STK để mọi hoá đơn gửi khách tự động đính kèm mã QR chuyển khoản.
              </p>
            </div>
          </div>
          <Link
            href="/app/cai-dat"
            className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-700"
          >
            Cài đặt ngay
          </Link>
        </div>
      )}

      {properties.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Building2 className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-gray-900">
            Chưa có nhà trọ nào
          </h2>
          <p className="mt-1 max-w-md text-sm text-gray-500">
            Tạo nhà trọ đầu tiên để thiết lập đơn giá điện nước và khai báo danh sách phòng theo tầng.
          </p>
          <Link
            href="/app/nha/them"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Bắt đầu tạo nhà
          </Link>
        </div>
      ) : (
        <>
          {/* Thanh chọn Nhà + Thao tác cấp nhà */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {properties.map((prop) => {
                const active = prop.id === activeProperty?.id;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => {
                      setSelectedPropertyId(prop.id);
                      setSelectedRoomId(null);
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                      active
                        ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                        : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <Building2 className="h-4 w-4" />
                    {prop.name}
                    {prop.isSubleased && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-amber-400/25 text-amber-100"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        Thuê lại
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        active
                          ? "bg-white/20 text-white"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {prop.rooms.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeProperty && (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/app/nha/${activeProperty.id}/dien-nuoc`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <Zap className="h-3.5 w-3.5" />
                  Ghi điện / nước
                </Link>
                <Link
                  href={`/app/nha/${activeProperty.id}/sua`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <Settings2 className="h-3.5 w-3.5" />
                  Sửa thông tin nhà
                </Link>
                <button
                  type="button"
                  onClick={() => setShowAddRooms(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Thêm phòng
                </button>
              </div>
            )}
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-gray-500">
                Đang thuê / Tổng phòng
              </p>
              <p className="mt-1.5 text-2xl font-bold text-gray-900">
                {stats.occupied} / {stats.total}
              </p>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-gray-500">Tỷ lệ lấp đầy</p>
              <p className="mt-1.5 text-2xl font-bold text-emerald-700">
                {stats.rate}%
              </p>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-gray-500">Phòng trống</p>
              <p className="mt-1.5 text-2xl font-bold text-gray-900">
                {stats.vacant}
              </p>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
              <p className="text-xs font-medium text-gray-500">
                HĐ hết hạn trong 30 ngày
              </p>
              <p className="mt-1.5 text-2xl font-bold text-amber-600">
                {stats.expiring}
              </p>
            </div>
          </div>

          {/* Bộ lọc trạng thái kiểu MONA House */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "all" as const, label: `Tất cả (${stats.total})` },
                {
                  key: "occupied" as const,
                  label: `Đang thuê (${stats.occupied})`,
                },
                { key: "vacant" as const, label: `Trống (${stats.vacant})` },
                {
                  key: "expiring" as const,
                  label: `Gần hết hạn (${stats.expiring})`,
                },
                { key: "maintenance" as const, label: "Bảo trì" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilter(item.key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filter === item.key
                      ? "bg-gray-900 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Đã trả
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Chờ thu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                Quá hạn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
                Chưa lập HĐ
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
                Trống
              </span>
            </div>
          </div>

          {/* Lưới phòng theo tầng */}
          {groupedByFloor.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
              <p className="text-sm font-semibold text-gray-800">
                {activeProperty?.rooms.length === 0
                  ? "Nhà này chưa có phòng nào"
                  : "Không có phòng nào khớp bộ lọc"}
              </p>
              {activeProperty?.rooms.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddRooms(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Tạo nhanh phòng theo tầng
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {groupedByFloor.map(([floor, floorRooms]) => (
                <section key={floor} className="space-y-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Tầng {floor} · {floorRooms.length} phòng
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {floorRooms.map((room) => {
                      const expiring =
                        room.status === "occupied" &&
                        isExpiringSoon(
                          room.activeLease?.contractEndDate ?? null
                        );

                      const invStatus = room.currentInvoiceStatus;
                      const accentBorder =
                        room.status === "occupied"
                          ? invStatus === "paid"
                            ? "border-emerald-300 hover:border-emerald-400"
                            : invStatus === "overdue"
                              ? "border-red-300 hover:border-red-400"
                              : invStatus === "unpaid" || invStatus === "partial"
                                ? "border-amber-300 hover:border-amber-400"
                                : "border-blue-200 hover:border-blue-400"
                          : room.status === "maintenance"
                            ? "border-slate-300 hover:border-slate-400"
                            : "border-gray-200 hover:border-emerald-300";

                      const dotColor =
                        room.status === "occupied"
                          ? invStatus === "paid"
                            ? "bg-emerald-500"
                            : invStatus === "overdue"
                              ? "bg-red-500"
                              : invStatus === "unpaid" || invStatus === "partial"
                                ? "bg-amber-400"
                                : "bg-blue-400"
                          : room.status === "maintenance"
                            ? "bg-slate-500"
                            : "bg-gray-300";

                      return (
                        <button
                          key={room.id}
                          type="button"
                          onClick={() => setSelectedRoomId(room.id)}
                          className={`group flex flex-col justify-between rounded-2xl border bg-white p-4 text-left shadow-xs transition hover:shadow-md ${accentBorder}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2.5 w-2.5 rounded-full ${dotColor}`}
                              />
                              <span className="text-base font-bold text-gray-900">
                                P.{room.code}
                              </span>
                            </div>
                            <span className="text-xs font-semibold text-gray-700">
                              {formatVnd(
                                room.activeLease?.monthlyRent ?? room.baseRent
                              )}
                            </span>
                          </div>

                          <div className="mt-3 min-h-[40px]">
                            {room.status === "occupied" && room.activeLease ? (
                              <>
                                <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-gray-800">
                                  <User className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                  {room.activeLease.tenant.fullName}
                                </p>
                                <p className="mt-0.5 text-xs text-gray-500">
                                  {room.activeLease.occupantsCount} người ·{" "}
                                  {room.activeLease.motorbikeCount} xe
                                  {expiring && (
                                    <span className="ml-1.5 font-semibold text-amber-600">
                                      · Sắp hết hạn
                                    </span>
                                  )}
                                </p>
                              </>
                            ) : room.status === "maintenance" ? (
                              <p className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                                <Wrench className="h-3.5 w-3.5" />
                                Đang sửa chữa / bảo trì
                              </p>
                            ) : room.activeReservation ? (
                              <>
                                <p className="truncate text-xs font-semibold text-amber-700">
                                  Đang giữ chỗ · {room.activeReservation.bookerName}
                                </p>
                                <p className="mt-0.5 text-[11px] text-gray-500">
                                  Hẹn vào:{" "}
                                  {new Date(
                                    room.activeReservation.expectedMoveInDate
                                  ).toLocaleDateString("vi-VN")}
                                </p>
                              </>
                            ) : (
                              <p className="text-xs text-gray-400 group-hover:text-emerald-700">
                                Phòng trống · Bấm để nhận khách
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* Modal thêm phòng */}
      {showAddRooms && activeProperty && (
        <AddRoomsModal
          propertyId={activeProperty.id}
          propertyName={activeProperty.name}
          onClose={() => setShowAddRooms(false)}
        />
      )}

      {/* Slide-over chi tiết phòng kiểu MONA House */}
      {selectedRoom && activeProperty && (
        <RoomDetailPanel
          key={`${selectedRoom.id}-${selectedRoom.status}-${selectedRoom.activeLease?.id ?? "empty"}-${selectedRoom.activeReservation?.id ?? "nores"}`}
          room={selectedRoom}
          propertyName={activeProperty.name}
          propertyFees={activeProperty.fees}
          vacantRooms={activeProperty.rooms
            .filter((r) => r.status === "vacant" && r.id !== selectedRoom.id)
            .map((r) => ({ id: r.id, code: r.code, baseRent: r.baseRent }))}
          onClose={() => setSelectedRoomId(null)}
        />
      )}
    </div>
  );
}
