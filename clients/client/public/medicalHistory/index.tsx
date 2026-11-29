import {compose} from "redux";
import {useState} from "react";
import {useSearchParams} from "react-router-dom";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {usePortalTitle} from "@coreModule/clients/portal/shared/portalTitle.ts";
import FormStatus from "@coreModule/clients/portal/shared/formStatus.tsx";
import MedicalHistoryQuestionnaire, {type MedicalHistoryAnswers} from "@dentalClinicModule/components/custom/forms/medicalHistoryQuestionnaire.tsx";
import type {HistoryLinkResponse, HistoryLinkSavedResponse} from "armonia/src/modules/dentalClinic/api/dentalClinic/public/clinicStorefront/clinicStorefront.response.types.ts";

const OPEN_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/clinicStorefront/medicalHistory/open"};
const SAVE_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/clinicStorefront/medicalHistory"};

/**
 * The medical history questionnaire a clinic emailed a patient (TD-B295): no account needed, the link is the key and
 * works once. It shows nothing the patient answered before; the answers go straight to their folder at the clinic.
 */
function MedicalHistoryLinkPage({resolveLanguageKey}: WithLanguageType) {
    const [params] = useSearchParams();
    const token = params.get("token") ?? "";
    usePortalTitle(resolveLanguageKey("title"));
    const opened = useHttpRequest<HistoryLinkResponse>(OPEN_REQUEST, {token}, token ? 1 : 0, true);
    const [answers, setAnswers] = useState<{body: Record<string, unknown>; count: number}>({body: {}, count: 0});
    const [saved, setSaved] = useState(false);
    const save = useHttpRequest<HistoryLinkSavedResponse>(SAVE_REQUEST, answers.body, answers.count, true, {success: () => setSaved(true)});

    const who = opened.data?.data;
    return (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-8">
            <h1 className="font-display text-3xl font-bold tracking-tight">{resolveLanguageKey("title")}</h1>
            {!token || (opened.error && !opened.loading) ? (
                <FormStatus tone="error">{resolveLanguageKey("linkInvalid")}</FormStatus>
            ) : saved ? (
                <FormStatus tone="success">{resolveLanguageKey("saved").replace("{clinic}", who?.clinicName ?? "")}</FormStatus>
            ) : who ? (
                <section className="flex flex-col gap-4 rounded-2xl border p-5 sm:p-6">
                    <p className="text-sm">{resolveLanguageKey("greeting").replace("{name}", who.firstName).replace("{clinic}", who.clinicName)}</p>
                    <MedicalHistoryQuestionnaire
                        intro={resolveLanguageKey("intro").replace("{clinic}", who.clinicName)}
                        submitLabel={resolveLanguageKey("send")}
                        saving={save.loading}
                        failed={!!save.error}
                        onSubmit={(given: MedicalHistoryAnswers) => setAnswers((current) => ({body: {token, ...given}, count: current.count + 1}))}
                        onCancel={() => window.history.back()}
                    />
                </section>
            ) : null}
        </div>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/client/public/medicalHistory/index.tsx"))(MedicalHistoryLinkPage);
