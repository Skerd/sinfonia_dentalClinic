import {useState} from "react";
import {compose} from "redux";
import {useFormContext} from "react-hook-form";
import {FormField, FormItem, FormLabel, FormMessage} from "@coreModule/components/ui/form.tsx";
import {Button} from "@coreModule/components/ui/button.tsx";
import {cn} from "@coreModule/components/lib/utils.ts";
import withLanguage, {type WithLanguageType} from "@coreModule/helpers/hocs/withLanguage.tsx";
import {FDI_PERMANENT_TEETH, FDI_PRIMARY_TEETH} from "armonia/src/modules/dentalClinic/constants/index.ts";

type ToothPickerProps = {
    name: string;
    label?: string;
    loading?: boolean;
};

/**
 * One tooth seen from the cheek side, in a box `w` wide and 100 high with the biting edge at the bottom (an upper
 * tooth; lower teeth are drawn mirrored): crown height, neck width, where the root tips end, how many roots show and
 * the shape of the biting edge. Proportions follow textbook tooth sizes.
 */
type ToothShape = {
    w: number;
    neck: number;
    crown: number;
    apex: number;
    roots: 1 | 2 | 3;
    edge: "flat" | "pointed" | "bicuspid" | "molar";
    /** Its name in the language file. */
    type: string;
};

/** By the second FDI digit. */
const UPPER_PERMANENT: Record<string, ToothShape> = {
    1: {w: 26, neck: 17, crown: 34, apex: 8, roots: 1, edge: "flat", type: "centralIncisor"},
    2: {w: 21, neck: 13, crown: 31, apex: 14, roots: 1, edge: "flat", type: "lateralIncisor"},
    3: {w: 24, neck: 16, crown: 34, apex: 2, roots: 1, edge: "pointed", type: "canine"},
    4: {w: 23, neck: 16, crown: 30, apex: 12, roots: 2, edge: "bicuspid", type: "firstPremolar"},
    5: {w: 22, neck: 15, crown: 30, apex: 12, roots: 1, edge: "bicuspid", type: "secondPremolar"},
    6: {w: 33, neck: 26, crown: 28, apex: 16, roots: 3, edge: "molar", type: "firstMolar"},
    7: {w: 31, neck: 24, crown: 27, apex: 18, roots: 3, edge: "molar", type: "secondMolar"},
    8: {w: 28, neck: 21, crown: 26, apex: 24, roots: 2, edge: "molar", type: "thirdMolar"},
};
const LOWER_PERMANENT: Record<string, ToothShape> = {
    1: {w: 17, neck: 11, crown: 30, apex: 14, roots: 1, edge: "flat", type: "centralIncisor"},
    2: {w: 18, neck: 12, crown: 31, apex: 12, roots: 1, edge: "flat", type: "lateralIncisor"},
    3: {w: 23, neck: 15, crown: 34, apex: 4, roots: 1, edge: "pointed", type: "canine"},
    4: {w: 22, neck: 15, crown: 30, apex: 12, roots: 1, edge: "bicuspid", type: "firstPremolar"},
    5: {w: 22, neck: 15, crown: 29, apex: 12, roots: 1, edge: "bicuspid", type: "secondPremolar"},
    6: {w: 34, neck: 27, crown: 27, apex: 16, roots: 2, edge: "molar", type: "firstMolar"},
    7: {w: 32, neck: 25, crown: 26, apex: 18, roots: 2, edge: "molar", type: "secondMolar"},
    8: {w: 31, neck: 23, crown: 25, apex: 24, roots: 2, edge: "molar", type: "thirdMolar"},
};
const UPPER_PRIMARY: Record<string, ToothShape> = {
    1: {w: 22, neck: 15, crown: 26, apex: 30, roots: 1, edge: "flat", type: "centralIncisor"},
    2: {w: 18, neck: 12, crown: 24, apex: 32, roots: 1, edge: "flat", type: "lateralIncisor"},
    3: {w: 21, neck: 14, crown: 27, apex: 24, roots: 1, edge: "pointed", type: "canine"},
    4: {w: 24, neck: 18, crown: 24, apex: 34, roots: 3, edge: "molar", type: "firstMolar"},
    5: {w: 28, neck: 22, crown: 25, apex: 32, roots: 3, edge: "molar", type: "secondMolar"},
};
const LOWER_PRIMARY: Record<string, ToothShape> = {
    1: {w: 15, neck: 10, crown: 24, apex: 32, roots: 1, edge: "flat", type: "centralIncisor"},
    2: {w: 16, neck: 10, crown: 24, apex: 32, roots: 1, edge: "flat", type: "lateralIncisor"},
    3: {w: 18, neck: 12, crown: 26, apex: 26, roots: 1, edge: "pointed", type: "canine"},
    4: {w: 26, neck: 20, crown: 23, apex: 34, roots: 2, edge: "molar", type: "firstMolar"},
    5: {w: 32, neck: 25, crown: 24, apex: 32, roots: 2, edge: "molar", type: "secondMolar"},
};
/** By the first FDI digit (permanent 1–4, primary 5–8). */
const QUADRANTS: Record<string, string> = {
    1: "upperRight", 2: "upperLeft", 3: "lowerLeft", 4: "lowerRight", 5: "upperRight", 6: "upperLeft", 7: "lowerLeft", 8: "lowerRight",
};
const UPPER_QUADRANTS = new Set(["1", "2", "5", "6"]);

