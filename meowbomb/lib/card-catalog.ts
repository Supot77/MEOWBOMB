import type { CardType } from "./game";

export type CardTone = "danger" | "safe" | "future" | "nope" | "neutral";

export type CardMeta = {
  thai: string;
  english: string;
  description: string;
  tone: CardTone;
  category: string;
  spriteIndex: number;
};

export const CARD_META: Record<CardType, CardMeta> = {
  bomb: {
    thai: "เหมียวระเบิด",
    english: "Exploding Kitten",
    description: "จั่วแล้วต้องใช้ Defuse ไม่อย่างนั้นออกจากเกม",
    tone: "danger",
    category: "อันตราย",
    spriteIndex: 0,
  },
  defuse: {
    thai: "ปลดชนวน",
    english: "Defuse",
    description: "ช่วยชีวิตเมื่อจั่วระเบิด แล้วใส่ระเบิดคืนแบบลับ",
    tone: "safe",
    category: "ป้องกัน",
    spriteIndex: 1,
  },
  attack: {
    thai: "โจมตี",
    english: "Attack",
    description: "จบตา ส่งต่อ 2 เทิร์น และสะสมเทิร์นที่ค้าง",
    tone: "danger",
    category: "โจมตี",
    spriteIndex: 2,
  },
  skip: {
    thai: "ข้ามตา",
    english: "Skip",
    description: "จบหนึ่งเทิร์นโดยไม่จั่ว",
    tone: "neutral",
    category: "เอาตัวรอด",
    spriteIndex: 3,
  },
  favor: {
    thai: "ขอหน่อย",
    english: "Favor",
    description: "เพื่อนที่เลือกให้ไพ่คุณ 1 ใบ โดยเขาเลือกเอง",
    tone: "neutral",
    category: "ชิงไพ่",
    spriteIndex: 4,
  },
  shuffle: {
    thai: "สับให้วุ่น",
    english: "Shuffle",
    description: "สับกองจั่วใหม่ กดสับซ้ำได้หลายครั้ง",
    tone: "neutral",
    category: "ป่วนกอง",
    spriteIndex: 5,
  },
  future: {
    thai: "ส่องอนาคต",
    english: "See the Future",
    description: "ดูไพ่บนสุด 3 ใบแบบลับ",
    tone: "future",
    category: "ข้อมูล",
    spriteIndex: 6,
  },
  nope: {
    thai: "ไม่ให้!",
    english: "Nope",
    description: "ยกเลิกแอคชั่น หรือโต้ Nope อีกใบ",
    tone: "nope",
    category: "ขัดขวาง",
    spriteIndex: 7,
  },
  cat1: {
    thai: "แมวทาโก้",
    english: "Tacocat",
    description: "จับคู่เพื่อขโมย หรือสามใบเพื่อขอไพ่ระบุชื่อ",
    tone: "neutral",
    category: "แมวคอมโบ",
    spriteIndex: 8,
  },
  cat2: {
    thai: "แมวแตงโม",
    english: "Cattermelon",
    description: "ใช้เป็นคอมโบกับไพ่ชื่อเดียวกัน",
    tone: "neutral",
    category: "แมวคอมโบ",
    spriteIndex: 9,
  },
  cat3: {
    thai: "แมวสายรุ้ง",
    english: "Rainbow Cat",
    description: "ใช้เป็นคอมโบกับไพ่ชื่อเดียวกัน",
    tone: "neutral",
    category: "แมวคอมโบ",
    spriteIndex: 10,
  },
  cat4: {
    thai: "แมวมันฝรั่ง",
    english: "Potato Cat",
    description: "ใช้เป็นคอมโบกับไพ่ชื่อเดียวกัน",
    tone: "neutral",
    category: "แมวคอมโบ",
    spriteIndex: 11,
  },
  cat5: {
    thai: "แมวเครา",
    english: "Beard Cat",
    description: "ใช้เป็นคอมโบกับไพ่ชื่อเดียวกัน",
    tone: "neutral",
    category: "แมวคอมโบ",
    spriteIndex: 12,
  },
  alter_future: {
    thai: "เปลี่ยนอนาคต",
    english: "Alter the Future",
    description: "ดูไพ่บนสุด 3 ใบ จัดลำดับใหม่แล้วกดยืนยัน",
    tone: "future",
    category: "การ์ดเสริม",
    spriteIndex: 6,
  },
  targeted_attack: {
    thai: "ล็อกเป้าโจมตี",
    english: "Targeted Attack",
    description: "เลือกคนรับ 2 เทิร์น ใช้พร้อม Attack เป็น 4 เทิร์น",
    tone: "danger",
    category: "การ์ดเสริม",
    spriteIndex: 2,
  },
  draw_bottom: {
    thai: "จั่วจากใต้กอง",
    english: "Draw from the Bottom",
    description: "จั่วไพ่ล่างสุด 1 ใบแล้วจบหนึ่งเทิร์น ถ้าเจอระเบิดต้องใช้ Defuse",
    tone: "safe",
    category: "การ์ดเสริม",
    spriteIndex: 3,
  },
};

export type AvatarChoice = {
  id: string;
  label: string;
  shortLabel: string;
  spriteIndex: number;
};

export const AVATAR_CHOICES: AvatarChoice[] = [
  { id: "cat1", label: "แมวทาโก้", shortLabel: "ทาโก้", spriteIndex: 8 },
  { id: "cat2", label: "แมวแตงโม", shortLabel: "แตงโม", spriteIndex: 9 },
  { id: "cat3", label: "แมวสายรุ้ง", shortLabel: "สายรุ้ง", spriteIndex: 10 },
  { id: "cat4", label: "แมวมันฝรั่ง", shortLabel: "มันฝรั่ง", spriteIndex: 11 },
  { id: "cat5", label: "แมวเครา", shortLabel: "เครา", spriteIndex: 12 },
  { id: "defuse", label: "แมวช่างซ่อม", shortLabel: "ช่างซ่อม", spriteIndex: 1 },
  { id: "skip", label: "แมวสเกตบอร์ด", shortLabel: "สเกต", spriteIndex: 3 },
  { id: "future", label: "แมวหมอดู", shortLabel: "หมอดู", spriteIndex: 6 },
];

export function resolveAvatarChoice(raw?: string): AvatarChoice {
  return (
    AVATAR_CHOICES.find((item) => item.id === raw) ?? AVATAR_CHOICES[0]
  );
}

export function getCardArtIndex(type: string): number {
  if (type === "back") return 13;
  if (type === "winner") return 14;
  if (type === "party") return 15;
  return CARD_META[type as CardType]?.spriteIndex ?? 0;
}

export function getCardMeta(type: string): CardMeta {
  return (
    CARD_META[type as CardType] ?? {
      thai: type,
      english: type,
      description: "",
      tone: "neutral",
      category: "ไพ่",
      spriteIndex: 13,
    }
  );
}
