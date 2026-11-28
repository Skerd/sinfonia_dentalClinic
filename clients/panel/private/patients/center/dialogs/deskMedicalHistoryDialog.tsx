import {compose} from "redux";
import {useState} from "react";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle} from "@coreModule/components/ui/dialog.tsx";
import MedicalHistoryQuestionnaire, {type MedicalHistoryAnswers} from "@dentalClinicModule/components/custom/forms/medicalHistoryQuestionnaire.tsx";
import type {Patient} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/patient/patient.dto.ts";

const RECORD_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/patient/recordMedicalHistory"};

type Props = WithLanguageType & {
    patient: Patient;
    onClose: () => void;
    onSaved: (updated: Patient) => void;
};

/**
 * The medical history filled in at the desk with a patient who has no portal account (LV-06): the same questions as
 * the portal, signed with the patient's typed name, saved straight to the folder.
 */
function DeskMedicalHistoryDialog({patient, onClose, onSaved, resolveLanguageKey}: Props) {
    const [answers, setAnswers] = useState<{body: Record<string, unknown>; count: number}>({body: {}, count: 0});
    const saveRequest = useHttpRequest<Patient>(RECORD_REQUEST, answers.body, answers.count, true, {
        success: (updated) => {
            onSaved(updated);
            onClose();
        },
    });

    return (
        <Dialog open onOpenChange={(next) => !saveRequest.loading && !next && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" onOpenAutoFocus={(event) => event.preventDefault()}>
                <DialogHeader>
                    <DialogTitle>{resolveLanguageKey("title")}</DialogTitle>
                    <DialogDescription>{`${patient.firstName ?? ""} ${patient.lastName ?? ""}`.trim()}</DialogDescription>
                </DialogHeader>
                <MedicalHistoryQuestionnaire
                    previous={patient.medicalHistory}
                    intro={resolveLanguageKey("intro")}
                    submitLabel={resolveLanguageKey("save")}
                    saving={saveRequest.loading}
                    failed={!!saveRequest.error}
                    onSubmit={(given: MedicalHistoryAnswers) => setAnswers((current) => ({body: {_id: patient._id, ...given}, count: current.count + 1}))}
                    onCancel={onClose}
                />
            </DialogContent>
        </Dialog>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/patients/center/dialogs/deskMedicalHistoryDialog.tsx"))(DeskMedicalHistoryDialog);
