import {IconPlus} from "@tabler/icons-react";
import FreeSlotPicker, {type PickedSlot} from "@dentalClinicModule/components/custom/booking/freeSlotPicker.tsx";
import {createGenericCreatePage} from "@coreModule/components/entityPage/pages/createGenericCreatePage.tsx";
import {createAppointmentFormSchema} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.form.validators.ts";
import type {CreateAppointmentFormType} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.forms.ts";

/** A new booking; opened from an empty slot on the day view (`appointmentCreatePath`), it starts there. */
export default createGenericCreatePage<CreateAppointmentFormType>({
    languagePath: "src/modules/dentalClinic/clients/panel/private/appointments/createAppointment.tsx",
    collectionName: "appointments",
    accessModel: "appointments",
    apiUrl: "/api/dentalClinic/appointment",
    schema: createAppointmentFormSchema,
    defaultValues: () => {
        const params = new URLSearchParams(window.location.search);
        return {
            service: "",
            location: params.get("location") ?? "",
            practitioner: params.get("practitioner") ?? "",
            date: params.get("date") ?? "",
            time: params.get("time") ?? "09:00",
            // Opened for a known patient (a trip, a folder): their folder is picked, its contact used.
            patientRecord: params.get("patientRecord") ?? "",
            patient: {firstName: "", lastName: "", email: "", phone: ""},
            // One key per form: a double submit or a retried request returns the same appointment
            idempotencyKey: crypto.randomUUID(),
        };
    },
    submitIcon: <IconPlus />,
    // The next free times of the chosen dentist, or of every dentist; a click fills the date, time and dentist (DS-07).
    renderChildren: (form) => (
        <FreeSlotPicker
            service={form.watch("service")}
            location={form.watch("location")}
            practitioner={form.watch("practitioner")}
            fromDate={form.watch("date")}
            selected={{date: form.watch("date"), time: form.watch("time")}}
            onPick={(slot: PickedSlot) => {
                form.setValue("date", slot.date, {shouldDirty: true, shouldValidate: true});
                form.setValue("time", slot.time, {shouldDirty: true, shouldValidate: true});
                form.setValue("practitioner", slot.practitioner, {shouldDirty: true, shouldValidate: true});
            }}
        />
    ),
});
