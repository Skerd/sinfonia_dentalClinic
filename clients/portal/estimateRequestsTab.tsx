import {compose} from "redux";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import MyDentalCases from "./cases/myDentalCases.tsx";

/** "Estimate requests" in the account menu (TD-F177, D210): the patient's requests to clinics, without looking under bookings. */
function EstimateRequestsLabel({resolveLanguageKey}: WithLanguageType) {
    return <>{resolveLanguageKey("label")}</>;
}

function EstimateRequestsPage({resolveLanguageKey}: WithLanguageType) {
    return (
        <section className="flex flex-col gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight">{resolveLanguageKey("label")}</h1>
            <p className="text-sm text-muted-foreground">{resolveLanguageKey("intro")}</p>
            <MyDentalCases />
        </section>
    );
}

const withTexts = withLanguage("src/modules/dentalClinic/clients/portal/estimateRequestsTab.tsx");
export const EstimateRequestsTabLabel = compose(withTexts)(EstimateRequestsLabel);
export const EstimateRequestsTabPage = compose(withTexts)(EstimateRequestsPage);
