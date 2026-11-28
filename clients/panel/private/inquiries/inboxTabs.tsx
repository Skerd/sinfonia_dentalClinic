import {compose} from "redux";
import {useEffect, useState} from "react";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import apiClient from "@coreModule/helpers/apiClient/apiClient.ts";
import {Tabs, TabsList, TabsTrigger} from "@coreModule/components/ui/tabs.tsx";
import {INQUIRY_INBOX_TAB_KEYS, type InquiryInboxTab} from "armonia/src/modules/dentalClinic/constants/index.ts";

export type InboxTab = "all" | InquiryInboxTab;
const TABS: InboxTab[] = ["all", ...INQUIRY_INBOX_TAB_KEYS];

type Props = WithLanguageType & {
    value: InboxTab;
    onChange: (tab: InboxTab) => void;
};

/**
 * The request inbox's tabs, each with how many requests it holds (LV-07): what needs an answer, what waits for the
 * patient, what is quoted, who became a patient and what closed. Counted by the list itself (`tab`, one row each).
 */
function InboxTabs({value, onChange, resolveLanguageKey}: Props) {
    const [counts, setCounts] = useState<Partial<Record<InboxTab, number>>>({});
    useEffect(() => {
        let current = true;
        Promise.all(TABS.map((tab) => apiClient
            .post("/api/dentalClinic/clinicInquiry", {limit: 1, offset: 0, ...(tab === "all" ? {} : {tab})})
            .then((response) => [tab, Number(response.data?.total ?? 0)] as const)
            .catch(() => [tab, undefined] as const)))
            .then((entries) => { if (current) setCounts(Object.fromEntries(entries.filter(([, count]) => count !== undefined))); });
        return () => { current = false; };
    }, [value]);

    return (
        <Tabs value={value} onValueChange={(next) => onChange(TABS.find((tab) => tab === next) ?? "all")}>
            <TabsList className="flex h-auto flex-wrap justify-start">
                {TABS.map((tab) => (
                    <TabsTrigger key={tab} value={tab} className="gap-1.5">
                        {resolveLanguageKey(`tabs.${tab}`)}
                        {counts[tab] !== undefined ? <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{counts[tab]}</span> : null}
                    </TabsTrigger>
                ))}
            </TabsList>
        </Tabs>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/inquiries/inboxTabs.tsx"))(InboxTabs);
