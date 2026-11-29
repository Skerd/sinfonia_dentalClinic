import {compose} from "redux";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import type {Patient} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/patient/patient.dto.ts";

const SEND_LINK_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/patient/sendMedicalHistoryLink"};

type Props = WithLanguageType & {
    patient: Patient;
    onClose: () => void;
};

/** Emails the patient a link to fill in their medical history from home, in one click (TD-B295). */
function SendHistoryLinkAction({patient, onClose}: Props) {
    useHttpRequest<Patient>(SEND_LINK_REQUEST, {_id: patient._id}, 1, true, {success: () => onClose(), error: () => onClose()});
    // Nothing to show: the toast says the email is on its way, or why it is not.
    return null;
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/patients/center/dialogs/sendHistoryLinkAction.tsx"))(SendHistoryLinkAction);
