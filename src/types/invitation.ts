export interface LoveStoryMilestone {
  period: string;
  title: string;
  location: string;
  story: string;
}

export interface InvitationConfig {
  coupleShortName: string;
  brideName: string;
  brideParents: string;
  groomName: string;
  groomParents: string;
  coverEyebrow: string;
  coverGuestPrefix: string;
  coverButtonText: string;
  coupleEyebrow: string;
  coupleHeading: string;
  greetingText: string;
  closingText: string;
  eventDateIso: string;
  countdownEyebrow: string;
  countdownHeading: string;
  eventDateDisplay: string;
  eventTimeDisplay: string;
  eventCityDisplay: string;
  akadLabel: string;
  akadTitle: string;
  akadDate: string;
  akadTime: string;
  akadLocation: string;
  akadNote: string;
  resepsiLabel: string;
  resepsiTitle: string;
  resepsiDate: string;
  resepsiTime: string;
  resepsiLocation: string;
  resepsiNote: string;
  venueSearchQuery: string;
  venueDisplayName: string;
  venueDisplayAddress: string;
  coverImageUrl: string;
  heroImageUrl: string;
  coupleImageUrl: string;
  akadImageUrl: string;
  resepsiImageUrl: string;
  galleryHeading: string;
  galleryImages: string[];
  galleryCaptions: string[];
  loveStoryEyebrow: string;
  loveStoryHeading: string;
  loveStoryItems: LoveStoryMilestone[];
  whatsappTemplate: string;
  musicEnabled: boolean;
  defaultVolume: number;
  showLoveStory: boolean;
  showGallery: boolean;
  showMap: boolean;
  showRsvp: boolean;
  showGuestbook: boolean;
}

export const PRESET_STUDIO_PHOTOS = [
  {
    label: 'Raja & Ratu Pendopo',
    url: '/src/assets/images/royal_javanese_hero_1796734052923.jpg',
  },
  {
    label: 'Potret Keraton',
    url: '/src/assets/images/royal_javanese_portrait_1796734053129.jpg',
  },
  {
    label: 'Pendopo Akad Gebyok',
    url: '/src/assets/images/royal_javanese_akad_1796734053602.jpg',
  },
  {
    label: 'Pelaminan Resepsi',
    url: '/src/assets/images/royal_javanese_resepsi_1796734053870.jpg',
  },
  {
    label: 'Cincin & Batik Parang',
    url: '/src/assets/images/royal_javanese_rings_1796734054303.jpg',
  },
];

export const DEFAULT_WHATSAPP_TEMPLATE = [
  'Katur Dhumateng / Kepada Yth. *{nama}*,',
  '',
  'Kanthi nyuwun berkah saha rahmatipun Gusti Ingkang Maha Agung, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri acara pawiwahan suci pernikahan kami:',
  '',
  '*{mempelai}*',
  'Dinten / Tanggal: {tanggal}',
  'Wekdal / Waktu: {waktu}',
  'Papan / Lokasi: {lokasi}',
  '',
  'Silakan buka serat undangan digital khusus Anda pada tautan di bawah ini untuk detail lengkap, peta lokasi keraton acara, serta konfirmasi kehadiran:',
  '{link}',
  '',
  'Rawuh saha donga pangestu panjenengan dados pakurmatan ageng tumrap kita kekalih. Matur nuwun.',
].join('\n');

