import {compose} from "redux";
import {DEFAULT_DECIMAL_PLACES, subtractMoney} from "armonia/src/modules/core/helpers/money.ts";
import {useMemo, useState} from "react";
import {toast} from "sonner";
import {IconCircle, IconCircleCheck, IconLock} from "@tabler/icons-react";
import {loadStripe} from "@stripe/stripe-js";
import {Elements, PaymentElement, useElements, useStripe} from "@stripe/react-stripe-js";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {formatPlanAmount} from "@dentalClinicModule/components/custom/plans/planAmount.ts";
import {Badge} from "@coreModule/components/ui/badge.tsx";
import {Button} from "@coreModule/components/ui/button.tsx";
import type {
    PatientDepositPaymentResponse,
    PatientPlan,
} from "armonia/src/modules/dentalClinic/api/dentalClinic/public/patientPortal/patientPortal.response.types.ts";

const PAY_DEPOSIT_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/patientPortal/payDeposit"};

type Props = WithLanguageType & {
    plan: PatientPlan;
    /** Card payments can be taken on this platform. */
    onlinePayment: boolean;
    /** Name the quote in the heading: more than one plan of the case was accepted. */
    showNumber?: boolean;
    /** The payment went through: the plan should reload (the clinic's records follow shortly). */
    onPaid: () => void;
};

type CardFormProps = Pick<WithLanguageType, "resolveLanguageKey"> & {clientSecret: string; onPaid: () => void};

