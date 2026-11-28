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

function utcDate(date: string): Date {
    const [year, month, day] = date.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
}

/** "Wed 9 Jun" for a local date (no time zone involved). */
export function formatDay(date: string, locale?: string): string {
    return new Intl.DateTimeFormat(locale, {timeZone: "UTC", weekday: "short", day: "numeric", month: "short"}).format(utcDate(date));
}

/** "Tuesday, 27 October" for the hours heading under the day strip. */
export function formatLongDay(date: string, locale?: string): string {
    return new Intl.DateTimeFormat(locale, {timeZone: "UTC", weekday: "long", day: "numeric", month: "long"}).format(utcDate(date));
}

/** "Tue" for a day card. */
export function weekdayShort(date: string, locale?: string): string {
    return new Intl.DateTimeFormat(locale, {timeZone: "UTC", weekday: "short"}).format(utcDate(date));
}

/** "27" for a day card. */
export function dayNumber(date: string): string {
    return String(Number(date.slice(8, 10)));
}

/** An instant as the full local date and time at the clinic. */
export function formatAtClinic(iso: string, timeZone: string, locale?: string): string {
    return new Intl.DateTimeFormat(locale, {timeZone, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit"}).format(new Date(iso));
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
