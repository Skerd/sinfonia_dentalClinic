import {compose} from "redux";
import {useEffect, useState} from "react";
import type {UseFormReturn} from "react-hook-form";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {formatCurrency} from "@coreModule/helpers/general/numbers.ts";
import {formatDate, DATE_FORMATS} from "@coreModule/helpers/general/dateTime.ts";
import {cn} from "@coreModule/components/lib/utils.ts";
import {DEFAULT_DECIMAL_PLACES} from "armonia/src/modules/core/helpers/money.ts";
import {planTotals} from "armonia/src/modules/dentalClinic/helpers/planTotals.ts";
import type {ClinicInquiry} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/clinicInquiry/clinicInquiry.dto.ts";
import type {ClinicService} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/clinicService/clinicService.dto.ts";
import type {CreateTreatmentPlanFormType} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/treatmentPlan/treatmentPlan.schema-def.ts";

const INQUIRY_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/clinicInquiry/single"};
/** The clinic's currency, as its price list carries it: the quote is in it. */
const PRICE_LIST_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/clinicService", cache: true};

type Props = WithLanguageType & {form: UseFormReturn<CreateTreatmentPlanFormType>};

const amount = (value: unknown) => (value === "" || value === null || value === undefined ? undefined : Number(value));

/**
 * Above the quote form: what the patient asked for (treatments, their words, budget, travel dates, files) beside the
 * quote's running total and deposit, against the budget (LV-08). The totals are the server's own rule (armonia
 * `planTotals`); lines priced from the price list are added when the quote is saved.
 */
function QuoteFormSummary({form, resolveLanguageKey}: Props) {
    const inquiryId = form.watch("inquiry");
    const [inquiryCount, setInquiryCount] = useState(0);
    useEffect(() => {
        if (inquiryId) setInquiryCount((count) => count + 1);
    }, [inquiryId]);
    const inquiryRequest = useHttpRequest<ClinicInquiry>(INQUIRY_REQUEST, {_id: inquiryId}, inquiryCount);
    const inquiry = inquiryId ? inquiryRequest.data : null;
    const priceList = useHttpRequest<{data: ClinicService[]}>(PRICE_LIST_REQUEST, {limit: 1, offset: 0}, 1);
    const currency = priceList.data?.data[0]?.currency;
    const decimals = currency?.decimalPlaces ?? DEFAULT_DECIMAL_PLACES;

    const lines = form.watch("lines") ?? [];
    const priced = lines.filter((line) => amount(line.unitPrice) !== undefined);
    const totals = planTotals(
        priced.map((line) => ({quantity: amount(line.quantity) ?? 0, unitPrice: amount(line.unitPrice) ?? 0, discount: amount(line.discount)})),
        form.watch("depositType") ?? "none",
        amount(form.watch("depositValue")) ?? 0,
        decimals,
    );
    const money = (value: number) => (currency ? formatCurrency(value, currency.abbreviation) : "");
    const budget = inquiry?.budget && inquiry.budgetCurrency ? formatCurrency(inquiry.budget, inquiry.budgetCurrency.abbreviation) : null;
    const overBudget = !!inquiry?.budget && inquiry.budgetCurrency?._id === currency?._id && totals.total > inquiry.budget;
    const travel = [inquiry?.travelFrom, inquiry?.travelTo].filter((date): date is string => !!date).map((date) => formatDate(date, {format: DATE_FORMATS.mediumDate, timeZone: "UTC"})).join(" – ");

    return (
        <section className="grid gap-3 rounded-lg border bg-muted/30 p-3 text-sm sm:grid-cols-[1fr_auto]">
            <div className="flex min-w-0 flex-col gap-1">
                {inquiry ? (
                    <>
                        <p className="font-medium">
                            {resolveLanguageKey("requestFrom").replace("{name}", `${inquiry.contact.firstName} ${inquiry.contact.lastName ?? ""}`.trim())}
                            <span className="ml-2 text-xs text-muted-foreground">{inquiry.number}</span>
                        </p>
                        {inquiry.treatmentsWanted.length ? (
                            <p><span className="text-muted-foreground">{resolveLanguageKey("wants")}: </span>{inquiry.treatmentsWanted.map((category) => resolveLanguageKey(`treatment.${category}`)).join(", ")}</p>
                        ) : null}
                        {inquiry.description ? <p className="line-clamp-3 whitespace-pre-line text-muted-foreground">“{inquiry.description}”</p> : null}
                        <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                            {budget ? <span>{resolveLanguageKey("budget")}: {budget}</span> : null}
                            {travel ? <span>{resolveLanguageKey("travel")}: {travel}</span> : null}
                            <span>{resolveLanguageKey("files").replace("{count}", String(inquiry.files?.length ?? 0))}</span>
                        </p>
                    </>
                ) : (
                    <p className="text-muted-foreground">{resolveLanguageKey("noRequest")}</p>
                )}
            </div>
            <dl className="grid min-w-48 grid-cols-[auto_auto] content-start gap-x-4 gap-y-0.5 tabular-nums">
                <dt className="text-muted-foreground">{resolveLanguageKey("total")}</dt>
                <dd className={cn("text-right font-semibold", overBudget && "text-amber-600 dark:text-amber-400")}>{money(totals.total)}</dd>
                {totals.deposit ? (
                    <>
                        <dt className="text-muted-foreground">{resolveLanguageKey("deposit")}</dt>
                        <dd className="text-right">{money(totals.deposit)}</dd>
                    </>
                ) : null}
                {overBudget ? <dd className="col-span-2 text-right text-xs text-amber-600 dark:text-amber-400">{resolveLanguageKey("overBudget")}</dd> : null}
                {priced.length < lines.length ? <dd className="col-span-2 text-right text-xs text-muted-foreground">{resolveLanguageKey("priceListLater")}</dd> : null}
            </dl>
        </section>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/plans/quoteFormSummary.tsx"))(QuoteFormSummary);
