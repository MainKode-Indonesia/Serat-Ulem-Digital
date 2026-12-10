import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
} from 'firebase/firestore';
import {
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Users,
} from 'lucide-react';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  DEFAULT_INVITATION_CONFIG,
  DEFAULT_WHATSAPP_TEMPLATE,
  InvitationConfig,
  LoveStoryMilestone,
  PRESET_STUDIO_PHOTOS,
  compressImageToDataUrl,
  formatWhatsappInviteMessage,
} from '../types/invitation';

const ADMIN_EMAIL = 'mainkode4@gmail.com';

type AdminTab = 'mempelai' | 'kisah' | 'acara' | 'foto' | 'tautan' | 'tamu';
type LinkMode = 'single' | 'bulk';
type RsvpFilter = 'all' | 'hadir' | 'ragu' | 'tidak_hadir';

interface RsvpAdminItem {
  id: string;
  guestName: string;
  attendanceStatus: 'hadir' | 'tidak_hadir' | 'ragu';
  guestCount: number;
  session: string;
  note: string;
  createdAt?: Timestamp | null;
}

interface WishAdminItem {
  id: string;
  guestName: string;
  message: string;
  attendanceBadge: string;
  createdAt?: Timestamp | null;
}

interface AdminPageProps {
  liveConfig: InvitationConfig;
  configLoadedFromServer: boolean;
  serverUpdatedLabel: string | null;
  onConfigSaved: (saved: InvitationConfig) => void;
}

interface PhotoFieldCardProps {
  title: string;
  description: string;
  value: string;
  objectPositionClass?: string;
  onChange: (nextUrl: string) => void;
  onUploadFile: (file: File | undefined) => void;
}

const PhotoFieldCard: React.FC<PhotoFieldCardProps> = ({
  title,
  description,
  value,
  objectPositionClass = 'object-center',
  onChange,
  onUploadFile,
}) => {
  return (
    <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-5 sm:p-6 space-y-3.5 shadow-xs">
      <div>
        <h3 className="font-serif text-lg sm:text-xl text-[#21150E]">{title}</h3>
        <p className="text-xs text-[#5A4434] mt-0.5">{description}</p>
      </div>

      <div className="h-44 rounded-xl overflow-hidden border border-[#B8893A]/40 bg-[#EFE5D3]">
        <img
          src={value}
          alt={`Pratinjau ${title}`}
          referrerPolicy="no-referrer"
          className={`w-full h-full object-cover ${objectPositionClass}`}
        />
      </div>

      <input
        type="text"
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Tempel URL gambar atau unggah dari perangkat"
        className="w-full px-3.5 py-2.5 min-h-[42px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-xs text-[#21150E]"
      />

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] border border-[#B8893A]/40 bg-[#F7F1E5] hover:bg-[#EFE5D3] rounded-lg text-xs font-medium cursor-pointer text-[#21150E]">
          <ImagePlus className="w-3.5 h-3.5 text-[#8A6024]" />
          <span>Unggah Foto</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              onUploadFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        {PRESET_STUDIO_PHOTOS.map((p) => (
          <button
            key={`${title}-${p.url}`}
            type="button"
            onClick={() => onChange(p.url)}
            className="text-[11px] text-[#8A6024] hover:underline cursor-pointer"
          >
            {p.label.split(' ')[0]}
          </button>
        ))}
      </div>
    </div>
  );
};

