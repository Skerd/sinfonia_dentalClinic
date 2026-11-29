import {compose} from "redux";
import {DATE_FORMATS, formatDate} from "@coreModule/helpers/general/dateTime.ts";
import {useCallback, useEffect, useState} from "react";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {formatPlanAmount} from "@dentalClinicModule/components/custom/plans/planAmount.ts";
import {Badge} from "@coreModule/components/ui/badge.tsx";
import {Button} from "@coreModule/components/ui/button.tsx";
import type {PatientPlan, PatientPlansResponse} from "armonia/src/modules/dentalClinic/api/dentalClinic/public/patientPortal/patientPortal.response.types.ts";
import AcceptOfferDialog from "./acceptOfferDialog.tsx";
import PlanPayment from "./planPayment.tsx";
import CaseTrips from "./caseTrips.tsx";
import {downloadOfferPdf} from "./patientFiles.ts";
import {Table} from "@coreModule/components/ui/table/table.tsx";

type Props = WithLanguageType & {
    requestGroup: string;
    /** A quote was accepted: the case should reload. */
    onAccepted: () => void;
};

const PLANS_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/patientPortal/plans"};
const MESSAGE_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/patientPortal/message"};


/** Every clinic's quote side by side: price, deposit, trips, days, warranty and brands. */
function CaseOffers({requestGroup, onAccepted, resolveLanguageKey}: Props) {
    const [plansCount, setPlansCount] = useState(0);
    const plansRequest = useHttpRequest<PatientPlansResponse>(PLANS_REQUEST, {requestGroup}, plansCount);
    const plans: PatientPlan[] | null = plansRequest.error ? [] : plansRequest.data?.data ?? null;
    const onlinePayment = plansRequest.data?.onlinePayment ?? false;
    const [open, setOpen] = useState<string | null>(null);
    const [accepting, setAccepting] = useState<PatientPlan | null>(null);

    const load = useCallback(() => setPlansCount((count) => count + 1), []);

    useEffect(() => { load(); }, [load, requestGroup]);

    // Asking a clinic to renew an expired quote is a message in its thread, in the patient's words (DT-05).
    const [asked, setAsked] = useState<string[]>([]);
    const [renewal, setRenewal] = useState<{payload: Record<string, unknown>; count: number; plan: string}>({payload: {}, count: 0, plan: ""});
    const renewalRequest = useHttpRequest(MESSAGE_REQUEST, renewal.payload, renewal.count, true, {
        success: () => setAsked((current) => [...current, renewal.plan]),
    });
    const askForNewQuote = (plan: PatientPlan) => setRenewal((current) => ({
        payload: {inquiry: plan.inquiry, body: String(resolveLanguageKey("newQuoteMessage")).replace("{number}", plan.number)},
        count: current.count + 1,
        plan: plan._id,
    }));

    const shown = (plans ?? []).filter((plan) => plan.status === "sent" || plan.status === "accepted" || plan.status === "expired");
    if (!shown.length) return null;
    // Every accepted plan has its own money: the first quote, then the plan revised after the exam (TD-F175). Newest first.
    const acceptedPlans = shown.filter((plan) => plan.status === "accepted").sort((a, b) => b.number.localeCompare(a.number));
    const accepted = acceptedPlans.at(-1);
    // Once a clinic is chosen only its own later quotes (a revised plan after the exam) can still be accepted (DT-03).
    // A quote past its "valid until" day reads as expired at once, not after the night's expiry run (DT-21).
    const today = new Date().toISOString().slice(0, 10);
    const isExpired = (plan: PatientPlan) => plan.status === "expired" || (plan.status === "sent" && !!plan.validUntil && plan.validUntil < today);
    const fromChosenClinic = (plan: PatientPlan) => !accepted || accepted.clinic._id === plan.clinic._id;
    const canAccept = (plan: PatientPlan) => plan.status === "sent" && !isExpired(plan) && fromChosenClinic(plan);

    return (
        <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">{resolveLanguageKey("title")}</h3>
            <div className="overflow-x-auto rounded-lg border">
                <Table bare className="w-full min-w-[640px] text-sm">
                    <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                        <tr>
                            <th className="px-3 py-2">{resolveLanguageKey("clinic")}</th>
                            <th className="px-3 py-2 text-right">{resolveLanguageKey("total")}</th>
                            <th className="px-3 py-2 text-right">{resolveLanguageKey("deposit")}</th>
                            <th className="px-3 py-2 text-right">{resolveLanguageKey("trips")}</th>
                            <th className="px-3 py-2 text-right">{resolveLanguageKey("days")}</th>
                            <th className="px-3 py-2 text-right">{resolveLanguageKey("warranty")}</th>
                            <th className="px-3 py-2">{resolveLanguageKey("brands")}</th>
                            <th className="px-3 py-2" />
                        </tr>
                    </thead>
                    <tbody>
                        {shown.map((plan) => {
                            const warranty = Math.max(0, ...plan.lines.map((line) => line.warrantyYears ?? 0));
                            const brands = [...new Set(plan.lines.map((line) => line.brand).filter(Boolean))];
                            return (
                                <tr key={plan._id} className="border-t align-top">
                                    <td className="px-3 py-2">
                                        <span className="font-medium">{plan.clinic.name}</span>
                                        {plan.optionLabel ? <span className="block text-xs text-muted-foreground">{plan.optionLabel}</span> : null}
                                        {plan.status === "accepted" ? <Badge className="mt-1">{resolveLanguageKey("accepted")}</Badge> : null}
                                        {isExpired(plan) ? <Badge variant="outline" className="mt-1">{resolveLanguageKey("expired")}</Badge> : null}
                                    </td>
                                    <td className="px-3 py-2 text-right font-medium tabular-nums">{formatPlanAmount(plan, plan.totals.total)}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">{plan.totals.deposit ? formatPlanAmount(plan, plan.totals.deposit) : "—"}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">{plan.phases.length}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">{plan.phases.reduce((sum, phase) => sum + phase.estimatedDays, 0)}</td>
                                    <td className="px-3 py-2 text-right tabular-nums">{warranty ? resolveLanguageKey("years").replace("{years}", String(warranty)) : "—"}</td>
                                    <td className="px-3 py-2 text-xs">{brands.join(", ") || "—"}</td>
                                    <td className="px-3 py-2">
                                        <div className="flex flex-col items-end gap-1">
                                            <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(open === plan._id ? null : plan._id)}>
                                                {resolveLanguageKey(open === plan._id ? "hide" : "details")}
                                            </Button>
                                            {isExpired(plan) && fromChosenClinic(plan) ? (
                                                asked.includes(plan._id)
                                                    ? <span className="text-xs text-muted-foreground">{resolveLanguageKey("newQuoteAsked")}</span>
                                                    : <Button type="button" size="sm" variant="outline" disabled={renewalRequest.loading} onClick={() => askForNewQuote(plan)}>{resolveLanguageKey("askNewQuote")}</Button>
                                            ) : null}
                                            {canAccept(plan) ? (
                                                <Button type="button" size="sm" onClick={() => setAccepting(plan)}>{resolveLanguageKey("accept")}</Button>
                                            ) : null}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </Table>
            </div>

            {acceptedPlans.map((plan) => <PlanPayment key={plan._id} plan={plan} onlinePayment={onlinePayment} onPaid={load} showNumber={acceptedPlans.length > 1} />)}
            {accepted ? <CaseTrips requestGroup={requestGroup} /> : null}

            {shown.filter((plan) => plan._id === open).map((plan) => (
                <div key={plan._id} className="flex flex-col gap-3 rounded-lg border p-4">
                    {plan.phases.map((phase, index) => (
                        <div key={`${phase.title}-${index}`} className="flex flex-col gap-1">
                            <p className="text-sm font-medium">{index + 1}. {phase.title}</p>
                            <p className="text-xs text-muted-foreground">
                                {resolveLanguageKey("phaseSummary").replace("{visits}", String(phase.visits)).replace("{days}", String(phase.estimatedDays))}
                                {index > 0 && phase.minGapDaysAfterPrevious ? ` · ${resolveLanguageKey("phaseGap").replace("{days}", String(phase.minGapDaysAfterPrevious))}` : ""}
                            </p>
                            <ul className="text-sm">
                                {plan.lines.filter((line) => line.phase === index + 1).map((line, row) => (
                                    <li key={`${line.name}-${row}`} className="flex justify-between gap-3 border-t py-1.5">
                                        <span>
                                            {line.name}
                                            <span className="block text-xs text-muted-foreground">
                                                {[line.teeth.length ? `${resolveLanguageKey("teeth")} ${line.teeth.join(", ")}` : "", line.material, line.brand].filter(Boolean).join(" · ")}
                                            </span>
                                        </span>
                                        <span className="shrink-0 tabular-nums">{formatPlanAmount(plan, line.total)}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                    {plan.validUntil ? <p className="text-xs text-muted-foreground">{resolveLanguageKey("validUntil")} {formatDate(`${plan.validUntil}T00:00:00Z`, {format: DATE_FORMATS.longDate, timeZone: "UTC"})}</p> : null}
                    {plan.notes ? <p className="whitespace-pre-line text-sm">{plan.notes}</p> : null}
                    {plan.terms ? <p className="whitespace-pre-line text-xs text-muted-foreground">{plan.terms}</p> : null}
                    <Button type="button" variant="outline" size="sm" className="self-start" onClick={() => downloadOfferPdf(plan)}>{resolveLanguageKey("pdf")}</Button>
                </div>
            ))}

            {accepting ? (
                <AcceptOfferDialog
                    plan={accepting}
                    alreadyChosen={!!accepted && accepted.clinic._id === accepting.clinic._id}
                    onClose={() => setAccepting(null)}
                    onAccepted={() => { setAccepting(null); load(); onAccepted(); }}
                />
            ) : null}
        </section>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/portal/cases/caseOffers.tsx"))(CaseOffers);
