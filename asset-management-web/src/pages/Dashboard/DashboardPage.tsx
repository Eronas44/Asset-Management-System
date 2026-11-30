import React, { useEffect, useState } from 'react';
import { dashboardService } from '../../services/dashboard.service';
import { useAuth } from '../../context/AuthContext';
import type { DashboardStats, DashboardAlerts } from '../../types/dashboard';
import type { AssetBorrowing } from '../../types/asset-borrowing';
import { formatRupiah } from '../../utils/format';
import { LoadingIndicator } from '../../components/Feedback/LoadingIndicator';
import { ErrorMessage } from '../../components/Feedback/ErrorMessage';
import { extractErrorMessage } from '../../utils/error';
import { 
  AlertCircle, CheckCircle2, TrendingUp, Monitor, 
  Briefcase, Wrench, ShieldOff, Clock,
  ChevronDown, ChevronUp, ArrowUpRight, Handshake
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [alerts, setAlerts] = useState<DashboardAlerts | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const [errorDetails, setErrorDetails] = useState<{ message: string; traceId?: string } | null>(null);
  const [isAlertDetailOpen, setIsAlertDetailOpen] = useState(false);

  useEffect(() => {
    Promise.all([
      dashboardService.getStats(),
      dashboardService.getAlerts()
    ])
      .then(([statsData, alertsData]) => {
        setStats(statsData);
        setAlerts(alertsData);
      })
      .catch((err) => {
        const extracted = extractErrorMessage(err);
        setErrorDetails({ message: extracted.message, traceId: extracted.traceId });
      })
      .finally(() => setLoadingStats(false));
  }, []);

  if (loadingStats) return <LoadingIndicator message="Memperbarui matriks statistik & notifikasi sistem..." />;
  if (errorDetails) return <ErrorMessage message={errorDetails.message} traceId={errorDetails.traceId} />;

  const hasOverdue = alerts && alerts.overdue_borrowings > 0;

  return (
    <div className="space-y-5 font-sans text-slate-700 dark:text-[#FAF7F2] overflow-x-hidden">
      
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-[#E6E1D6] pb-4 dark:border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#2B4C6F] dark:text-[#FAF7F2]">
            Dashboard Inventaris
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Selamat datang, {user?.name || 'Pengguna'}. Ringkasan status inventaris dan sirkulasi aset terkini.
          </p>
        </div>
      </div>

      {/* Status Sirkulasi Operasional */}
      {alerts && (
        <section aria-label="Status Sirkulasi Operasional">
          <div 
            className={`rounded border p-4 transition-all shadow-xs ${
              hasOverdue 
                ? 'border-amber-300 bg-amber-50/80 text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/20 dark:text-amber-200' 
                : 'border-[#E6E1D6] bg-white text-slate-700 dark:border-slate-800 dark:bg-[#1A2433] dark:text-slate-200'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-sm ${hasOverdue ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'}`}>
                  {hasOverdue ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#2B4C6F] dark:text-slate-100">
                      {hasOverdue ? 'Unit Melewati Batas Waktu' : 'Status Sirkulasi Aman'}
                    </h2>
                    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-sm font-bold ${
                      hasOverdue 
                        ? 'bg-amber-200 text-amber-900 dark:bg-amber-900/80 dark:text-amber-200' 
                        : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}>
                      {hasOverdue ? `${alerts.overdue_borrowings} Terlambat` : 'Normal'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {hasOverdue 
                      ? `${alerts.overdue_borrowings} unit aset terdata belum dikembalikan sesuai batas waktu.` 
                      : 'Seluruh sirkulasi peminjaman aset berjalan sesuai jadwal.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsAlertDetailOpen(!isAlertDetailOpen)}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold bg-[#FAF7F2] dark:bg-[#111822] border border-[#E6E1D6] dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 shadow-2xs transition-all cursor-pointer self-start sm:self-auto"
                aria-expanded={isAlertDetailOpen}
              >
                <span>{isAlertDetailOpen ? 'Sembunyikan' : 'Lihat Detail'}</span>
                {isAlertDetailOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>

            {/* Collapsible Detail Table */}
            {isAlertDetailOpen && (
              <div className="mt-4 pt-3 border-t border-[#E6E1D6] dark:border-slate-700/60 text-xs animate-in fade-in duration-150">
                {hasOverdue ? (
                  <div className="overflow-hidden rounded border border-[#E6E1D6] bg-white dark:border-slate-700 dark:bg-[#111822]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#E6E1D6] bg-[#F4F0EA] text-[11px] font-semibold uppercase tracking-wider text-[#2B4C6F] dark:border-slate-700 dark:bg-[#151D2A] dark:text-[#E2DCD5]">
                        <tr>
                          <th className="px-4 py-2.5">Aset Inventaris</th>
                          <th className="px-4 py-2.5">Peminjam</th>
                          <th className="px-4 py-2.5">Batas Pengembalian</th>
                          <th className="px-4 py-2.5 text-rose-700 dark:text-rose-400">Keterlambatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE6] dark:divide-slate-800">
                        {alerts.overdue_assets.map((item: AssetBorrowing) => (
                          <tr key={item.id} className="hover:bg-[#FAF7F2]/80 dark:hover:bg-[#1A2433]">
                            <td className="px-4 py-2.5">
                              <div className="font-semibold text-[#1E3A5F] dark:text-slate-100">{item.asset?.name}</div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{item.asset?.asset_code}</div>
                            </td>
                            <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-200">{item.borrower_name}</td>
                            <td className="px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">{item.expected_return_at}</td>
                            <td className="px-4 py-2.5 font-mono font-bold text-rose-700 dark:text-rose-400">
                              <div className="inline-flex items-center gap-1">
                                <Clock size={12} />
                                <span>{item.overdue_days} Hari</span>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                    Seluruh peminjaman aset inventaris berjalan sesuai jadwal operasional. Tidak ada unit yang terlambat.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Metrik Utama & Akses Cepat */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* TOTAL NILAI BUKU FISKAL */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-2 rounded border border-[#1E3A5F] bg-[#1E3A5F] text-[#FAF7F2] p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#FAF7F2]/80">
                  Total Nilai Buku Fiskal
                </span>
              </div>

              <div className="mt-3">
                <div 
                  className="font-mono font-bold tracking-tight text-[#FAF7F2] tabular-nums break-words leading-none"
                  style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.25rem)' }}
                >
                  {formatRupiah(stats.total_book_value)}
                </div>
                <div className="mt-2 flex items-center gap-2 text-xs text-[#FAF7F2]/80 font-mono">
                  <span className="text-[#F4B752] flex items-center gap-1 font-semibold">
                    <TrendingUp size={13} />
                    <span>Fiskal Aktif</span>
                  </span>
                  <span>•</span>
                  <span>Metode Garis Lurus</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-white/15 text-xs text-[#FAF7F2]/75 flex items-center justify-between">
              <p className="line-clamp-2 max-w-sm">
                Akumulasi nilai buku ekonomis dari seluruh unit aktif setelah penyusutan tahun berjalan.
              </p>
              <Link
                to="/assets"
                className="inline-flex items-center gap-1 text-[#F4B752] hover:text-[#f8c97e] font-semibold text-xs shrink-0"
              >
                <span>Lihat Aset</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>

          {/* AKSES CEPAT */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-2 rounded border border-[#E6E1D6] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] flex flex-col justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#2B4C6F] dark:text-[#FAF7F2]">
                Akses Cepat
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-3">
              <Link
                to="/assets"
                className="min-h-[44px] flex items-center gap-2.5 p-3 rounded border border-[#E6E1D6] bg-[#FAF7F2] hover:bg-[#F4F0EA] dark:border-slate-700 dark:bg-[#111822] dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-[#1E3A5F] dark:text-[#FAF7F2]"
              >
                <Monitor size={16} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                <span>Inventaris Aset</span>
              </Link>

              <Link
                to="/borrowings"
                className="min-h-[44px] flex items-center gap-2.5 p-3 rounded border border-[#E6E1D6] bg-[#FAF7F2] hover:bg-[#F4F0EA] dark:border-slate-700 dark:bg-[#111822] dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-[#1E3A5F] dark:text-[#FAF7F2]"
              >
                <Handshake size={16} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                <span>Peminjaman Aset</span>
              </Link>

              <Link
                to="/categories"
                className="min-h-[44px] flex items-center gap-2.5 p-3 rounded border border-[#E6E1D6] bg-[#FAF7F2] hover:bg-[#F4F0EA] dark:border-slate-700 dark:bg-[#111822] dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-[#1E3A5F] dark:text-[#FAF7F2]"
              >
                <Briefcase size={16} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                <span>Kategori Aset</span>
              </Link>

              <Link
                to="/activity-logs"
                className="min-h-[44px] flex items-center gap-2.5 p-3 rounded border border-[#E6E1D6] bg-[#FAF7F2] hover:bg-[#F4F0EA] dark:border-slate-700 dark:bg-[#111822] dark:hover:bg-slate-800 transition-colors text-xs font-semibold text-[#1E3A5F] dark:text-[#FAF7F2]"
              >
                <Clock size={16} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                <span>Log Aktivitas</span>
              </Link>
            </div>
          </div>

          {/* RINGKASAN STATUS ASET (6 METRIK) */}
          <div className="col-span-1 sm:col-span-2 lg:col-span-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2B4C6F] dark:text-slate-300">
                Ringkasan Status Aset
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">

              {/* 1. Total Aset */}
              <div className="rounded border border-[#E6E1D6] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <Monitor size={15} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                  <span>Total Aset</span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#1E3A5F] dark:text-[#FAF7F2] tabular-nums">
                    {stats.total_assets}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 truncate">
                    Seluruh unit
                  </p>
                </div>
              </div>

              {/* 2. Unit Tersedia */}
              <div className="rounded border border-[#E6E1D6] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Unit Tersedia</span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#1E3A5F] dark:text-[#FAF7F2] tabular-nums">
                    {stats.available_assets}
                  </div>
                  <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400 truncate">
                    Siap digunakan
                  </p>
                </div>
              </div>

              {/* 3. Aset Dipinjam */}
              <div className="rounded border border-[#E6E1D6] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <Briefcase size={15} className="text-amber-600 dark:text-amber-400" />
                  <span>Dipinjam</span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#1E3A5F] dark:text-[#FAF7F2] tabular-nums">
                    {stats.borrowed_assets}
                  </div>
                  <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400 truncate">
                    Sedang dipakai
                  </p>
                </div>
              </div>

              {/* 4. Transaksi Aktif */}
              <div className="rounded border border-[#E6E1D6] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <TrendingUp size={15} className="text-blue-600 dark:text-blue-400" />
                  <span>Peminjaman Aktif</span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#1E3A5F] dark:text-[#FAF7F2] tabular-nums">
                    {stats.active_borrowings}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Belum kembali
                  </p>
                </div>
              </div>

              {/* 5. Perawatan */}
              <div className="rounded border border-[#E6E1D6] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <Wrench size={15} className="text-orange-600 dark:text-orange-400" />
                  <span>Perawatan</span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#1E3A5F] dark:text-[#FAF7F2] tabular-nums">
                    {stats.maintenance_assets}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 dark:text-slate-500 truncate">
                    Perbaikan unit
                  </p>
                </div>
              </div>

              {/* 6. Pensiun / Dihapus */}
              <div className="rounded border border-[#E6E1D6] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#1A2433] flex flex-col justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <ShieldOff size={15} className="text-rose-600 dark:text-rose-400" />
                  <span>Afkir / Rusak</span>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#1E3A5F] dark:text-[#FAF7F2] tabular-nums">
                    {stats.retired_assets}
                  </div>
                  <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400 truncate">
                    Tidak aktif
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>
      )}

    </div>
  );
};

export default DashboardPage;
