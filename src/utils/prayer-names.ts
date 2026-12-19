export const PRAYER_NAMES = {
  en: {
    calendar: "Prayer times",
    fajr: "Fajr",
    dhuhr: "Dhuhr",
    asr: "Asr",
    maghrib: "Maghrib",
    isha: "Isha",
    middleOfTheNight: "Middle of the night",
    lastThirdOfTheNight: "Last third of the night starts",
  },
  ar: {
    calendar: "مواقيت الصلاة",
    fajr: "الفجر",
    dhuhr: "الظهر",
    asr: "العصر",
    maghrib: "المغرب",
    isha: "العشاء",
    middleOfTheNight: "منتصف الليل",
    lastThirdOfTheNight: "بداية الثلث الأخير من الليل",
  },
};

export type Language = keyof typeof PRAYER_NAMES;

export const toLanguage = (value: string | null | undefined): Language =>
  value === "ar" ? "ar" : "en";