/** The biting edge, from the distal corner to the mesial one: straight, one cusp, two cusps or three. */
function biteEdge({w, edge}: ToothShape, bottom: number, left: number, corner: number): string {
    const at = (fraction: number) => (w * fraction).toFixed(2);
    if (edge === "flat") return `Q${at(0.5)},${bottom + 1.5} ${left},${corner}`;
    if (edge === "pointed") return `Q${at(0.78)},${bottom - 1} ${at(0.5)},${bottom + 1.8} Q${at(0.22)},${bottom - 1} ${left},${corner}`;
    if (edge === "bicuspid") {
        return `Q${at(0.86)},${bottom + 0.5} ${at(0.7)},${bottom + 0.8} Q${at(0.56)},${bottom + 0.8} ${at(0.5)},${bottom - 2.5} `
            + `Q${at(0.44)},${bottom + 0.8} ${at(0.3)},${bottom + 0.8} Q${at(0.14)},${bottom + 0.5} ${left},${corner}`;
    }
    return `Q${at(0.9)},${bottom + 0.6} ${at(0.8)},${bottom + 0.8} Q${at(0.72)},${bottom + 0.8} ${at(0.65)},${bottom - 2} `
        + `Q${at(0.58)},${bottom + 0.8} ${at(0.5)},${bottom + 0.9} Q${at(0.42)},${bottom + 0.8} ${at(0.35)},${bottom - 2} `
        + `Q${at(0.28)},${bottom + 0.8} ${at(0.2)},${bottom + 0.8} Q${at(0.1)},${bottom + 0.6} ${left},${corner}`;
}

/** The crown: narrow at the neck, widest near the bite, closed at the neck by the gum line's curve. */
function crownPath(shape: ToothShape): string {
    const {w, neck, crown} = shape;
    const bottom = 99;
    const left = 0.8;
    const right = w - 0.8;
    const top = bottom - crown;
    const corner = bottom - crown * 0.12;
    const neckLeft = w / 2 - neck / 2;
    const neckRight = w / 2 + neck / 2;
    return `M${neckLeft},${top} Q${w / 2},${top - 3} ${neckRight},${top} `
        + `C${right},${top + crown * 0.25} ${right},${corner - crown * 0.25} ${right},${corner} `
        + `${biteEdge(shape, bottom, left, corner)} `
        + `C${left},${corner - crown * 0.25} ${left},${top + crown * 0.25} ${neckLeft},${top} Z`;
}

/**
 * The roots: one tapering root, or two splitting at the furcation; an upper molar's third (palatal) root shows behind
 * them. Each runs a little into the crown, which is drawn over it.
 */
function rootPaths({w, neck, crown, apex, roots}: ToothShape): {front: string; back?: string} {
    const top = 99 - crown;
    const length = top - apex;
    const middle = w / 2;
    const neckLeft = middle - neck / 2;
    const neckRight = middle + neck / 2;
    const under = top + 4;
    const single = (fromX: number, toX: number, tip: number) => {
        const center = (fromX + toX) / 2;
        const width = toX - fromX;
        return `M${fromX},${under} L${fromX},${top} C${fromX + 0.5},${top - length * 0.5} ${center - width * 0.22},${tip + length * 0.08} ${center},${tip} `
            + `C${center + width * 0.22},${tip + length * 0.08} ${toX - 0.5},${top - length * 0.5} ${toX},${top} L${toX},${under} Z`;
    };
    if (roots === 1) return {front: single(neckLeft, neckRight, apex)};
    const half = neck / 2;
    const fork = top - length * 0.35;
    const leftTip = (neckLeft + middle) / 2 - 1;
    const rightTip = (middle + neckRight) / 2 + 1;
    const front = `M${neckLeft},${under} L${neckLeft},${top} C${neckLeft},${top - length * 0.5} ${leftTip - half * 0.35},${apex + 4} ${leftTip},${apex} `
        + `C${leftTip + half * 0.4},${apex + 3} ${middle - 1.5},${fork - length * 0.1} ${middle},${fork} `
        + `C${middle + 1.5},${fork - length * 0.1} ${rightTip - half * 0.4},${apex + 5} ${rightTip},${apex + 2} `
        + `C${rightTip + half * 0.35},${apex + 6} ${neckRight},${top - length * 0.5} ${neckRight},${top} L${neckRight},${under} Z`;
    return roots === 3 ? {front, back: single(middle - neck * 0.24, middle + neck * 0.24, apex - 4)} : {front};
}

