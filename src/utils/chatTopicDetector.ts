export type CasualTopicCategory = 'hobbies' | 'daily_news' | 'pop_culture' | 'just_chat';

export interface CasualIntentDetection {
  isCasual: boolean;
  topic: CasualTopicCategory | null;
}

const ACADEMIC_OR_CRISIS_PATTERNS = [
  /\b(sınav|yks|lgs|tyt|ayt|msü|yazılı|vize|final|deneme|ödev|proje|karne|notum|notlarım|puan|netler|netim)\b/i,
  /\b(matematik|fizik|kimya|biyoloji|edebiyat|tarih|coğrafya|felsefe|geometri|ingilizce|türkçe)\b/i,
  /\b(panik|titriyor|ağlıyorum|krize|kriz|çaresiz|tükendim|bunaldım|bıktım|stres|kaygı|korkuyorum|yetişmiyor|çalışamıyorum|odaklanamıyorum|kaç gün kaldı|mikro[- ]?hedef)\b/i,
  /\b(tavsiye ver|ne yapmalıyım|nasıl çalış|yardım et|plan yap|program yap|hedef koy)\b/i,
];

const HOBBY_KEYWORDS = [
  'oyun',
  'valorant',
  'lol',
  'minecraft',
  'gta',
  'fifa',
  'cs2',
  'playstation',
  'xbox',
  'nintendo',
  'futbol',
  'basketbol',
  'voleybol',
  'tenis',
  'yüzme',
  'koşu',
  'fitness',
  'spor',
  'gitar',
  'piyano',
  'keman',
  'bateri',
  'çizim',
  'resim',
  'eskiz',
  'fotoğraf',
  'kitap',
  'roman',
  'manga',
  'anime',
  'çizgi roman',
  'kodlama',
  'yazılım',
  'satranç',
  'kamp',
  'bisiklet',
  'kaykay',
  'koleksiyon',
  'kahve',
  'tarif',
  'yemek',
  'hobi',
];

const DAILY_NEWS_KEYWORDS = [
  'haber',
  'haberler',
  'gündem',
  'son dakika',
  'sosyal medya',
  'tiktok',
  'instagram',
  'youtube',
  'twitter',
  'duydun mu',
  'olay',
  'hava durumu',
  'yağmur',
  'kar yağ',
  'trafik',
  'maç',
  'derbi',
  'transfer',
  'şampiyon',
  'turnuva',
  'teknoloji',
  'yeni telefon',
  'güncelleme',
];

const POP_CULTURE_KEYWORDS = [
  'dizi',
  'film',
  'sinema',
  'netflix',
  'blutv',
  'spotify',
  'şarkı',
  'müzik',
  'albüm',
  'konser',
  'festival',
  'rap',
  'rock',
  'pop',
  'sanatçı',
  'oyuncu',
  'yönetmen',
  'sezon',
  'bölüm',
  'fragman',
  'popüler kültür',
  'trend',
  'viral',
  'podcast',
];

const JUST_CHAT_KEYWORDS = [
  'havadan sudan',
  'sohbet edelim',
  'konuşalım',
  'kafa dağıt',
  'canım sıkıldı',
  'acayip sıkıldım',
  'çok sıkıldım',
  'sıkıcı',
  'naber',
  'ne haber',
  'nasılsın',
  'napıyorsun',
  'ne yapıyorsun',
  'takılalım',
  'öylesine',
  'geyik yap',
  'muhabbet',
  'ders konuşmayalım',
  'okul dışında',
];

function includesAny(text: string, terms: string[]): boolean {
  return terms.some((term) => text.includes(term));
}

export function detectCasualChatIntent(message: string): CasualIntentDetection {
  const normalized = message.toLocaleLowerCase('tr-TR').trim();
  if (!normalized) {
    return { isCasual: false, topic: null };
  }

  // Academic, exam tracking, grade sharing, or crisis signals always stay in counseling/auto flow
  if (ACADEMIC_OR_CRISIS_PATTERNS.some((pattern) => pattern.test(normalized))) {
    return { isCasual: false, topic: null };
  }

  if (includesAny(normalized, POP_CULTURE_KEYWORDS)) {
    return { isCasual: true, topic: 'pop_culture' };
  }
  if (includesAny(normalized, HOBBY_KEYWORDS)) {
    return { isCasual: true, topic: 'hobbies' };
  }
  if (includesAny(normalized, DAILY_NEWS_KEYWORDS)) {
    return { isCasual: true, topic: 'daily_news' };
  }
  if (includesAny(normalized, JUST_CHAT_KEYWORDS)) {
    return { isCasual: true, topic: 'just_chat' };
  }

  return { isCasual: false, topic: null };
}