/** Card entry for the deposit. Rendered inside Stripe `<Elements>`. */
function CardForm({clientSecret, onPaid, resolveLanguageKey}: CardFormProps) {
    const stripe = useStripe();
    const elements = useElements();
    const [submitting, setSubmitting] = useState(false);

    async function handlePay() {
        if (!stripe || !elements) return;
        setSubmitting(true);
        try {
            // A previous attempt may already have been charged — never charge twice.
            const {paymentIntent} = await stripe.retrievePaymentIntent(clientSecret);
            if (paymentIntent?.status === "succeeded" || paymentIntent?.status === "processing") {
                onPaid();
                return;
            }
            const result = await stripe.confirmPayment({
                elements,
                confirmParams: {return_url: window.location.href},
                redirect: "if_required",
            });
            if (result.error) {
                toast.error(result.error.message ?? String(resolveLanguageKey("payFailed")));
                return;
            }
            onPaid();
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="flex flex-col gap-4">
            <PaymentElement />
            <Button type="button" onClick={() => void handlePay()} disabled={!stripe || submitting}>
                <IconLock className="h-4 w-4" aria-hidden />
                {resolveLanguageKey(submitting ? "processing" : "pay")}
            </Button>
        </div>
    );
}

/** An IBAN as people read it, in groups of four. */
function groupedIban(iban: string): string {
    return iban.replace(/(.{4})(?=.)/g, "$1 ");
}

/**
 * The accepted plan's money: what was paid, what is left, and the deposit by card where it is offered. Without card
 * payments (D190) the deposit is paid at the clinic, or by bank transfer when the clinic gave its account.
 */
function PlanPayment({plan, onlinePayment, onPaid, showNumber = false, resolveLanguageKey}: Props) {
    const [payment, setPayment] = useState<PatientDepositPaymentResponse["data"] | null>(null);
    const [startCount, setStartCount] = useState(0);
    const {loading: starting} = useHttpRequest<PatientDepositPaymentResponse>(PAY_DEPOSIT_REQUEST, {plan: plan._id}, startCount, true, {
        success: (response) => setPayment(response.data),
        error: () => toast.error(String(resolveLanguageKey("payUnavailable"))),
    });
    const publishableKey = payment?.publishableKey;
    const stripePromise = useMemo(() => (publishableKey ? loadStripe(publishableKey) : null), [publishableKey]);
    const money = (amount: number) => formatPlanAmount(plan, amount);
    // Exact, at the currency's precision: no float leftovers like 0.0000001 still due (GLB-08, DT-23).
    const due = Math.max(0, subtractMoney(plan.totals.total, plan.amountPaid, plan.currency?.decimalPlaces ?? DEFAULT_DECIMAL_PLACES));

    const startPayment = () => setStartCount((count) => count + 1);

    return (
        <section className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">
                    {resolveLanguageKey("title").replace("{clinic}", plan.clinic.name)}
                    {/* Which quote this is, when a revised plan was accepted too (TD-F175). */}
                    {showNumber ? <span className="ml-2 text-xs font-normal text-muted-foreground">{plan.number}</span> : null}
                </h3>
                <Badge variant="outline">{resolveLanguageKey(`status.${plan.paymentStatus}`)}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-1 text-sm">
                <dt className="text-muted-foreground">{resolveLanguageKey("total")}</dt>
                <dd className="text-right tabular-nums">{money(plan.totals.total)}</dd>
                {plan.totals.deposit ? (
                    <>
                        <dt className="text-muted-foreground">{resolveLanguageKey("deposit")}</dt>
                        <dd className="text-right tabular-nums">{money(plan.totals.deposit)}</dd>
                    </>
                ) : null}
                <dt className="text-muted-foreground">{resolveLanguageKey("paid")}</dt>
                <dd className="text-right tabular-nums">{money(plan.amountPaid)}</dd>
                <dt className="font-medium">{resolveLanguageKey("due")}</dt>
                <dd className="text-right font-medium tabular-nums">{money(due)}</dd>
            </dl>

            {plan.depositDue > 0 && onlinePayment && !payment ? (
                <Button type="button" className="self-start" onClick={startPayment} disabled={starting}>
                    {resolveLanguageKey("payDeposit").replace("{amount}", money(plan.depositDue))}
                </Button>
            ) : null}
            {plan.depositDue > 0 && !onlinePayment ? (
                <p className="text-sm text-muted-foreground">{resolveLanguageKey("payAtClinic").replace("{amount}", money(plan.depositDue))}</p>
            ) : null}
            {plan.depositDue > 0 && !onlinePayment && plan.bankTransfer ? (
                <div className="flex flex-col gap-2 rounded-md bg-muted p-3">
                    <h4 className="text-sm font-medium">{resolveLanguageKey("bankTitle")}</h4>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        {plan.bankTransfer.holder ? (
                            <>
                                <dt className="text-muted-foreground">{resolveLanguageKey("bankHolder")}</dt>
                                <dd>{plan.bankTransfer.holder}</dd>
                            </>
                        ) : null}
                        <dt className="text-muted-foreground">{resolveLanguageKey("bankIban")}</dt>
                        <dd className="font-mono tabular-nums">{groupedIban(plan.bankTransfer.iban)}</dd>
                        {plan.bankTransfer.bic ? (
                            <>
                                <dt className="text-muted-foreground">{resolveLanguageKey("bankBic")}</dt>
                                <dd className="font-mono">{plan.bankTransfer.bic}</dd>
                            </>
                        ) : null}
                        {plan.bankTransfer.bankName ? (
                            <>
                                <dt className="text-muted-foreground">{resolveLanguageKey("bankName")}</dt>
                                <dd>{plan.bankTransfer.bankName}</dd>
                            </>
                        ) : null}
                        <dt className="text-muted-foreground">{resolveLanguageKey("bankAmount")}</dt>
                        <dd className="tabular-nums">{money(plan.depositDue)}</dd>
                        <dt className="text-muted-foreground">{resolveLanguageKey("bankReference")}</dt>
                        <dd className="font-mono">{plan.bankTransfer.reference}</dd>
                    </dl>
                    <p className="text-xs text-muted-foreground">{resolveLanguageKey("bankHint")}</p>
                </div>
            ) : null}
            {payment && stripePromise ? (
                <Elements stripe={stripePromise} options={{clientSecret: payment.clientSecret}}>
                    <CardForm
                        clientSecret={payment.clientSecret}
                        resolveLanguageKey={resolveLanguageKey}
                        onPaid={() => {
                            setPayment(null);
                            toast.success(String(resolveLanguageKey("paymentReceived")));
                            onPaid();
                        }}
                    />
                </Elements>
            ) : null}
            {due > 0 && plan.depositDue <= 0 ? (
                <p className="text-xs text-muted-foreground">{resolveLanguageKey("restAtClinic")}</p>
            ) : null}
            {/* After accepting, the patient abroad always knows the next step (LV-14). */}
            <div className="flex flex-col gap-2 border-t pt-3">
                <h4 className="text-sm font-medium">{resolveLanguageKey("nextTitle")}</h4>
                <ol className="flex flex-col gap-1.5 text-sm">
                    {plan.totals.deposit ? (
                        <li className="flex gap-2">
                            {plan.depositDue <= 0 ? <IconCircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden /> : <IconCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />}
                            <span className={plan.depositDue <= 0 ? "text-muted-foreground line-through" : undefined}>{resolveLanguageKey("nextDeposit")}</span>
                        </li>
                    ) : null}
                    <li className="flex gap-2">
                        <IconCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span>{resolveLanguageKey("nextDates")}</span>
                    </li>
                    <li className="flex gap-2">
                        <IconCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                        <span>{resolveLanguageKey("nextTrip")}</span>
                    </li>
                </ol>
            </div>
        </section>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/portal/cases/planPayment.tsx"))(PlanPayment);
