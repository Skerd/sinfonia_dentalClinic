import {compose} from "redux";
import {DATE_FORMATS, formatDate} from "@coreModule/helpers/general/dateTime.ts";
import {useState} from "react";
import {IconHeartbeat} from "@tabler/icons-react";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {Button} from "@coreModule/components/ui/button.tsx";
import MedicalHistoryQuestionnaire, {type MedicalHistoryAnswers} from "@dentalClinicModule/components/custom/forms/medicalHistoryQuestionnaire.tsx";
import type {PatientCase, PatientCaseResponse} from "armonia/src/modules/dentalClinic/api/dentalClinic/public/patientPortal/patientPortal.response.types.ts";

const MEDICAL_HISTORY_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/patientPortal/medicalHistory"};

type Props = WithLanguageType & {
    patientCase: PatientCase;
    /** The questionnaire was sent: the case comes back with it. */
    onSaved: (updated: PatientCase) => void;
};

/**
 * The medical history for this request, filled in once for every clinic of it: what a dentist
 * must know before quoting implants or surgery. Signed with the patient's typed name.
 */
function CaseMedicalHistory({patientCase, onSaved, resolveLanguageKey}: Props) {
    const sent = patientCase.medicalHistory;
    const [editing, setEditing] = useState(false);
    const [answers, setAnswers] = useState<{body: Record<string, unknown>; count: number}>({body: {}, count: 0});
    const saveRequest = useHttpRequest<PatientCaseResponse>(MEDICAL_HISTORY_REQUEST, answers.body, answers.count, true, {
        success: (response) => {
            onSaved(response.data);
            setEditing(false);
        },
    });

    if (!editing) {
        return (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
                <div className="flex items-start gap-3">
                    <IconHeartbeat size={20} className="mt-0.5 shrink-0 text-muted-foreground" />
                    <div className="flex flex-col">
                        <p className="text-sm font-medium">{resolveLanguageKey("title")}</p>
                        <p className="text-xs text-muted-foreground">
                            {sent
                                ? resolveLanguageKey("sentOn").replace("{date}", formatDate(sent.submittedAt, {format: DATE_FORMATS.longDate}))
                                : resolveLanguageKey("prompt")}
                        </p>
                    </div>
                </div>
                <Button type="button" size="sm" variant={sent ? "outline" : "default"} onClick={() => setEditing(true)}>
                    {resolveLanguageKey(sent ? "update" : "fillIn")}
                </Button>
            </section>
        );
    }

    return (
        <section className="flex flex-col gap-4 rounded-lg border p-4">
            <p className="text-sm font-medium">{resolveLanguageKey("title")}</p>
            <MedicalHistoryQuestionnaire
                previous={sent}
                intro={resolveLanguageKey("intro")}
                submitLabel={resolveLanguageKey("send")}
                saving={saveRequest.loading}
                failed={!!saveRequest.error}
                onSubmit={(given: MedicalHistoryAnswers) => setAnswers((current) => ({body: {requestGroup: patientCase.requestGroup, ...given}, count: current.count + 1}))}
                onCancel={() => setEditing(false)}
            />
        </section>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/portal/cases/caseMedicalHistory.tsx"))(CaseMedicalHistory);
