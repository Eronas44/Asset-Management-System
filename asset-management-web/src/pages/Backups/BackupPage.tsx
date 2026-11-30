import React, { useEffect, useState } from 'react';
import { backupService } from '../../services/backup.service';
import type { BackupFile } from '../../types/backup';
import { LoadingIndicator } from '../../components/Feedback/LoadingIndicator';
import { ErrorMessage } from '../../components/Feedback/ErrorMessage';
import { extractErrorMessage } from '../../utils/error';
import { useToast } from '../../components/Feedback/ToastContext';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Database, Download, RotateCcw, FileArchive, Clock3, AlertTriangle, ShieldCheck, HardDrive } from 'lucide-react';

const BackupPage: React.FC = () => {
  const { showToast } = useToast();
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<{ message: string; traceId?: string } | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<string | null>(null);

  const fetchBackups = async () => {
    setLoading(true);
    setErrorDetails(null);
    try {
      const response = await backupService.getAll();
      setBackups(response.data);
    } catch (err) {
      const extracted = extractErrorMessage(err);
      setErrorDetails({ message: extracted.message, traceId: extracted.traceId });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  const handleCreateBackup = async () => {
    setActionLoading('Memproses snapshot database...');
    try {
      await backupService.create();
      showToast('Arsip cadangan database baru berhasil dibuat.', 'success');
      fetchBackups();
    } catch (err) {
      const extracted = extractErrorMessage(err);
      showToast(`Gagal membuat backup: ${extracted.message}`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDownload = async (filename: string) => {
    try {
      const blob = await backupService.download(filename);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      showToast(`Mengunduh berkas ${filename}`, 'info');
    } catch (err) {
      console.error(err);
      showToast('Gagal mengunduh file backup.', 'error');
    }
  };

  const handleConfirmRestore = async () => {
    if (!restoreTarget) return;
    const filename = restoreTarget;
    setRestoreTarget(null);

    setActionLoading('Sedang memulihkan struktur dan data database...');
    try {
      await backupService.restore(filename);
      showToast('Database sistem berhasil dipulihkan dari arsip snapshot.', 'success');
      fetchBackups();
    } catch (err) {
      const extracted = extractErrorMessage(err);
      showToast(`Gagal memulihkan database: ${extracted.message}`, 'error');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading && backups.length === 0) return <LoadingIndicator message="Memuat arsip cadangan sistem..." />;

  return (
    <div className="space-y-6 font-sans text-slate-800 dark:text-slate-100">
      
      {/* Header Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[#E6E1D6] pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#2B4C6F] dark:text-[#FAF7F2]">
            Backup Database
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Kelola pencadangan database sistem, unduh file SQL, atau pulihkan data saat dibutuhkan.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreateBackup}
          disabled={actionLoading !== null}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#FAF7F2] shadow-xs transition-all hover:bg-[#162D4A] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#1E3A5F] dark:hover:bg-[#25456f]"
        >
          <Database size={15} strokeWidth={2.5} />
          <span>Buat Backup Baru</span>
        </button>
      </div>

      {/* Bento Status & Safety Modules */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Module 1: Snapshot Telemetry */}
        <div className="rounded-xl border border-[#E6E1D6] bg-white p-4 dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <HardDrive size={15} className="text-[#1E3A5F] dark:text-[#F4B752]" />
            <span>Total Cadangan</span>
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-[#1E3A5F] dark:text-[#FAF7F2]">{backups.length}</span>
            <span className="text-xs text-slate-500">file backup</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Tersedia untuk pemulihan sistem</p>
        </div>

        {/* Module 2: Security & Integrity State */}
        <div className="rounded-xl border border-[#E6E1D6] bg-white p-4 dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <ShieldCheck size={15} className="text-emerald-600 dark:text-emerald-400" />
            <span>Status Database</span>
          </div>
          <div className="mt-2.5">
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">Normal & Siaga</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">Format snapshot MySQL/InnoDB</p>
        </div>

        {/* Module 3: Protocol Warning */}
        <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-900/40 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <span className="font-semibold">Perhatian Pemulihan:</span> Tindakan restore akan menimpa data yang sedang berjalan. Pastikan unduh backup sebelum melakukan restore.
            </div>
          </div>
        </div>
      </div>

      {actionLoading && <LoadingIndicator message={actionLoading} />}
      {errorDetails && <ErrorMessage message={errorDetails.message} traceId={errorDetails.traceId} />}

      {/* Backups Table / Bento Card Container */}
      <div className="overflow-hidden rounded-xl border border-[#E6E1D6] bg-white dark:border-slate-800 dark:bg-[#1A2433] shadow-xs">
        <div className="flex items-center justify-between border-b border-[#E6E1D6] px-4 py-3 dark:border-slate-800 bg-[#FAF7F2]/40 dark:bg-[#151D2A]/40">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#2B4C6F] dark:text-[#FAF7F2]">
              Daftar File Backup
            </h2>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
            <Clock3 size={13} className="text-[#1E3A5F] dark:text-[#F4B752]" />
            <span>Total: {backups.length} File</span>
          </div>
        </div>

        {backups.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E6E1D6] bg-[#FAF7F2] text-slate-400 dark:border-slate-800 dark:bg-[#111822] dark:text-slate-500">
              <FileArchive size={24} />
            </div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C6F] dark:text-[#FAF7F2]">Belum ada file backup</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Klik tombol buat backup di atas untuk mencadangkan database.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Stacked Bento Cards */}
            <div className="space-y-3 p-4 md:hidden">
              {backups.map((b) => (
                <div key={b.filename} className="rounded-lg border border-[#E6E1D6] bg-white p-3.5 dark:border-slate-800 dark:bg-[#151D2A] shadow-2xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-xs font-bold break-all text-slate-900 dark:text-white">
                      {b.filename}
                    </span>
                    <span className="shrink-0 rounded-md bg-[#FAF7F2] border border-[#E6E1D6] px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-[#111822] dark:border-slate-700 dark:text-slate-300">
                      {b.size_human}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E6E1D6] dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono text-[11px]">
                      {new Date(b.created_at).toLocaleString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownload(b.filename)}
                        disabled={actionLoading !== null}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E6E1D6] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-[#FAF7F2] dark:border-slate-700 dark:bg-[#111822] dark:text-slate-200"
                      >
                        <Download size={13} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                        Unduh
                      </button>
                      <button
                        type="button"
                        onClick={() => setRestoreTarget(b.filename)}
                        disabled={actionLoading !== null}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 shadow-2xs hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                      >
                        <RotateCcw size={13} className="text-rose-600 dark:text-rose-400" />
                        Pulihkan
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-left text-xs">
                <thead className="bg-[#F4F0EA] text-[#2B4C6F] border-b border-[#E6E1D6] text-[11px] font-semibold uppercase tracking-wider dark:bg-[#151D2A] dark:text-[#FAF7F2] dark:border-b dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider text-[11px]">Nama Berkas</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider text-[11px]">Ukuran File</th>
                    <th className="px-4 py-3 font-semibold uppercase tracking-wider text-[11px]">Waktu Pembuatan</th>
                    <th className="px-4 py-3 text-right font-semibold uppercase tracking-wider text-[11px]">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6] dark:divide-slate-800/80">
                  {backups.map((b) => (
                    <tr key={b.filename} className="transition-colors hover:bg-[#FAF7F2]/80 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono font-medium text-slate-900 dark:text-white">
                        {b.filename}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {b.size_human}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">
                        {new Date(b.created_at).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownload(b.filename)}
                            disabled={actionLoading !== null}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E6E1D6] bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-[#FAF7F2] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-[#111822] dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            <Download size={12} className="text-[#1E3A5F] dark:text-[#F4B752]" />
                            Unduh
                          </button>
                          <button
                            type="button"
                            onClick={() => setRestoreTarget(b.filename)}
                            disabled={actionLoading !== null}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800 shadow-2xs transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-900/40"
                          >
                            <RotateCcw size={12} className="text-rose-600 dark:text-rose-400" />
                            Pulihkan
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Confirmation Dialog for Restore */}
      <ConfirmDialog
        isOpen={restoreTarget !== null}
        title="Konfirmasi Pemulihan Database"
        message={`Apakah Anda yakin ingin memulihkan (restore) database menggunakan file "${restoreTarget}"?\n\nPerhatian: Data yang ada saat ini akan digantikan dengan data dari file cadangan ini. Proses ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Pulihkan Sekarang"
        cancelLabel="Batal"
        variant="danger"
        isLoading={actionLoading !== null}
        onConfirm={handleConfirmRestore}
        onCancel={() => setRestoreTarget(null)}
      />
    </div>
  );
};

export default BackupPage;
