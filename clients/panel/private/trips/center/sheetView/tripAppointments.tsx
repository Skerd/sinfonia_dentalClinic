import {compose} from "redux";
import {useEffect, useState} from "react";
import {Link} from "react-router-dom";
import {IconCalendarPlus} from "@tabler/icons-react";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {useAccess} from "@coreModule/helpers/hooks/useAccess.ts";
import {Button} from "@coreModule/components/ui/button.tsx";
import type {Appointment} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.dto.ts";
import AppointmentCard from "@dentalClinicModule/clients/panel/private/appointments/center/cardView/appointmentCard.tsx";

const APPOINTMENTS_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/appointment"};

type Props = WithLanguageType & {
    patientId?: string;
    arrivalAt: string;
    departureAt: string;
};

/**
 * The patient's appointments during the stay, so whoever plans the trip sees and books the visits it is for (DT-27).
 * Booking opens the appointment form for this patient folder.
 */
function TripAppointments({patientId, arrivalAt, departureAt, resolveLanguageKey}: Props) {
    const access = useAccess("appointments");
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (patientId && access.read) setCount((current) => current + 1);
    }, [patientId, access.read]);
    const request = useHttpRequest<{data: Appointment[]}>(APPOINTMENTS_REQUEST, {
        limit: 50,
        offset: 0,
        filter: {id: "trip-appointments", operator: "and", rules: [{id: "patient", field: "patientRecord", operator: "equals", value: patientId}], groups: []},
    }, count);
    if (!patientId || !access.read) return null;

    const from = new Date(arrivalAt);
    const to = new Date(departureAt);
    const during = (request.data?.data ?? []).filter((appointment) => {
        const start = new Date(appointment.startAt);
        return start >= from && start <= to;
    });

    return (
        <section className="flex flex-col gap-2">
            {request.data && !during.length ? <p className="text-sm text-muted-foreground">{resolveLanguageKey("none")}</p> : null}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {during.map((appointment) => <AppointmentCard key={appointment._id} appointment={appointment} />)}
            </div>
            {access.create ? (
                <Button asChild size="sm" variant="outline" className="self-end">
                    <Link to={`/dentalClinic/appointments/create?patientRecord=${encodeURIComponent(patientId)}`}><IconCalendarPlus size={16} />{resolveLanguageKey("book")}</Link>
                </Button>
            ) : null}
        </section>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/trips/center/sheetView/tripAppointments.tsx"))(TripAppointments);
