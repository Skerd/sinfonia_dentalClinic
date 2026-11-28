import {compose} from "redux";
import {useEffect, useRef, useState} from "react";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import withDebug from "@coreModule/helpers/hocs/withDebug.tsx";
import {useAccess} from "@coreModule/helpers/hooks/useAccess.ts";
import useHttpRequest, {type HttpRequest} from "@coreModule/helpers/hooks/useHttpRequest.ts";
import SheetViewRenderer from "@coreModule/components/viewEngine/SheetViewRenderer.tsx";
import {useViewConfig} from "@coreModule/helpers/hooks/useViewConfig.ts";
import type {ClinicInquiry} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/clinicInquiry/clinicInquiry.dto.ts";
import type {DeletedData} from "armonia/src/modules/core/types/shared.types.ts";
import InquiryMenu, {type InquiryAction} from "@dentalClinicModule/clients/panel/private/inquiries/center/actions/inquiryMenu.tsx";
import InquiryDialogs from "@dentalClinicModule/clients/panel/private/inquiries/center/dialogs/inquiryDialogs.tsx";
import {InquirySheetRefresh} from "@dentalClinicModule/clients/panel/private/inquiries/center/sheetView/inquirySheetRefresh.ts";
import SheetNameTitle from "@coreModule/components/entityPage/sheet/sheetNameTitle.tsx";
import StatusBadge from "@coreModule/components/entityPage/sheet/statusBadge.tsx";

const START_REVIEW_REQUEST: HttpRequest = {method: "POST", url: "/api/dentalClinic/clinicInquiry/startReview"};

type ClinicInquirySheetViewOwnProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    inquiry?: ClinicInquiry;
    hideActions?: boolean;
    onDelete?: (response?: DeletedData) => void;
    onRestore?: () => void;
    onSheetRowPatched?: (patch: Partial<ClinicInquiry>) => void;
    fetchId?: string;
};

function ClinicInquirySheetView({
    open,
    onOpenChange,
    inquiry: inquiryProp,
    resolveLanguageKey,
    hideActions = false,
    onDelete = () => {},
    onRestore = () => {},
    onSheetRowPatched,
    fetchId,
}: ClinicInquirySheetViewOwnProps & WithLanguageType) {
    const [sheetData, setSheetData] = useState<Record<string, unknown>>(inquiryProp || {_id: fetchId});
    const [action, setAction] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);
    const access = useAccess("clinicinquiries");
    const viewConfig = useViewConfig("clinicinquiries", "sheet");

    useEffect(() => {
        if (!open) setAction("");
    }, [open]);

    useEffect(() => {
        if (!inquiryProp) return;
        setSheetData(inquiryProp);
    }, [inquiryProp]);

    // Opening a new request starts its review: no separate click before work starts (DT-19).
    const [startCount, setStartCount] = useState(0);
    const startedFor = useRef<string | null>(null);
    useHttpRequest<ClinicInquiry>(START_REVIEW_REQUEST, {_id: String(sheetData._id ?? "")}, startCount, true, {
        success: (updated) => {
            setSheetData(updated);
            onSheetRowPatched?.(updated);
        },
    });
    const loadedStatus = sheetData.status;
    useEffect(() => {
        const id = sheetData._id ? String(sheetData._id) : null;
        if (!open || !id || loadedStatus !== "new" || !access.write?.status || startedFor.current === id) return;
        startedFor.current = id;
        setStartCount((count) => count + 1);
    }, [open, sheetData._id, loadedStatus, access.write?.status]);

    const entityId = inquiryProp?._id ?? fetchId;
    if (!viewConfig || !entityId) return null;
    const inquiry = sheetData as ClinicInquiry;

    const applyUpdate = (updated: ClinicInquiry) => {
        setSheetData(updated);
        onSheetRowPatched?.(updated);
    };

    // The request's details, quotes and thread are sheet tokens placed by the view (above Lifecycle); a reply reloads it.
    return (
        <InquirySheetRefresh.Provider value={() => setRefreshKey((key) => key + 1)}>
            <SheetViewRenderer
                key={refreshKey}
                config={viewConfig}
                url="/api/dentalClinic/clinicInquiry/single"
                fetchId={fetchId ?? entityId}
                onDataFetched={(data) => setSheetData(data)}
                data={sheetData}
                open={open}
                onOpenChange={onOpenChange}
                resolveLanguageKey={resolveLanguageKey}
                headerTitle={<SheetNameTitle name={`${inquiry.contact?.firstName ?? ""} ${inquiry.contact?.lastName ?? ""}`.trim()} code={inquiry.number} typeLabel={String(resolveLanguageKey("inquirySubtitle"))} />}
                headerDescription={<StatusBadge tableConfigKey="clinicinquiries" field="status" value={inquiry.status} label={String(resolveLanguageKey(`statusValues.${inquiry.status}`))} />}
                access={access}
                // A patient's own request is declined, never deleted (DT-29).
                hideDelete={inquiry.fromPatientAccount}
                hideActions={hideActions}
                hideEdit
                onDelete={onDelete}
                onRestore={onRestore}
                editPath=""
                onSheetRowPatched={(row) => {
                    setSheetData(row);
                    onSheetRowPatched?.(row as Partial<ClinicInquiry>);
                }}
                actionMenuAllowCustomChildren
                actionMenuChildren={<InquiryMenu inquiry={inquiry} onAction={(next: InquiryAction) => setAction(next)} />}
            />
            {action ? <InquiryDialogs action={action} inquiry={inquiry} onClose={() => setAction("")} onUpdated={applyUpdate} /> : null}
        </InquirySheetRefresh.Provider>
    );
}

export default compose(
    withLanguage("src/modules/dentalClinic/clients/panel/private/inquiries/center/sheetView/clinicInquirySheetView.tsx"),
    withDebug(true, true, "clinicinquiries"),
)(ClinicInquirySheetView);
