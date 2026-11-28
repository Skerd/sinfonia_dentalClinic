import {compose} from "redux";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import type {Appointment} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.dto.ts";

const ARRIVED_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/appointment/arrived"};

type Props = WithLanguageType & {
    appointment: Appointment;
    onClose: () => void;
    onUpdated: (updated: Appointment) => void;
};

/** "Patient is here" in one click, no dialog: the front desk marks arrivals all day (D203). */
function ArrivedAppointmentAction({appointment, onClose, onUpdated}: Props) {
    useHttpRequest<Appointment>(ARRIVED_REQUEST, {_id: appointment._id}, 1, true, {
        success: (updated) => {
            onUpdated(updated);
            onClose();
        },
        error: () => onClose(),
    });
    // Nothing to show: the toast says what happened.
    return null;
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/appointments/center/dialogs/arrivedAppointmentAction.tsx"))(ArrivedAppointmentAction);
