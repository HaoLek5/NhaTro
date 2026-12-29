"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Bike,
  Bookmark,
  Calendar,
  CheckCircle2,
  Edit3,
  FileSignature,
  Globe,
  Loader2,
  LogOut,
  Package,
  Phone,
  Plus,
  Receipt,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { formatPeriodLabel, formatVnd, getCurrentPeriod } from "@/lib/format";
import { ROOM_ASSET_PRESETS } from "@/lib/presets";
import { deleteRoomAction, updateRoomAction } from "@/modules/rooms/actions";
import {
  checkInTenantAction,
  checkOutTenantAction,
  transferRoomAction,
  updateLeaseAction,
} from "@/modules/leases/actions";
import { generateSingleInvoiceAction } from "@/modules/invoices/actions";
import {
  cancelReservationAction,
  createReservationAction,
} from "@/modules/reservations/actions";
import { saveRoomAssetsAction } from "@/modules/assets/actions";

export interface SerializedUnpaidInvoice {
  id: string;
  period: string;
  totalAmount: number;
  paidAmount: number;
  remaining: number;
  status: string;
  dueDate: string;
}

export interface SerializedLease {
  id: string;
  moveInDate: string; // YYYY-MM-DD
  contractEndDate: string | null;
  monthlyRent: number;
  depositAmount: number;
  occupantsCount: number;
  motorbikeCount: number;
  serviceOverrides: Record<string, number> | null;
  tenant: {
    id: string;
    fullName: string;
    phone: string | null;
    cccdNumber: string | null;
    note: string | null;
  };
  unpaidInvoices: SerializedUnpaidInvoice[];
}

export interface SerializedRoomAsset {
  id: string;
  name: string;
  quantity: number;
  condition: string;
}

export interface SerializedReservation {
  id: string;
  bookerName: string;
  phone: string | null;
  depositAmount: number;
  expectedMoveInDate: string;
  note: string | null;
}

export interface SerializedRoom {
  id: string;
  code: string;
  floor: number;
  baseRent: number;
  status: "vacant" | "occupied" | "maintenance";
  note: string | null;
  initialElec: number;
  initialWater: number;
  latestElec: number;
  latestWater: number;
  latestMeterPeriod: string | null;
  assets: SerializedRoomAsset[];
  activeReservation: SerializedReservation | null;
  activeLease: SerializedLease | null;
  currentInvoiceId?: string | null;
  currentInvoiceStatus?: "unpaid" | "partial" | "overdue" | "paid" | null;
}

export interface SerializedPropertyFees {
  elecPrice: number;
  waterMode: "fixed" | "per_person" | "per_m3";
  waterPrice: number;
  internetFee: number;
  trashFee: number;
  serviceFee: number;
  motorbikeFee: number;
}

interface RoomDetailPanelProps {
  room: SerializedRoom;
  propertyName: string;
  propertyFees: SerializedPropertyFees;
  vacantRooms: { id: string; code: string; baseRent: number }[];
  onClose: () => void;
}

