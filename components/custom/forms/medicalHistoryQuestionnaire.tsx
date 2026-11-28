import {compose} from "redux";
import {useState, type ReactNode} from "react";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import {Button} from "@coreModule/components/ui/button.tsx";
import {Input} from "@coreModule/components/ui/input.tsx";
import {Label} from "@coreModule/components/ui/label.tsx";
import {Textarea} from "@coreModule/components/ui/textarea.tsx";
import {ToggleGroup, ToggleGroupItem} from "@coreModule/components/ui/toggle-group.tsx";
import {
    MEDICAL_HISTORY_ANSWERS,
    MEDICAL_HISTORY_DETAIL_MAX,
    MEDICAL_HISTORY_MEDICATIONS_MAX,
    MEDICAL_HISTORY_QUESTIONS,
    type MedicalHistoryAnswer,
    type MedicalHistoryQuestion,
} from "armonia/src/modules/dentalClinic/constants/index.ts";
import type {MedicalHistory} from "armonia/src/modules/dentalClinic/dto/medicalHistory.dto.ts";

export type MedicalHistoryAnswers = {
    answers: {question: MedicalHistoryQuestion; answer: MedicalHistoryAnswer; detail?: string}[];
    medications?: string;
    signedName: string;
};

type Props = WithLanguageType & {
    /** The answers given last time, to start from. */
    previous?: MedicalHistory;
    /** Who sees the answers, in the words of the screen it sits on. */
    intro: ReactNode;
    submitLabel: ReactNode;
    saving: boolean;
    failed: boolean;
    onSubmit: (answers: MedicalHistoryAnswers) => void;
    onCancel: () => void;
};

type Row = {answer?: MedicalHistoryAnswer; detail: string};

/**
 * The medical history questionnaire: every question answered, details where the answer is not "no", the medicines,
 * and the patient's typed name as signature. The patient fills it in on the portal; the clinic's desk with the patient
 * for a folder (LV-06). Both send the same answers.
 */
function MedicalHistoryQuestionnaire({previous, intro, submitLabel, saving, failed, onSubmit, onCancel, resolveLanguageKey}: Props) {
    const [rows, setRows] = useState<Record<MedicalHistoryQuestion, Row>>(() => Object.fromEntries(
        MEDICAL_HISTORY_QUESTIONS.map((question) => {
            const before = previous?.answers.find((row) => row.question === question);
            return [question, {answer: before?.answer, detail: before?.detail ?? ""}];
        }),
    ) as Record<MedicalHistoryQuestion, Row>);
    const [medications, setMedications] = useState(previous?.medications ?? "");
    const [signedName, setSignedName] = useState("");
    const complete = MEDICAL_HISTORY_QUESTIONS.every((question) => rows[question].answer) && signedName.trim().length >= 3;

    const submit = () => onSubmit({
        answers: MEDICAL_HISTORY_QUESTIONS.flatMap((question) => {
            const {answer, detail} = rows[question];
            return answer ? [{question, answer, ...(answer !== "no" && detail.trim() ? {detail: detail.trim()} : {})}] : [];
        }),
        ...(medications.trim() ? {medications: medications.trim()} : {}),
        signedName: signedName.trim(),
    });

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">{intro}</p>
                {/* A healthy patient answers in one click; any answer can still be changed (LV-16). */}
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRows((current) => Object.fromEntries(
                        MEDICAL_HISTORY_QUESTIONS.map((question) => [question, {...current[question], answer: current[question].answer ?? "no"}]),
                    ) as Record<MedicalHistoryQuestion, Row>)}
                >
                    {resolveLanguageKey("noToAll")}
                </Button>
            </div>
            <ul className="flex flex-col divide-y">
                {MEDICAL_HISTORY_QUESTIONS.map((question) => {
                    const row = rows[question];
                    return (
                        <li key={question} className="flex flex-col gap-2 py-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm">{resolveLanguageKey(`question.${question}`)}</span>
                                <ToggleGroup
                                    type="single"
                                    spacing={0}
                                    variant="outline"
                                    size="sm"
                                    value={row.answer ?? ""}
                                    onValueChange={(next) => {
                                        const answer = MEDICAL_HISTORY_ANSWERS.find((value) => value === next);
                                        if (answer) setRows((current) => ({...current, [question]: {...current[question], answer}}));
                                    }}
                                    aria-label={String(resolveLanguageKey(`question.${question}`))}
                                >
                                    {MEDICAL_HISTORY_ANSWERS.map((answer) => (
                                        <ToggleGroupItem key={answer} value={answer} className="px-3">{resolveLanguageKey(`answer.${answer}`)}</ToggleGroupItem>
                                    ))}
                                </ToggleGroup>
                            </div>
                            {row.answer && row.answer !== "no" ? (
                                <Input
                                    value={row.detail}
                                    maxLength={MEDICAL_HISTORY_DETAIL_MAX}
                                    placeholder={String(resolveLanguageKey("detailPlaceholder"))}
                                    onChange={(event) => setRows((current) => ({...current, [question]: {...current[question], detail: event.target.value}}))}
                                />
                            ) : null}
                        </li>
                    );
                })}
            </ul>
            <div className="flex flex-col gap-2">
                <Label htmlFor="medical-history-medications">{resolveLanguageKey("medications")}</Label>
                <Textarea
                    id="medical-history-medications"
                    value={medications}
                    maxLength={MEDICAL_HISTORY_MEDICATIONS_MAX}
                    placeholder={String(resolveLanguageKey("medicationsPlaceholder"))}
                    onChange={(event) => setMedications(event.target.value)}
                />
            </div>
            <div className="flex flex-col gap-2">
                <Label htmlFor="medical-history-signature">{resolveLanguageKey("signature")}</Label>
                <Input id="medical-history-signature" value={signedName} onChange={(event) => setSignedName(event.target.value)} placeholder={String(resolveLanguageKey("signaturePlaceholder"))} />
                <p className="text-xs text-muted-foreground">{resolveLanguageKey("signatureHint")}</p>
            </div>
            {failed ? <p className="text-sm text-destructive">{resolveLanguageKey("failed")}</p> : null}
            <div className="flex flex-wrap gap-2">
                <Button type="button" disabled={!complete || saving} onClick={submit}>{submitLabel}</Button>
                <Button type="button" variant="ghost" disabled={saving} onClick={onCancel}>{resolveLanguageKey("cancel")}</Button>
            </div>
        </div>
    );
}

export default compose(withLanguage("src/modules/dentalClinic/components/custom/forms/medicalHistoryQuestionnaire.tsx"))(MedicalHistoryQuestionnaire);
