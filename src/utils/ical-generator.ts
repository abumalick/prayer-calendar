import {
  CalculationMethod,
  Coordinates,
  PrayerTimes,
  SunnahTimes,
} from "adhan";
import { format, subMonths } from "date-fns";
import Calendar from "./Calendar";
import { PRAYER_NAMES, type Language } from "./prayer-names";

const generateEventIdCreator = (
  date: string,
  latitude: number,
  longitude: number,
  method: string,
) => {
  const hashString = `${method}${latitude}${longitude}${date}`;
  return (prayerName: string) => {
    return btoa(hashString + prayerName);
  };
};

export function isCalculationMethod(
  method: string,
): method is keyof typeof CalculationMethod {
  return method in CalculationMethod;
}

export function createPrayerTimesICal({
  name,
  latitude,
  longitude,
  calculationMethod,
  startDate = subMonths(new Date(), 1),
  daysCount = 365 + 31,
  url,
  includeMiddleOfTheNight = false,
  includeLastThirdOfTheNight = false,
  language = "en",
}: {
  name: string;
  latitude: number;
  longitude: number;
  calculationMethod: keyof typeof CalculationMethod;
  startDate?: Date;
  daysCount?: number;
  url: string;
  includeMiddleOfTheNight?: boolean;
  includeLastThirdOfTheNight?: boolean;
  language?: Language;
}) {
  const names = PRAYER_NAMES[language];
  const calendar = new Calendar(
    "-//prayer-calendar.com///Prayer Calendar 1.1//EN",
    btoa(url),
    name,
    url,
  );
  const coordinates = new Coordinates(latitude, longitude);
  const params = CalculationMethod[calculationMethod]();
  for (let i = 0; i < daysCount; i++) {
    const date = new Date(
      startDate.getFullYear(),
      startDate.getMonth(),
      startDate.getDate() + i,
    );
    const prayerTimes = new PrayerTimes(coordinates, date, params);

    const createEventId = generateEventIdCreator(
      format(date, "yyyy-MM-dd"),
      latitude,
      longitude,
      calculationMethod,
    );
    const timestamp = new Date();
    calendar.addEvent({
      uid: createEventId("Fajr"),
      summary: names.fajr,
      timestamp,
      dateStart: prayerTimes.fajr,
      durationMinutes: 30,
    });
    calendar.addEvent({
      uid: createEventId("Dhuhr"),
      summary: names.dhuhr,
      timestamp,
      dateStart: prayerTimes.dhuhr,
      durationMinutes: 30,
    });
    calendar.addEvent({
      uid: createEventId("Asr"),
      summary: names.asr,
      timestamp,
      dateStart: prayerTimes.asr,
      durationMinutes: 30,
    });
    calendar.addEvent({
      uid: createEventId("Maghrib"),
      summary: names.maghrib,
      timestamp,
      dateStart: prayerTimes.maghrib,
      durationMinutes: 30,
    });
    calendar.addEvent({
      uid: createEventId("Isha"),
      summary: names.isha,
      timestamp,
      dateStart: prayerTimes.isha,
      durationMinutes: 30,
    });
    if (includeMiddleOfTheNight || includeLastThirdOfTheNight) {
      const sunnahTimes = new SunnahTimes(prayerTimes);
      if (includeMiddleOfTheNight)
        calendar.addEvent({
          uid: createEventId("midnight"),
          summary: names.middleOfTheNight,
          timestamp,
          dateStart: sunnahTimes.middleOfTheNight,
          durationMinutes: 5,
        });
      if (includeLastThirdOfTheNight)
        calendar.addEvent({
          uid: createEventId("lastThird"),
          summary: names.lastThirdOfTheNight,
          timestamp,
          dateStart: sunnahTimes.lastThirdOfTheNight,
          durationMinutes: 5,
        });
    }
  }

  return calendar.toString();
}
