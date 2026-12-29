export const STATUS_META = {
  belum: { label: 'Belum Mulai', badgeClass: 'badge-todo', color: '#64748B' },
  proses: { label: 'Sedang Proses', badgeClass: 'badge-proses', color: '#246B55' },
  review: { label: 'Review', badgeClass: 'badge-review', color: '#9A6B21' },
  selesai: { label: 'Selesai', badgeClass: 'badge-selesai', color: '#172B27' },
};

export const PRIORITY_META = {
  kritis: { label: 'Kritis', badgeClass: 'badge-kritis' },
  tinggi: { label: 'Tinggi', badgeClass: 'badge-tinggi' },
  sedang: { label: 'Sedang', badgeClass: 'badge-sedang' },
  rendah: { label: 'Rendah', badgeClass: 'badge-rendah' },
};

export const DOC_CATEGORIES = [
  'Proposal',
  'Rundown',
  'RAB & Keuangan',
  'Surat & Perizinan',
  'Desain & Aset',
  'Laporan',
  'Lainnya',
];

export const DIVISION_COLORS = [
  '#172B27',
  '#246B55',
  '#2F5D50',
  '#3A7D65',
  '#4F8A70',
  '#5C8F7B',
  '#6E7F72',
  '#8C6B32',
];

export function formatDateID(dateStr) {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoStr) {
  if (!isoStr) return '';
  const diffMs = Date.now() - new Date(isoStr).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return 'Baru saja';
  if (min < 60) return `${min} mnt lalu`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.floor(hr / 24);
  if (day === 1) return 'Kemarin';
  if (day < 7) return `${day} hari lalu`;
  return new Date(isoStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  return Math.round((target - today) / 86400000);
}