export const AdminPage: React.FC<AdminPageProps> = ({
  liveConfig,
  configLoadedFromServer,
  serverUpdatedLabel,
  onConfigSaved,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('mempelai');
  const [form, setForm] = useState<InvitationConfig>(liveConfig);
  const initializedRef = useRef(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // WhatsApp Link Generator state
  const [linkMode, setLinkMode] = useState<LinkMode>('single');
  const [guestLinkInput, setGuestLinkInput] = useState('K.P.H. Hendra Wijaya & Garwa');
  const [bulkGuestsInput, setBulkGuestsInput] = useState(
    'K.P.H. Hendra Wijaya & Garwa\nIbu Siti Rahma & Keluarga\nRizky Ramadhan, S.T.'
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Moderation data
  const [rsvps, setRsvps] = useState<RsvpAdminItem[]>([]);
  const [wishes, setWishes] = useState<WishAdminItem[]>([]);
  const [rsvpFilter, setRsvpFilter] = useState<RsvpFilter>('all');

  // Sync from server only on initial load or when there are no unsaved local edits
  useEffect(() => {
    if (configLoadedFromServer && (!initializedRef.current || !hasUnsavedChanges)) {
      setForm(liveConfig);
      initializedRef.current = true;
    }
  }, [liveConfig, configLoadedFromServer, hasUnsavedChanges]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const isAuthorizedAdmin =
    Boolean(user?.emailVerified) &&
    (user?.email || '').toLowerCase() === ADMIN_EMAIL;

  useEffect(() => {
    if (!authReady || !isAuthorizedAdmin) return;

    const unsubRsvps = onSnapshot(
      query(collection(db, 'rsvps'), where('isPublic', '==', true), limit(100)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<RsvpAdminItem, 'id'>),
        }));
        rows.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
        );
        setRsvps(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'rsvps')
    );

    const unsubWishes = onSnapshot(
      query(collection(db, 'guestbook'), where('isPublic', '==', true), limit(100)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WishAdminItem, 'id'>),
        }));
        rows.sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
        );
        setWishes(rows);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'guestbook')
    );

    return () => {
      unsubRsvps();
      unsubWishes();
    };
  }, [authReady, isAuthorizedAdmin]);

  const handleLogin = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.error(err);
      setAuthError('Gagal masuk dengan Google. Pastikan pop-up diizinkan.');
    } finally {
      setAuthLoading(false);
    }
  };

  const updateField = <K extends keyof InvitationConfig>(
    key: K,
    value: InvitationConfig[K]
  ) => {
    setHasUnsavedChanges(true);
    setSaveMessage(null);
    setSaveError(null);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleUploadImage = async (
    file: File | undefined,
    onSuccess: (url: string) => void
  ) => {
    if (!file) return;
    setSaveError(null);
    try {
      const compressed = await compressImageToDataUrl(file);
      onSuccess(compressed);
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Gagal memproses foto yang diunggah.'
      );
    }
  };

  const estimatedPayloadKb = useMemo(() => {
    try {
      return Math.round(new Blob([JSON.stringify(form)]).size / 1024);
    } catch {
      return 0;
    }
  }, [form]);

  const persistConfig = async () => {
    if (!isAuthorizedAdmin) {
      setSaveError('Akun Anda belum terverifikasi sebagai admin.');
      return;
    }
    setSaving(true);
    setSaveMessage(null);
    setSaveError(null);

    if (estimatedPayloadKb > 920) {
      setSaving(false);
      setSaveError(
        `Total ukuran foto & teks (${estimatedPayloadKb} KB) melebihi batas aman 920 KB. Ganti sebagian foto unggahan dengan URL gambar atau kurangi jumlah foto.`
      );
      return;
    }

    const sanitizedGalleryImages = form.galleryImages
      .map((u) => u.trim().slice(0, 90000))
      .filter(Boolean)
      .slice(0, 6);
    const sanitizedGalleryCaptions = sanitizedGalleryImages.map(
      (_, i) => (form.galleryCaptions[i] || `Momen ${i + 1}`).trim().slice(0, 100)
    );

    const sanitizedLoveStoryItems: LoveStoryMilestone[] = (form.loveStoryItems || [])
      .slice(0, 6)
      .map((item) => ({
        period: (item?.period || '').trim().slice(0, 60),
        title: (item?.title || '').trim().slice(0, 100),
        location: (item?.location || '').trim().slice(0, 100),
        story: (item?.story || '').trim().slice(0, 600),
      }))
      .filter((item) => item.title.length > 0 || item.story.length > 0);

    const clampVol = Math.max(
      0,
      Math.min(100, Math.round(Number(form.defaultVolume) || 0))
    );

    const cleanConfig: InvitationConfig = {
      coupleShortName: form.coupleShortName.trim().slice(0, 60) || 'Alya & Raka',
      brideName:
        form.brideName.trim().slice(0, 100) || DEFAULT_INVITATION_CONFIG.brideName,
      brideParents: form.brideParents.trim().slice(0, 180),
      groomName:
        form.groomName.trim().slice(0, 100) || DEFAULT_INVITATION_CONFIG.groomName,
      groomParents: form.groomParents.trim().slice(0, 180),
      coverEyebrow: form.coverEyebrow.trim().slice(0, 60),
      coverGuestPrefix: form.coverGuestPrefix.trim().slice(0, 80),
      coverButtonText:
        form.coverButtonText.trim().slice(0, 40) ||
        DEFAULT_INVITATION_CONFIG.coverButtonText,
      coupleEyebrow: form.coupleEyebrow.trim().slice(0, 60),
      coupleHeading:
        form.coupleHeading.trim().slice(0, 100) ||
        DEFAULT_INVITATION_CONFIG.coupleHeading,
      greetingText:
        form.greetingText.trim().slice(0, 400) ||
        DEFAULT_INVITATION_CONFIG.greetingText,
      closingText: form.closingText.trim().slice(0, 300),
      eventDateIso:
        form.eventDateIso.trim().slice(0, 40).length >= 8
          ? form.eventDateIso.trim().slice(0, 40)
          : DEFAULT_INVITATION_CONFIG.eventDateIso,
      countdownEyebrow: form.countdownEyebrow.trim().slice(0, 60),
      countdownHeading:
        form.countdownHeading.trim().slice(0, 100) ||
        DEFAULT_INVITATION_CONFIG.countdownHeading,
      eventDateDisplay:
        form.eventDateDisplay.trim().slice(0, 80) ||
        DEFAULT_INVITATION_CONFIG.eventDateDisplay,
      eventTimeDisplay:
        form.eventTimeDisplay.trim().slice(0, 60) ||
        DEFAULT_INVITATION_CONFIG.eventTimeDisplay,
      eventCityDisplay:
        form.eventCityDisplay.trim().slice(0, 80) ||
        DEFAULT_INVITATION_CONFIG.eventCityDisplay,
      akadLabel: form.akadLabel.trim().slice(0, 60),
      akadTitle: form.akadTitle.trim().slice(0, 80) || 'Akad Nikah',
      akadDate:
        form.akadDate.trim().slice(0, 80) || DEFAULT_INVITATION_CONFIG.akadDate,
      akadTime:
        form.akadTime.trim().slice(0, 60) || DEFAULT_INVITATION_CONFIG.akadTime,
      akadLocation:
        form.akadLocation.trim().slice(0, 160) ||
        DEFAULT_INVITATION_CONFIG.akadLocation,
      akadNote: form.akadNote.trim().slice(0, 240),
      resepsiLabel: form.resepsiLabel.trim().slice(0, 60),
      resepsiTitle: form.resepsiTitle.trim().slice(0, 80) || 'Resepsi Adat Jawa',
      resepsiDate:
        form.resepsiDate.trim().slice(0, 80) ||
        DEFAULT_INVITATION_CONFIG.resepsiDate,
      resepsiTime:
        form.resepsiTime.trim().slice(0, 60) ||
        DEFAULT_INVITATION_CONFIG.resepsiTime,
      resepsiLocation:
        form.resepsiLocation.trim().slice(0, 160) ||
        DEFAULT_INVITATION_CONFIG.resepsiLocation,
      resepsiNote: form.resepsiNote.trim().slice(0, 240),
      venueSearchQuery:
        form.venueSearchQuery.trim().slice(0, 160) ||
        DEFAULT_INVITATION_CONFIG.venueSearchQuery,
      venueDisplayName:
        form.venueDisplayName.trim().slice(0, 120) ||
        DEFAULT_INVITATION_CONFIG.venueDisplayName,
      venueDisplayAddress: form.venueDisplayAddress.trim().slice(0, 240),
      coverImageUrl:
        form.coverImageUrl.trim().slice(0, 90000) ||
        DEFAULT_INVITATION_CONFIG.coverImageUrl,
      heroImageUrl:
        form.heroImageUrl.trim().slice(0, 90000) ||
        DEFAULT_INVITATION_CONFIG.heroImageUrl,
      coupleImageUrl:
        form.coupleImageUrl.trim().slice(0, 90000) ||
        DEFAULT_INVITATION_CONFIG.coupleImageUrl,
      akadImageUrl:
        form.akadImageUrl.trim().slice(0, 90000) ||
        DEFAULT_INVITATION_CONFIG.akadImageUrl,
      resepsiImageUrl:
        form.resepsiImageUrl.trim().slice(0, 90000) ||
        DEFAULT_INVITATION_CONFIG.resepsiImageUrl,
      galleryHeading:
        form.galleryHeading.trim().slice(0, 100) ||
        DEFAULT_INVITATION_CONFIG.galleryHeading,
      galleryImages: sanitizedGalleryImages,
      galleryCaptions: sanitizedGalleryCaptions,
      loveStoryEyebrow: (form.loveStoryEyebrow || '').trim().slice(0, 80),
      loveStoryHeading:
        (form.loveStoryHeading || '').trim().slice(0, 100) ||
        DEFAULT_INVITATION_CONFIG.loveStoryHeading,
      loveStoryItems: sanitizedLoveStoryItems,
      whatsappTemplate:
        form.whatsappTemplate.trim().slice(0, 1500) || DEFAULT_WHATSAPP_TEMPLATE,
      musicEnabled: Boolean(form.musicEnabled),
      defaultVolume: clampVol,
      showLoveStory: Boolean(form.showLoveStory),
      showGallery: Boolean(form.showGallery),
      showMap: Boolean(form.showMap),
      showRsvp: Boolean(form.showRsvp),
      showGuestbook: Boolean(form.showGuestbook),
    };

    const payload = {
      ...cleanConfig,
      isPublic: true,
      updatedAt: serverTimestamp(),
    };

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setSaveError('Sesi login admin tidak ditemukan. Silakan masuk ulang.');
        setSaving(false);
        return;
      }
      const tokenResult = await currentUser.getIdTokenResult(true);
      const tokenEmail = String(tokenResult.claims.email || '').toLowerCase();
      const tokenVerified = tokenResult.claims.email_verified === true;
      if (!tokenVerified || tokenEmail !== ADMIN_EMAIL) {
        setSaveError(
          `Sesi akun saat ini (${tokenEmail || 'tanpa email'}, terverifikasi=${String(tokenVerified)}) tidak cocok dengan akun admin (${ADMIN_EMAIL}). Silakan keluar lalu masuk kembali.`
        );
        setSaving(false);
        return;
      }

      const configRef = doc(db, 'invitation_config', 'main');
      await setDoc(configRef, payload);
      await getDocFromServer(configRef);

      setHasUnsavedChanges(false);
      onConfigSaved(cleanConfig);
      setSaveMessage(
        'Berhasil disimpan ke server! Perubahan langsung aktif di halaman undangan tamu.'
      );

      // Notify any other open invitation tabs immediately
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel('undangan_config_sync');
          ch.postMessage({ ts: Date.now() });
          ch.close();
        }
        window.localStorage.setItem('undangan_sync_ping', String(Date.now()));
      } catch {
        // ignore cross-tab ping errors
      }
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : String(err);
      const msg = rawMsg.replace(/\.+$/, '');
      console.error('Gagal menyimpan invitation_config/main:', err);
      setSaveError(
        `Gagal menyimpan perubahan ke server: ${msg}. Pastikan Anda masuk dengan akun admin (${ADMIN_EMAIL}) yang terverifikasi.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    void persistConfig();
  };

  const handleDeleteRsvp = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'rsvps', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `rsvps/${id}`);
    }
  };

  const handleDeleteWish = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'guestbook', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `guestbook/${id}`);
    }
  };

  const buildGuestUrl = (name: string) => {
    const params = new URLSearchParams();
    params.set('to', name.trim() || 'Tamu Undangan');
    return `${window.location.origin}/?${params.toString()}`;
  };

  const trimmedGuest = guestLinkInput.trim() || 'Tamu Undangan';
  const generatedLink = useMemo(() => buildGuestUrl(trimmedGuest), [trimmedGuest]);

  const whatsappMessage = useMemo(
    () =>
      formatWhatsappInviteMessage(
        form.whatsappTemplate,
        trimmedGuest,
        form,
        generatedLink
      ),
    [form, trimmedGuest, generatedLink]
  );

  const bulkGuestEntries = useMemo(() => {
    return bulkGuestsInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 100)
      .map((name, idx) => {
        const url = buildGuestUrl(name);
        const msg = formatWhatsappInviteMessage(form.whatsappTemplate, name, form, url);
        return { id: `${idx}-${name}`, name, url, msg };
      });
  }, [bulkGuestsInput, form]);

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const rsvpStats = useMemo(() => {
    let attendingGuests = 0;
    let ragu = 0;
    let tidakHadir = 0;
    for (const r of rsvps) {
      if (r.attendanceStatus === 'hadir') {
        attendingGuests += Math.max(1, r.guestCount);
      } else if (r.attendanceStatus === 'ragu') {
        ragu += 1;
      } else {
        tidakHadir += 1;
      }
    }
    return { total: rsvps.length, attendingGuests, ragu, tidakHadir };
  }, [rsvps]);

  const filteredRsvps = useMemo(() => {
    if (rsvpFilter === 'all') return rsvps;
    return rsvps.filter((r) => r.attendanceStatus === rsvpFilter);
  }, [rsvps, rsvpFilter]);

  const handleExportCsv = () => {
    const header = ['Nama Tamu', 'Status', 'Jumlah Orang', 'Sesi', 'Catatan'];
    const escapeCell = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;
    const rows = rsvps.map((r) =>
      [
        escapeCell(r.guestName),
        escapeCell(r.attendanceStatus),
        escapeCell(r.guestCount),
        escapeCell(r.session),
        escapeCell(r.note || ''),
      ].join(',')
    );
    const csv = [header.map(escapeCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'daftar-rsvp-undangan.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen keraton-batik-bg flex items-center justify-center p-6 text-sm text-[#5A4434]">
        Memuat panel admin...
      </div>
    );
  }

  if (!user || !isAuthorizedAdmin) {
    return (
      <div className="min-h-screen keraton-batik-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-8 shadow-sm">
          <p className="text-xs tracking-[0.14em] text-[#8A6024] mb-2">
            Panel Pengelola Undangan
          </p>
          <h1 className="font-serif text-3xl text-[#21150E] mb-3">
            Masuk ke Admin
          </h1>
          <p className="text-sm text-[#5A4434] leading-relaxed mb-6">
            Masuk dengan akun Google admin untuk mengatur semua konten undangan secara detail: nama mempelai, sampul, jadwal akad &amp; resepsi, foto acara &amp; galeri, peta lokasi, tautan tamu WhatsApp, musik, dan moderasi tamu.
          </p>

          {user && !isAuthorizedAdmin && (
            <div className="mb-5 border border-amber-300 bg-amber-50 text-amber-900 rounded-xl p-4 text-xs leading-relaxed">
              Akun <strong>{user.email}</strong> tidak terdaftar sebagai admin. Silakan keluar dan masuk menggunakan akun admin (<strong>{ADMIN_EMAIL}</strong>).
            </div>
          )}

          {authError && (
            <div className="mb-5 border border-amber-300 bg-amber-50 text-amber-900 rounded-xl p-3 text-xs">
              {authError}
            </div>
          )}

          <div className="flex flex-col gap-3">
            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] bg-[#21150E] text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-[#E2BF78]" />
                <span>Keluar &amp; Ganti Akun</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleLogin()}
                disabled={authLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] bg-[#21150E] text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 text-[#E2BF78]" />
                <span>{authLoading ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
              </button>
            )}

            <a
              href="/"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] border border-[#B8893A]/45 bg-[#F7F1E5] text-xs font-medium text-[#21150E] rounded-lg hover:bg-[#EFE5D3] transition-colors"
            >
              <span>Kembali ke Halaman Undangan</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen keraton-batik-bg text-[#21150E] py-8 sm:py-12 px-4 sm:px-6 pb-28">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Top Admin Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#B8893A]/35 pb-6">
          <div>
            <p className="text-xs tracking-[0.14em] text-[#8A6024] mb-1">
              Pusat Kontrol Undangan Adat Jawa (/admin)
            </p>
            <h1 className="font-serif text-2xl sm:text-4xl text-[#21150E]">
              Pengaturan {form.coupleShortName}
            </h1>
            <p className="text-xs text-[#5A4434] mt-1">
              Masuk sebagai: <strong>{user.email}</strong>
              {' · '}
              {serverUpdatedLabel
                ? `Sinkron server terakhir: ${serverUpdatedLabel}`
                : 'Belum ada perubahan tersimpan di server (menggunakan bawaan keraton)'}
              {hasUnsavedChanges ? ' · Ada perubahan belum disimpan' : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] border border-[#B8893A]/45 bg-[#FFFBF4] text-xs font-medium text-[#21150E] rounded-lg hover:bg-[#EFE5D3] transition-colors whitespace-nowrap"
            >
              <span>Lihat Undangan</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#8A6024]" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] border border-[#B8893A]/45 bg-[#FFFBF4] text-xs font-medium text-[#5A4434] rounded-lg hover:text-[#21150E] hover:bg-[#EFE5D3] transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 bg-[#EFE5D3] rounded-xl w-full sm:w-fit border border-[#B8893A]/30">
          {(
            [
              { id: 'mempelai', label: 'Mempelai & Teks' },
              { id: 'kisah', label: 'Kisah Cinta' },
              { id: 'acara', label: 'Akad, Resepsi & Peta' },
              { id: 'foto', label: 'Semua Foto & Galeri' },
              { id: 'tautan', label: 'Pembuatan Link WA' },
              { id: 'tamu', label: `Tamu (${rsvps.length}) & Fitur` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSaveMessage(null);
                setSaveError(null);
              }}
              className={`px-3.5 sm:px-4 py-2 min-h-[40px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#21150E] text-[#F7EBD5]'
                  : 'text-[#5A4434] hover:text-[#21150E]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tabs with Configuration Form */}
        {(activeTab === 'mempelai' ||
          activeTab === 'kisah' ||
          activeTab === 'acara' ||
          activeTab === 'foto') && (
          <form onSubmit={handleSaveForm} className="space-y-6">
            {activeTab === 'mempelai' && (
              <>
                <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 space-y-5">
                  <h2 className="font-serif text-2xl text-[#21150E]">
                    Identitas Kedua Mempelai
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium mb-1.5">
                        Nama Panggilan Pasangan (Judul Undangan &amp; Sampul)
                      </label>
                      <input
                        type="text"
                        required
                        minLength={1}
                        maxLength={60}
                        value={form.coupleShortName}
                        onChange={(e) => updateField('coupleShortName', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Nama Lengkap Mempelai Wanita
                      </label>
                      <input
                        type="text"
                        required
                        minLength={1}
                        maxLength={100}
                        value={form.brideName}
                        onChange={(e) => updateField('brideName', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Keterangan Orang Tua Mempelai Wanita
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={form.brideParents}
                        onChange={(e) => updateField('brideParents', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Nama Lengkap Mempelai Pria
                      </label>
                      <input
                        type="text"
                        required
                        minLength={1}
                        maxLength={100}
                        value={form.groomName}
                        onChange={(e) => updateField('groomName', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Keterangan Orang Tua Mempelai Pria
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={form.groomParents}
                        onChange={(e) => updateField('groomParents', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 space-y-5">
                  <h2 className="font-serif text-2xl text-[#21150E]">
                    Teks Sampul, Pembuka &amp; Penutup
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Label Atas Sampul
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={form.coverEyebrow}
                        onChange={(e) => updateField('coverEyebrow', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Sapaan di Atas Nama Tamu
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={form.coverGuestPrefix}
                        onChange={(e) => updateField('coverGuestPrefix', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Teks Tombol Buka Sampul
                      </label>
                      <input
                        type="text"
                        required
                        minLength={1}
                        maxLength={40}
                        value={form.coverButtonText}
                        onChange={(e) => updateField('coverButtonText', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium mb-1.5">
                        Kalimat Pembuka Undangan
                      </label>
                      <textarea
                        rows={2}
                        required
                        minLength={1}
                        maxLength={400}
                        value={form.greetingText}
                        onChange={(e) => updateField('greetingText', e.target.value)}
                        className="w-full px-4 py-2.5 bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Label Bagian Mempelai
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={form.coupleEyebrow}
                        onChange={(e) => updateField('coupleEyebrow', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium mb-1.5">
                        Judul Bagian Mempelai
                      </label>
                      <input
                        type="text"
                        required
                        minLength={1}
                        maxLength={100}
                        value={form.coupleHeading}
                        onChange={(e) => updateField('coupleHeading', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-medium mb-1.5">
                        Kalimat Penutup (Footer)
                      </label>
                      <input
                        type="text"
                        maxLength={300}
                        value={form.closingText}
                        onChange={(e) => updateField('closingText', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'kisah' && (
              <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-2xl text-[#21150E]">
                      Perjalanan Cinta (Love Story Timeline)
                    </h2>
                    <p className="text-xs text-[#5A4434] mt-1">
                      Susun hingga 6 babak kisah dari awal mula berjumpa hingga menuju pelaminan.
                    </p>
                  </div>
                  {(form.loveStoryItems || []).length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        updateField('loveStoryItems', [
                          ...(form.loveStoryItems || []),
                          {
                            period: '2026',
                            title: `Babak ${(form.loveStoryItems || []).length + 1}`,
                            location: 'Yogyakarta',
                            story: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] border border-[#B8893A]/40 bg-[#F7F1E5] hover:bg-[#EFE5D3] rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap w-fit"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#8A6024]" />
                      <span>Tambah Babak Kisah</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Label Atas Bagian
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={form.loveStoryEyebrow}
                      onChange={(e) => updateField('loveStoryEyebrow', e.target.value)}
                      className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Judul Bagian Perjalanan Cinta
                    </label>
                    <input
                      type="text"
                      required
                      minLength={1}
                      maxLength={100}
                      value={form.loveStoryHeading}
                      onChange={(e) => updateField('loveStoryHeading', e.target.value)}
                      className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  {(form.loveStoryItems || []).map((item, idx) => (
                    <div
                      key={idx}
                      className="border border-[#B8893A]/40 rounded-xl p-5 bg-[#F7F1E5] space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-sm font-medium text-[#8A6024] tabular-nums">
                          Babak {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              const next = [...form.loveStoryItems];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              updateField('loveStoryItems', next);
                            }}
                            aria-label="Naikkan urutan"
                            className="w-8 h-8 rounded-md border border-[#B8893A]/35 bg-white flex items-center justify-center text-[#5A4434] hover:text-[#21150E] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === form.loveStoryItems.length - 1}
                            onClick={() => {
                              const next = [...form.loveStoryItems];
                              [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                              updateField('loveStoryItems', next);
                            }}
                            aria-label="Turunkan urutan"
                            className="w-8 h-8 rounded-md border border-[#B8893A]/35 bg-white flex items-center justify-center text-[#5A4434] hover:text-[#21150E] disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'loveStoryItems',
                                form.loveStoryItems.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label={`Hapus babak ${idx + 1}`}
                            className="inline-flex items-center gap-1 px-2.5 h-8 rounded-md border border-red-200 bg-white text-xs text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-medium mb-1">
                            Tahun / Momen
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={item.period}
                            onChange={(e) => {
                              const next = [...form.loveStoryItems];
                              next[idx] = { ...next[idx], period: e.target.value };
                              updateField('loveStoryItems', next);
                            }}
                            placeholder="Contoh: Oktober 2021"
                            className="w-full px-3.5 py-2 min-h-[40px] bg-white border border-[#B8893A]/35 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium mb-1">
                            Judul Babak
                          </label>
                          <input
                            type="text"
                            maxLength={100}
                            value={item.title}
                            onChange={(e) => {
                              const next = [...form.loveStoryItems];
                              next[idx] = { ...next[idx], title: e.target.value };
                              updateField('loveStoryItems', next);
                            }}
                            placeholder="Contoh: Awal Berjumpa"
                            className="w-full px-3.5 py-2 min-h-[40px] bg-white border border-[#B8893A]/35 rounded-lg text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium mb-1">
                            Tempat / Lokasi
                          </label>
                          <input
                            type="text"
                            maxLength={100}
                            value={item.location}
                            onChange={(e) => {
                              const next = [...form.loveStoryItems];
                              next[idx] = { ...next[idx], location: e.target.value };
                              updateField('loveStoryItems', next);
                            }}
                            placeholder="Contoh: Yogyakarta"
                            className="w-full px-3.5 py-2 min-h-[40px] bg-white border border-[#B8893A]/35 rounded-lg text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium mb-1">
                          Kisah Singkat
                        </label>
                        <textarea
                          rows={2}
                          maxLength={600}
                          value={item.story}
                          onChange={(e) => {
                            const next = [...form.loveStoryItems];
                            next[idx] = { ...next[idx], story: e.target.value };
                            updateField('loveStoryItems', next);
                          }}
                          placeholder="Ceritakan momen berkesan pada babak ini..."
                          className="w-full px-3.5 py-2 bg-white border border-[#B8893A]/35 rounded-lg text-xs leading-relaxed"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'acara' && (
              <>
                <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 space-y-5">
                  <h2 className="font-serif text-2xl text-[#21150E]">
                    Tanggal Utama, Hitung Mundur &amp; Lokasi Peta
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Target Waktu Hitung Mundur
                      </label>
                      <input
                        type="datetime-local"
                        required
                        value={form.eventDateIso.slice(0, 16)}
                        onChange={(e) => updateField('eventDateIso', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Label Kecil Hitung Mundur
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={form.countdownEyebrow}
                        onChange={(e) => updateField('countdownEyebrow', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium mb-1.5">
                        Judul Hitung Mundur
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={form.countdownHeading}
                        onChange={(e) => updateField('countdownHeading', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Teks Tanggal Ringkas
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={form.eventDateDisplay}
                        onChange={(e) => updateField('eventDateDisplay', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Teks Jam Ringkas
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={form.eventTimeDisplay}
                        onChange={(e) => updateField('eventTimeDisplay', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Kota / Area Ringkas
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={form.eventCityDisplay}
                        onChange={(e) => updateField('eventCityDisplay', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Kata Kunci Pencarian Google Maps (Pin Peta)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={form.venueSearchQuery}
                        onChange={(e) => updateField('venueSearchQuery', e.target.value)}
                        placeholder="Contoh: Royal Ambarrukmo Yogyakarta"
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Nama Gedung / Lokasi Tampilan
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={form.venueDisplayName}
                        onChange={(e) => updateField('venueDisplayName', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1.5">
                        Alamat Lengkap di Kartu Peta
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={form.venueDisplayAddress}
                        onChange={(e) => updateField('venueDisplayAddress', e.target.value)}
                        className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 space-y-4">
                    <h2 className="font-serif text-2xl text-[#21150E]">
                      Detail Keterangan Akad
                    </h2>
                    <div>
                      <label className="block text-xs font-medium mb-1">Label Kecil Sesi</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={form.akadLabel}
                        onChange={(e) => updateField('akadLabel', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Judul Sesi</label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={form.akadTitle}
                        onChange={(e) => updateField('akadTitle', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Hari &amp; Tanggal</label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={form.akadDate}
                        onChange={(e) => updateField('akadDate', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Jam Pelaksanaan</label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={form.akadTime}
                        onChange={(e) => updateField('akadTime', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Tempat / Ruangan</label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={form.akadLocation}
                        onChange={(e) => updateField('akadLocation', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Catatan Akad / Dresscode</label>
                      <input
                        type="text"
                        maxLength={240}
                        value={form.akadNote}
                        onChange={(e) => updateField('akadNote', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                  </div>

                  <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 space-y-4">
                    <h2 className="font-serif text-2xl text-[#21150E]">
                      Detail Keterangan Resepsi
                    </h2>
                    <div>
                      <label className="block text-xs font-medium mb-1">Label Kecil Sesi</label>
                      <input
                        type="text"
                        maxLength={60}
                        value={form.resepsiLabel}
                        onChange={(e) => updateField('resepsiLabel', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Judul Sesi</label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={form.resepsiTitle}
                        onChange={(e) => updateField('resepsiTitle', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Hari &amp; Tanggal</label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={form.resepsiDate}
                        onChange={(e) => updateField('resepsiDate', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Jam Pelaksanaan</label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={form.resepsiTime}
                        onChange={(e) => updateField('resepsiTime', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Tempat / Ruangan</label>
                      <input
                        type="text"
                        required
                        maxLength={160}
                        value={form.resepsiLocation}
                        onChange={(e) => updateField('resepsiLocation', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium mb-1">Catatan Resepsi / Dresscode</label>
                      <input
                        type="text"
                        maxLength={240}
                        value={form.resepsiNote}
                        onChange={(e) => updateField('resepsiNote', e.target.value)}
                        className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'foto' && (
              <div className="space-y-6">
                <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A4434]">
                  <span>
                    Setiap foto yang diunggah otomatis dikompresi agar undangan tetap ringan saat dibuka via WhatsApp.
                  </span>
                  <span className="tabular-nums font-medium text-[#21150E]">
                    Kapasitas terpakai: {estimatedPayloadKb} / 920 KB
                  </span>
                </div>

                {/* All 5 Dedicated Photos */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <PhotoFieldCard
                    title="Foto Sampul Undangan"
                    description="Tampil saat tamu baru membuka tautan undangan."
                    value={form.coverImageUrl}
                    onChange={(url) => updateField('coverImageUrl', url)}
                    onUploadFile={(file) =>
                      void handleUploadImage(file, (url) =>
                        updateField('coverImageUrl', url)
                      )
                    }
                  />
                  <PhotoFieldCard
                    title="Foto Utama Beranda (Hero)"
                    description="Foto besar pertama setelah sampul dibuka."
                    value={form.heroImageUrl}
                    onChange={(url) => updateField('heroImageUrl', url)}
                    onUploadFile={(file) =>
                      void handleUploadImage(file, (url) =>
                        updateField('heroImageUrl', url)
                      )
                    }
                  />
                  <PhotoFieldCard
                    title="Foto Profil Mempelai"
                    description="Tampil di samping biodata kedua mempelai."
                    value={form.coupleImageUrl}
                    objectPositionClass="object-top"
                    onChange={(url) => updateField('coupleImageUrl', url)}
                    onUploadFile={(file) =>
                      void handleUploadImage(file, (url) =>
                        updateField('coupleImageUrl', url)
                      )
                    }
                  />
                  <PhotoFieldCard
                    title="Foto Acara Akad Nikah"
                    description="Tampil pada kartu jadwal prosesi Akad Nikah."
                    value={form.akadImageUrl}
                    onChange={(url) => updateField('akadImageUrl', url)}
                    onUploadFile={(file) =>
                      void handleUploadImage(file, (url) =>
                        updateField('akadImageUrl', url)
                      )
                    }
                  />
                  <PhotoFieldCard
                    title="Foto Acara Resepsi"
                    description="Tampil pada kartu jadwal jamuan Resepsi Adat Jawa."
                    value={form.resepsiImageUrl}
                    onChange={(url) => updateField('resepsiImageUrl', url)}
                    onUploadFile={(file) =>
                      void handleUploadImage(file, (url) =>
                        updateField('resepsiImageUrl', url)
                      )
                    }
                  />
                </div>

                {/* Gallery Photos */}
                <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex-1">
                      <h2 className="font-serif text-2xl text-[#21150E]">
                        Galeri Momen (Maks. 6 Foto)
                      </h2>
                      <p className="text-xs text-[#5A4434] mt-1">
                        Ubah judul galeri, foto, dan keterangan setiap momen.
                      </p>
                    </div>
                    {form.galleryImages.length < 6 && (
                      <button
                        type="button"
                        onClick={() => {
                          updateField('galleryImages', [
                            ...form.galleryImages,
                            PRESET_STUDIO_PHOTOS[0].url,
                          ]);
                          updateField('galleryCaptions', [
                            ...form.galleryCaptions,
                            `Momen ${form.galleryImages.length + 1}`,
                          ]);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] border border-[#B8893A]/40 bg-[#F7F1E5] hover:bg-[#EFE5D3] rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap w-fit"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#8A6024]" />
                        <span>Tambah Foto Galeri</span>
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1.5">
                      Judul Bagian Galeri
                    </label>
                    <input
                      type="text"
                      required
                      minLength={1}
                      maxLength={100}
                      value={form.galleryHeading}
                      onChange={(e) => updateField('galleryHeading', e.target.value)}
                      className="w-full max-w-md px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {form.galleryImages.map((imgUrl, idx) => (
                      <div
                        key={idx}
                        className="border border-[#B8893A]/40 rounded-xl p-4 bg-[#F7F1E5] space-y-3"
                      >
                        <div className="h-32 rounded-lg overflow-hidden bg-[#EFE5D3] border border-[#B8893A]/30">
                          <img
                            src={imgUrl}
                            alt={form.galleryCaptions[idx] || `Galeri ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <input
                          type="text"
                          maxLength={100}
                          value={form.galleryCaptions[idx] || ''}
                          onChange={(e) => {
                            const next = [...form.galleryCaptions];
                            next[idx] = e.target.value;
                            updateField('galleryCaptions', next);
                          }}
                          placeholder="Judul / keterangan foto"
                          className="w-full px-3 py-2 min-h-[40px] bg-white border border-[#B8893A]/40 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={imgUrl}
                          onChange={(e) => {
                            const next = [...form.galleryImages];
                            next[idx] = e.target.value;
                            updateField('galleryImages', next);
                          }}
                          placeholder="URL foto"
                          className="w-full px-3 py-2 min-h-[40px] bg-white border border-[#B8893A]/40 rounded-lg text-xs"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1 text-xs text-[#8A6024] font-medium hover:underline cursor-pointer">
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>Unggah</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                void handleUploadImage(file, (url) => {
                                  const next = [...form.galleryImages];
                                  next[idx] = url;
                                  updateField('galleryImages', next);
                                });
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              updateField(
                                'galleryImages',
                                form.galleryImages.filter((_, i) => i !== idx)
                              );
                              updateField(
                                'galleryCaptions',
                                form.galleryCaptions.filter((_, i) => i !== idx)
                              );
                            }}
                            className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {saveError && (
              <div className="border border-red-300 bg-red-50 text-red-900 rounded-xl px-4 py-3 text-xs leading-relaxed">
                {saveError}
              </div>
            )}

            {saveMessage && (
              <div className="flex items-center gap-2 border border-[#B8893A]/45 bg-[#FFFBF4] text-[#21150E] rounded-xl px-4 py-3 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#8A6024]" />
                <span>{saveMessage}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-3 min-h-[48px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4 text-[#E2BF78]" />
                <span>{saving ? 'Menyimpan...' : 'Simpan Semua Perubahan'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHasUnsavedChanges(true);
                  setForm(DEFAULT_INVITATION_CONFIG);
                }}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] border border-[#B8893A]/45 bg-[#FFFBF4] text-xs font-medium text-[#5A4434] rounded-lg hover:text-[#21150E] hover:bg-[#EFE5D3] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Kembalikan ke Bawaan</span>
              </button>
            </div>
          </form>
        )}

        {/* WhatsApp Guest Link Generator & Template Editor */}
        {activeTab === 'tautan' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl text-[#21150E]">
                    Pembuat Tautan Tamu Khusus
                  </h2>
                  <p className="text-xs text-[#5A4434] mt-1">
                    Buat tautan personal untuk satu tamu atau banyak tamu sekaligus.
                  </p>
                </div>

                <div className="inline-flex p-1 bg-[#EFE5D3] rounded-lg w-fit">
                  <button
                    type="button"
                    onClick={() => setLinkMode('single')}
                    className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      linkMode === 'single'
                        ? 'bg-[#21150E] text-[#F7EBD5]'
                        : 'text-[#5A4434] hover:text-[#21150E]'
                    }`}
                  >
                    Satuan
                  </button>
                  <button
                    type="button"
                    onClick={() => setLinkMode('bulk')}
                    className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      linkMode === 'bulk'
                        ? 'bg-[#21150E] text-[#F7EBD5]'
                        : 'text-[#5A4434] hover:text-[#21150E]'
                    }`}
                  >
                    Banyak Tamu
                  </button>
                </div>
              </div>

              {linkMode === 'single' ? (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="admin-guest-name"
                      className="block text-xs font-medium mb-1.5"
                    >
                      Nama Tamu Penerima
                    </label>
                    <input
                      id="admin-guest-name"
                      type="text"
                      maxLength={80}
                      value={guestLinkInput}
                      onChange={(e) => setGuestLinkInput(e.target.value)}
                      placeholder="Contoh: Ibu Siti Rahma & Keluarga"
                      className="w-full px-4 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                    />
                  </div>

                  <div>
                    <p className="text-xs font-medium mb-1.5">Tautan Undangan Unik</p>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={generatedLink}
                        className="flex-1 px-3.5 py-2.5 min-h-[44px] bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-xs text-[#5A4434] truncate"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCopy(generatedLink, 'single-link')}
                        className="px-4 py-2.5 min-h-[44px] border border-[#B8893A]/40 bg-white hover:bg-[#EFE5D3] text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedKey === 'single-link' ? (
                          <Check className="w-3.5 h-3.5 text-[#8A6024]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedKey === 'single-link' ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-xs font-medium">Pratinjau Pesan WhatsApp</p>
                      <button
                        type="button"
                        onClick={() => void handleCopy(whatsappMessage, 'single-msg')}
                        className="text-xs text-[#8A6024] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedKey === 'single-msg' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {copiedKey === 'single-msg' ? 'Pesan Tersalin' : 'Salin Pesan'}
                        </span>
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap font-sans text-xs text-[#5A4434] bg-[#F7F1E5] border border-[#B8893A]/35 rounded-xl p-4 leading-relaxed">
                      {whatsappMessage}
                    </pre>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-sm font-medium rounded-lg hover:bg-[#332116] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[#E2BF78]" />
                      <span>Kirim via WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </a>
                    <a
                      href={generatedLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-3 min-h-[48px] border border-[#B8893A]/45 bg-white text-sm font-medium rounded-lg hover:bg-[#EFE5D3] transition-colors"
                    >
                      <span>Pratinjau Undangan</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="bulk-guests"
                      className="block text-xs font-medium mb-1.5"
                    >
                      Daftar Nama Tamu (1 nama per baris, maks. 100 tamu)
                    </label>
                    <textarea
                      id="bulk-guests"
                      rows={5}
                      value={bulkGuestsInput}
                      onChange={(e) => setBulkGuestsInput(e.target.value)}
                      placeholder={'Bapak Ahmad & Ibu\nRina Kusuma\nKeluarga Besar Studio'}
                      className="w-full px-4 py-3 bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-sm"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#5A4434]">
                      {bulkGuestEntries.length} tautan tamu siap dikirim
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          bulkGuestEntries
                            .map((item) => `${item.name}\n${item.url}`)
                            .join('\n\n'),
                          'bulk-all'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] border border-[#B8893A]/40 bg-white hover:bg-[#EFE5D3] text-xs font-medium rounded-lg cursor-pointer"
                    >
                      {copiedKey === 'bulk-all' ? (
                        <Check className="w-3.5 h-3.5 text-[#8A6024]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {copiedKey === 'bulk-all'
                          ? 'Semua Tersalin'
                          : 'Salin Semua Tautan'}
                      </span>
                    </button>
                  </div>

                  <ul className="divide-y divide-[#B8893A]/25 border border-[#B8893A]/40 rounded-xl bg-[#F7F1E5] max-h-[360px] overflow-y-auto">
                    {bulkGuestEntries.map((item) => (
                      <li
                        key={item.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#21150E] truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#5A4434] truncate mt-0.5">
                            {item.url}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handleCopy(item.url, item.id)}
                            className="px-3 py-1.5 min-h-[34px] border border-[#B8893A]/40 bg-white hover:bg-[#EFE5D3] text-[11px] font-medium rounded-md inline-flex items-center gap-1 cursor-pointer"
                          >
                            {copiedKey === item.id ? (
                              <Check className="w-3 h-3 text-[#8A6024]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            <span>{copiedKey === item.id ? 'Tersalin' : 'Salin'}</span>
                          </button>
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(item.msg)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 min-h-[34px] bg-[#21150E] text-[#F7EBD5] text-[11px] font-medium rounded-md hover:bg-[#332116] inline-flex items-center gap-1"
                          >
                            <MessageCircle className="w-3 h-3 text-[#E2BF78]" />
                            <span>Kirim WA</span>
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Editable WhatsApp Template Card */}
            <div className="lg:col-span-5 bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 space-y-4">
              <div>
                <h2 className="font-serif text-2xl text-[#21150E]">
                  Template Pesan WhatsApp
                </h2>
                <p className="text-xs text-[#5A4434] mt-1 leading-relaxed">
                  Sesuaikan teks pengantar undangan. Gunakan variabel{' '}
                  <code>{'{nama}'}</code>, <code>{'{mempelai}'}</code>,{' '}
                  <code>{'{tanggal}'}</code>, <code>{'{waktu}'}</code>,{' '}
                  <code>{'{lokasi}'}</code>, dan <code>{'{link}'}</code>.
                </p>
              </div>

              <textarea
                rows={11}
                maxLength={1500}
                value={form.whatsappTemplate}
                onChange={(e) => updateField('whatsappTemplate', e.target.value)}
                className="w-full px-3.5 py-3 bg-[#F7F1E5] border border-[#B8893A]/40 rounded-lg text-xs leading-relaxed"
              />

              {saveError && (
                <div className="border border-red-300 bg-red-50 text-red-900 rounded-xl px-3.5 py-2.5 text-xs">
                  {saveError}
                </div>
              )}

              {saveMessage && (
                <div className="flex items-center gap-2 border border-[#B8893A]/45 bg-[#F7F1E5] text-[#21150E] rounded-xl px-3.5 py-2.5 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#8A6024]" />
                  <span>{saveMessage}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void persistConfig()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-xs font-medium rounded-lg hover:bg-[#332116] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5 text-[#E2BF78]" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Template'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => updateField('whatsappTemplate', DEFAULT_WHATSAPP_TEMPLATE)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] border border-[#B8893A]/45 bg-white text-xs font-medium text-[#5A4434] rounded-lg hover:bg-[#EFE5D3] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* RSVP, Guestbook Moderation & Feature/Music Controls */}
        {activeTab === 'tamu' && (
          <div className="space-y-6">
            <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl text-[#21150E]">
                    Kontrol Fitur &amp; Musik Latar
                  </h2>
                  <p className="text-xs text-[#5A4434] mt-1">
                    Aktifkan atau nonaktifkan bagian undangan serta atur volume musik bawaan.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void persistConfig()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#21150E] border border-[#B8893A]/60 text-[#F7EBD5] text-xs font-medium rounded-lg hover:bg-[#332116] transition-colors cursor-pointer disabled:opacity-60 w-fit"
                >
                  <Save className="w-3.5 h-3.5 text-[#E2BF78]" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan Fitur'}</span>
                </button>
              </div>

              {saveError && (
                <div className="border border-red-300 bg-red-50 text-red-900 rounded-xl px-4 py-3 text-xs">
                  {saveError}
                </div>
              )}

              {saveMessage && (
                <div className="flex items-center gap-2 border border-[#B8893A]/45 bg-[#F7F1E5] text-[#21150E] rounded-xl px-4 py-3 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[#8A6024]" />
                  <span>{saveMessage}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(
                  [
                    { key: 'showLoveStory', label: 'Tampilkan Perjalanan Cinta' },
                    { key: 'showGallery', label: 'Tampilkan Galeri Foto' },
                    { key: 'showMap', label: 'Tampilkan Peta Lokasi' },
                    { key: 'showRsvp', label: 'Tampilkan Form RSVP' },
                    { key: 'showGuestbook', label: 'Tampilkan Buku Tamu' },
                    { key: 'musicEnabled', label: 'Aktifkan Musik Latar' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#B8893A]/35 bg-[#F7F1E5] cursor-pointer"
                  >
                    <span className="text-xs font-medium text-[#21150E]">
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={form[item.key]}
                      onChange={(e) => updateField(item.key, e.target.checked)}
                      className="w-4 h-4 accent-[#8A6024] cursor-pointer"
                    />
                  </label>
                ))}

                <div className="p-3.5 rounded-xl border border-[#B8893A]/35 bg-[#F7F1E5] flex flex-col justify-center gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#21150E]">Volume Awal Musik</span>
                    <span className="tabular-nums text-[#5A4434]">{form.defaultVolume}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={form.defaultVolume}
                    onChange={(e) => updateField('defaultVolume', Number(e.target.value))}
                    className="w-full accent-[#8A6024] h-2 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-[#5A4434]">Total Konfirmasi</p>
                <p className="font-serif text-3xl text-[#21150E] mt-1 tabular-nums">
                  {rsvpStats.total}
                </p>
              </div>
              <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-[#5A4434]">Estimasi Tamu Hadir</p>
                <p className="font-serif text-3xl text-[#8A6024] mt-1 tabular-nums">
                  {rsvpStats.attendingGuests}
                </p>
              </div>
              <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-[#5A4434]">Masih Ragu</p>
                <p className="font-serif text-3xl text-[#21150E] mt-1 tabular-nums">
                  {rsvpStats.ragu}
                </p>
              </div>
              <div className="bg-[#FFFBF4] border border-[#B8893A]/40 rounded-xl p-4 sm:p-5">
                <p className="text-xs text-[#5A4434]">Total Ucapan</p>
                <p className="font-serif text-3xl text-[#21150E] mt-1 tabular-nums">
                  {wishes.length}
                </p>
              </div>
            </div>

            {/* RSVP & Guestbook Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#8A6024]" />
                    <h2 className="font-serif text-2xl text-[#21150E]">
                      Daftar RSVP ({filteredRsvps.length})
                    </h2>
                  </div>
                  {rsvps.length > 0 && (
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] border border-[#B8893A]/40 bg-[#F7F1E5] hover:bg-[#EFE5D3] rounded-lg text-xs font-medium cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-[#8A6024]" />
                      <span>Unduh CSV</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 p-1 bg-[#EFE5D3] rounded-lg w-fit">
                  {(
                    [
                      { key: 'all', label: 'Semua' },
                      { key: 'hadir', label: 'Hadir' },
                      { key: 'ragu', label: 'Ragu' },
                      { key: 'tidak_hadir', label: 'Berhalangan' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setRsvpFilter(f.key)}
                      className={`px-3 py-1 min-h-[32px] text-xs font-medium rounded-md cursor-pointer ${
                        rsvpFilter === f.key
                          ? 'bg-[#21150E] text-[#F7EBD5]'
                          : 'text-[#5A4434] hover:text-[#21150E]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {filteredRsvps.length === 0 ? (
                  <p className="text-xs text-[#5A4434]">Belum ada data RSVP untuk filter ini.</p>
                ) : (
                  <ul className="divide-y divide-[#B8893A]/20 max-h-[520px] overflow-y-auto">
                    {filteredRsvps.map((r) => (
                      <li key={r.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#21150E] truncate">
                            {r.guestName}
                          </p>
                          <p className="text-xs text-[#5A4434] mt-0.5">
                            {r.attendanceStatus === 'hadir'
                              ? `Hadir · ${r.guestCount} org · ${r.session}`
                              : r.attendanceStatus === 'ragu'
                              ? `Masih Ragu · ${r.guestCount} org`
                              : 'Berhalangan Hadir'}
                          </p>
                          {r.note && (
                            <p className="text-xs text-[#21150E]/80 mt-1">{r.note}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteRsvp(r.id)}
                          aria-label={`Hapus RSVP ${r.guestName}`}
                          className="w-9 h-9 rounded-lg text-[#5A4434] hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="bg-[#FFFBF4] border border-[#B8893A]/45 rounded-2xl p-6 space-y-4">
                <h2 className="font-serif text-2xl text-[#21150E]">
                  Daftar Ucapan Buku Tamu ({wishes.length})
                </h2>
                {wishes.length === 0 ? (
                  <p className="text-xs text-[#5A4434]">Belum ada ucapan masuk.</p>
                ) : (
                  <ul className="divide-y divide-[#B8893A]/20 max-h-[520px] overflow-y-auto">
                    {wishes.map((w) => (
                      <li key={w.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#21150E] truncate">
                            {w.guestName}
                          </p>
                          <p className="text-xs text-[#5A4434] mt-0.5">{w.attendanceBadge}</p>
                          <p className="text-xs text-[#21150E]/85 mt-1.5 whitespace-pre-line">
                            {w.message}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteWish(w.id)}
                          aria-label={`Hapus ucapan ${w.guestName}`}
                          className="w-9 h-9 rounded-lg text-[#5A4434] hover:text-red-700 hover:bg-red-50 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating Save Bar when unsaved edits exist */}
      {hasUnsavedChanges && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl bg-[#21150E] border border-[#D4AF6A]/60 text-[#FFF6E5] rounded-xl px-4 py-3 shadow-xl flex items-center justify-between gap-3">
          <span className="text-xs text-[#DECBA8]">
            Ada perubahan yang belum disimpan ke undangan tamu.
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={() => void persistConfig()}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] bg-gradient-to-r from-[#C89B49] to-[#E2BF78] text-[#21150E] text-xs font-semibold rounded-lg hover:brightness-105 cursor-pointer whitespace-nowrap disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Sekarang'}</span>
          </button>
        </div>
      )}
    </div>
  );
};
