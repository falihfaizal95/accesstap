import type { FieldKey, KioskType } from "./types";

export interface KioskConfig {
  id: string;
  type: KioskType;
  name: string;
  place: string;
  tagline: string;
  brand: string; // brand color (hex)
  icon: string; // emoji used as a simple logo
  requests: FieldKey[];
  /** Why the kiosk wants each field: shown to the user on the phone before they approve. */
  reasons: Partial<Record<FieldKey, string>>;
}

export const KIOSKS: KioskConfig[] = [
  {
    id: "burgerhub",
    type: "restaurant",
    name: "BurgerHub",
    place: "BurgerHub · Broad St, Athens",
    tagline: "Order here",
    brand: "#E4572E",
    icon: "🍔",
    requests: ["name", "dietary"],
    reasons: {
      name: "To call your name when the order is ready",
      dietary: "To warn you about menu items with your allergens",
    },
  },
  {
    id: "freshmart",
    type: "grocery",
    name: "FreshMart",
    place: "FreshMart · Self-checkout lane 4",
    tagline: "Self-checkout",
    brand: "#2E8B57",
    icon: "🛒",
    requests: ["loyalty"],
    reasons: { loyalty: "To apply your FreshMart Rewards savings" },
  },
  {
    id: "riverside",
    type: "clinic",
    name: "Riverside Clinic",
    place: "Riverside Family Clinic · Front desk",
    tagline: "Patient check-in",
    brand: "#2563EB",
    icon: "🏥",
    requests: ["name", "dob", "insurance", "phone"],
    reasons: {
      name: "To find your appointment",
      dob: "To confirm it's really you",
      insurance: "To bill your visit to your insurance",
      phone: "To text you when the doctor is ready",
    },
  },
  {
    id: "peachbank",
    type: "bank",
    name: "Peach State Bank",
    place: "Peach State Bank · ATM",
    tagline: "ATM",
    brand: "#C2410C",
    icon: "🏦",
    requests: [],
    reasons: {},
  },
];

export const KIOSK_TYPES: { type: KioskType; label: string; icon: string }[] = [
  { type: "restaurant", label: "Restaurants", icon: "🍔" },
  { type: "grocery", label: "Grocery & retail", icon: "🛒" },
  { type: "clinic", label: "Clinics & pharmacies", icon: "🏥" },
  { type: "bank", label: "Banks & ATMs", icon: "🏦" },
];

export const FIELD_LABELS: Record<FieldKey, string> = {
  name: "Name",
  dob: "Date of birth",
  phone: "Phone number",
  address: "Home address",
  insurance: "Insurance card",
  dietary: "Allergies & dietary needs",
  loyalty: "Store rewards number",
  emergency: "Emergency contact",
};

export const FIELD_LABELS_ES: Record<FieldKey, string> = {
  name: "Nombre",
  dob: "Fecha de nacimiento",
  phone: "Teléfono",
  address: "Dirección",
  insurance: "Tarjeta de seguro",
  dietary: "Alergias y dieta",
  loyalty: "Número de recompensas",
  emergency: "Contacto de emergencia",
};

export function getKiosk(id: string): KioskConfig | undefined {
  return KIOSKS.find((k) => k.id === id);
}

// ---- Task data (hard-coded, as the assignment allows) ----

export interface MenuItem {
  id: string;
  name: string;
  nameEs: string;
  price: number;
  emoji: string;
  allergens: string[];
}

export const MENU: MenuItem[] = [
  { id: "cheeseburger", name: "Cheeseburger", nameEs: "Hamburguesa con queso", price: 8.49, emoji: "🍔", allergens: ["dairy", "gluten"] },
  { id: "chicken", name: "Chicken Sandwich", nameEs: "Sándwich de pollo", price: 7.99, emoji: "🥪", allergens: ["gluten"] },
  { id: "satay", name: "Peanut Satay Bowl", nameEs: "Tazón satay de maní", price: 9.25, emoji: "🥜", allergens: ["peanuts"] },
  { id: "salad", name: "Garden Salad", nameEs: "Ensalada", price: 6.5, emoji: "🥗", allergens: [] },
  { id: "fries", name: "Fries", nameEs: "Papas fritas", price: 3.29, emoji: "🍟", allergens: [] },
  { id: "shake", name: "Vanilla Shake", nameEs: "Batido de vainilla", price: 4.49, emoji: "🥤", allergens: ["dairy"] },
];

export interface GroceryItem {
  id: string;
  name: string;
  nameEs: string;
  price: number;
  emoji: string;
  memberPrice?: number;
}

export const GROCERY: GroceryItem[] = [
  { id: "bananas", name: "Bananas, 2 lb", nameEs: "Plátanos, 2 lb", price: 2.06, emoji: "🍌" },
  { id: "milk", name: "Whole milk, 1 gal", nameEs: "Leche entera, 1 gal", price: 4.29, emoji: "🥛", memberPrice: 3.79 },
  { id: "bread", name: "Wheat bread", nameEs: "Pan integral", price: 3.49, emoji: "🍞" },
  { id: "eggs", name: "Eggs, dozen", nameEs: "Huevos, docena", price: 3.99, emoji: "🥚", memberPrice: 3.29 },
  { id: "coffee", name: "Ground coffee", nameEs: "Café molido", price: 8.99, emoji: "☕", memberPrice: 7.49 },
];

export const APPOINTMENT = { time: "2:30 PM", doctor: "Dr. Priya Patel", room: "Waiting area B", wait: 10 };
export const ATM_BALANCE = 1284.52;
