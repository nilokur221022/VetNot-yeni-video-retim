export type VetNotCharacterId =
  | 'VETNOT_CAT_01'
  | 'VETNOT_DOG_01'
  | 'VETNOT_VET_FEMALE_01'
  | 'VETNOT_OWNER_FEMALE_01'
  | 'VETNOT_OWNER_MALE_01';

export type CharacterAngle =
  | 'front'
  | 'frontThreeQuarter'
  | 'sideLeft'
  | 'sideRight'
  | 'rearThreeQuarter'
  | 'back';

export type CharacterExpression =
  | 'neutral'
  | 'curious'
  | 'happy'
  | 'alert'
  | 'playful'
  | 'calm'
  | 'discomfort'
  | 'sleepy'
  | 'sniffing'
  | 'loving'
  | 'concerned'
  | 'explaining';

export type CharacterAnimation =
  | 'idle'
  | 'sit'
  | 'liePurr'
  | 'curledSleep'
  | 'rubStretch'
  | 'crouchHide'
  | 'walk'
  | 'runZoomies'
  | 'stretch'
  | 'sniff'
  | 'petting'
  | 'stopGesture'
  | 'headTilt'
  | 'poopPosture'
  | 'pawPlay'
  | 'explainClinic'
  | 'phoneCall'
  | 'takePhoto'
  | 'pointPanel'
  | 'waveHello'
  | 'thumbsUp'
  | 'crossedArms'
  | 'thinkingChin'
  | 'holdClipboard'
  | 'tremble'
  | 'kneadBlanket'
  | 'kneadLap'
  | 'pawScentCheck'
  | 'scratchPost';

export type DogAppearanceMode = 'naturalQuadruped' | 'anthropomorphicMascot';

export interface CharacterDefinition {
  id: VetNotCharacterId;
  name: string;
  role: string;
  species: 'cat' | 'dog' | 'human';
  consistencyLocked: boolean;
  primaryColors: string[];
  signatureDetails: string[];
  defaultAngle: CharacterAngle;
  supportedModes?: DogAppearanceMode[];
}