export const DEFAULT_INVITATION_CONFIG: InvitationConfig = {
  coupleShortName: 'Raden Roro Alya & Raden Mas Raka',
  brideName: 'Raden Roro Alya Kusumaningrum, S.Ars.',
  brideParents: 'Putri kinasih Bapa K.P.H. Budi Kusuma & Ibu R.Ay. Ratna Sari · Kasultanan Ngayogyakarta',
  groomName: 'Raden Mas Raka Prabaswara, S.T.',
  groomParents: 'Putra kinasih Bapa K.R.T. Hendro Pratama & Ibu R.Ay. Dewi Lestari · Surakarta Hadiningrat',
  coverEyebrow: 'Serat Ulem · Pawiwahan Agung Adat Jawa',
  coverGuestPrefix: 'Katur Dhumateng / Kepada Yth.',
  coverButtonText: 'Buka Serat Undangan',
  coupleEyebrow: 'Ingkang Mengku Gati · Raja & Ratu Sehari',
  coupleHeading: 'Ngrakit Tresna Ing Pendopo Katresnan',
  greetingText:
    'Kanthi nyuwun berkah saha rahmatipun Gusti Ingkang Maha Agung, kami mengundang Bapak/Ibu/Saudara/i untuk hadir serta memberikan doa restu dalam acara pawiwahan agung pernikahan putra-putri kami.',
  closingText:
    'Matur nuwun sanget awit rawuh saha donga pangestu panjenengan sedaya. Mugi rahayu tansah pinaringan.',
  eventDateIso: '2026-12-26T09:00',
  countdownEyebrow: 'Ngrantos Dinten Agung',
  countdownHeading: 'Hitung Mundur Menuju Pahargyan',
  eventDateDisplay: 'Sabtu Pahing, 26 Desember 2026',
  eventTimeDisplay: '09.00 – 15.00 WIB',
  eventCityDisplay: 'Kraton Pendopo Agung, Yogyakarta',
  akadLabel: '01. Prosesi Suci · Ijab Qabul & Panggih',
  akadTitle: 'Akad Nikah & Upacara Panggih',
  akadDate: 'Sabtu Pahing, 26 Desember 2026',
  akadTime: '09.00 – 10.30 WIB',
  akadLocation: 'Pendopo Soko Guru Utama · Yogyakarta',
  akadNote: 'Mohon hadir 15 menit sebelum prosesi Ijab Qabul & Panggih dimulai.',
  resepsiLabel: '02. Pahargyan Ageng · Jamuan Kerajaan',
  resepsiTitle: 'Resepsi Adat Jawa',
  resepsiDate: 'Sabtu Pahing, 26 Desember 2026',
  resepsiTime: '11.30 – 15.00 WIB',
  resepsiLocation: 'Balai Agung Gebyok Keraton · Yogyakarta',
  resepsiNote: 'Disarankan busana Batik, Kebaya, Beskap, atau nuansa Sogan & Emas.',
  venueSearchQuery: 'Royal Ambarrukmo Yogyakarta',
  venueDisplayName: 'Pendopo Agung Royal Ambarrukmo',
  venueDisplayAddress: 'Jl. Laksda Adisucipto No. 81, Ambarukmo, Yogyakarta',
  coverImageUrl: '/src/assets/images/royal_javanese_hero_1796734052923.jpg',
  heroImageUrl: '/src/assets/images/royal_javanese_hero_1796734052923.jpg',
  coupleImageUrl: '/src/assets/images/royal_javanese_portrait_1796734053129.jpg',
  akadImageUrl: '/src/assets/images/royal_javanese_akad_1796734053602.jpg',
  resepsiImageUrl: '/src/assets/images/royal_javanese_resepsi_1796734053870.jpg',
  galleryHeading: 'Carita Tresna Sang Raja & Ratu',
  galleryImages: [
    '/src/assets/images/royal_javanese_hero_1796734052923.jpg',
    '/src/assets/images/royal_javanese_portrait_1796734053129.jpg',
    '/src/assets/images/royal_javanese_akad_1796734053602.jpg',
    '/src/assets/images/royal_javanese_rings_1796734054303.jpg',
    '/src/assets/images/royal_javanese_resepsi_1796734053870.jpg',
  ],
  galleryCaptions: [
    'Sang Raja & Ratu Ing Pendopo Agung',
    'Lampah Sesarengan Ing Koridor Jati',
    'Sakralipun Prosesi Akad & Melati',
    'Kalpika Kencana Ing Kain Parang Sogan',
    'Krobongan Gebyok Pahargyan Ageng',
  ],
  loveStoryEyebrow: 'Babad Katresnan · Carita Tresna',
  loveStoryHeading: 'Perjalanan Cinta Sang Raja & Ratu',
  loveStoryItems: [
    {
      period: 'Oktober 2021',
      title: 'Patemon Sepisan · Awal Berjumpa',
      location: 'Kampus Bulaksumur, Yogyakarta',
      story:
        'Takdir mempertemukan kami di bawah rindangnya pepohonan Yogyakarta dalam sebuah proyek pelestarian arsitektur Jawa. Dari sapaan sederhana dan diskusi senja, tumbuh benih kekaguman yang perlahan menjadi kehangatan hati.',
    },
    {
      period: 'Juni 2023',
      title: 'Ngrakit Tresna · Meneguhkan Komitmen',
      location: 'Keraton Surakarta & Ngayogyakarta',
      story:
        'Melewati jarak, waktu, dan beragam musim kehidupan bersama, kami belajar tentang kesabaran, saling menjaga kehormatan, serta menyatukan visi untuk membangun rumah tangga yang tenteram.',
    },
    {
      period: 'Agustus 2026',
      title: 'Srah-Srahan & Paningset · Ikatan Keluarga',
      location: 'Pendopo Ndalem Kusumaningrum',
      story:
        'Di hadapan kedua orang tua dan sesepuh keluarga besar, cincin pengikat disematkan sebagai tanda kesungguhan niat suci menyatukan dua trah dalam restu dan doa.',
    },
    {
      period: 'Desember 2026',
      title: 'Pawiwahan Agung · Menuju Pelaminan',
      location: 'Pendopo Agung Royal Ambarrukmo',
      story:
        'Kini tibalah saat yang kami nanti: mengucap janji suci di hadapan Ilahi, duduk bersanding bagaikan Raja dan Ratu sehari, dan melangkah bersama menuju babak kehidupan baru.',
    },
  ],
  whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
  musicEnabled: true,
  defaultVolume: 45,
  showLoveStory: true,
  showGallery: true,
  showMap: true,
  showRsvp: true,
  showGuestbook: true,
};

export function formatWhatsappInviteMessage(
  template: string,
  guestName: string,
  config: InvitationConfig,
  link: string
): string {
  const safeTemplate = template.trim() || DEFAULT_WHATSAPP_TEMPLATE;
  return safeTemplate
    .replace(/\{nama\}/gi, guestName)
    .replace(/\{mempelai\}/gi, config.coupleShortName)
    .replace(/\{tanggal\}/gi, config.eventDateDisplay)
    .replace(/\{waktu\}/gi, config.eventTimeDisplay)
    .replace(/\{lokasi\}/gi, config.eventCityDisplay)
    .replace(/\{link\}/gi, link);
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const maxDim = 768;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.74;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 72000 && quality > 0.25) {
          quality -= 0.08;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 88000) {
          reject(
            new Error(
              'Ukuran foto masih terlalu besar setelah dikompresi. Gunakan foto beresolusi lebih ringkas atau tempelkan tautan URL gambar.'
            )
          );
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
