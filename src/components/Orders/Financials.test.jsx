import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { Financials } from "./Financials"

const { mockGetFinancials } = vi.hoisted(() => ({ mockGetFinancials: vi.fn() }))

vi.mock("../../services/orderServices", () => ({ getFinancials: mockGetFinancials }))

const tally = (overrides = {}) => ({ orders: 0, subtotal: 0, discounts: 0, shipping: 0, tax: 0, total: 0, refunded: 0, ...overrides })

const payload = (overrides = {}) => ({
    season: "2026-2027",
    seasons: ["2026-2027", "2025-2026"],
    overall: tally({ orders: 10, subtotal: 1500, discounts: 250.5, total: 1249.5 }),
    withDiscounts: tally({ orders: 4, subtotal: 600, discounts: 250.5, total: 349.5 }),
    withoutDiscounts: tally({ orders: 6, total: 900 }),
    fulfilled: tally({ orders: 7, total: 800 }),
    unfulfilled: tally({ orders: 3, total: 449.5 }),
    byCategory: {
        tree: { quantity: 20, sales: 1200 },
        planting: { quantity: 5, sales: 250 },
        guard: { quantity: 8, sales: 50 }
    },
    byCode: [
        { code: "MWS25", orders: 3, discounts: 200, total: 300 },
        { code: "Volunteer", orders: 1, discounts: 50.5, total: 49.5 }
    ],
    ...overrides
})

describe("Financials", () => {
    beforeEach(() => vi.clearAllMocks())

    it("shows the loading spinner until the data arrives", () => {
        mockGetFinancials.mockReturnValue(new Promise(() => {}))
        render(<Financials />)
        expect(screen.getByText(/loading/i)).toBeInTheDocument()
    })

    it("shows all-order totals and discounted-order totals as money", async () => {
        mockGetFinancials.mockResolvedValue(payload())
        render(<Financials />)

        expect(await screen.findByText("$1,249.50")).toBeInTheDocument()
        expect(screen.getAllByText("$250.50")).toHaveLength(2)
        expect(screen.getByText("$349.50")).toBeInTheDocument()
        expect(screen.getByText("$900.00")).toBeInTheDocument()
    })

    it("lists each discount code with its totals", async () => {
        mockGetFinancials.mockResolvedValue(payload())
        render(<Financials />)

        const row = (await screen.findByRole("rowheader", { name: "MWS25" })).closest("tr")
        expect(within(row).getByText("3")).toBeInTheDocument()
        expect(within(row).getByText("$200.00")).toBeInTheDocument()
        expect(within(row).getByText("$300.00")).toBeInTheDocument()
    })

    it("says so when no codes were used", async () => {
        mockGetFinancials.mockResolvedValue(payload({ byCode: [] }))
        render(<Financials />)

        expect(await screen.findByText(/no discount codes were used/i)).toBeInTheDocument()
    })

    it("reloads when another season is chosen", async () => {
        const user = userEvent.setup()
        mockGetFinancials.mockResolvedValue(payload())
        render(<Financials />)

        await user.selectOptions(await screen.findByLabelText("Season"), "2025-2026")

        expect(mockGetFinancials).toHaveBeenLastCalledWith("2025-2026")
    })

    it("shows an error when loading fails", async () => {
        mockGetFinancials.mockRejectedValue(new Error("boom"))
        render(<Financials />)

        expect(await screen.findByText(/could not load financial data/i)).toBeInTheDocument()
    })
})
