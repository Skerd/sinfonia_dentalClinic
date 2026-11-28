import {useImperativeHandle, useState} from "react";
import {compose} from "redux";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import withAxios, {WithAxiosType} from "@coreModule/helpers/hocs/withAxios.tsx";
import withDebug from "@coreModule/helpers/hocs/withDebug.tsx";
import ConfirmDialog from "@coreModule/components/custom/confirmDialog.tsx";
import {Input} from "@coreModule/components/ui/input.tsx";
import {Label} from "@coreModule/components/ui/label.tsx";
import type {Appointment} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.dto.ts";
import type {CorrectAppointmentContactFormType} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.forms.ts";

type Props = WithLanguageType & WithAxiosType<Appointment, CorrectAppointmentContactFormType> & {
    appointment: Appointment;
    onClose: () => void;
    onUpdated: (updated: Appointment) => void;
};

/** A wrong email or phone put right, so reminders reach the patient; their folder is corrected too (DS-04). */
function CorrectContactDialog({appointment, onClose, onUpdated, resolveLanguageKey, onFilterChange, innerRef, loading}: Props) {
    const [email, setEmail] = useState(appointment.patient?.email ?? "");
    const [phone, setPhone] = useState(appointment.patient?.phone ?? "");
    useImperativeHandle(innerRef, () => ({success: (data) => { onUpdated(data); onClose(); }}));

    return (
        <ConfirmDialog
            open
            onOpenChange={(next: boolean) => !loading && !next && onClose()}
            title={resolveLanguageKey("title")}
            desc={resolveLanguageKey("description")}
            confirmText={resolveLanguageKey("confirm")}
            cancelBtnText={resolveLanguageKey("cancel")}
            isLoading={loading}
            disabled={!email.trim() || !phone.trim()}
            handleConfirm={() => onFilterChange({_id: appointment._id, email: email.trim(), phone: phone.trim()})}
        >
            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="correct-contact-email">{resolveLanguageKey("email")}</Label>
                    <Input id="correct-contact-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} disabled={loading} />
                </div>
                <div className="flex flex-col gap-1.5">
                    <Label htmlFor="correct-contact-phone">{resolveLanguageKey("phone")}</Label>
                    <Input id="correct-contact-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} disabled={loading} />
                </div>
            </div>
        </ConfirmDialog>
    );
}

export default compose(
    withLanguage("src/modules/dentalClinic/clients/panel/private/appointments/center/dialogs/correctContactDialog.tsx"),
    withAxios<Appointment, CorrectAppointmentContactFormType>({url: "/api/dentalClinic/appointment/correctContact", method: "POST", data: {}}, true),
    withDebug(true, true, "appointments"),
)(CorrectContactDialog);
