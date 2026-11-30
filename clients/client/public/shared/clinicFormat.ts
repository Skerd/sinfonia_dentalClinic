import {formatDate} from "@coreModule/helpers/general/dateTime.ts";
import type {ResolveLanguageKey} from "@coreModule/helpers/hocs/withLanguage.tsx";
import type {ClinicServicePriceType} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/clinicService/clinicService.schema-def.ts";

/** "CHF 120", "from CHF 80", "CHF 650 per tooth", "Price on request" or "Free", as the clinic chose to show it. */
export function priceLabel(
    service: {priceType: ClinicServicePriceType; price?: number; perTooth?: boolean},
    formatMoney: (amount: number | undefined) => string,
    resolveLanguageKey: ResolveLanguageKey,
): string {
    const unit = service.perTooth ? ` ${resolveLanguageKey("perTooth")}` : "";
    switch (service.priceType) {
        case "fixed": return `${formatMoney(service.price)}${unit}`;
        case "from": return `${resolveLanguageKey("priceFrom")} ${formatMoney(service.price)}${unit}`;
        case "free": return String(resolveLanguageKey("priceFree"));
        default: return String(resolveLanguageKey("priceOnRequest"));
    }
}

// A calendar day (no time zone involved) is formatted at noon UTC in UTC, so it is that day everywhere.
const atNoonUtc = (date: string) => `${date}T12:00:00Z`;

/** "Wed 9 Jun" for a local date, in the app's language (GLB-09: through core formatDate, which names days and months
 * from dayjs when the browser has no date data for the language, e.g. Albanian in Chrome). */
export function formatDay(date: string): string {
    return formatDate(atNoonUtc(date), {timeZone: "UTC", format: {weekday: "short", day: "numeric", month: "short"}});
}

/** "Tuesday, 27 October" for the hours heading under the day strip. */
export function formatLongDay(date: string): string {
    return formatDate(atNoonUtc(date), {timeZone: "UTC", format: {weekday: "long", day: "numeric", month: "long"}});
}

/** "Tue" for a day card. */
export function weekdayShort(date: string): string {
    return formatDate(atNoonUtc(date), {timeZone: "UTC", format: {weekday: "short"}});
}

/** "27" for a day card. */
export function dayNumber(date: string): string {
    return String(Number(date.slice(8, 10)));
}

/** An instant as the full local date and time at the clinic. */
export function formatAtClinic(iso: string, timeZone: string): string {
    return formatDate(iso, {timeZone, format: {weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"}});
}

/** Language codes ("sq", "en", "it") as names in the visitor's language ("Albanian · English · Italian"); an unknown code stays as typed. */
export function languageNames(codes: readonly string[]): string {
    let names: Intl.DisplayNames | null = null;
    try {
        names = new Intl.DisplayNames([document.documentElement.lang || "en"], {type: "language"});
    } catch {
        names = null;
    }
    return codes.map((code) => {
        try {
            return names?.of(code) ?? code;
        } catch {
            return code;
        }
    }).join(" · ");
}
