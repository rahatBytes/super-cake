import type { Occasion, OrderStatus, Settings } from "./types";

/** Max review photos per order (shared by the form and the uploader). */
export const MAX_REVIEW_PHOTOS = 4;

/** Max images per cake (shared by the admin form, uploader and validator). */
export const MAX_CAKE_IMAGES = 8;

export const SITE = {
  name: "Super Cake",
  tagline: "Custom Cakes for Every Celebration",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://supercake.example.com",
  description:
    "Super Cake — custom cakes for birthday, anniversary, occasion & gifts. Order fresh cakes online with cash on delivery or bKash payment in Bangladesh.",
  locale: "bn_BD",
};

/** Human-readable payment method labels (dashboard, tracking, receipts). */
export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  cod: "Cash on Delivery",
  bkash: "bKash",
  paystation: "PayStation (কার্ড/ওয়ালেট)",
};

export const OCCASIONS: { value: Occasion; label: string; bn: string; emoji: string; hint: string }[] = [
  { value: "birthday", label: "Birthday", bn: "জন্মদিন", emoji: "🎂", hint: "Happy Birthday cakes" },
  { value: "anniversary", label: "Anniversary", bn: "বিবাহ বার্ষিকী", emoji: "💍", hint: "Romantic anniversary cakes" },
  { value: "occasion", label: "Occasion", bn: "অনুষ্ঠান", emoji: "🎉", hint: "Eid, success, milestones" },
  { value: "gift", label: "Gift", bn: "উপহার", emoji: "🎁", hint: "Surprise someone special" },
  { value: "others", label: "Others", bn: "অন্যান্য", emoji: "✨", hint: "Anything else" },
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; bn: string; color: string; step: number }
> = {
  pending: { label: "Pending", bn: "অপেক্ষমাণ", color: "bg-amber-500/15 text-amber-600 dark:text-amber-400", step: 1 },
  confirmed: { label: "Confirmed", bn: "নিশ্চিত", color: "bg-blue-500/15 text-blue-600 dark:text-blue-400", step: 2 },
  baking: { label: "Baking", bn: "তৈরি হচ্ছে", color: "bg-violet-500/15 text-violet-600 dark:text-violet-400", step: 3 },
  out_for_delivery: { label: "Out for Delivery", bn: "পাঠানো হয়েছে", color: "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400", step: 4 },
  delivered: { label: "Delivered", bn: "পৌঁছেছে", color: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400", step: 5 },
  completed: { label: "Completed", bn: "সম্পন্ন", color: "bg-emerald-600/15 text-emerald-700 dark:text-emerald-400", step: 5 },
  cancelled: { label: "Cancelled", bn: "বাতিল", color: "bg-rose-500/15 text-rose-600 dark:text-rose-400", step: 0 },
};

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "pending",
  "confirmed",
  "baking",
  "out_for_delivery",
  "delivered",
  "completed",
];

export const WEIGHTS = [0.5, 1, 2, 3, 4, 5] as const;
/** Custom cake allows up to 5 lb (regular catalog cakes stay ½–3 lb). */
export const CUSTOM_WEIGHTS = WEIGHTS;

export const WEIGHT_LABEL: Record<number, string> = {
  0.5: "½ Pound",
  1: "1 Pound",
  2: "2 Pounds",
  3: "3 Pounds",
  4: "4 Pounds",
  5: "5 Pounds",
};

/** Minimum calendar days between order placement and delivery (Dhaka). */
export const MIN_DELIVERY_LEAD_DAYS = 2;

export const DELIVERY_SLOTS = [
  { value: "morning", label: "Morning (9am – 12pm)" },
  { value: "afternoon", label: "Afternoon (12pm – 4pm)" },
  { value: "evening", label: "Evening (4pm – 8pm)" },
  { value: "night", label: "Night (8pm – 10pm)" },
];

export const CATEGORIES = [
  "Chocolate",
  "Vanilla",
  "Red Velvet",
  "Black Forest",
  "Fruit",
  "Cheesecake",
  "Cup Cake",
  "Custom",
];

export const FLAVORS = [
  "Chocolate Truffle",
  "Vanilla Cream",
  "Red Velvet",
  "Butterscotch",
  "Oreo",
  "Strawberry",
  "Pineapple",
  "Mango",
];

export const DEFAULT_SETTINGS: Settings = {
  store_name: "Super Cake",
  tagline: "Custom Cakes for Every Celebration",
  phone: "+880 1700-000000",
  whatsapp_phone: "8801700000000",
  email: "hello@supercake.com",
  address: "Dhaka, Bangladesh",
  bkash_number: "01700-000000",
  delivery_charge: 80,
  free_delivery_min: 2000,
  free_delivery_enabled: false,
  cod_enabled: true,
  bkash_enabled: true,
  notification_sound_enabled: true,
  notification_sound_volume: 50,
  notification_sounds: {
    order: { enabled: true, volume: 50, url: null },
    payment: { enabled: true, volume: 50, url: null },
    review: { enabled: true, volume: 50, url: null },
  },
  extra_tier_fee: 300,
  syrup_prices: { none: 0, vanilla: 100, chocolate: 120, strawberry: 120, coffee: 130, honey: 150, rose: 140 },
  crown_prices: { none: 0, sprinkles: 150, pearls: 250, macarons: 450, flowers: 550 },
  custom_options: {
    tiers: true,
    shape: true,
    finish: true,
    crown: true,
    syrup: true,
    message: true,
    font: true,
    message_color: true,
  },
};

/** WhatsApp Cloud API (Meta) — configured via env */
export const WHATSAPP = {
  token: process.env.WHATSAPP_TOKEN || "",
  phoneId: process.env.WHATSAPP_PHONE_ID || "",
  from: process.env.WHATSAPP_FROM_NUMBER || "",
  wabaId: process.env.WHATSAPP_WABA_ID || "",
  verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || "",
  appSecret: process.env.WHATSAPP_APP_SECRET || "",
  /**
   * Owner's own number for new-order alerts. Empty → `settings.whatsapp_phone`
   * (the public number), which is what the store already had.
   */
  adminPhone: process.env.WHATSAPP_ADMIN_PHONE || "",
  /**
   * Meta Commerce catalog connected to this WhatsApp account. Required for
   * catalog sync and for accepting `type: "order"` webhooks; everything else
   * works without it.
   */
  catalogId: process.env.WHATSAPP_CATALOG_ID || "",
  /** Google product category pushed with every catalog item. */
  catalogCategory:
    process.env.WHATSAPP_CATALOG_CATEGORY || "Food & Beverage > Baked Goods > Cakes & Pastries",
  /** ISO 4217 currency of the catalog (Meta rejects a mismatched price). */
  catalogCurrency: process.env.WHATSAPP_CATALOG_CURRENCY || "BDT",
  templatesEnabled: process.env.WHATSAPP_TEMPLATES_ENABLED === "true",
  templateLang: process.env.WHATSAPP_TEMPLATE_LANG || "bn",
  automationEnabled: process.env.WHATSAPP_AUTOMATION_ENABLED !== "false",
  cronSecret: process.env.CRON_SECRET || "",
};

/** Names must match the templates approved in Meta WhatsApp Manager. */
export const WHATSAPP_TEMPLATES = {
  orderConfirmation: "order_confirmation",
  orderStatusUpdate: "order_status_update",
  newOrderAdmin: "new_order_admin",
  orderReviewRequest: "order_review_request",
  abandonedCart: "abandoned_cart",
  birthdayWish: "birthday_wish",
  anniversaryWish: "anniversary_wish",
} as const;
