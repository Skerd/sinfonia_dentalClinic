import type {TreatmentPlan} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/treatmentPlan/treatmentPlan.dto.ts";

/**
 * Who a quote is for: the patient folder's name, else the request's (masked, "Nina W.", until the patient shares their
 * contact). Empty for a quote with neither (LV-11).
 */
export function planPersonName(plan: Pick<TreatmentPlan, "patient" | "inquiry">): string {
    if (plan.patient) return `${plan.patient.firstName} ${plan.patient.lastName}`.trim();
    const contact = plan.inquiry?.contact;
    return contact ? `${contact.firstName} ${contact.lastName ?? ""}`.trim() : "";
}