export const VETNOT_CHARACTER_REGISTRY: Record<VetNotCharacterId, CharacterDefinition> = {
  VETNOT_CAT_01: {
    id: 'VETNOT_CAT_01',
    name: 'Mırmır (Turuncu Tekir Kedi)',
    role: 'Ana Kedi Karakteri',
    species: 'cat',
    consistencyLocked: true,
    primaryColors: ['#F59E0B', '#C2510A', '#FFF7E6', '#EA580C'],
    signatureDetails: [
      'Referans uyumlu turuncu tekir kürk (#F59E0B), alın M deseni (#C2510A) ve krem göğüs (#FFF7E6)',
      'Turuncu tasma (#EA580C) ve altın zil (#FACC15) kimliği',
      'Oturuş, sırnaşma/sırt kavisi, kıvrılarak uyuma, pati oyunu ve koşu pozları',
      'Soru işareti (?), şaşkınlık (!) ve kızgınlık (X) çizgi roman mimik tepkileri',
    ],
    defaultAngle: 'front',
  },
  VETNOT_DOG_01: {
    id: 'VETNOT_DOG_01',
    name: 'Pati (Mavi-Gri Köpek)',
    role: 'Ana Köpek Karakteri',
    species: 'dog',
    consistencyLocked: true,
    primaryColors: ['#858FA8', '#F9F0DF', '#F49B8C', '#0F766E'],
    signatureDetails: [
      'Cel-shading gölgeli mavi-gri kürk (#858FA8) ve sarkık damla kulaklar (#F49B8C)',
      'Öne uzanan krem burun ve göğüs (#F9F0DF) + turkuaz tasma & altın künye',
      'Çift mod: Doğal dört ayaklı (varsayılan) & Maskot modu',
      'Koklama, baş eğme, titreme, yürüme ve 3 eklemli kuyruk dili',
    ],
    defaultAngle: 'frontThreeQuarter',
    supportedModes: ['naturalQuadruped', 'anthropomorphicMascot'],
  },
  VETNOT_VET_FEMALE_01: {
    id: 'VETNOT_VET_FEMALE_01',
    name: 'Dr. Can / Veteriner Hekim (K3)',
    role: 'Veteriner Hekim (Varsayılan Erkek · Kadın Opsiyonu)',
    species: 'human',
    consistencyLocked: true,
    primaryColors: ['#FFFFFF', '#0D6E7A', '#FCD5B5', '#3B2316'],
    signatureDetails: [
      'Varsayılan görünüm: 1:5.2 oranlı erkek veteriner hekim Dr. Can (kısa kahverengi saç, kalın kaş)',
      'Kadın hekim opsiyonu (vetGender: female): omuz hizası kestane saç, kirpik ve inci küpe',
      'Diz üstüne inen beyaz önlük, turkuaz V-yaka scrub, stetoskop ve muayene panosu',
      'Eski proje uyumluluğu nedeniyle VETNOT_VET_FEMALE_01 kimliği korunur',
    ],
    defaultAngle: 'front',
  },
  VETNOT_OWNER_FEMALE_01: {
    id: 'VETNOT_OWNER_FEMALE_01',
    name: 'Elif (Kadın Evcil Hayvan Sahibi)',
    role: 'Kadın Hayvan Sahibi',
    species: 'human',
    consistencyLocked: true,
    primaryColors: ['#F9734B', '#D85732', '#1B365D', '#FCD5B5'],
    signatureDetails: [
      'Omuz hizasında dalgalı kestane saç, inci küpe ve belirgin kirpikler',
      'Düz renk mercan bisiklet yaka kazak (#F9734B), koyu kot pantolon ve beyaz sneaker (Emre ile uyumlu sade üst)',
      '5 parmaklı çene düşünme, anlatım, okşama (IK) ve dur işareti pozları',
    ],
    defaultAngle: 'frontThreeQuarter',
  },
  VETNOT_OWNER_MALE_01: {
    id: 'VETNOT_OWNER_MALE_01',
    name: 'Emre (Erkek Evcil Hayvan Sahibi)',
    role: 'Erkek Hayvan Sahibi',
    species: 'human',
    consistencyLocked: true,
    primaryColors: ['#0F8B8D', '#1B365D', '#FFFFFF', '#FCD5B5'],
    signatureDetails: [
      'Turkuaz bisiklet yaka kazak (#0F8B8D), koyu kot pantolon ve bağcıklı beyaz sneaker',
      'Dağınık kahverengi saç tutamları ve 5 parmaklı cel-shading el çizimleri',
      'Yürüyüş, başparmak yukarı, okşama (IK), telefonla arama ve fotoğraf çekme pozları',
    ],
    defaultAngle: 'frontThreeQuarter',
  },
};

export const CHARACTER_ANGLES: Array<{ id: CharacterAngle; label: string }> = [
  { id: 'front', label: 'Ön' },
  { id: 'frontThreeQuarter', label: '3/4 Ön' },
  { id: 'sideLeft', label: 'Sol Profil' },
  { id: 'sideRight', label: 'Sağ Profil' },
  { id: 'rearThreeQuarter', label: '3/4 Arka' },
  { id: 'back', label: 'Arka' },
];

export const CHARACTER_EXPRESSIONS: Array<{ id: CharacterExpression; label: string }> = [
  { id: 'neutral', label: 'Nötr' },
  { id: 'curious', label: 'Meraklı' },
  { id: 'happy', label: 'Mutlu' },
  { id: 'alert', label: 'Tetikte / Şaşkın' },
  { id: 'playful', label: 'Oyuncu' },
  { id: 'calm', label: 'Sakin' },
  { id: 'discomfort', label: 'Stres / Ağrı' },
  { id: 'sleepy', label: 'Huzurlu (Kapalı Göz)' },
  { id: 'sniffing', label: 'Koklama' },
  { id: 'loving', label: 'Sevecen' },
  { id: 'concerned', label: 'Endişeli' },
  { id: 'explaining', label: 'Anlatım' },
];
