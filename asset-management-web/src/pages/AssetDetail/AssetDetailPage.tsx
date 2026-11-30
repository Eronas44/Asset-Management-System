import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Clock3,
  ExternalLink,
  History,
  Landmark,
  MapPin,
  QrCode,
  ReceiptText,
  Tag,
  Wallet,
  ShieldCheck,
  User,
  Calculator,
  Info
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { assetService } from '../../services/asset.service';
import type { Asset } from '../../types/asset';
import type { ActivityLog } from '../../types/activity-log';
import type { AssetBorrowing } from '../../types/asset-borrowing';
import { LoadingIndicator } from '../../components/Feedback/LoadingIndicator';
import { ErrorMessage } from '../../components/Feedback/ErrorMessage';
import { extractErrorMessage } from '../../utils/error';
import { formatRupiah } from '../../utils/format';

const statusStyles: Record<Asset['status'], { label: string; className: string }> = {
  available: {
    label: 'Tersedia',
    className: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/30'
  },
  borrowed: {
    label: 'Dipinjam',
    className: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-500/30'
  },
  maintenance: {
    label: 'Pemeliharaan',
    className: 'bg-sky-500/10 text-sky-700 border-sky-500/20 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-500/30'
  },
  retired: {
    label: 'Afkir',
    className: 'bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
  },
  tersedia: {
    label: 'Tersedia',
    className: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500/30'
  },
  rusak: {
    label: 'Rusak',
    className: 'bg-rose-500/10 text-rose-700 border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500/30'
  },
  'sedang diperbaiki': {
    label: 'Perbaikan',
    className: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-500/30'
  },
  hilang: {
    label: 'Hilang',
    className: 'bg-rose-500/10 text-rose-700 border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500/30'
  },
  dibuang: {
    label: 'Dibuang',
    className: 'bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
  },
  habis: {
    label: 'Habis',
    className: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-500/30'
  },
  kadaluarsa: {
    label: 'Kedaluwarsa',
    className: 'bg-rose-500/10 text-rose-700 border-rose-500/20 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500/30'
  }
};

const typeLabels: Record<NonNullable<Asset['type']>, string> = {
  single: 'Aset Tunggal',
  bulk: 'Aset Berkelompok'
};

const formatDate = (value?: string | null) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
};

const AssetDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorDetails, setErrorDetails] = useState<{ message: string; traceId?: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'specs' | 'depreciation' | 'circulation' | 'audit'>('specs');

  const statusMeta = useMemo(() => {
    if (!asset) return null;
    return statusStyles[asset.status] ?? {
      label: asset.status,
      className: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
    };
  }, [asset]);

  useEffect(() => {
    if (id) {
      assetService.getById(Number(id))
        .then((response) => {
          setAsset(response.data);
        })
        .catch((err) => {
          const extracted = extractErrorMessage(err);
          setErrorDetails({ message: extracted.message, traceId: extracted.traceId });
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [id]);

  const borrowingHistory = (asset?.borrowing_history ?? []) as AssetBorrowing[];
  const activityLogs = (asset?.activity_logs ?? []) as ActivityLog[];
  const publicAssetPath = asset ? `/public/assets/${asset.uuid}` : '';
  const publicAssetUrl = asset ? `${window.location.origin}${publicAssetPath}` : '';

  // Active Custodian / Borrower
  const activeBorrowing = useMemo(() => {
    return borrowingHistory.find((b) => !b.returned_at);
  }, [borrowingHistory]);

  // Lifecycle calculations
  const lifecycleMeta = useMemo(() => {
    if (!asset || !asset.purchase_date || !asset.useful_life_years) {
      return { percentage: 0, ageYears: 0, totalYears: asset?.useful_life_years || 5 };
    }
    const purchaseDate = new Date(asset.purchase_date);
    const now = new Date();
    const diffTime = Math.max(0, now.getTime() - purchaseDate.getTime());
    const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365.25);
    const totalYears = asset.useful_life_years;
    const percentage = Math.min(100, Math.max(0, Math.round((diffYears / totalYears) * 100)));
    return {
      percentage,
      ageYears: Number(diffYears.toFixed(1)),
      totalYears
    };
  }, [asset]);

  if (loading) return <LoadingIndicator message="Memuat data aset..." />;
  if (errorDetails) return <ErrorMessage message={errorDetails.message} traceId={errorDetails.traceId} />;
  if (!asset) {
    return (
      <div className="rounded-xl border border-dashed border-[#E2E0D8] bg-white p-12 text-center dark:border-white/10 dark:bg-slate-900/70">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">Data aset tidak ditemukan.</p>
        <Link
          to="/assets"
          className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] shadow-sm transition hover:bg-[#162D4A]"
        >
          <ArrowLeft size={15} />
          Kembali ke Inventaris
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans text-slate-800 dark:text-slate-100">
      
      {/* Top Header Card */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E6E1D6] pb-5 dark:border-slate-800">
        <div>
          <Link
            to="/assets"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A5F] dark:text-[#F4B752] hover:underline mb-2 transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Kembali ke Inventaris</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#2B4C6F] dark:text-[#FAF7F2]">
              {asset.name}
            </h1>
            <span className="rounded-sm bg-[#FAF7F2] border border-[#E6E1D6] dark:border-slate-700 dark:bg-[#111822] px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
              {asset.asset_code}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Detail informasi aset, kalkulasi depresiasi, sirkulasi peminjaman, dan riwayat aktivitas.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {statusMeta && (
            <span className={`inline-flex items-center rounded-sm border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide ${statusMeta.className}`}>
              {statusMeta.label}
            </span>
          )}
        </div>
      </div>

      {/* Asset Digital Passport Split-View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Visual Identity Card */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="overflow-hidden rounded border border-[#E6E1D6] bg-white dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
            
            {/* Passport Banner (Solid Estate Navy) */}
            <div className="bg-[#1E3A5F] px-4 py-3 text-[#FAF7F2]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} className="text-[#F4B752]" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]">
                    Kartu Identitas Aset
                  </span>
                </div>
                <span className="rounded-sm bg-[#FAF7F2] border border-white/20 px-2 py-0.5 font-mono text-[10px] font-bold text-[#1E3A5F]">
                  ID: #{asset.id}
                </span>
              </div>
            </div>

            {/* Asset Physical Photo */}
            {asset.image_url && (
              <div className="border-b border-[#E6E1D6] dark:border-slate-800 bg-[#FAF7F2]/40 dark:bg-[#111822]/40 p-4">
                <div className="relative group overflow-hidden rounded-sm border border-[#E6E1D6] dark:border-slate-700 bg-white dark:bg-[#111822] shadow-2xs flex items-center justify-center">
                  <img
                    src={asset.image_url}
                    alt={asset.name}
                    className="w-full h-48 object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
              </div>
            )}

            {/* QR Core */}
            <div className="p-5 flex flex-col items-center text-center">
              <div className="p-3 rounded border border-[#E6E1D6] bg-[#FAF7F2] dark:border-slate-700 dark:bg-[#111822]">
                {publicAssetUrl ? (
                  <QRCodeSVG value={publicAssetUrl} size={140} />
                ) : (
                  <div className="flex h-32 w-32 items-center justify-center text-slate-400">
                    <QrCode size={44} />
                  </div>
                )}
              </div>

              <div className="mt-3.5 space-y-0.5">
                <p className="font-mono text-sm font-bold text-[#2B4C6F] dark:text-[#FAF7F2]">{asset.asset_code}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{asset.name}</p>
              </div>

              {publicAssetPath && (
                <a
                  href={publicAssetPath}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex min-h-[38px] items-center gap-2 rounded-sm border border-[#E6E1D6] bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-[#FAF7F2] dark:border-slate-700 dark:bg-[#111822] dark:text-slate-200"
                >
                  <ExternalLink size={13} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                  <span>Buka Halaman Publik</span>
                </a>
              )}
            </div>

            {/* Lifecycle Progress Bar */}
            <div className="px-5 py-3.5 border-t border-[#E6E1D6] dark:border-slate-800 bg-[#FAF7F2]/50 dark:bg-[#151D2A]/50">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider text-[11px]">
                  Siklus Masa Manfaat
                </span>
                <span className="font-mono font-bold text-[#1E3A5F] dark:text-[#FAF7F2]">
                  {lifecycleMeta.percentage}% ({lifecycleMeta.ageYears} / {lifecycleMeta.totalYears} Thn)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    lifecycleMeta.percentage > 85 
                      ? 'bg-rose-500' 
                      : lifecycleMeta.percentage > 60 
                        ? 'bg-amber-500' 
                        : 'bg-emerald-600'
                  }`}
                  style={{ width: `${lifecycleMeta.percentage}%` }}
                />
              </div>
            </div>

            {/* Custodian & Verification Details */}
            <div className="p-5 border-t border-[#E6E1D6] dark:border-slate-800 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <User size={13} className="text-[#1E3A5F] dark:text-[#F4B752]" /> Penanggung Jawab
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {activeBorrowing ? activeBorrowing.borrower_name : (asset.location?.name ? `Lokasi: ${asset.location.name}` : 'Penyimpanan Master')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Landmark size={13} className="text-slate-400" /> Kategori
                </span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {asset.category?.name || '-'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Clock3 size={13} className="text-slate-400" /> Terakhir Update
                </span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {formatDate(asset.updated_at)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Bento Tabs */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Segmented Tab Controls */}
          <div className="flex flex-wrap items-center gap-1.5 rounded border border-[#E6E1D6] bg-white p-1.5 dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('specs')}
              className={`flex-1 inline-flex min-h-[38px] items-center justify-center gap-2 rounded-sm px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'specs'
                  ? 'bg-[#1E3A5F] text-[#FAF7F2] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-[#FAF7F2] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <Tag size={14} />
              <span>Spesifikasi</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('depreciation')}
              className={`flex-1 inline-flex min-h-[38px] items-center justify-center gap-2 rounded-sm px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'depreciation'
                  ? 'bg-[#1E3A5F] text-[#FAF7F2] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-[#FAF7F2] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <Wallet size={14} />
              <span>Nilai Depresiasi</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('circulation')}
              className={`flex-1 inline-flex min-h-[38px] items-center justify-center gap-2 rounded-sm px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'circulation'
                  ? 'bg-[#1E3A5F] text-[#FAF7F2] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-[#FAF7F2] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <History size={14} />
              <span>Peminjaman ({borrowingHistory.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              className={`flex-1 inline-flex min-h-[38px] items-center justify-center gap-2 rounded-sm px-3 py-1.5 text-xs font-semibold transition-all ${
                activeTab === 'audit'
                  ? 'bg-[#1E3A5F] text-[#FAF7F2] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-[#FAF7F2] dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
              }`}
            >
              <ReceiptText size={14} />
              <span>Riwayat ({activityLogs.length})</span>
            </button>
          </div>

          {/* Tab 1: Spesifikasi & Identitas */}
          {activeTab === 'specs' && (
            <div className="rounded border border-[#E6E1D6] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] space-y-4">
              <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-3 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-sm border border-[#E6E1D6] bg-[#FAF7F2] text-[#1E3A5F] dark:border-slate-700 dark:bg-[#111822] dark:text-[#F4B752]">
                    <Tag size={15} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-[#2B4C6F] dark:text-[#FAF7F2]">Informasi & Lokasi Aset</h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Rincian spesifikasi, lokasi penempatan, dan data perolehan aset</p>
                  </div>
                </div>
              </div>

              <dl className="divide-y divide-[#EFECE6] text-xs dark:divide-slate-800">
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400 font-medium">Kode Aset</dt>
                  <dd className="font-mono font-bold text-slate-900 dark:text-white">{asset.asset_code}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400 font-medium">Nama Aset</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{asset.name}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400 font-medium">Tipe Aset</dt>
                  <dd className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                    <span>{typeLabels[asset.type || 'single']}</span>
                    <span className="rounded-sm bg-[#FAF7F2] border border-[#E6E1D6] px-2 py-0.5 text-[10px] font-mono font-semibold text-[#1E3A5F] dark:bg-[#111822] dark:border-slate-700 dark:text-[#F4B752]">
                      {asset.quantity ?? 1} Unit
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                    <Landmark size={14} className="text-slate-400" /> Kategori
                  </dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{asset.category?.name || '-'}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
                    <MapPin size={14} className="text-slate-400" /> Lokasi
                  </dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{asset.location?.name || '-'}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400 font-medium">Tanggal Perolehan</dt>
                  <dd className="font-mono text-slate-900 dark:text-white">{formatDate(asset.purchase_date)}</dd>
                </div>
                <div className="flex items-start justify-between py-2.5">
                  <dt className="text-slate-500 dark:text-slate-400 font-medium">Catatan / Kondisi</dt>
                  <dd className="max-w-[65%] text-right text-slate-700 dark:text-slate-300 leading-relaxed font-mono">{asset.notes || 'Tidak ada catatan spesifik.'}</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Tab 2: Valuasi Fiskal & Depresiasi */}
          {activeTab === 'depreciation' && (
            <div className="space-y-4">
              {/* Solid Estate Navy Block for Financial Card */}
              <div className="rounded bg-[#1E3A5F] p-5 text-[#FAF7F2] shadow-sm border border-[#1E3A5F]">
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#FAF7F2]/90">
                    <ShieldCheck size={14} className="text-[#F4B752]" /> Metode Garis Lurus (Straight-Line)
                  </span>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-[#FAF7F2]/75 font-semibold">Nilai Buku Saat Ini</p>
                  <p className="mt-1.5 font-mono text-2xl font-bold tracking-tight text-[#FAF7F2]">
                    {formatRupiah(asset.current_book_value)}
                  </p>
                </div>
              </div>

              {/* Sub-grid of Financial Metrics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded border border-[#E6E1D6] bg-white p-3.5 dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Harga Perolehan Awal</p>
                  <p className="mt-1 font-mono text-base font-bold text-[#1E3A5F] dark:text-[#FAF7F2]">{formatRupiah(asset.purchase_price)}</p>
                </div>
                <div className="rounded border border-[#E6E1D6] bg-white p-3.5 dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Estimasi Nilai Residu</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-800 dark:text-slate-200">{formatRupiah(asset.residual_value)}</p>
                </div>
                <div className="rounded border border-[#E6E1D6] bg-white p-3.5 dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Masa Manfaat</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-800 dark:text-slate-200">{asset.useful_life_years} Tahun</p>
                </div>
                <div className="rounded border border-[#E6E1D6] bg-white p-3.5 dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Beban Depresiasi / Tahun</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-800 dark:text-slate-200">{formatRupiah(asset.annual_depreciation)}</p>
                </div>
              </div>

              {/* Formula & Calculation Breakdown Card */}
              <div className="rounded border border-[#E6E1D6] bg-[#FAF7F2]/60 p-4 dark:border-slate-800 dark:bg-[#151D2A] space-y-3.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#1E3A5F] dark:text-[#F4B752]">
                  <Calculator size={15} />
                  <span>Perhitungan Depresiasi (Metode Garis Lurus)</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {/* Rumus Depresiasi Tahunan */}
                  <div className="rounded-sm border border-[#E6E1D6] bg-white p-3.5 dark:border-slate-800 dark:bg-[#1A2433] space-y-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                      1. Beban Depresiasi per Tahun
                    </span>
                    <div className="rounded-sm bg-slate-50 dark:bg-slate-900/80 p-2 font-mono text-[11px] text-[#1E3A5F] dark:text-[#F4B752] border border-slate-200 dark:border-slate-800">
                      Depresiasi/Thn = (Biaya Perolehan - Nilai Residu) ÷ Masa Manfaat
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      = ({formatRupiah(asset.purchase_price)} - {formatRupiah(asset.residual_value)}) ÷ {asset.useful_life_years} Tahun
                      <br />
                      = <strong className="text-slate-800 dark:text-slate-200">{formatRupiah(asset.annual_depreciation)} / tahun</strong> ({formatRupiah(Number(asset.annual_depreciation || 0) / 12)} / bulan).
                    </p>
                  </div>

                  {/* Rumus Nilai Buku Fiskal Saat Ini */}
                  <div className="rounded-sm border border-[#E6E1D6] bg-white p-3.5 dark:border-slate-800 dark:bg-[#1A2433] space-y-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                      2. Nilai Buku Saat Ini
                    </span>
                    <div className="rounded-sm bg-slate-50 dark:bg-slate-900/80 p-2 font-mono text-[11px] text-[#1E3A5F] dark:text-[#F4B752] border border-slate-200 dark:border-slate-800">
                      Nilai Buku = Biaya Perolehan - (Depresiasi/Bulan × Bulan Terpakai)
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Usia aset saat ini: <strong className="text-slate-800 dark:text-slate-200">{lifecycleMeta.ageYears} tahun</strong>. Nilai buku terkunci dan tidak akan menyusut di bawah Nilai Residu ({formatRupiah(asset.residual_value)}).
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  <Info size={14} className="mt-0.5 shrink-0 text-[#1E3A5F] dark:text-[#F4B752]" />
                  <span>
                    <strong>Catatan:</strong> Depresiasi dihitung otomatis per bulan berdasarkan tanggal perolehan ({formatDate(asset.purchase_date)}). Setelah umur manfaat {asset.useful_life_years} tahun tercapai, nilai buku akan setara dengan Nilai Residu.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Sirkulasi Peminjaman */}
          {activeTab === 'circulation' && (
            <div className="rounded border border-[#E6E1D6] bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#1A2433]">
              <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-3 dark:border-slate-800 mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C6F] dark:text-[#FAF7F2]">
                  Riwayat Peminjaman Aset
                </h3>
                <span className="font-mono text-xs text-slate-500">{borrowingHistory.length} Transaksi</span>
              </div>

              {borrowingHistory.length === 0 ? (
                <div className="rounded-sm border border-dashed border-[#E6E1D6] p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Belum ada catatan peminjaman untuk aset ini.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {borrowingHistory.map((item) => {
                    const isReturned = Boolean(item.returned_at);
                    return (
                      <div key={item.id} className="rounded-sm border border-[#E6E1D6] bg-[#FAF7F2]/60 p-3.5 dark:border-slate-800 dark:bg-[#151D2A] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-xs text-slate-900 dark:text-white">{item.borrower_name}</span>
                          <span className={`inline-flex items-center rounded-sm border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            isReturned
                              ? 'border-emerald-500/20 bg-emerald-50/80 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300'
                              : 'border-amber-500/20 bg-amber-50/80 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300'
                          }`}>
                            {isReturned ? 'Dikembalikan' : 'Dipinjam'}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-[#E6E1D6] dark:border-slate-800">
                          <div>
                            <span className="block text-[10px] text-slate-400">Waktu Pinjam:</span>
                            <span>{formatDate(item.borrowed_at)}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-400">Waktu Kembali:</span>
                            <span>{item.returned_at ? formatDate(item.returned_at) : 'Belum Dikembalikan'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Tab 4: Log Riwayat */}
          {activeTab === 'audit' && (
            <div className="rounded border border-[#E6E1D6] bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#1A2433]">
              <div className="flex items-center justify-between border-b border-[#E6E1D6] pb-3 dark:border-slate-800 mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C6F] dark:text-[#FAF7F2]">
                  Riwayat Aktivitas Aset
                </h3>
                <span className="font-mono text-xs text-slate-500">{activityLogs.length} Entri</span>
              </div>

              {activityLogs.length === 0 ? (
                <div className="rounded-sm border border-dashed border-[#E6E1D6] p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Belum ada catatan aktivitas untuk aset ini.
                </div>
              ) : (
                <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E6E1D6] dark:before:bg-slate-800">
                  {activityLogs.map((log) => (
                    <div key={log.id} className="relative space-y-1">
                      <span className="absolute -left-6 top-1.5 h-2 w-2 rounded-full border border-white bg-[#1E3A5F] dark:border-slate-900 dark:bg-[#F4B752]" />
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-white">{log.operator}</span>
                        <span className="font-mono text-[10px] text-slate-400">{formatDate(log.created_at)}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300">{log.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </div>

      </div>

    </div>
  );
};

export default AssetDetailPage;
