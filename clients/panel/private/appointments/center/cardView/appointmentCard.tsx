import {compose} from "redux";
import type {RefObject} from "react";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import withDebug from "@coreModule/helpers/hocs/withDebug.tsx";
import {IconCalendarEvent, IconDental, IconStethoscope} from "@tabler/icons-react";
import EntityCard from "@coreModule/components/entityPage/list/card/entityCard.tsx";
import EntityCardRow from "@coreModule/components/entityPage/list/card/entityCardRow.tsx";
import type {WithAxiosLifecycleRef} from "@coreModule/helpers/hocs/withAxios.tsx";
import type {DeletedData} from "armonia/src/modules/core/types/shared.types.ts";
import type {Appointment} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.dto.ts";
import AppointmentSheetView from "@dentalClinicModule/clients/panel/private/appointments/center/sheetView/appointmentSheetView.tsx";

import StatusBadge from "@coreModule/components/entityPage/sheet/statusBadge.tsx";
import AppointmentMenu from "@dentalClinicModule/clients/panel/private/appointments/center/actions/appointmentMenu.tsx";
import AppointmentDialogs from "@dentalClinicModule/clients/panel/private/appointments/center/dialogs/appointmentDialogs.tsx";
type AppointmentCardProps = WithLanguageType & {
    appointment: Appointment;
    fetchId?: string;
    hideActions?: boolean;
    onDelete?: (deleted?: Appointment, response?: DeletedData) => void;
    onRestore?: () => void;
    sheetOnly?: boolean;
    innerRef?: RefObject<WithAxiosLifecycleRef<Appointment> | null>;
};

function AppointmentCard({
    appointment,
    resolveLanguageKey,
    fetchId,
    hideActions = false,
    onDelete,
    onRestore,
    sheetOnly = false,
    innerRef,
}: AppointmentCardProps) {
    return (
        <EntityCard
            resource="appointments"
            entity={appointment}
            fetchId={fetchId}
            singleUrl="/api/dentalClinic/appointment/single"
            onDelete={onDelete}
            onRestore={onRestore}
            hideActions={hideActions}
            // A booking still to happen is cancelled from its menu, never deleted (DS-10).
            hideDelete={(entity) => entity.status === "pending" || entity.status === "confirmed" || entity.status === "arrived"}
            sheetOnly={sheetOnly}
            hideEdit
            editPath={() => ""}
            Sheet={AppointmentSheetView}
            sheetEntityProp="appointment"
            deleteUrl="/api/dentalClinic/appointment"
            restoreUrl="/api/dentalClinic/appointment/restore"
            failedTitle={resolveLanguageKey("failedTitle")}
            failedDescription={resolveLanguageKey("failedDescription")}
            titlePath="number"
            innerRef={innerRef}
            sheetProps={({entity, setEntity}) => ({
                fetchId,
                onSheetRowPatched: (row: Partial<Appointment>) => setEntity({...entity, ...row}),
            })}
            extraDialogs={({action, setAction, entity, setEntity}) => (
                <AppointmentDialogs
                    action={action}
                    appointment={entity}
                    onClose={() => setAction("")}
                    onUpdated={(updated) => setEntity({...entity, ...updated})}
                />
            )}
        >
            {({entity: row, setAction}) => (
                <>
                    {/* The patient is who the front desk looks for; the booking number is the subtitle (UX-01). */}
                    <EntityCard.Header
                        titlePath="patient"
                        title={`${row.patient.firstName} ${row.patient.lastName}`.trim()}
                        subtitlePath="number"
                        subtitle={row.number}
                        badgesBesideTitle
                        badges={
                            <StatusBadge
                                tableConfigKey="appointments"
                                field="status"
                                value={row.status}
                                label={String(resolveLanguageKey(`statusValues.${row.status}`))}
                            />
                        }
                    >
                        <AppointmentMenu appointment={row} onAction={setAction} />
                    </EntityCard.Header>
                    <EntityCard.Body>
                        <EntityCardRow
                            icon={IconCalendarEvent}
                            label={resolveLanguageKey("startAt")}
                            tooltip={resolveLanguageKey("startAt")}
                            path="startAt"
                            type="dateTime"
                            value={row.startAt}
                        />
                        <EntityCardRow
                            icon={IconDental}
                            label={resolveLanguageKey("service")}
                            tooltip={resolveLanguageKey("service")}
                            path="service"
                            value={row.service?.name ?? row.snapshot.serviceName}
                        />
                        <EntityCardRow
                            icon={IconStethoscope}
                            label={resolveLanguageKey("practitioner")}
                            tooltip={resolveLanguageKey("practitioner")}
                            path="practitioner"
                            value={row.practitioner?.displayName}
                        />
                    </EntityCard.Body>
                </>
            )}
        </EntityCard>
    );
}

export default compose(
    withLanguage("src/modules/dentalClinic/clients/panel/private/appointments/center/cardView/appointmentCard.tsx"),
    withDebug(true, true, "appointments"),
)(AppointmentCard);