type ChartTooth = {tooth: string; shape: ToothShape; upper: boolean; crown: string; front: string; back?: string};

function chartTooth(tooth: string, primary: boolean): ChartTooth {
    const upper = UPPER_QUADRANTS.has(tooth[0]);
    const shapes = primary ? (upper ? UPPER_PRIMARY : LOWER_PRIMARY) : (upper ? UPPER_PERMANENT : LOWER_PERMANENT);
    const shape = shapes[tooth[1]];
    return {tooth, shape, upper, crown: crownPath(shape), ...rootPaths(shape)};
}

/** Rows as the chart reads them: upper jaw, then lower, each split at the midline (patient's right on the left). */
function chartRows(primary: boolean): ChartTooth[][][] {
    const teeth = (primary ? FDI_PRIMARY_TEETH : FDI_PERMANENT_TEETH).map((tooth) => chartTooth(tooth, primary));
    const quarter = teeth.length / 4;
    return [
        [teeth.slice(0, quarter), teeth.slice(quarter, quarter * 2)],
        [teeth.slice(quarter * 2, quarter * 3), teeth.slice(quarter * 3)],
    ];
}

const CHARTS = {permanent: chartRows(false), primary: chartRows(true)};

/** Sum of tooth widths in the chart's widest row. */
const rowWidth = (rows: ChartTooth[][][]) => Math.max(...rows.map((row) => row.flat().reduce((sum, tooth) => sum + tooth.shape.w, 0)));
/** The adult chart's width in rem; the children's chart keeps the same tooth size, so it is narrower. */
const ADULT_CHART_REM = 42;

/** Enamel white, roots ivory; a picked tooth turns blue. Chosen here, not by variants, so dark mode cannot override it. */
const COLORS = {
    crown: "fill-white stroke-slate-400 dark:fill-slate-100",
    root: "fill-[#f1e9d8] stroke-slate-400 dark:fill-[#ddd2bb]",
    rootBehind: "fill-[#e3d6bc] stroke-slate-400 dark:fill-[#c9bc9f]",
};
const PICKED = {
    crown: "fill-sky-500 stroke-sky-700",
    root: "fill-sky-200 stroke-sky-700",
    rootBehind: "fill-sky-300 stroke-sky-700",
};

/** Every tooth's box is as wide as the tooth, so the whole chart keeps one scale. */
function ToothDrawing({tooth, picked}: {tooth: ChartTooth; picked: boolean}) {
    const colors = picked ? PICKED : COLORS;
    const outline = picked ? "" : "group-hover/tooth:stroke-sky-500";
    return (
        <svg viewBox={`0 0 ${tooth.shape.w} 100`} className="block h-auto w-full overflow-visible" aria-hidden>
            <g transform={tooth.upper ? undefined : "matrix(1 0 0 -1 0 100)"}>
                {tooth.back ? <path d={tooth.back} className={cn(colors.rootBehind, outline)} strokeWidth={1} vectorEffect="non-scaling-stroke" /> : null}
                <path d={tooth.front} className={cn(colors.root, outline)} strokeWidth={1} vectorEffect="non-scaling-stroke" />
                <path d={tooth.crown} className={cn(colors.crown, outline)} strokeWidth={1} vectorEffect="non-scaling-stroke" />
            </g>
        </svg>
    );
}

const byChartOrder = (left: string, right: string) => Number(left) - Number(right);

/**
 * Picks teeth on a dental chart: every tooth drawn from the cheek side with its roots, upper jaw above the bite line and
 * lower below, the patient's right on the viewer's left, as the dentist faces the patient. The value is the list of
 * FDI numbers.
 */
