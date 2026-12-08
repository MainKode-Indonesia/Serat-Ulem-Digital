import React, { useEffect, useMemo, useState } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import { CheckCircle2, Send, Users } from 'lucide-react';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { GununganDivider, JavaneseCorners } from './JavaneseOrnaments';
import { RoyalReveal } from './RoyalMotion';

interface RsvpRecord {
  id: string;
  guestName: string;
  attendanceStatus: 'hadir' | 'tidak_hadir' | 'ragu';
  guestCount: number;
  session: 'akad' | 'resepsi' | 'keduanya';
  note: string;
  isPublic: boolean;
  createdAt?: Timestamp | null;
}

interface WishRecord {
  id: string;
  guestName: string;
  message: string;
  attendanceBadge: 'hadir' | 'tidak_hadir' | 'doa_terbaik';
  isPublic: boolean;
  createdAt?: Timestamp | null;
}

interface RsvpGuestbookSectionProps {
  personalizedGuestName: string;
  coupleShortName: string;
  showRsvp?: boolean;
  showGuestbook?: boolean;
}

const ATTENDANCE_LABELS: Record<'hadir' | 'tidak_hadir' | 'ragu', string> = {
  hadir: 'Hadir',
  ragu: 'Masih Ragu',
  tidak_hadir: 'Berhalangan',
};

const SESSION_LABELS: Record<'akad' | 'resepsi' | 'keduanya', string> = {
  akad: 'Akad Nikah',
  resepsi: 'Resepsi',
  keduanya: 'Akad & Resepsi',
};

const BADGE_LABELS: Record<'hadir' | 'tidak_hadir' | 'doa_terbaik', string> = {
  hadir: 'Akan Hadir',
  tidak_hadir: 'Berhalangan Hadir',
  doa_terbaik: 'Doa Terbaik',
};

function formatWishDate(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Baru saja';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(ts.toDate());
}

