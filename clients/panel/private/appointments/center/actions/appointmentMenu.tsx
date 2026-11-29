import {compose} from "redux";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import withDebug from "@coreModule/helpers/hocs/withDebug.tsx";
import {useAccess} from "@coreModule/helpers/hooks/useAccess.ts";
import {DropdownMenuItem} from "@coreModule/components/ui/dropdown-menu.tsx";
import {IconAddressBook, IconCalendarRepeat, IconCheck, IconCircleCheck, IconDoorEnter, IconUserOff, IconX} from "@tabler/icons-react";
import {APPOINTMENT_ARRIVAL_WINDOW_MINUTES} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.constants.ts";
import type {Appointment} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.dto.ts";

/** The lifecycle moves an appointment allows in its current state, for the row and sheet menus. */
export type AppointmentAction = "confirm" | "arrived" | "reschedule" | "correctContact" | "complete" | "noShow" | "cancel";

type Props = WithLanguageType & {
    appointment: Appointment;
    onAction: (action: AppointmentAction) => void;
};

function AppointmentMenu({appointment, onAction, resolveLanguageKey}: Props) {
    const {write} = useAccess("appointments");
    if (appointment.deletedAt || !write?.status) return null;

    const {status} = appointment;
    const open = status === "pending" || status === "confirmed";
    // Offered only when the server would accept them (DS-09): arrival from two hours before, closing once started.
    const start = new Date(appointment.startAt).getTime();
    const now = Date.now();
    const canArrive = open && now >= start - APPOINTMENT_ARRIVAL_WINDOW_MINUTES * 60_000;
    const started = now >= start;
    const item = (action: AppointmentAction, Icon: typeof IconCheck, destructive = false) => (
        // The menu closes as its dialog opens; only the card behind must not take the click (TD-F179).
        <DropdownMenuItem key={action} onClick={(e) => { e.stopPropagation(); onAction(action); }}>
            <Icon size={16} className={destructive ? "text-destructive" : undefined} />
            <p className={destructive ? "text-destructive" : undefined}>{resolveLanguageKey(action)}</p>
        </DropdownMenuItem>
    );

    return (
        <>
            {status === "pending" && item("confirm", IconCheck)}
            {canArrive && item("arrived", IconDoorEnter)}
            {open && item("reschedule", IconCalendarRepeat)}
            {(open || status === "arrived") && item("correctContact", IconAddressBook)}
            {(status === "arrived" || (status === "confirmed" && started)) && item("complete", IconCircleCheck)}
            {status === "confirmed" && started && item("noShow", IconUserOff, true)}
            {open && item("cancel", IconX, true)}
        </>
    );
}

export default compose(
    withLanguage("src/modules/dentalClinic/clients/panel/private/appointments/center/actions/appointmentMenu.tsx"),
    withDebug(true, true, "appointments"),
)(AppointmentMenu);
