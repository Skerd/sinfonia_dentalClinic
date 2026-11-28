import {compose} from "redux";
import {useEffect, useMemo, useState} from "react";
import {IconChevronLeft, IconChevronRight} from "@tabler/icons-react";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {Button} from "@coreModule/components/ui/button.tsx";
import {cn} from "@coreModule/components/lib/utils.ts";
import {addCalendarDays, companyToday, formatDate} from "@coreModule/helpers/general/dateTime.ts";
import {useCompanyTimeZone} from "@coreModule/helpers/hooks/useCompanyTimeZone.ts";
import type {ClinicSlotsResponse} from "armonia/src/modules/dentalClinic/api/dentalClinic/public/clinicStorefront/clinicStorefront.response.types.ts";
import type {SelectResponse} from "armonia/src/modules/core/types/shared.types.ts";

const SLOTS_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/clinicDay/slots"};
const DENTISTS_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/practitioner/select", cache: true};
const DAYS = 7;
/** "Mon, 30 Nov": a day of the coming week. */
const WEEKDAY_DATE: Intl.DateTimeFormatOptions = {weekday: "short", day: "numeric", month: "short"};
/** Times shown per day before "more". */
const SHOWN_PER_DAY = 12;

export type PickedSlot = {date: string; time: string; practitioner: string};

type Props = WithLanguageType & {
    service?: string;
    location?: string;
    /** Only this dentist's times; empty lists every dentist who does the treatment there, each time naming them. */
    practitioner?: string;
    /** The first day shown (a local date); the company's today when empty (GLB-09). */
    fromDate?: string;
    selected?: {date?: string; time?: string};
    onPick: (slot: PickedSlot) => void;
};

/**
 * The next free times for a treatment at a location, a week at a time (DS-07): click one to book or move there. Built
 * on the online booking's slot engine with the staff rules; the server checks the time again when saving.
 */
function FreeSlotPicker({service, location, practitioner, fromDate, selected, onPick, resolveLanguageKey}: Props) {
    const companyZone = useCompanyTimeZone();
    const start = fromDate || companyToday(companyZone);
    const [from, setFrom] = useState(start);
    useEffect(() => setFrom(start), [start]);
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (service && location && from) setCount((current) => current + 1);
    }, [service, location, practitioner, from]);
    const slots = useHttpRequest<ClinicSlotsResponse>(SLOTS_REQUEST, {service, location, ...(practitioner ? {practitioner} : {}), fromDate: from, days: DAYS}, count);
    const dentists = useHttpRequest<SelectResponse>(DENTISTS_REQUEST, {page: 1, limit: 100}, practitioner ? 0 : 1);
    const names = useMemo(() => new Map((dentists.data?.data ?? []).map(({value, label}) => [String(value), String(label)])), [dentists.data]);
    const [expanded, setExpanded] = useState<string | null>(null);

    if (!service || !location) return <p className="text-sm text-muted-foreground">{resolveLanguageKey("pickFirst")}</p>;
    const days = (slots.data?.data.days ?? []).filter((day) => day.slots.length);

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{resolveLanguageKey("title")}</p>
                <span className="flex gap-1">
                    <Button type="button" size="icon" variant="ghost" aria-label={String(resolveLanguageKey("earlier"))} onClick={() => setFrom((current) => addCalendarDays(current, -DAYS))}>
                        <IconChevronLeft className="size-4" />
                    </Button>
                    <Button type="button" size="icon" variant="ghost" aria-label={String(resolveLanguageKey("later"))} onClick={() => setFrom((current) => addCalendarDays(current, DAYS))}>
                        <IconChevronRight className="size-4" />
                    </Button>
                </span>
            </div>
            {slots.data && !days.length ? <p className="text-sm text-muted-foreground">{resolveLanguageKey("noneThisWeek")}</p> : null}
            {days.map((day) => {
                const shown = expanded === day.date ? day.slots : day.slots.slice(0, SHOWN_PER_DAY);
                return (
                    <div key={day.date} className="flex flex-col gap-1">
                        <p className="text-xs text-muted-foreground">{formatDate(day.date, {format: WEEKDAY_DATE, timeZone: "UTC"})}</p>
                        <div className="flex flex-wrap gap-1">
                            {shown.flatMap((slot) => (practitioner ? [practitioner] : slot.practitioners).map((dentist) => {
                                const picked = selected?.date === day.date && selected?.time === slot.time;
                                return (
                                    <Button
                                        key={`${slot.time}-${dentist}`}
                                        type="button"
                                        size="sm"
                                        variant={picked ? "default" : "outline"}
                                        className={cn("h-7 px-2 tabular-nums", !practitioner && "max-w-56")}
                                        onClick={() => onPick({date: day.date, time: slot.time, practitioner: dentist})}
                                    >
                                        {slot.time}{practitioner ? "" : ` · ${names.get(dentist) ?? ""}`}
                                    </Button>
                                );
                            }))}
                            {day.slots.length > SHOWN_PER_DAY && expanded !== day.date ? (
                                <Button type="button" size="sm" variant="ghost" className="h-7 px-2" onClick={() => setExpanded(day.date)}>{resolveLanguageKey("more")}</Button>
                            ) : null}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/components/custom/booking/freeSlotPicker.tsx"))(FreeSlotPicker);