export const RsvpGuestbookSection: React.FC<RsvpGuestbookSectionProps> = ({
  personalizedGuestName,
  coupleShortName,
  showRsvp = true,
  showGuestbook = true,
}) => {
  const [rsvps, setRsvps] = useState<RsvpRecord[]>([]);
  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const defaultName =
    personalizedGuestName !== 'Tamu Undangan' ? personalizedGuestName : '';

  const [rsvpName, setRsvpName] = useState(defaultName);
  const [attendanceStatus, setAttendanceStatus] = useState<
    'hadir' | 'tidak_hadir' | 'ragu'
  >('hadir');
  const [guestCount, setGuestCount] = useState(1);
  const [session, setSession] = useState<'akad' | 'resepsi' | 'keduanya'>('keduanya');
  const [rsvpNote, setRsvpNote] = useState('');
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpFeedback, setRsvpFeedback] = useState<string | null>(null);

  const [wishName, setWishName] = useState(defaultName);
  const [wishBadge, setWishBadge] = useState<'hadir' | 'tidak_hadir' | 'doa_terbaik'>(
    'hadir'
  );
  const [wishMessage, setWishMessage] = useState('');
  const [wishSubmitting, setWishSubmitting] = useState(false);
  const [wishFeedback, setWishFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (personalizedGuestName !== 'Tamu Undangan') {
      setRsvpName((prev) => prev || personalizedGuestName);
      setWishName((prev) => prev || personalizedGuestName);
    }
  }, [personalizedGuestName]);

  useEffect(() => {
    if (!showRsvp && !showGuestbook) return;
    setDataLoading(true);

    const unsubs: (() => void)[] = [];

    if (showRsvp) {
      const rsvpQuery = query(
        collection(db, 'rsvps'),
        where('isPublic', '==', true),
        limit(100)
      );
      unsubs.push(
        onSnapshot(
          rsvpQuery,
          (snap) => {
            const items = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<RsvpRecord, 'id'>),
            }));
            items.sort(
              (a, b) =>
                (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
            );
            setRsvps(items);
            setDataLoading(false);
          },
          (err) => {
            setDataLoading(false);
            handleFirestoreError(err, OperationType.LIST, 'rsvps');
          }
        )
      );
    } else {
      setDataLoading(false);
    }

    if (showGuestbook) {
      const wishQuery = query(
        collection(db, 'guestbook'),
        where('isPublic', '==', true),
        limit(50)
      );
      unsubs.push(
        onSnapshot(
          wishQuery,
          (snap) => {
            const items = snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<WishRecord, 'id'>),
            }));
            items.sort(
              (a, b) =>
                (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
            );
            setWishes(items);
            setDataLoading(false);
          },
          (err) => {
            setDataLoading(false);
            handleFirestoreError(err, OperationType.LIST, 'guestbook');
          }
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [showRsvp, showGuestbook]);

  const stats = useMemo(() => {
    let totalAttendingGuests = 0;
    let tidakHadirResponses = 0;
    let raguResponses = 0;

    for (const r of rsvps) {
      if (r.attendanceStatus === 'hadir') {
        totalAttendingGuests += Math.max(1, r.guestCount);
      } else if (r.attendanceStatus === 'tidak_hadir') {
        tidakHadirResponses += 1;
      } else {
        raguResponses += 1;
      }
    }

    return {
      totalResponses: rsvps.length,
      totalAttendingGuests,
      tidakHadirResponses,
      raguResponses,
    };
  }, [rsvps]);

  if (!showRsvp && !showGuestbook) return null;

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRsvpFeedback(null);

    const cleanName = rsvpName.trim().slice(0, 80);
    if (cleanName.length < 2) {
      setRsvpFeedback('Nama tamu minimal 2 karakter.');
      return;
    }

    const cleanCount =
      attendanceStatus === 'tidak_hadir'
        ? 0
        : Math.max(1, Math.min(5, Math.floor(guestCount)));
    const cleanNote = rsvpNote.trim().slice(0, 240);

    setRsvpSubmitting(true);
    try {
      await addDoc(collection(db, 'rsvps'), {
        guestName: cleanName,
        attendanceStatus,
        guestCount: cleanCount,
        session,
        note: cleanNote,
        isPublic: true,
        createdAt: serverTimestamp(),
      });
      setRsvpNote('');
      setRsvpFeedback('Terima kasih! Konfirmasi kehadiran Anda telah tercatat secara real-time.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'rsvps');
    } finally {
      setRsvpSubmitting(false);
    }
  };

  const handleWishSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWishFeedback(null);

    const cleanName = wishName.trim().slice(0, 80);
    const cleanMessage = wishMessage.trim().slice(0, 500);

    if (cleanName.length < 2) {
      setWishFeedback('Nama pengirim minimal 2 karakter.');
      return;
    }
    if (cleanMessage.length < 2) {
      setWishFeedback('Tuliskan ucapan selamat minimal 2 karakter.');
      return;
    }

    setWishSubmitting(true);
    try {
      await addDoc(collection(db, 'guestbook'), {
        guestName: cleanName,
        message: cleanMessage,
        attendanceBadge: wishBadge,
        isPublic: true,
        createdAt: serverTimestamp(),
      });
      setWishMessage('');
      setWishFeedback('Terima kasih! Ucapan Anda langsung tampil di buku tamu.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'guestbook');
    } finally {
      setWishSubmitting(false);
    }
  };

  const bothVisible = showRsvp && showGuestbook;

  return (
    <section id="rsvp" aria-labelledby="rsvp-heading" className="py-16 sm:py-24 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">
        <RoyalReveal className="mb-10">
          <GununganDivider className="mb-10" />
          <p className="text-xs tracking-[0.14em] text-[#8A6024] mb-2">
            {showRsvp && showGuestbook
              ? 'Konfirmasi Kehadiran & Serat Donga'
              : showRsvp
              ? 'Konfirmasi Kehadiran'
              : 'Buku Tamu Online'}
          </p>
          <h2
            id="rsvp-heading"
            className="font-serif text-3xl sm:text-5xl font-medium text-[#21150E]"
          >
            Kehadiran &amp; Doa Restu
          </h2>
          <p className="text-sm text-[#5A4434] mt-2 max-w-xl">
            Cukup masukkan nama dan pesan Anda tanpa perlu masuk akun apa pun.
          </p>
        </RoyalReveal>

        {showRsvp && (
          <RoyalReveal delay={0.05} className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-10">
            <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
              <p className="text-xs text-[#5A4434]">Total Konfirmasi</p>
              <p className="font-serif text-3xl text-[#21150E] mt-1 tabular-nums">
                {dataLoading ? '—' : stats.totalResponses}
              </p>
            </div>
            <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
              <p className="text-xs text-[#5A4434]">Tamu Akan Hadir</p>
              <p className="font-serif text-3xl text-[#8A6024] mt-1 tabular-nums">
                {dataLoading ? '—' : stats.totalAttendingGuests}
              </p>
            </div>
            <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
              <p className="text-xs text-[#5A4434]">Masih Menimbang</p>
              <p className="font-serif text-3xl text-[#21150E] mt-1 tabular-nums">
                {dataLoading ? '—' : stats.raguResponses}
              </p>
            </div>
            <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
              <p className="text-xs text-[#5A4434]">Berhalangan</p>
              <p className="font-serif text-3xl text-[#5A4434] mt-1 tabular-nums">
                {dataLoading ? '—' : stats.tidakHadirResponses}
              </p>
            </div>
          </RoyalReveal>
        )}

        <div
          className={
            bothVisible
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
              : 'max-w-2xl'
          }
        >
          {showRsvp && (
            <RoyalReveal
              delay={0.08}
              className={`${
                bothVisible ? 'lg:col-span-5' : ''
              } relative bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 shadow-sm`}
            >
              <JavaneseCorners />

              <div className="flex items-center justify-between gap-2 mb-6 pt-2">
                <div>
                  <h3 className="font-serif text-2xl text-[#21150E]">
                    Konfirmasi Kehadiran
                  </h3>
                  <p className="text-xs text-[#5A4434] mt-1">
                    Isi nama dan status kehadiran Anda secara langsung.
                  </p>
                </div>
                <Users className="w-5 h-5 text-[#8A6024] shrink-0" aria-hidden="true" />
              </div>

              <form onSubmit={(e) => void handleRsvpSubmit(e)} className="space-y-4">
                <div>
                  <label
                    htmlFor="rsvp-name"
                    className="block text-xs font-medium text-[#21150E] mb-1.5"
                  >
                    Nama Tamu
                  </label>
                  <input
                    id="rsvp-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={rsvpName}
                    onChange={(e) => setRsvpName(e.target.value)}
                    placeholder="Masukkan nama Anda"
                    className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm text-[#21150E] focus:outline-none focus:border-[#8A6024]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#21150E] mb-2">
                    Status Kehadiran
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#EFE5D3] rounded-lg">
                    {(['hadir', 'ragu', 'tidak_hadir'] as const).map((statusKey) => (
                      <button
                        key={statusKey}
                        type="button"
                        onClick={() => {
                          setAttendanceStatus(statusKey);
                          if (statusKey === 'tidak_hadir') setGuestCount(0);
                          else if (guestCount === 0) setGuestCount(1);
                        }}
                        className={`py-2 px-1.5 min-h-[40px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          attendanceStatus === statusKey
                            ? 'bg-[#21150E] text-[#F7EBD5]'
                            : 'text-[#5A4434] hover:text-[#21150E]'
                        }`}
                      >
                        {ATTENDANCE_LABELS[statusKey]}
                      </button>
                    ))}
                  </div>
                </div>

                {attendanceStatus !== 'tidak_hadir' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="rsvp-count"
                        className="block text-xs font-medium text-[#21150E] mb-1.5"
                      >
                        Jumlah Tamu
                      </label>
                      <select
                        id="rsvp-count"
                        value={guestCount}
                        onChange={(e) => setGuestCount(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm text-[#21150E] focus:outline-none focus:border-[#8A6024]"
                      >
                        {[1, 2, 3, 4, 5].map((num) => (
                          <option key={num} value={num}>
                            {num} Orang
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="rsvp-session"
                        className="block text-xs font-medium text-[#21150E] mb-1.5"
                      >
                        Sesi Acara
                      </label>
                      <select
                        id="rsvp-session"
                        value={session}
                        onChange={(e) =>
                          setSession(e.target.value as 'akad' | 'resepsi' | 'keduanya')
                        }
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm text-[#21150E] focus:outline-none focus:border-[#8A6024]"
                      >
                        <option value="akad">Akad Nikah</option>
                        <option value="resepsi">Resepsi</option>
                        <option value="keduanya">Akad &amp; Resepsi</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="rsvp-note"
                    className="block text-xs font-medium text-[#21150E] mb-1.5"
                  >
                    Pesan Singkat (Opsional)
                  </label>
                  <input
                    id="rsvp-note"
                    type="text"
                    maxLength={240}
                    value={rsvpNote}
                    onChange={(e) => setRsvpNote(e.target.value)}
                    placeholder="Contoh: Hadir bersama keluarga"
                    className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm text-[#21150E] focus:outline-none focus:border-[#8A6024]"
                  />
                </div>

                {rsvpFeedback && (
                  <div className="flex items-start gap-2 text-xs text-[#21150E] bg-[#B8893A]/15 border border-[#B8893A]/35 rounded-lg px-3.5 py-2.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#8A6024]" aria-hidden="true" />
                    <span>{rsvpFeedback}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={rsvpSubmitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <span>
                    {rsvpSubmitting ? 'Menyimpan...' : 'Kirim Konfirmasi Kehadiran'}
                  </span>
                </button>
              </form>

              {rsvps.length > 0 && (
                <div className="mt-7 pt-6 border-t border-[#B8893A]/25">
                  <p className="text-xs font-medium text-[#5A4434] mb-3">
                    Konfirmasi Terbaru
                  </p>
                  <ul className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
                    {rsvps.slice(0, 8).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-[#B8893A]/20 last:border-b-0"
                      >
                        <span className="font-medium text-[#21150E] truncate">
                          {item.guestName}
                        </span>
                        <span className="text-[#5A4434] whitespace-nowrap shrink-0 tabular-nums">
                          {ATTENDANCE_LABELS[item.attendanceStatus]}
                          {item.attendanceStatus !== 'tidak_hadir'
                            ? ` · ${item.guestCount} org · ${SESSION_LABELS[item.session]}`
                            : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </RoyalReveal>
          )}

          {showGuestbook && (
            <RoyalReveal delay={0.12} className={`${bothVisible ? 'lg:col-span-7' : ''} space-y-6`}>
              <div className="relative bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 shadow-sm">
                <JavaneseCorners />

                <h3 className="font-serif text-2xl text-[#21150E] mb-1 pt-2">
                  Buku Tamu &amp; Doa Restu
                </h3>
                <p className="text-xs text-[#5A4434] mb-6">
                  Masukkan nama dan pesan ucapan selamat untuk kedua mempelai.
                </p>

                <form onSubmit={(e) => void handleWishSubmit(e)} className="space-y-4">
                  <div>
                    <label
                      htmlFor="wish-name"
                      className="block text-xs font-medium text-[#21150E] mb-1.5"
                    >
                      Nama Anda
                    </label>
                    <input
                      id="wish-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={wishName}
                      onChange={(e) => setWishName(e.target.value)}
                      placeholder="Nama pengirim ucapan"
                      className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm text-[#21150E] focus:outline-none focus:border-[#8A6024]"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-[#21150E] mb-2">
                      Keterangan
                    </span>
                    <div className="flex flex-wrap gap-1.5 p-1 bg-[#EFE5D3] rounded-lg w-fit">
                      {(['hadir', 'tidak_hadir', 'doa_terbaik'] as const).map((bKey) => (
                        <button
                          key={bKey}
                          type="button"
                          onClick={() => setWishBadge(bKey)}
                          className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                            wishBadge === bKey
                              ? 'bg-[#21150E] text-[#F7EBD5]'
                              : 'text-[#5A4434] hover:text-[#21150E]'
                          }`}
                        >
                          {BADGE_LABELS[bKey]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label
                        htmlFor="wish-message"
                        className="block text-xs font-medium text-[#21150E]"
                      >
                        Pesan &amp; Ucapan Selamat
                      </label>
                      <span className="text-[11px] text-[#5A4434] tabular-nums">
                        {wishMessage.length}/500
                      </span>
                    </div>
                    <textarea
                      id="wish-message"
                      required
                      rows={3}
                      minLength={2}
                      maxLength={500}
                      value={wishMessage}
                      onChange={(e) => setWishMessage(e.target.value)}
                      placeholder={`Sugeng mangayu bagya kagem ${coupleShortName}...`}
                      className="w-full px-4 py-3 bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm text-[#21150E] focus:outline-none focus:border-[#8A6024] resize-y"
                    />
                  </div>

                  {wishFeedback && (
                    <div className="flex items-start gap-2 text-xs text-[#21150E] bg-[#B8893A]/15 border border-[#B8893A]/35 rounded-lg px-3.5 py-2.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#8A6024]" aria-hidden="true" />
                      <span>{wishFeedback}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={wishSubmitting}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-4 h-4 text-[#E2BF78]" aria-hidden="true" />
                    <span>{wishSubmitting ? 'Mengirim...' : 'Kirim Ucapan'}</span>
                  </button>
                </form>
              </div>

              <div className="space-y-3">
                <h4 className="font-serif text-xl text-[#21150E]">
                  Ucapan Tamu ({wishes.length})
                </h4>

                {dataLoading ? (
                  <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-2xl p-6 text-sm text-[#5A4434]">
                    Memuat buku tamu...
                  </div>
                ) : wishes.length === 0 ? (
                  <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-2xl p-8 text-center">
                    <p className="font-serif text-xl text-[#21150E] mb-1">
                      Jadilah yang Pertama Memberi Ucapan
                    </p>
                    <p className="text-xs text-[#5A4434]">
                      Doa dan pesan hangat Anda akan langsung tampil di halaman ini.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                    {wishes.map((wish) => (
                      <article
                        key={wish.id}
                        className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-2xl p-5 sm:p-6"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <h5 className="font-medium text-sm text-[#21150E]">
                            {wish.guestName}
                          </h5>
                          <div className="flex items-center gap-2 text-xs text-[#5A4434] shrink-0">
                            <span>{BADGE_LABELS[wish.attendanceBadge]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatWishDate(wish.createdAt)}</span>
                          </div>
                        </div>

                        <p className="text-sm text-[#21150E]/90 leading-relaxed mt-2.5 whitespace-pre-line">
                          {wish.message}
                        </p>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </RoyalReveal>
          )}
        </div>
      </div>
    </section>
  );
};
