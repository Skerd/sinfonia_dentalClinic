import {compose} from "redux";
import {useEffect, useState} from "react";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import withDebug from "@coreModule/helpers/hocs/withDebug.tsx";
import {useAccess} from "@coreModule/helpers/hooks/useAccess.ts";
import SheetViewRenderer from "@coreModule/components/viewEngine/SheetViewRenderer.tsx";
import {useViewConfig} from "@coreModule/helpers/hooks/useViewConfig.ts";
import type {Appointment} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.dto.ts";
import type {DeletedData} from "armonia/src/modules/core/types/shared.types.ts";
import AppointmentMenu, {type AppointmentAction} from "@dentalClinicModule/clients/panel/private/appointments/center/actions/appointmentMenu.tsx";
import AppointmentDialogs from "@dentalClinicModule/clients/panel/private/appointments/center/dialogs/appointmentDialogs.tsx";
import SheetNameTitle from "@coreModule/components/entityPage/sheet/sheetNameTitle.tsx";
import StatusBadge from "@coreModule/components/entityPage/sheet/statusBadge.tsx";
import {Button} from "@coreModule/components/ui/button.tsx";
import {APPOINTMENT_ARRIVAL_WINDOW_MINUTES} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/appointment/appointment.constants.ts";

type AppointmentSheetViewOwnProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    appointment?: Appointment;
    hideActions?: boolean;
    onDelete?: (response?: DeletedData) => void;
    onRestore?: () => void;
    onSheetRowPatched?: (patch: Partial<Appointment>) => void;
    fetchId?: string;
};

/** Appointments change only through their lifecycle actions, so the sheet owns that menu and has no Edit. */
function AppointmentSheetView({
    open,
    onOpenChange,
    appointment: appointmentProp,
    resolveLanguageKey,
    hideActions = false,
    onDelete = () => {},
    onRestore = () => {},
    onSheetRowPatched,
    fetchId,
}: AppointmentSheetViewOwnProps & WithLanguageType) {
    const [sheetData, setSheetData] = useState<Record<string, unknown>>(appointmentProp || {_id: fetchId});
    const [action, setAction] = useState("");
    const access = useAccess("appointments");
    const viewConfig = useViewConfig("appointments", "sheet");

    useEffect(() => {
        if (!open) setAction("");
    }, [open]);

    useEffect(() => {
        if (!appointmentProp) return;
        setSheetData(appointmentProp);
    }, [appointmentProp]);

    const entityId = appointmentProp?._id ?? fetchId;
    if (!viewConfig || !entityId) return null;
    const appointment = sheetData as Appointment;
    // The next step as a button beside the status, not two clicks into the menu (LV-03).
    const start = Date.parse(appointment.startAt ?? "");
    const now = Date.now();
    const nextStep: AppointmentAction | null = !access.write?.status || appointment.deletedAt ? null
        : appointment.status === "pending" ? "confirm"
        : appointment.status === "confirmed" && now >= start - APPOINTMENT_ARRIVAL_WINDOW_MINUTES * 60_000 && now < start ? "arrived"
        : appointment.status === "arrived" || (appointment.status === "confirmed" && now >= start) ? "complete"
        : null;
    const patched = (row: Partial<Appointment>) => {
        setSheetData((current) => ({...current, ...row}));
        onSheetRowPatched?.(row);
    };

    return (
        <>
            <SheetViewRenderer
                config={viewConfig}
                url="/api/dentalClinic/appointment/single"
                fetchId={fetchId ?? entityId}
                onDataFetched={(data) => setSheetData(data)}
                data={sheetData}
                open={open}
                onOpenChange={onOpenChange}
                resolveLanguageKey={resolveLanguageKey}
                headerTitle={<SheetNameTitle name={`${appointment.patient?.firstName ?? ""} ${appointment.patient?.lastName ?? ""}`.trim()} code={appointment.number} typeLabel={String(resolveLanguageKey("appointmentSubtitle"))} />}
                headerDescription={(
                    <span className="flex flex-wrap items-center gap-2">
                        <StatusBadge tableConfigKey="appointments" field="status" value={appointment.status} label={String(resolveLanguageKey(`statusValues.${appointment.status}`))} />
                        {nextStep ? <Button type="button" size="sm" onClick={() => setAction(nextStep)}>{resolveLanguageKey(`nextStep.${nextStep}`)}</Button> : null}
                    </span>
                )}
                access={access}
                hideActions={hideActions}
                hideEdit
                // A booking still to happen is cancelled from its menu, never deleted (DS-10).
                hideDelete={appointment.status === "pending" || appointment.status === "confirmed" || appointment.status === "arrived"}
                onDelete={onDelete}
                onRestore={onRestore}
                editPath=""
                onSheetRowPatched={(row) => patched(row as Partial<Appointment>)}
                actionMenuAllowCustomChildren
                actionMenuChildren={appointment.status ? <AppointmentMenu appointment={appointment} onAction={(next: AppointmentAction) => setAction(next)} /> : null}
            />
            {action ? (
                <AppointmentDialogs
                    action={action}
                    appointment={appointment}
                    onClose={() => setAction("")}
                    onUpdated={patched}
                />
            ) : null}
        </>
    );
}

export default compose(
    withLanguage("src/modules/dentalClinic/clients/panel/private/appointments/center/sheetView/appointmentSheetView.tsx"),
    withDebug(true, true, "appointments"),
)(AppointmentSheetView);
