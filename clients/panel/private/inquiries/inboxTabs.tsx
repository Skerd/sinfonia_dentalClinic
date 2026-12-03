import {compose} from "redux";
import {useEffect, useMemo, useState} from "react";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import useHttpRequest from "@coreModule/helpers/hooks/useHttpRequest.ts";
import {Tabs, TabsList, TabsTrigger} from "@coreModule/components/ui/tabs.tsx";
import {INQUIRY_INBOX_TAB_KEYS, type InquiryInboxTab} from "armonia/src/modules/dentalClinic/constants/index.ts";

export type InboxTab = "all" | InquiryInboxTab;
const TABS: InboxTab[] = ["all", ...INQUIRY_INBOX_TAB_KEYS];

type Props = WithLanguageType & {
    value: InboxTab;
    onChange: (tab: InboxTab) => void;
};

const INQUIRIES_REQUEST = {method: "POST" as const, url: "/api/dentalClinic/clinicInquiry"};

/** How many requests one tab holds, counted by the list itself (`tab`, one row); asked again when the tab changes. */
function TabCount({tab, refresh}: {tab: InboxTab; refresh: InboxTab}) {
    const body = useMemo(() => ({limit: 1, offset: 0, ...(tab === "all" ? {} : {tab})}), [tab]);
    const [askCount, setAskCount] = useState(0);
    useEffect(() => {
        setAskCount((count) => count + 1);
    }, [refresh]);
    const request = useHttpRequest<{total?: number}>(INQUIRIES_REQUEST, body, askCount);
    const total = request.error ? undefined : request.data?.total;
    return total != null ? <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground">{total}</span> : null;
}

/**
 * The request inbox's tabs, each with how many requests it holds (LV-07): what needs an answer, what waits for the
 * patient, what is quoted, who became a patient and what closed.
 */
function InboxTabs({value, onChange, resolveLanguageKey}: Props) {
    return (
        <Tabs value={value} onValueChange={(next) => onChange(TABS.find((tab) => tab === next) ?? "all")}>
            <TabsList className="flex h-auto flex-wrap justify-start">
                {TABS.map((tab) => (
                    <TabsTrigger key={tab} value={tab} className="gap-1.5">
                        {resolveLanguageKey(`tabs.${tab}`)}
                        <TabCount tab={tab} refresh={value} />
                    </TabsTrigger>
                ))}
            </TabsList>
        </Tabs>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/clients/panel/private/inquiries/inboxTabs.tsx"))(InboxTabs);
