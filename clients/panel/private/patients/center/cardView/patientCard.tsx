import {compose} from "redux";
import withLanguage, {WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import withDebug from "@coreModule/helpers/hocs/withDebug.tsx";
import {IconCalendarEvent, IconFileInvoice, IconLanguage, IconMail, IconPhone, IconWorld} from "@tabler/icons-react";
import {Badge} from "@coreModule/components/ui/badge.tsx";
import {DATE_FORMATS, formatDate} from "@coreModule/helpers/general/dateTime.ts";
import EntityCard from "@coreModule/components/entityPage/list/card/entityCard.tsx";
import EntityCardRow from "@coreModule/components/entityPage/list/card/entityCardRow.tsx";
import type {DeletedData} from "armonia/src/modules/core/types/shared.types.ts";
import type {Patient} from "armonia/src/modules/dentalClinic/api/dentalClinic/private/patient/patient.dto.ts";
import PatientSheetView from "@dentalClinicModule/clients/panel/private/patients/center/sheetView/patientSheetView.tsx";
import {patientEditPath} from "@dentalClinicModule/clients/panel/private/patients/index.tsx";

type PatientCardProps = WithLanguageType & {
    patient: Patient;
    fetchId?: string;
    hideActions?: boolean;
    onDelete?: (deleted?: Patient, response?: DeletedData) => void;
    onRestore?: () => void;
    sheetOnly?: boolean;
};

function PatientCard({patient, resolveLanguageKey, fetchId, hideActions = false, onDelete, onRestore, sheetOnly = false}: PatientCardProps) {
    return (
        <EntityCard
            resource="patients"
            entity={patient}
            fetchId={fetchId}
            singleUrl="/api/dentalClinic/patient/single"
            onDelete={onDelete}
            onRestore={onRestore}
            hideActions={hideActions}
            sheetOnly={sheetOnly}
            editPath={patientEditPath}
            Sheet={PatientSheetView}
            sheetEntityProp="patient"
            deleteUrl="/api/dentalClinic/patient"
            restoreUrl="/api/dentalClinic/patient/restore"
            failedTitle={resolveLanguageKey("failedTitle")}
            failedDescription={resolveLanguageKey("failedDescription")}
            titlePath="lastName"
        >
            {({entity: row}) => (
                <>
                    <EntityCard.Header titlePath="lastName" title={`${row.firstName} ${row.lastName}`} />
                    <EntityCard.Body>
                        {/* A fact with no value is left off the card (UX-02). */}
                        {row.phone ? <EntityCardRow icon={IconPhone} label={resolveLanguageKey("phone")} tooltip={resolveLanguageKey("phone")} path="phone" value={row.phone} /> : null}
                        {row.email ? <EntityCardRow icon={IconMail} label={resolveLanguageKey("email")} tooltip={resolveLanguageKey("email")} path="email" value={row.email} /> : null}
                        {row.address?.country?.name ? (
                            <EntityCardRow icon={IconWorld} label={resolveLanguageKey("country")} tooltip={resolveLanguageKey("country")} path="address.country" value={row.address.country.name} />
                        ) : null}
                        <EntityCardRow
                            icon={IconLanguage}
                            label={resolveLanguageKey("preferredLanguage")}
                            tooltip={resolveLanguageKey("preferredLanguage")}
                            path="preferredLanguage"
                            value={resolveLanguageKey(`languageValues.${row.preferredLanguage}`)}
                        />
                        {/* At a glance: the next visit and quotes waiting for an answer, when the viewer may read them (TD-F176). */}
                        {row.nextVisitAt || row.openQuotes ? (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {row.nextVisitAt ? (
                                    <Badge variant="secondary" className="gap-1">
                                        <IconCalendarEvent size={12} aria-hidden />
                                        {String(resolveLanguageKey("nextVisit")).replace("{date}", formatDate(row.nextVisitAt, {format: DATE_FORMATS.mediumDateTime}))}
                                    </Badge>
                                ) : null}
                                {row.openQuotes ? (
                                    <Badge variant="secondary" className="gap-1">
                                        <IconFileInvoice size={12} aria-hidden />
                                        {String(resolveLanguageKey(row.openQuotes === 1 ? "openQuoteOne" : "openQuotes")).replace("{count}", String(row.openQuotes))}
                                    </Badge>
                                ) : null}
                            </div>
                        ) : null}
                    </EntityCard.Body>
                </>
            )}
        </EntityCard>
    );
}

export default compose(
    withLanguage("src/modules/dentalClinic/clients/panel/private/patients/center/cardView/patientCard.tsx"),
    withDebug(true, true, "patients"),
)(PatientCard);
