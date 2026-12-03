export type Lang = "en" | "es";
export type TextSize = "default" | "large" | "xlarge";
export type KioskType = "restaurant" | "grocery" | "clinic" | "bank";

/** Personal fields a kiosk can ask for. Accessibility settings are never in this list: they are always shared. */
export type FieldKey =
  | "name"
  | "dob"
  | "phone"
  | "address"
  | "insurance"
  | "dietary"
  | "loyalty"
  | "emergency";

export interface Prefs {
  voiceGuidance: boolean;
  speechRate: number; // 0.75 | 1 | 1.25
  textSize: TextSize;
  highContrast: boolean;
  language: Lang;
  extraTime: boolean;
  captions: boolean; // show spoken words and sounds as on-screen text
  haptics: boolean;
}

export interface Profile {
  token: string;
  name: string;
  preferredName: string;
  dob: string; // YYYY-MM-DD
  phone: string;
  address: string;
  insurance: { provider: string; memberId: string; groupId: string };
  dietary: string[]; // e.g. ["peanuts"]
  loyalty: { store: string; number: string }[];
  emergency: { name: string; phone: string };
  prefs: Prefs;
  shareRules: Record<KioskType, FieldKey[]>; // used for card taps and as the default selection on phone prompts
  trustedStores: Record<string, FieldKey[]>; // kiosk id -> fields the user chose "Always allow" for
  createdAt: number;
}

export type SessionStatus = "awaiting_approval" | "active" | "done" | "cancelled";

export interface Session {
  station: string;
  kioskId: string;
  token: string;
  via: "phone" | "card";
  status: SessionStatus;
  requested: FieldKey[];
  approved: FieldKey[];
  startedAt: number;
  updatedAt: number;
  summary?: string;
}

/** What the kiosk gets back: settings always, personal fields only once approved. */
export interface SessionView {
  session: Session;
  kiosk: { id: string; name: string; type: KioskType };
  prefs: Prefs;
  greetingName: string;
  shared: Partial<{
    name: string;
    dob: string;
    phone: string;
    address: string;
    insurance: Profile["insurance"];
    dietary: string[];
    loyalty: string;
    emergency: Profile["emergency"];
  }>;
}

export interface Visit {
  id: string;
  token: string;
  kioskId: string;
  kioskName: string;
  kioskType: KioskType;
  place: string;
  via: "phone" | "card";
  time: number;
  fieldsShared: FieldKey[];
  summary: string;
}