function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addMonthsIso(baseIso: string, months: number): string {
  const date = new Date(baseIso);
  date.setMonth(date.getMonth() + months);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function RoomDetailPanel({
  room,
  propertyName,
  propertyFees,
  vacantRooms,
  onClose,
}: RoomDetailPanelProps) {
  const router = useRouter();
  const currentPeriod = getCurrentPeriod();
  const isOccupied = room.status === "occupied" && room.activeLease !== null;
  const [view, setView] = useState<
    | "overview"
    | "checkin"
    | "reserve"
    | "assets"
    | "transfer"
    | "edit_room"
    | "edit_lease"
    | "checkout"
  >(isOccupied ? "overview" : "checkin");
  const [checkInStep, setCheckInStep] = useState<1 | 2>(1);
  const [assetRows, setAssetRows] = useState<
    { name: string; quantity: number; condition: string }[]
  >(
    room.assets.map((a) => ({
      name: a.name,
      quantity: a.quantity,
      condition: a.condition,
    }))
  );

  // Check-in controlled state across 2 steps
  const [ciFullName, setCiFullName] = useState("");
  const [ciPhone, setCiPhone] = useState("");
  const [ciCccd, setCiCccd] = useState("");
  const [ciNote, setCiNote] = useState("");
  const [ciMoveIn, setCiMoveIn] = useState(todayIso());
  const [ciContractEnd, setCiContractEnd] = useState(
    addMonthsIso(todayIso(), 12)
  );
  const [ciMonthlyRent, setCiMonthlyRent] = useState(room.baseRent);
  const [ciDeposit, setCiDeposit] = useState(room.baseRent);
  const [ciOccupants, setCiOccupants] = useState(1);
  const [ciMotorbikes, setCiMotorbikes] = useState(1);
  const [ciInitialElec, setCiInitialElec] = useState(room.latestElec);
  const [ciInitialWater, setCiInitialWater] = useState(room.latestWater);
  const [ciInternetOverride, setCiInternetOverride] = useState("");
  const [ciTrashOverride, setCiTrashOverride] = useState("");
  const [ciServiceOverride, setCiServiceOverride] = useState("");

  // Check-out & unpaid debt popup state
  const [coMoveOutDate, setCoMoveOutDate] = useState(todayIso());
  const [unpaidPopupMode, setUnpaidPopupMode] = useState<
    null | "warning" | "absconded"
  >(null);
  const [abscondedReason, setAbscondedReason] = useState("");
  const [useDepositOnAbsconded, setUseDepositOnAbsconded] = useState(true);

  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  function handleCheckInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData();
    fd.set("roomId", room.id);
    fd.set("fullName", ciFullName);
    fd.set("phone", ciPhone);
    fd.set("cccdNumber", ciCccd);
    fd.set("tenantNote", ciNote);
    fd.set("moveInDate", ciMoveIn);
    fd.set("contractEndDate", ciContractEnd);
    fd.set("monthlyRent", String(ciMonthlyRent));
    fd.set("depositAmount", String(ciDeposit));
    fd.set("occupantsCount", String(ciOccupants));
    fd.set("motorbikeCount", String(ciMotorbikes));
    fd.set("initialElec", String(ciInitialElec));
    fd.set("initialWater", String(ciInitialWater));
    fd.set("internetOverride", ciInternetOverride);
    fd.set("trashOverride", ciTrashOverride);
    fd.set("serviceOverride", ciServiceOverride);

    startTransition(async () => {
      const res = await checkInTenantAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        setView("overview");
      }
    });
  }

  function handleUpdateRoom(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateRoomAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        if (isOccupied) setView("overview");
      }
    });
  }

  function handleDeleteRoom() {
    if (!window.confirm(`Xoá phòng ${room.code}?`)) return;
    setFeedback({});
    startTransition(async () => {
      const res = await deleteRoomAction(room.id);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        onClose();
      }
    });
  }

  function handleUpdateLease(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback({});
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateLeaseAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setFeedback({ success: res.success });
        setView("overview");
      }
    });
  }

  function executeCheckOut(mode: "normal" | "offset_deposit" | "absconded") {
    if (!room.activeLease) return;
    setFeedback({});
    const fd = new FormData();
    fd.set("leaseId", room.activeLease.id);
    fd.set("moveOutDate", coMoveOutDate);
    fd.set("mode", mode);
    if (mode === "absconded") {
      fd.set("reason", abscondedReason);
      if (useDepositOnAbsconded) fd.set("useDepositOnAbsconded", "on");
    }

    startTransition(async () => {
      const res = await checkOutTenantAction(fd);
      if (res.error) {
        setFeedback({ error: res.error });
      } else {
        setUnpaidPopupMode(null);
        onClose();
        router.refresh();
      }
    });
  }

  function handleCheckOutSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const unpaid = room.activeLease?.unpaidInvoices ?? [];
    if (unpaid.length > 0) {
      setUnpaidPopupMode("warning");
      return;
    }
    executeCheckOut("normal");
  }

  const lease = room.activeLease;
  const overrides = lease?.serviceOverrides ?? {};
  const effectiveInternet = overrides.internetFee ?? propertyFees.internetFee;
  const effectiveTrash = overrides.trashFee ?? propertyFees.trashFee;
  const effectiveService = overrides.serviceFee ?? propertyFees.serviceFee;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-black/35" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-gray-900">
                Phòng {room.code}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  room.status === "occupied"
                    ? "bg-emerald-50 text-emerald-700"
                    : room.status === "maintenance"
                      ? "bg-slate-100 text-slate-700"
                      : "bg-gray-100 text-gray-600"
                }`}
              >
                {room.status === "occupied"
                  ? "Đang thuê"
                  : room.status === "maintenance"
                    ? "Bảo trì"
                    : "Trống"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-gray-500">
              {propertyName} · Tầng {room.floor} · Giá gốc{" "}
              {formatVnd(room.baseRent)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation pills inside slide-over */}
        <div className="flex flex-wrap gap-1.5 border-b border-gray-100 bg-gray-50/70 px-6 py-2.5">
          {isOccupied ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setView("overview");
                  setFeedback({});
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "overview"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Tổng quan
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("edit_lease");
                  setFeedback({});
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "edit_lease"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Sửa khách
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("assets");
                  setFeedback({});
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "assets"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Tài sản ({room.assets.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("transfer");
                  setFeedback({});
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "transfer"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Chuyển phòng
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("edit_room");
                  setFeedback({});
                }}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "edit_room"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Sửa phòng
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("checkout");
                  setFeedback({});
                }}
                className={`ml-auto rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "checkout"
                    ? "bg-red-50 text-red-700"
                    : "text-red-600 hover:bg-red-50"
                }`}
              >
                Rời phòng
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setView("checkin");
                  setFeedback({});
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "checkin"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Thêm khách
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("reserve");
                  setFeedback({});
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "reserve"
                    ? "bg-white text-amber-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Giữ chỗ
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("assets");
                  setFeedback({});
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "assets"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                Tài sản ({room.assets.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setView("edit_room");
                  setFeedback({});
                }}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  view === "edit_room"
                    ? "bg-white text-emerald-700 shadow-xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Sửa phòng
              </button>
              <Link
                href={`/app/phong/${room.id}/cho-thue`}
                className="ml-auto inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
              >
                <Globe className="h-3.5 w-3.5" />
                Đăng cho thuê
              </Link>
            </>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {feedback.error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
              {feedback.error}
            </div>
          )}
          {feedback.success && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {feedback.success}
            </div>
          )}

          {/* VIEW 1: OCCUPIED OVERVIEW */}
          {isOccupied && lease && view === "overview" && (
            <div className="space-y-5">
              {/* Hành động hoá đơn nhanh kiểu MONA House */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                <div>
                  <p className="text-xs font-bold text-emerald-900">
                    Hoá đơn kỳ {formatPeriodLabel(currentPeriod)}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    {room.currentInvoiceId
                      ? "Đã lập hoá đơn · Bấm để xem chi tiết & gửi QR"
                      : "Chưa lập hoá đơn kỳ này"}
                  </p>
                </div>
                {room.currentInvoiceId ? (
                  <Link
                    href={`/app/hoa-don/${room.currentInvoiceId}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    Mở hoá đơn
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => {
                      setFeedback({});
                      startTransition(async () => {
                        const res = await generateSingleInvoiceAction({
                          roomId: room.id,
                          period: currentPeriod,
                        });
                        if (res.error && !res.invoiceId) {
                          setFeedback({ error: res.error });
                        } else if (res.invoiceId) {
                          router.push(`/app/hoa-don/${res.invoiceId}`);
                        }
                      });
                    }}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Receipt className="h-3.5 w-3.5" />
                    )}
                    Lập hoá đơn ngay
                  </button>
                )}
              </div>

              {/* Liên kết nhanh Hợp đồng & Đăng cho thuê */}
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/app/hop-dong?lease=${lease.id}`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <FileSignature className="h-3.5 w-3.5 text-emerald-600" />
                  Lập / Xem hợp đồng
                </Link>
                <Link
                  href={`/app/phong/${room.id}/cho-thue`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <Globe className="h-3.5 w-3.5 text-emerald-600" />
                  Trang cho thuê
                </Link>
              </div>

              {/* Thông tin khách */}
              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-medium text-gray-500">
                      Khách đang ở
                    </p>
                    <h3 className="mt-0.5 text-base font-bold text-gray-900">
                      {lease.tenant.fullName}
                    </h3>
                  </div>
                  <span className="text-right text-base font-bold text-emerald-700">
                    {formatVnd(lease.monthlyRent)}
                    <span className="block text-[11px] font-normal text-gray-500">
                      / tháng
                    </span>
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs text-gray-600">
                  <div className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-gray-400" />
                    {lease.tenant.phone || "Chưa có SĐT"}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-gray-400" />
                    {lease.occupantsCount} người ở
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-gray-400" />
                    Vào: {new Date(lease.moveInDate).toLocaleDateString("vi-VN")}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Bike className="h-3.5 w-3.5 text-gray-400" />
                    {lease.motorbikeCount} xe máy
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3 text-xs">
                  <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-gray-700">
                    Cọc: <strong>{formatVnd(lease.depositAmount)}</strong>
                  </span>
                  <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-gray-700">
                    Hạn HĐ:{" "}
                    <strong>
                      {lease.contractEndDate
                        ? new Date(lease.contractEndDate).toLocaleDateString(
                            "vi-VN"
                          )
                        : "Không hạn"}
                    </strong>
                  </span>
                  {lease.tenant.cccdNumber && (
                    <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-gray-700">
                      CCCD: <strong>{lease.tenant.cccdNumber}</strong>
                    </span>
                  )}
                </div>

                {/* Chỉ số điện / nước gần nhất */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
                  <span>
                    Điện gần nhất:{" "}
                    <strong>{room.latestElec} kWh</strong>
                    {propertyFees.waterMode === "per_m3" && (
                      <>
                        {" "}
                        · Nước: <strong>{room.latestWater} m³</strong>
                      </>
                    )}
                  </span>
                  <span className="text-[11px] text-amber-700">
                    {room.latestMeterPeriod
                      ? `Kỳ ${formatPeriodLabel(room.latestMeterPeriod)}`
                      : "Số ban đầu"}
                  </span>
                </div>
              </div>

              {/* Phí cơ bản kèm badge nguồn gốc kiểu MONA House */}
              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-gray-900">
                    Phí dịch vụ áp dụng
                  </h4>
                  <button
                    type="button"
                    onClick={() => setView("edit_lease")}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Sửa
                  </button>
                </div>
                <div className="divide-y divide-gray-100 text-xs">
                  {[
                    {
                      label: "Điện",
                      value: `${formatVnd(propertyFees.elecPrice)} / kWh`,
                      source: "Kế thừa nhà",
                    },
                    {
                      label: "Nước",
                      value:
                        propertyFees.waterMode === "fixed"
                          ? `${formatVnd(propertyFees.waterPrice)} / phòng`
                          : propertyFees.waterMode === "per_person"
                            ? `${formatVnd(propertyFees.waterPrice)} × ${lease.occupantsCount} người`
                            : `${formatVnd(propertyFees.waterPrice)} / m³`,
                      source: "Kế thừa nhà",
                    },
                    {
                      label: "Internet",
                      value: formatVnd(effectiveInternet),
                      source:
                        overrides.internetFee !== undefined
                          ? "Giá riêng"
                          : "Kế thừa nhà",
                    },
                    {
                      label: "Rác",
                      value: formatVnd(effectiveTrash),
                      source:
                        overrides.trashFee !== undefined
                          ? "Giá riêng"
                          : "Kế thừa nhà",
                    },
                    {
                      label: "Phí dịch vụ",
                      value: formatVnd(effectiveService),
                      source:
                        overrides.serviceFee !== undefined
                          ? "Giá riêng"
                          : "Kế thừa nhà",
                    },
                    {
                      label: "Giữ xe máy",
                      value:
                        lease.motorbikeCount > 0
                          ? `${formatVnd(propertyFees.motorbikeFee)} × ${lease.motorbikeCount} xe`
                          : "Chưa gửi xe",
                      source:
                        lease.motorbikeCount > 0 ? "Kế thừa nhà" : "Không thu",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between py-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-700">
                          {item.label}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            item.source === "Giá riêng"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {item.source}
                        </span>
                      </div>
                      <span className="font-semibold text-gray-900">
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: 2-STEP CHECK-IN (PHÒNG TRỐNG) */}
          {!isOccupied && view === "checkin" && (
            <form onSubmit={handleCheckInSubmit} className="space-y-4">
              {/* Stepper */}
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span
                  className={`rounded-full px-2.5 py-1 ${
                    checkInStep === 1
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  Bước 1 · Khách thuê
                </span>
                <span className="text-gray-300">→</span>
                <span
                  className={`rounded-full px-2.5 py-1 ${
                    checkInStep === 2
                      ? "bg-emerald-600 text-white"
                      : "bg-gray-100 text-gray-500"
                  }`}
                >
                  Bước 2 · Hợp đồng & phí
                </span>
              </div>

              {checkInStep === 1 ? (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Tên khách thuê <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={ciFullName}
                      onChange={(e) => setCiFullName(e.target.value)}
                      placeholder="Ví dụ: Lê Hoàng Nam"
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Số điện thoại / Zalo
                    </label>
                    <input
                      type="tel"
                      value={ciPhone}
                      onChange={(e) => setCiPhone(e.target.value)}
                      placeholder="0901234567"
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Số CCCD / CMND
                    </label>
                    <input
                      type="text"
                      value={ciCccd}
                      onChange={(e) => setCiCccd(e.target.value)}
                      placeholder="079200012345"
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Ghi chú riêng
                    </label>
                    <textarea
                      rows={2}
                      value={ciNote}
                      onChange={(e) => setCiNote(e.target.value)}
                      placeholder="Quê quán, nghề nghiệp, lưu ý..."
                      className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (ciFullName.trim().length < 2) {
                        setFeedback({
                          error: "Vui lòng nhập tên khách thuê (ít nhất 2 ký tự).",
                        });
                        return;
                      }
                      setFeedback({});
                      setCheckInStep(2);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    Tiếp tục bước 2
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Ngày vào ở <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        value={ciMoveIn}
                        onChange={(e) => setCiMoveIn(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Hạn hợp đồng
                      </label>
                      <input
                        type="date"
                        value={ciContractEnd}
                        onChange={(e) => setCiContractEnd(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  {/* Preset hạn HĐ kiểu MONA House */}
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "6 tháng", months: 6 },
                      { label: "1 năm", months: 12 },
                      { label: "2 năm", months: 24 },
                      { label: "Không hạn", months: 0 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setCiContractEnd(
                            preset.months === 0
                              ? ""
                              : addMonthsIso(ciMoveIn, preset.months)
                          )
                        }
                        className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Tiền phòng / tháng
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        value={ciMonthlyRent}
                        onChange={(e) =>
                          setCiMonthlyRent(Number(e.target.value) || 0)
                        }
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Tiền cọc đã nhận
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={100000}
                        value={ciDeposit}
                        onChange={(e) =>
                          setCiDeposit(Number(e.target.value) || 0)
                        }
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  {/* Preset cọc kiểu MONA House */}
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { label: "Không cọc", mult: 0 },
                      { label: "1 tháng", mult: 1 },
                      { label: "2 tháng", mult: 2 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setCiDeposit(ciMonthlyRent * preset.mult)}
                        className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Tổng số người ở
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={ciOccupants}
                        onChange={(e) =>
                          setCiOccupants(Number(e.target.value) || 1)
                        }
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Số xe máy gửi
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={ciMotorbikes}
                        onChange={(e) =>
                          setCiMotorbikes(Number(e.target.value) || 0)
                        }
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  {/* Số điện/nước bàn giao lúc nhận phòng */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Số điện bàn giao (kWh)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={ciInitialElec}
                        onChange={(e) =>
                          setCiInitialElec(Number(e.target.value) || 0)
                        }
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Số nước bàn giao (m³)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={ciInitialWater}
                        onChange={(e) =>
                          setCiInitialWater(Number(e.target.value) || 0)
                        }
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>

                  {/* Ghi đè dịch vụ tuỳ chọn */}
                  <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3">
                    <p className="mb-2 text-xs font-semibold text-gray-700">
                      Ghi đè phí riêng (để trống = kế thừa nhà, nhập 0 = miễn phí)
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="mb-1 block text-[11px] text-gray-500">
                          Internet ({formatVnd(propertyFees.internetFee)})
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={ciInternetOverride}
                          onChange={(e) =>
                            setCiInternetOverride(e.target.value)
                          }
                          placeholder="Kế thừa"
                          className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-gray-500">
                          Rác ({formatVnd(propertyFees.trashFee)})
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={ciTrashOverride}
                          onChange={(e) => setCiTrashOverride(e.target.value)}
                          placeholder="Kế thừa"
                          className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-gray-500">
                          Dịch vụ ({formatVnd(propertyFees.serviceFee)})
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={ciServiceOverride}
                          onChange={(e) => setCiServiceOverride(e.target.value)}
                          placeholder="Kế thừa"
                          className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setCheckInStep(1)}
                      className="inline-flex items-center gap-1 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Quay lại
                    </button>
                    <button
                      type="submit"
                      disabled={isPending}
                      className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {isPending && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      Xác nhận nhận phòng
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}

          {/* VIEW 3: EDIT LEASE */}
          {isOccupied && lease && view === "edit_lease" && (
            <form onSubmit={handleUpdateLease} className="space-y-4">
              <input type="hidden" name="leaseId" value={lease.id} />
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Tên khách thuê <span className="text-red-500">*</span>
                </label>
                <input
                  name="fullName"
                  type="text"
                  required
                  defaultValue={lease.tenant.fullName}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số điện thoại / Zalo
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={lease.tenant.phone ?? ""}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số CCCD
                  </label>
                  <input
                    name="cccdNumber"
                    type="text"
                    defaultValue={lease.tenant.cccdNumber ?? ""}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Tiền phòng / tháng
                  </label>
                  <input
                    name="monthlyRent"
                    type="number"
                    min={0}
                    step={100000}
                    defaultValue={lease.monthlyRent}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Tiền cọc
                  </label>
                  <input
                    name="depositAmount"
                    type="number"
                    min={0}
                    step={100000}
                    defaultValue={lease.depositAmount}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Hạn hợp đồng
                  </label>
                  <input
                    name="contractEndDate"
                    type="date"
                    defaultValue={lease.contractEndDate ?? ""}
                    className="w-full rounded-xl border border-gray-300 px-2.5 py-2 text-xs outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số người ở
                  </label>
                  <input
                    name="occupantsCount"
                    type="number"
                    min={1}
                    max={20}
                    defaultValue={lease.occupantsCount}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số xe máy
                  </label>
                  <input
                    name="motorbikeCount"
                    type="number"
                    min={0}
                    max={20}
                    defaultValue={lease.motorbikeCount}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-3">
                <p className="mb-2 text-xs font-semibold text-gray-700">
                  Ghi đè phí riêng (để trống = kế thừa nhà)
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-gray-500">
                      Internet
                    </label>
                    <input
                      name="internetOverride"
                      type="number"
                      min={0}
                      defaultValue={
                        overrides.internetFee !== undefined
                          ? String(overrides.internetFee)
                          : ""
                      }
                      placeholder="Kế thừa"
                      className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-gray-500">
                      Rác
                    </label>
                    <input
                      name="trashOverride"
                      type="number"
                      min={0}
                      defaultValue={
                        overrides.trashFee !== undefined
                          ? String(overrides.trashFee)
                          : ""
                      }
                      placeholder="Kế thừa"
                      className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-gray-500">
                      Dịch vụ
                    </label>
                    <input
                      name="serviceOverride"
                      type="number"
                      min={0}
                      defaultValue={
                        overrides.serviceFee !== undefined
                          ? String(overrides.serviceFee)
                          : ""
                      }
                      placeholder="Kế thừa"
                      className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Ghi chú riêng
                </label>
                <textarea
                  name="tenantNote"
                  rows={2}
                  defaultValue={lease.tenant.note ?? ""}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu thông tin khách & phí
              </button>
            </form>
          )}

          {/* VIEW 4: EDIT ROOM */}
          {view === "edit_room" && (
            <form onSubmit={handleUpdateRoom} className="space-y-4">
              <input type="hidden" name="roomId" value={room.id} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Mã phòng
                  </label>
                  <input
                    name="code"
                    type="text"
                    required
                    defaultValue={room.code}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Tầng
                  </label>
                  <input
                    name="floor"
                    type="number"
                    min={0}
                    defaultValue={room.floor}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Tiền phòng mặc định / tháng
                </label>
                <input
                  name="baseRent"
                  type="number"
                  min={0}
                  step={100000}
                  defaultValue={room.baseRent}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số điện ban đầu (kWh)
                  </label>
                  <input
                    name="initialElec"
                    type="number"
                    min={0}
                    step="any"
                    defaultValue={room.initialElec}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Số nước ban đầu (m³)
                  </label>
                  <input
                    name="initialWater"
                    type="number"
                    min={0}
                    step="any"
                    defaultValue={room.initialWater}
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              {!isOccupied && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Trạng thái phòng
                  </label>
                  <select
                    name="status"
                    defaultValue={room.status}
                    className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  >
                    <option value="vacant">Trống (sẵn sàng cho thuê)</option>
                    <option value="maintenance">Đang sửa chữa / Bảo trì</option>
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Ghi chú phòng
                </label>
                <textarea
                  name="note"
                  rows={2}
                  defaultValue={room.note ?? ""}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                {!isOccupied ? (
                  <button
                    type="button"
                    onClick={handleDeleteRoom}
                    disabled={isPending}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xoá phòng
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Lưu phòng
                </button>
              </div>
            </form>
          )}

          {/* VIEW 6: ĐẶT CỌC GIỮ CHỖ */}
          {!isOccupied && view === "reserve" && (
            <div className="space-y-4">
              {room.activeReservation && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-amber-950">
                        Đang giữ chỗ cho: {room.activeReservation.bookerName}
                      </p>
                      <p className="mt-1 text-amber-800">
                        Tiền cọc:{" "}
                        <strong>
                          {formatVnd(room.activeReservation.depositAmount)}
                        </strong>{" "}
                        · Hẹn vào:{" "}
                        <strong>
                          {new Date(
                            room.activeReservation.expectedMoveInDate
                          ).toLocaleDateString("vi-VN")}
                        </strong>
                      </p>
                      {room.activeReservation.phone && (
                        <p className="mt-0.5 text-amber-800">
                          SĐT: {room.activeReservation.phone}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        setFeedback({});
                        startTransition(async () => {
                          const res = await cancelReservationAction(
                            room.activeReservation!.id
                          );
                          if (res.error) setFeedback({ error: res.error });
                          else {
                            setFeedback({ success: res.success });
                            router.refresh();
                          }
                        });
                      }}
                      className="rounded-lg border border-red-200 bg-white px-2.5 py-1 font-semibold text-red-600 hover:bg-red-50"
                    >
                      Huỷ giữ chỗ
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setFeedback({});
                  const fd = new FormData(e.currentTarget);
                  startTransition(async () => {
                    const res = await createReservationAction(fd);
                    if (res.error) setFeedback({ error: res.error });
                    else {
                      setFeedback({ success: res.success });
                      router.refresh();
                    }
                  });
                }}
                className="space-y-4"
              >
                <input type="hidden" name="roomId" value={room.id} />
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Tên người đặt cọc <span className="text-red-500">*</span>
                  </label>
                  <input
                    name="bookerName"
                    type="text"
                    required
                    placeholder="Nguyễn Minh Tuấn"
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Số điện thoại
                    </label>
                    <input
                      name="phone"
                      type="tel"
                      placeholder="0901234567"
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Tiền cọc giữ chỗ (đ)
                    </label>
                    <input
                      name="depositAmount"
                      type="number"
                      min={0}
                      step={100000}
                      defaultValue={room.baseRent}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Ngày nhận cọc
                    </label>
                    <input
                      name="receivedDate"
                      type="date"
                      required
                      defaultValue={todayIso()}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Hẹn ngày vào ở
                    </label>
                    <input
                      name="expectedMoveInDate"
                      type="date"
                      required
                      defaultValue={addMonthsIso(todayIso(), 0)}
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Ghi chú
                  </label>
                  <input
                    name="note"
                    type="text"
                    placeholder="Cọc giữ phòng 7 ngày..."
                    className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Lưu giữ chỗ phòng {room.code}
                </button>
              </form>
            </div>
          )}

          {/* VIEW 7: TÀI SẢN PHÒNG & BÀN GIAO */}
          {view === "assets" && (
            <div className="space-y-4">
              <p className="text-xs text-gray-500">
                Danh sách tài sản cố định gắn với Phòng {room.code} — sẽ tự động đưa vào Điều 6 Hợp đồng thuê để đối chiếu khi trả phòng.
              </p>

              {/* Gợi ý nhanh 16 món kiểu MONA House */}
              <div className="flex flex-wrap gap-1.5">
                {ROOM_ASSET_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      if (assetRows.some((r) => r.name === preset)) return;
                      setAssetRows((prev) => [
                        ...prev,
                        { name: preset, quantity: 1, condition: "Tốt" },
                      ]);
                    }}
                    className="rounded-lg border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] font-medium text-gray-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    + {preset}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {assetRows.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 items-center gap-2 rounded-xl border border-gray-200 bg-gray-50/70 p-2"
                  >
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) =>
                        setAssetRows((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, name: e.target.value } : r
                          )
                        )
                      }
                      placeholder="Tên đồ dùng"
                      className="col-span-5 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="number"
                      min={1}
                      value={item.quantity}
                      onChange={(e) =>
                        setAssetRows((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, quantity: Number(e.target.value) || 1 }
                              : r
                          )
                        )
                      }
                      className="col-span-2 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <input
                      type="text"
                      value={item.condition}
                      onChange={(e) =>
                        setAssetRows((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, condition: e.target.value } : r
                          )
                        )
                      }
                      placeholder="Tình trạng"
                      className="col-span-4 rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAssetRows((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-1 flex justify-center text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() =>
                  setAssetRows((prev) => [
                    ...prev,
                    { name: "", quantity: 1, condition: "Tốt" },
                  ])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-dashed border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:border-emerald-500 hover:text-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Thêm món tuỳ chọn
              </button>

              <button
                type="button"
                disabled={isPending}
                onClick={() => {
                  setFeedback({});
                  const clean = assetRows.filter((a) => a.name.trim().length > 0);
                  startTransition(async () => {
                    const res = await saveRoomAssetsAction({
                      roomId: room.id,
                      items: clean,
                    });
                    if (res.error) setFeedback({ error: res.error });
                    else {
                      setFeedback({ success: res.success });
                      router.refresh();
                    }
                  });
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu danh mục tài sản ({assetRows.filter((a) => a.name.trim()).length} món)
              </button>
            </div>
          )}

          {/* VIEW 8: CHUYỂN PHÒNG */}
          {isOccupied && lease && view === "transfer" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFeedback({});
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  const res = await transferRoomAction(fd);
                  if (res.error) setFeedback({ error: res.error });
                  else {
                    onClose();
                    router.refresh();
                  }
                });
              }}
              className="space-y-4"
            >
              <input type="hidden" name="leaseId" value={lease.id} />
              <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900">
                Chuyển khách <strong>{lease.tenant.fullName}</strong> từ{" "}
                <strong>P.{room.code}</strong> sang phòng trống khác (giữ nguyên tiền cọc, số người & hạn hợp đồng).
              </div>

              {vacantRooms.length === 0 ? (
                <p className="text-xs text-red-600">
                  Hiện không còn phòng trống nào trong nhà này để chuyển sang.
                </p>
              ) : (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Chuyển sang phòng trống *
                    </label>
                    <select
                      name="targetRoomId"
                      required
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
                    >
                      {vacantRooms.map((vr) => (
                        <option key={vr.id} value={vr.id}>
                          P.{vr.code} (Giá gốc {formatVnd(vr.baseRent)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Ngày chuyển phòng
                      </label>
                      <input
                        name="transferDate"
                        type="date"
                        required
                        defaultValue={todayIso()}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Giá thuê phòng mới (đ)
                      </label>
                      <input
                        name="monthlyRent"
                        type="number"
                        min={0}
                        step={100000}
                        defaultValue={vacantRooms[0]?.baseRent ?? lease.monthlyRent}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <ArrowLeftRight className="h-4 w-4" />
                    )}
                    Xác nhận chuyển phòng
                  </button>
                </>
              )}
            </form>
          )}

          {/* VIEW 5: CHECK-OUT */}
          {isOccupied && lease && view === "checkout" && (
            <form onSubmit={handleCheckOutSubmit} className="space-y-4">
              {(() => {
                const unpaid = lease.unpaidInvoices;
                const totalDebt = unpaid.reduce((s, i) => s + i.remaining, 0);
                const hasDebt = unpaid.length > 0 && totalDebt > 0;
                const depositDiff = lease.depositAmount - totalDebt;

                return (
                  <>
                    {hasDebt ? (
                      <div className="rounded-2xl border border-red-200 bg-red-50/80 p-4 text-xs">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                          <div className="flex-1 space-y-2">
                            <p className="font-bold text-red-900">
                              Chưa thanh toán đủ ({unpaid.length} hoá đơn · còn thiếu{" "}
                              {formatVnd(totalDebt)})
                            </p>
                            <div className="space-y-1">
                              {unpaid.map((inv) => (
                                <div
                                  key={inv.id}
                                  className="flex items-center justify-between rounded-lg bg-white/80 px-2.5 py-1.5"
                                >
                                  <span className="font-medium text-gray-800">
                                    Kỳ {formatPeriodLabel(inv.period)} ·{" "}
                                    <strong className="text-red-600">
                                      {formatVnd(inv.remaining)}
                                    </strong>
                                  </span>
                                  <Link
                                    href={`/app/hoa-don/${inv.id}`}
                                    className="font-semibold text-emerald-700 hover:underline"
                                  >
                                    Thu tiền →
                                  </Link>
                                </div>
                              ))}
                            </div>
                            <p className="text-red-800">
                              Tiền cọc đang giữ:{" "}
                              <strong>{formatVnd(lease.depositAmount)}</strong>{" "}
                              {depositDiff >= 0
                                ? `(Cấn trừ xong dư hoàn khách ${formatVnd(depositDiff)})`
                                : `(Cấn trừ hết cọc vẫn còn thiếu ${formatVnd(Math.abs(depositDiff))})`}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                        <h3 className="text-sm font-bold text-emerald-950">
                          Sẵn sàng trả phòng {room.code}
                        </h3>
                        <p className="mt-1 text-emerald-800">
                          Khách <strong>{lease.tenant.fullName}</strong> không còn hoá đơn nợ. Tiền cọc cần hoàn lại là{" "}
                          <strong>{formatVnd(lease.depositAmount)}</strong>. Phòng sẽ chuyển về trạng thái{" "}
                          <strong>Trống</strong>.
                        </p>
                      </div>
                    )}

                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Ngày rời phòng thực tế
                      </label>
                      <input
                        name="moveOutDate"
                        type="date"
                        required
                        value={coMoveOutDate}
                        onChange={(e) => setCoMoveOutDate(e.target.value)}
                        className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isPending}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <LogOut className="h-4 w-4" />
                      )}
                      Cho rời phòng
                    </button>

                    <div className="border-t border-gray-100 pt-3">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setUnpaidPopupMode("absconded")}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                      >
                        <ShieldAlert className="h-4 w-4 text-amber-700" />
                        Khách bùng / Trốn mất (Quyết toán lượt thuê cũ)
                      </button>
                    </div>
                  </>
                );
              })()}
            </form>
          )}
        </div>
      </div>

      {/* Popup cảnh báo Chưa thanh toán / Quyết toán Khách bùng */}
      {isOccupied && lease && unpaidPopupMode && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setUnpaidPopupMode(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
            {(() => {
              const unpaid = lease.unpaidInvoices;
              const totalDebt = unpaid.reduce((s, i) => s + i.remaining, 0);
              const appliedDeposit = Math.min(lease.depositAmount, totalDebt);
              const leftoverDebt = Math.max(0, totalDebt - appliedDeposit);

              if (unpaidPopupMode === "warning") {
                return (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
                        <AlertTriangle className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-900">
                          Chưa thanh toán đủ hoá đơn!
                        </h3>
                        <p className="mt-1 text-xs text-gray-600">
                          Phòng <strong>{room.code}</strong> ({lease.tenant.fullName}) vẫn còn{" "}
                          <strong>{unpaid.length} hoá đơn</strong> chưa thanh toán hết với tổng nợ{" "}
                          <strong className="text-red-600">
                            {formatVnd(totalDebt)}
                          </strong>
                          .
                        </p>
                      </div>
                    </div>

                    <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-xl bg-gray-50 p-3 text-xs">
                      {unpaid.map((inv) => (
                        <div
                          key={inv.id}
                          className="flex items-center justify-between"
                        >
                          <span>
                            Kỳ <strong>{formatPeriodLabel(inv.period)}</strong>{" "}
                            ({inv.paidAmount > 0 ? "trả 1 phần" : "chưa trả"})
                          </span>
                          <Link
                            href={`/app/hoa-don/${inv.id}`}
                            className="font-bold text-red-600 underline"
                          >
                            {formatVnd(inv.remaining)}
                          </Link>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-1">
                      {unpaid[0] && (
                        <Link
                          href={`/app/hoa-don/${unpaid[0].id}`}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Receipt className="h-4 w-4" />
                          Mở hoá đơn để thu tiền ngay
                        </Link>
                      )}

                      {lease.depositAmount > 0 && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => executeCheckOut("offset_deposit")}
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                        >
                          {isPending && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          Cấn trừ {formatVnd(appliedDeposit)} tiền cọc & Trả phòng
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setUnpaidPopupMode("absconded")}
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                      >
                        <ShieldAlert className="h-4 w-4 text-amber-700" />
                        Khách bùng / Trốn mất (Quyết toán lượt thuê cũ)
                      </button>

                      <button
                        type="button"
                        onClick={() => setUnpaidPopupMode(null)}
                        className="w-full rounded-xl py-2 text-xs font-medium text-gray-500 hover:bg-gray-100"
                      >
                        Đóng lại
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                      <ShieldAlert className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-gray-900">
                        Quyết toán khách bùng / bỏ trốn
                      </h3>
                      <p className="mt-1 text-xs text-gray-600">
                        Đóng cưỡng bức lượt thuê của{" "}
                        <strong>{lease.tenant.fullName}</strong> và mở lại{" "}
                        <strong>Phòng {room.code}</strong> trống để cho thuê tiếp. Lịch sử nợ & ghi chú bỏ trốn vẫn được lưu lại.
                      </p>
                    </div>
                  </div>

                  {totalDebt > 0 && lease.depositAmount > 0 && (
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                      <input
                        type="checkbox"
                        checked={useDepositOnAbsconded}
                        onChange={(e) =>
                          setUseDepositOnAbsconded(e.target.checked)
                        }
                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-emerald-600"
                      />
                      <span>
                        Dùng tiền cọc đang giữ (
                        <strong>{formatVnd(lease.depositAmount)}</strong>) cấn trừ{" "}
                        <strong>{formatVnd(appliedDeposit)}</strong> vào các hoá đơn nợ (nợ còn lại:{" "}
                        <strong className="text-red-700">
                          {formatVnd(leftoverDebt)}
                        </strong>
                        ).
                      </span>
                    </label>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700">
                      Ghi chú tình huống bỏ trốn
                    </label>
                    <textarea
                      rows={2}
                      value={abscondedReason}
                      onChange={(e) => setAbscondedReason(e.target.value)}
                      placeholder="Ví dụ: Khách dọn đồ đi đêm, khoá máy không liên lạc được..."
                      className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setUnpaidPopupMode(null)}
                      className="rounded-xl border border-gray-300 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      Huỷ
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => executeCheckOut("absconded")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      {isPending && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      Xác nhận quyết toán & Mở phòng
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