function ToothPicker({name, label, loading = false, resolveLanguageKey}: ToothPickerProps & WithLanguageType) {
    const form = useFormContext();
    const [primary, setPrimary] = useState(false);
    const [pointed, setPointed] = useState<ChartTooth | null>(null);
    const rows = primary ? CHARTS.primary : CHARTS.permanent;
    const describe = (tooth: ChartTooth) =>
        `${tooth.tooth} · ${resolveLanguageKey(`types.${tooth.shape.type}`)}, ${resolveLanguageKey(`quadrants.${QUADRANTS[tooth.tooth[0]]}`)}`;

    return (
        <FormField
            control={form.control}
            name={name}
            render={({field}) => {
                const selected: string[] = Array.isArray(field.value) ? field.value : [];
                // A line priced per tooth counts its teeth: the quantity follows the picked teeth while it still matches
                // the previous count, so two teeth are never charged as one (LV-08); a quantity set by hand is kept.
                const quantityName = name.endsWith(".teeth") ? name.replace(/\.teeth$/, ".quantity") : null;
                const choose = (next: string[]) => {
                    const before: string[] = Array.isArray(form.getValues(name)) ? form.getValues(name) : [];
                    field.onChange(next);
                    if (!quantityName) return;
                    const quantity = Number(form.getValues(quantityName));
                    if (!quantity || quantity === Math.max(1, before.length)) form.setValue(quantityName, Math.max(1, next.length), {shouldDirty: true});
                };
                // Read the field, not this render's copy, so quick clicks in a row all count.
                const toggle = (tooth: string) => {
                    const current: string[] = Array.isArray(form.getValues(name)) ? form.getValues(name) : [];
                    choose(current.includes(tooth) ? current.filter((entry) => entry !== tooth) : [...current, tooth]);
                };
                const toothButton = (tooth: ChartTooth) => {
                    const picked = selected.includes(tooth.tooth);
                    const number = (
                        <span className={cn("text-[10px] leading-none tabular-nums sm:text-[11px]", picked ? "font-semibold text-sky-600 dark:text-sky-400" : "text-muted-foreground")}>
                            {tooth.tooth}
                        </span>
                    );
                    return (
                        <Button
                            key={tooth.tooth}
                            type="button"
                            variant="bare"
                            disabled={loading}
                            aria-pressed={picked}
                            aria-label={describe(tooth)}
                            onClick={() => toggle(tooth.tooth)}
                            onMouseEnter={() => setPointed(tooth)}
                            onMouseLeave={() => setPointed(null)}
                            onFocus={() => setPointed(tooth)}
                            onBlur={() => setPointed(null)}
                            className={cn(
                                "group/tooth flex min-w-0 flex-col items-center gap-1 rounded-md px-px py-1 transition-colors hover:bg-muted/70 disabled:pointer-events-auto disabled:opacity-100",
                                picked && "bg-sky-500/10 hover:bg-sky-500/15",
                                tooth.upper ? "justify-end" : "justify-start",
                            )}
                            style={{flexGrow: tooth.shape.w, flexBasis: 0}}
                        >
                            {tooth.upper ? number : null}
                            <ToothDrawing tooth={tooth} picked={picked} />
                            {tooth.upper ? null : number}
                        </Button>
                    );
                };
                const row = (quadrants: ChartTooth[][], jaw: string, upper: boolean) => (
                    <div role="group" aria-label={resolveLanguageKey(jaw)} className={cn("flex", upper ? "items-end" : "items-start")}>
                        {quadrants[0].map(toothButton)}
                        <span className="mx-1 w-px self-stretch bg-border" aria-hidden />
                        {quadrants[1].map(toothButton)}
                    </div>
                );
                return (
                    <FormItem>
                        <div className="flex items-center justify-between gap-2">
                            {label ? <FormLabel>{label}</FormLabel> : <span />}
                            <Button type="button" variant="ghost" size="sm" onClick={() => setPrimary((current) => !current)}>
                                {resolveLanguageKey(primary ? "permanent" : "primary")}
                            </Button>
                        </div>
                        <div
                            className="mx-auto flex w-full select-none flex-col gap-1 rounded-lg border bg-muted/20 p-2 sm:p-3"
                            style={{maxWidth: `${(ADULT_CHART_REM * rowWidth(rows)) / rowWidth(CHARTS.permanent)}rem`}}
                        >
                            {row(rows[0], "upperJaw", true)}
                            <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground" aria-hidden>
                                <span>{resolveLanguageKey("right")}</span>
                                <span className="h-px flex-1 bg-border" />
                                <span>{resolveLanguageKey("left")}</span>
                            </div>
                            {row(rows[1], "lowerJaw", false)}
                        </div>
                        <div className="flex min-h-8 items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span aria-live="polite">
                                {pointed
                                    ? describe(pointed)
                                    : selected.length
                                        ? `${resolveLanguageKey("selected")}: ${[...selected].sort(byChartOrder).join(", ")}`
                                        : resolveLanguageKey("hint")}
                            </span>
                            {selected.length ? (
                                <Button type="button" variant="ghost" size="sm" disabled={loading} onClick={() => choose([])}>
                                    {resolveLanguageKey("clear")}
                                </Button>
                            ) : null}
                        </div>
                        <FormMessage />
                    </FormItem>
                );
            }}
        />
    );
}

export default compose(withLanguage("src/modules/dentalClinic/components/custom/forms/toothPicker.tsx"))(ToothPicker);
