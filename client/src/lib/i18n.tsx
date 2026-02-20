import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

export type Lang = "ar" | "en";

const translations = {
  ar: {
    login: "تسجيل الدخول",
    loginSubtitle: "أدخل رقم هاتفك لتلقي رمز التحقق",
    phoneNumber: "رقم الهاتف",
    sendOtp: "إرسال رمز التحقق",
    sending: "جارٍ الإرسال...",
    enterOtp: "أدخل رمز التحقق",
    confirmLogin: "تأكيد الدخول",
    verifying: "جارٍ التحقق...",
    changeNumber: "تغيير الرقم",
    otpSent: "تم إرسال رمز التحقق",
    otpSentDesc: "أدخل رمز OTP المرسل إلى هاتفك.",
    sendFailed: "تعذر الإرسال",
    wrongCode: "رمز غير صحيح",
    wrongCodeDesc: "تحقق من الرمز وحاول مرة أخرى.",
    loginSuccess: "تم تسجيل الدخول",
    welcome: "مرحبًا بك!",
    verifyFailed: "تعذر التحقق",
    unknownError: "خطأ غير معروف",

    hello: "مرحبًا،",
    registerNewTrip: "تسجيل رحلة جديدة",
    enterTripQuick: "أدخل بيانات الرحلة بسرعة",
    trips: "الرحلات",
    earnings: "الأرباح",
    recentTrips: "آخر الرحلات",
    viewAll: "عرض الكل",
    noTripsYet: "لم يتم تسجيل رحلات بعد",

    newTrip: "رحلة جديدة",
    invoiceNumber: "رقم الفاتورة *",
    from: "من",
    to: "إلى",
    selectOrigin: "اختر نقطة الانطلاق",
    selectDestination: "اختر الوجهة",
    weightTons: "الوزن (طن)",
    enterWeight: "أدخل الوزن",
    ton: "طن",
    fareAmount: "مبلغ الأجرة (ر.س)",
    enterFare: "أدخل مبلغ الأجرة",
    customerPhone: "رقم هاتف العميل",
    enterCustomerPhone: "05XXXXXXXX",
    purchaseOrder: "أمر الشراء",
    enterPurchaseOrder: "أدخل أمر الشراء",
    tripDate: "التاريخ",
    now: "الآن",
    customDate: "تاريخ محدد",
    saveTrip: "حفظ الرحلة",
    saving: "جارٍ الحفظ...",
    cancel: "إلغاء",
    tripSaved: "تم حفظ الرحلة",
    invoice: "فاتورة:",
    saveFailed: "تعذر الحفظ",
    driverDataUnavailable: "بيانات السائق غير متاحة",
    tryRelogin: "حاول إعادة تسجيل الدخول.",

    tripLog: "سجل الرحلات",
    trip: "رحلة",
    newTripBtn: "رحلة جديدة",
    noTrips: "لا توجد رحلات بعد",
    registerTrip: "تسجيل رحلة",
    loadTripsFailed: "تعذر تحميل الرحلات",

    totalTrips: "عدد الرحلات",
    totalEarnings: "إجمالي الأرباح",
    filterByDate: "تصفية بالتاريخ",
    fromDate: "من (YYYY-MM-DD)",
    toDate: "إلى (YYYY-MM-DD)",
    refresh: "تحديث",
    refreshing: "جارٍ التحديث...",
    loadEarningsFailed: "تعذر تحميل ملخص الأرباح",

    notifications: "الإشعارات",
    unread: "غير مقروء",
    noNotifications: "لا توجد إشعارات",
    loadNotifsFailed: "تعذر تحميل الإشعارات",
    actionFailed: "تعذر التنفيذ",

    fuel: "الوقود",
    fuelLog: "سجل الوقود",
    newFuelRecord: "تسجيل وقود جديد",
    liters: "عدد اللترات",
    enterLiters: "أدخل عدد اللترات",
    pricePerLiter: "سعر اللتر",
    enterPricePerLiter: "أدخل سعر اللتر",
    kilometers: "عدد الكيلومترات",
    enterKilometers: "أدخل عدد الكيلومترات",
    totalCost: "التكلفة الإجمالية",
    saveFuelRecord: "حفظ سجل الوقود",
    fuelSaved: "تم حفظ سجل الوقود",
    noFuelRecords: "لا توجد سجلات وقود بعد",
    loadFuelFailed: "تعذر تحميل سجلات الوقود",
    liter: "لتر",
    km: "كم",
    home: "الرئيسية",
    logout: "خروج",
    driver: "السائق",
    currency: "ر.س",
    loginRequired: "تسجيل الدخول مطلوب",
    loginRequiredDesc: "يرجى تسجيل الدخول برقم الهاتف لإكمال المتابعة.",
    verificationFailed: "تعذر التحقق من الحساب",
    verificationFailedDesc: "حدثت مشكلة أثناء تحميل بيانات السائق. حاول تسجيل الدخول مجددًا.",
    retry: "إعادة المحاولة",
    loading: "جارٍ التحميل...",
    ago: "منذ",
    markRead: "تحديد كمقروء",
    switchToEnglish: "Switch to English",
    switchToArabic: "التبديل إلى العربية",

    offlineMode: "أنت غير متصل بالإنترنت — يمكنك تسجيل الرحلات وسيتم مزامنتها لاحقاً",
    saveOffline: "حفظ بدون إنترنت",
    tripSavedOffline: "تم حفظ الرحلة محلياً",
    tripSavedOfflineDesc: "سيتم رفعها تلقائياً عند عودة الاتصال",
    pendingTrips: "رحلات بانتظار المزامنة",
    syncNow: "مزامنة",
    syncing: "جارٍ المزامنة...",
    syncComplete: "تمت المزامنة",
    tripsSynced: "رحلات تم رفعها بنجاح",
    syncPartialFail: "مزامنة جزئية",
    tripsSyncFailed: "رحلات لم تتم مزامنتها",
    syncFailed: "تعذرت المزامنة",
    dailySummary: "الملخص اليومي",
    sendDailySummary: "إرسال الملخص الآن",
    summarySuccess: "تم إرسال الملخص اليومي",
    summaryFailed: "تعذر إرسال الملخص",
  },
  en: {
    login: "Login",
    loginSubtitle: "Enter your phone number to receive a verification code",
    phoneNumber: "Phone Number",
    sendOtp: "Send OTP",
    sending: "Sending...",
    enterOtp: "Enter verification code",
    confirmLogin: "Confirm Login",
    verifying: "Verifying...",
    changeNumber: "Change Number",
    otpSent: "OTP Sent",
    otpSentDesc: "Enter the OTP sent to your phone.",
    sendFailed: "Failed to send",
    wrongCode: "Wrong Code",
    wrongCodeDesc: "Check the code and try again.",
    loginSuccess: "Logged in",
    welcome: "Welcome!",
    verifyFailed: "Verification failed",
    unknownError: "Unknown error",

    hello: "Hello,",
    registerNewTrip: "Register New Trip",
    enterTripQuick: "Enter trip details quickly",
    trips: "Trips",
    earnings: "Earnings",
    recentTrips: "Recent Trips",
    viewAll: "View All",
    noTripsYet: "No trips recorded yet",

    newTrip: "New Trip",
    invoiceNumber: "Invoice Number *",
    from: "From",
    to: "To",
    selectOrigin: "Select origin",
    selectDestination: "Select destination",
    weightTons: "Weight (Tons)",
    enterWeight: "Enter weight",
    ton: "ton",
    fareAmount: "Fare Amount (SAR)",
    enterFare: "Enter fare amount",
    customerPhone: "Customer Phone",
    enterCustomerPhone: "05XXXXXXXX",
    purchaseOrder: "Purchase Order",
    enterPurchaseOrder: "Enter purchase order",
    tripDate: "Date",
    now: "Now",
    customDate: "Custom Date",
    saveTrip: "Save Trip",
    saving: "Saving...",
    cancel: "Cancel",
    tripSaved: "Trip Saved",
    invoice: "Invoice:",
    saveFailed: "Save failed",
    driverDataUnavailable: "Driver data unavailable",
    tryRelogin: "Please try logging in again.",

    tripLog: "Trip Log",
    trip: "trip",
    newTripBtn: "New Trip",
    noTrips: "No trips yet",
    registerTrip: "Register Trip",
    loadTripsFailed: "Failed to load trips",

    totalTrips: "Total Trips",
    totalEarnings: "Total Earnings",
    filterByDate: "Filter by Date",
    fromDate: "From (YYYY-MM-DD)",
    toDate: "To (YYYY-MM-DD)",
    refresh: "Refresh",
    refreshing: "Refreshing...",
    loadEarningsFailed: "Failed to load earnings",

    notifications: "Notifications",
    unread: "unread",
    noNotifications: "No notifications",
    loadNotifsFailed: "Failed to load notifications",
    actionFailed: "Action failed",

    fuel: "Fuel",
    fuelLog: "Fuel Log",
    newFuelRecord: "New Fuel Record",
    liters: "Liters",
    enterLiters: "Enter liters",
    pricePerLiter: "Price per Liter",
    enterPricePerLiter: "Enter price per liter",
    kilometers: "Kilometers",
    enterKilometers: "Enter kilometers",
    totalCost: "Total Cost",
    saveFuelRecord: "Save Fuel Record",
    fuelSaved: "Fuel Record Saved",
    noFuelRecords: "No fuel records yet",
    loadFuelFailed: "Failed to load fuel records",
    liter: "L",
    km: "km",
    home: "Home",
    logout: "Logout",
    driver: "Driver",
    currency: "SAR",
    loginRequired: "Login Required",
    loginRequiredDesc: "Please log in with your phone number to continue.",
    verificationFailed: "Account Verification Failed",
    verificationFailedDesc: "There was a problem loading driver data. Please try logging in again.",
    retry: "Retry",
    loading: "Loading...",
    ago: "ago",
    markRead: "Mark as read",
    switchToEnglish: "Switch to English",
    switchToArabic: "Switch to Arabic",

    offlineMode: "You are offline — trips will be saved locally and synced later",
    saveOffline: "Save Offline",
    tripSavedOffline: "Trip Saved Locally",
    tripSavedOfflineDesc: "Will be uploaded automatically when connection returns",
    pendingTrips: "trips pending sync",
    syncNow: "Sync",
    syncing: "Syncing...",
    syncComplete: "Sync Complete",
    tripsSynced: "trips uploaded successfully",
    syncPartialFail: "Partial Sync",
    tripsSyncFailed: "trips failed to sync",
    syncFailed: "Sync Failed",
    dailySummary: "Daily Summary",
    sendDailySummary: "Send Summary Now",
    summarySuccess: "Daily summary sent",
    summaryFailed: "Failed to send summary",
  },
} as const;

export type TranslationKey = keyof typeof translations.ar;

type I18nCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
  dir: "rtl" | "ltr";
};

const I18nContext = createContext<I18nCtx>({
  lang: "ar",
  setLang: () => {},
  t: (key) => key,
  dir: "rtl",
});

const STORAGE_KEY = "hemays_lang";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === "en" || stored === "ar") return stored;
    } catch {}
    return "ar";
  });

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {}
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => {
      return translations[lang][key] ?? key;
    },
    [lang],
  );

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.setAttribute("dir", dir);
    document.documentElement.setAttribute("lang", lang);
  }, [dir, lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

export function useT() {
  const { t } = useContext(I18nContext);
  return t;
}
