import {compose} from "redux";
import {useNavigate} from "react-router-dom";
import {IconCalendarPlus, IconFilePlus, IconHeartbeat, IconMailForward, IconPlane} from "@tabler/icons-react";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import {useAccess} from "@coreModule/helpers/hooks/useAccess.ts";
import {DropdownMenuItem} from "@coreModule/components/ui/dropdown-menu.tsx";
import {treatmentPlanCreatePath} from "@dentalClinicModule/clients/panel/private/plans/planPaths.ts";

type Props = WithLanguageType & {
    patientId: string;
    /** Opens the medical history questionnaire, to fill in with the patient at the desk (LV-06). */
    onFillHistory: () => void;
    /** Emails the patient a link to fill it in from home (TD-B295); offered only when the folder has an email. */
    onSendHistoryLink?: () => void;
};

/**
 * What the front desk does next for this patient, from their folder, with the patient already picked (DS-12): book a
 * visit, write a quote, plan a trip, fill in the medical history with them.
 */
function PatientMenu({patientId, onFillHistory, onSendHistoryLink, resolveLanguageKey}: Props) {
    const navigate = useNavigate();
    const appointments = useAccess("appointments");
    const plans = useAccess("treatmentplans");
    const trips = useAccess("patienttrips");
    const patients = useAccess("patients");
    // Only health readers may see or record the answers (SEC-06), and recording changes the folder.
    const canRecordHistory = !!patients.write && (patients.read === true || !!patients.read?.medicalHistory);
    const go = (path: string) => (event: {preventDefault: () => void; stopPropagation: () => void}) => {
        event.preventDefault();
        event.stopPropagation();
        navigate(path);
    };
    const id = encodeURIComponent(patientId);

    return (
        <>
            {appointments.create ? (
                <DropdownMenuItem onClick={go(`/dentalClinic/appointments/create?patientRecord=${id}`)}>
                    <IconCalendarPlus size={16} /><p>{resolveLanguageKey("book")}</p>
                </DropdownMenuItem>
            ) : null}
            {plans.create ? (
                <DropdownMenuItem onClick={go(treatmentPlanCreatePath({patient: patientId}))}>
                    <IconFilePlus size={16} /><p>{resolveLanguageKey("quote")}</p>
                </DropdownMenuItem>
            ) : null}
            {trips.create ? (
                <DropdownMenuItem onClick={go(`/dentalClinic/trips/create?patient=${id}`)}>
                    <IconPlane size={16} /><p>{resolveLanguageKey("trip")}</p>
                </DropdownMenuItem>
            ) : null}
            {canRecordHistory ? (
                <DropdownMenuItem onClick={(event) => { event.stopPropagation(); onFillHistory(); }}>
                    <IconHeartbeat size={16} /><p>{resolveLanguageKey("medicalHistory")}</p>
                </DropdownMenuItem>
            ) : null}
            {patients.write && onSendHistoryLink ? (
                <DropdownMenuItem onClick={(event) => { event.stopPropagation(); onSendHistoryLink(); }}>
                    <IconMailForward size={16} /><p>{resolveLanguageKey("sendHistoryLink")}</p>
                </DropdownMenuItem>
            ) : null}
        </>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/patients/center/actions/patientMenu.tsx"))(PatientMenu);
