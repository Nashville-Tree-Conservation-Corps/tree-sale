import "./Orders.css"
import { useState, useEffect } from "react"
import { getFinancials } from "../../services/orderServices"
import { Loading } from "../Loading"
import { PageTitle } from "../PageTitle"
import { ErrorMessage } from "../ErrorMessage"

const money = (amount) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount ?? 0)

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`

const Stat = ({ value, label, note }) => (
    <div className="summary-stat">
        <span className="summary-value">{value}</span>
        <span className="summary-label">{label}</span>
        {note && <span className="summary-note">{note}</span>}
    </div>
)

const CATEGORY_LABELS = { tree: "Trees", planting: "Plantings", guard: "Guards" }

export const Financials = () => {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(true)
    const [failed, setFailed] = useState(false)

    const loadSeason = (season) => {
        setLoading(true)
        setFailed(false)
        getFinancials(season)
            .then((payload) => setData(payload))
            .catch(() => setFailed(true))
            .finally(() => setLoading(false))
    }

    useEffect(() => loadSeason(undefined), [])

    const seasons = data
        ? (data.seasons.includes(data.season) ? data.seasons : [data.season, ...data.seasons])
        : []

    return (
        <div className="app-container">
            <PageTitle>Tree Sale</PageTitle>
            <div className="sales-header">
                <h2 className="page-header sales-heading">Financials</h2>
                {data && (
                    <label className="season-picker">
                        Season
                        <select value={data.season} onChange={(event) => loadSeason(event.target.value)}>
                            {seasons.map((season) => (
                                <option key={season} value={season}>{season}</option>
                            ))}
                        </select>
                    </label>
                )}
            </div>

            {failed && <ErrorMessage>Could not load financial data. Try again in a moment.</ErrorMessage>}

            {loading ? (
                <Loading />
            ) : (
                data && !failed && (
                    <>
                        <p className="financials-note">Canceled orders are not counted. Amounts are what customers were charged, including tax and shipping.</p>

                        <h3 className="sales-heading">All orders</h3>
                        <section className="sales-summary">
                            <Stat value={data.overall.orders} label="Orders" />
                            <Stat value={money(data.overall.subtotal)} label="Before discounts" />
                            <Stat value={money(data.overall.discounts)} label="Discounts" />
                            <Stat value={money(data.overall.total)} label="Order total" />
                            {data.overall.refunded > 0 && <Stat value={money(data.overall.refunded)} label="Refunded" />}
                        </section>

                        <h3 className="sales-heading">Orders with discounts</h3>
                        <section className="sales-summary">
                            <Stat value={data.withDiscounts.orders} label="Orders" />
                            <Stat value={money(data.withDiscounts.subtotal)} label="Before discounts" />
                            <Stat value={money(data.withDiscounts.discounts)} label="Discounts" />
                            <Stat value={money(data.withDiscounts.total)} label="Order total" />
                        </section>

                        <h3 className="sales-heading">Orders without discounts</h3>
                        <section className="sales-summary">
                            <Stat value={data.withoutDiscounts.orders} label="Orders" />
                            <Stat value={money(data.withoutDiscounts.total)} label="Order total" />
                        </section>

                        <h3 className="sales-heading">Fulfilled vs. not yet</h3>
                        <section className="sales-summary">
                            <Stat value={money(data.fulfilled.total)} label="Fulfilled" note={plural(data.fulfilled.orders, "order")} />
                            <Stat value={money(data.unfulfilled.total)} label="Not fulfilled" note={plural(data.unfulfilled.orders, "order")} />
                        </section>

                        <h3 className="sales-heading">By discount code</h3>
                        {data.byCode.length === 0 ? (
                            <p className="financials-note">No discount codes were used this season.</p>
                        ) : (
                            <table className="financials-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Code</th>
                                        <th scope="col">Orders</th>
                                        <th scope="col">Discounts</th>
                                        <th scope="col">Order total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.byCode.map((row) => (
                                        <tr key={row.code}>
                                            <th scope="row">{row.code}</th>
                                            <td>{row.orders}</td>
                                            <td>{money(row.discounts)}</td>
                                            <td>{money(row.total)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                        <p className="financials-note">An order that used two codes appears under each, so these rows can add up to more than the discount total.</p>

                        <h3 className="sales-heading">Sales by item type</h3>
                        <table className="financials-table">
                            <thead>
                                <tr>
                                    <th scope="col">Type</th>
                                    <th scope="col">Quantity</th>
                                    <th scope="col">Sales before discounts</th>
                                </tr>
                            </thead>
                            <tbody>
                                {Object.entries(CATEGORY_LABELS).map(([kind, label]) => (
                                    <tr key={kind}>
                                        <th scope="row">{label}</th>
                                        <td>{data.byCategory[kind].quantity}</td>
                                        <td>{money(data.byCategory[kind].sales)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </>
                )
            )}
        </div>
    )
}
