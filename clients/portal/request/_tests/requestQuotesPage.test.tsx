import {render, screen} from "@testing-library/react";
import {beforeEach, describe, expect, it, vi} from "vitest";
import {Provider} from "react-redux";
import {MemoryRouter} from "react-router-dom";

const {apiClientMock} = vi.hoisted(() => ({apiClientMock: vi.fn()}));
vi.mock("@coreModule/helpers/apiClient/apiClient.ts", () => ({default: apiClientMock}));

import {store} from "@coreModule/helpers/redux/store/generalStore.ts";
import RequestQuotesPage from "../requestQuotesPage.tsx";

// Shaped like the live `patientPortal/clinics` answer.
const CLINICS = {
    data: [{
        _id: "c1",
        name: "Perla Dent",
        slug: "perla-dent",
        cities: ["Tirana"],
        languagesSpoken: [],
        implantBrands: [],
        treatmentCategories: ["checkup", "hygiene", "whitening", "filling"],
        rating: {average: 4.5, count: 2},
        fromPrices: [
            {category: "checkup", price: 25, perTooth: false},
            {category: "hygiene", price: 45, perTooth: false},
            {category: "whitening", price: 150, perTooth: false},
            {category: "filling", price: 60, perTooth: false},
        ],
        currency: {_id: "eur", abbreviation: "EUR"},
    }],
};

describe("the clinic list of the estimate request page", () => {
    beforeEach(() => {
        apiClientMock.mockReset();
        apiClientMock.mockImplementation(({url}: {url: string}) => Promise.resolve({data: url.endsWith("/clinics") ? CLINICS : {data: []}}));
    });

    // Live 2026-11-29: price rows keyed by their text were all "" until the dictionary came, and two blank rows stayed.
    it("shows each clinic's first three from-prices once its texts load, with no blank rows", async () => {
        const {container} = render(
            <Provider store={store}>
                <MemoryRouter initialEntries={["/dentists/request-quotes"]}><RequestQuotesPage /></MemoryRouter>
            </Provider>,
        );
        expect(await screen.findByText(/Check-up from €25/)).toBeInTheDocument();
        const card = screen.getByText("Perla Dent").closest("li")!;
        const lines = [...card.querySelectorAll("p")].map((line) => line.textContent ?? "").filter((text) => / from /.test(text) || text === "");
        expect(lines).toEqual(["Check-up from €25", "Cleaning & hygiene from €45", "Whitening from €150"]);
        expect(container.textContent).not.toContain("Filling from");
    });
});
