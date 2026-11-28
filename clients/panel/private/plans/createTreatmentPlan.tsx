import {IconPlus} from "@tabler/icons-react";
import {createGenericCreatePage} from "@coreModule/components/entityPage/pages/createGenericCreatePage.tsx";
import {createTreatmentPlanFormSchema} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/treatmentPlan/treatmentPlan.form.validators.ts";
import type {CreateTreatmentPlanFormType} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/treatmentPlan/treatmentPlan.schema-def.ts";
import QuoteFormSummary from "@dentalClinicModule/clients/panel/private/plans/quoteFormSummary.tsx";

/** A new quote; opened from a request (`?inquiry=`) or a patient folder (`?patient=`), it answers that one. */
export default createGenericCreatePage<CreateTreatmentPlanFormType>({
    languagePath: "src/modules/dentalClinic/clients/panel/private/plans/createTreatmentPlan.tsx",
    collectionName: "treatmentplans",
    accessModel: "treatmentplans",
    apiUrl: "/api/dentalClinic/treatmentPlan",
    schema: createTreatmentPlanFormSchema,
    defaultValues: () => {
        const params = new URLSearchParams(window.location.search);
        return {
            inquiry: params.get("inquiry") ?? "",
            patient: params.get("patient") ?? "",
            phases: [{title: "", visits: 1, estimatedDays: 5}],
            // No description or price yet: a treatment picked from the price list fills them on save.
            lines: [{phase: 1, kind: "treatment", teeth: [], quantity: 1}],
            depositType: "none",
        };
    },
    submitIcon: <IconPlus />,
    // The request and the running total above the fields: the clinic writes the quote with both in view (LV-08).
    buildFormExtras: () => ({renderChildrenFirst: true}),
    renderChildren: (form) => <QuoteFormSummary form={form} />,
    // The saved draft opens with "Send to the patient" one click away, instead of the inbox (LV-09).
    successPath: (createdId) => (createdId ? `/dentalClinic/plans?open=${createdId}` : -1),
});
