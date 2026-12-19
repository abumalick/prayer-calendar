import { expect, test } from "bun:test";
import type { APIContext } from "astro";
import { format } from "date-fns";
import { GET } from "~/pages/ical";

const getFeed = async (params: Record<string, string> = {}) => {
  const url = new URL("https://prayer-calendar.com/ical");
  url.search = new URLSearchParams({
    latitude: "48.8566",
    longitude: "2.3522",
    method: "MuslimWorldLeague",
    ...params,
  }).toString();
  const response = await GET({ request: new Request(url) } as APIContext);
  const text = await response.text();
  const values = (key: string) =>
    text
      .split("\r\n")
      .filter((line) => line.startsWith(`${key}:`))
      .map((line) => line.slice(key.length + 1));
  return {
    response,
    titles: [...new Set(values("SUMMARY"))],
    calendarName: values("X-WR-CALNAME")[0],
    eventUids: values("UID").slice(1),
    starts: values("DTSTART"),
  };
};

const ENGLISH = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const ARABIC = ["الفجر", "الظهر", "العصر", "المغرب", "العشاء"];

test("titles are in English without a language", async () => {
  const { titles, calendarName } = await getFeed();
  expect(titles).toEqual(ENGLISH);
  expect(calendarName).toBe("Prayer times");
});

test.each(["fr", "toString", ""])(
  "unknown language %p falls back to English",
  async (lang) => {
    const { response, titles } = await getFeed({ lang });
    expect(response.status).toBe(200);
    expect(titles).toEqual(ENGLISH);
  },
);

test("lang=ar gives Arabic titles and calendar name", async () => {
  const { titles, calendarName } = await getFeed({
    lang: "ar",
    includeMiddleOfTheNight: "1",
    includeLastThirdOfTheNight: "1",
  });
  expect(titles).toEqual([
    ...ARABIC,
    "منتصف الليل",
    "بداية الثلث الأخير من الليل",
  ]);
  expect(calendarName).toBe("مواقيت الصلاة");
});

test("a given calendar name wins over the Arabic default", async () => {
  const { calendarName } = await getFeed({ lang: "ar", name: "Paris" });
  expect(calendarName).toBe("Paris");
});

test("event UIDs are stable and do not depend on the language", async () => {
  const sunnah = {
    includeMiddleOfTheNight: "1",
    includeLastThirdOfTheNight: "1",
  };
  const english = await getFeed(sunnah);
  const arabic = await getFeed({ ...sunnah, lang: "ar" });
  const today = format(new Date(), "yyyy-MM-dd");
  for (const event of ["Fajr", "midnight"])
    expect(english.eventUids).toContain(
      btoa(`MuslimWorldLeague48.85662.3522${today}${event}`),
    );
  expect(arabic.eventUids).toEqual(english.eventUids);
});

test("each sunnah option adds only its own event", async () => {
  const middle = await getFeed({ includeMiddleOfTheNight: "1" });
  expect(middle.titles).toEqual([...ENGLISH, "Middle of the night"]);
  const lastThird = await getFeed({ includeLastThirdOfTheNight: "1" });
  expect(lastThird.titles).toEqual([
    ...ENGLISH,
    "Last third of the night starts",
  ]);
  const [middleStart, lastThirdStart] = [middle.starts[5], lastThird.starts[5]];
  expect(middleStart! < lastThirdStart!).toBe(true);
});

test("the feed declares UTF-8", async () => {
  const { response } = await getFeed();
  expect(response.headers.get("Content-Type")).toBe(
    "text/calendar; charset=utf-8",
  );
});
