/* eslint-disable react/prop-types */
import DoubleLineChart from "@/components/charts/DoubleLineChart"
import { Switch } from "@/components/ui/switch"
import { getSalesByGroup } from "@/lib/request"
import { useState } from "react"
import { useSelector } from "react-redux"
import { useParams } from "react-router-dom"
import { toast } from "react-toastify"
import useUnit from "@/hooks/useUnit"

const PERIOD_TABS = ["Weekly", "Monthly", "Quarterly", "Yearly"]

const SalesPerformanceCard = ({ initialSalesData }) => {
  const { id } = useParams()
  const business = useSelector((state) => state.authentication.business)
  const token = useSelector((state) => state.authentication.token)
  const { label } = useUnit()
  const [salesDataState, setSalesDataState] = useState(initialSalesData)
  const [showAmount, setShowAmount] = useState(true)
  const [isKg, setIsKg] = useState(false)
  const [activeTab, setActiveTab] = useState("Weekly")

  const handleChange = async (parameter) => {
    const response = await getSalesByGroup(token, business.id, id, parameter)
    if (response.success) {
      toast.success(`${parameter} sales data loaded`)
      setSalesDataState(response.data)
    } else {
      toast.error(`Error loading ${parameter} sales data`)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight text-slate-900">Location performance</h2>
          <p className="mt-1 text-sm text-slate-500">Sales amount and quantity over time</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
          <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-1">
            {PERIOD_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setActiveTab(tab)
                  handleChange(tab.toLowerCase())
                }}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  activeTab === tab
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-end gap-2 sm:justify-start">
            <span className="text-sm font-medium text-slate-600">Amount</span>
            <Switch
              checked={isKg}
              onCheckedChange={(checked) => {
                setIsKg(checked)
                setShowAmount(!checked)
              }}
              aria-label={`Toggle between amount and ${label}`}
            />
            <span className="text-sm font-medium text-slate-600">{label}</span>
          </div>
        </div>
      </div>
      <div className="mt-4">
        {showAmount ? (
          <DoubleLineChart
            _SalesData={salesDataState}
            xKey="group"
            y1Key="totalSalesAmount"
            toolTipTitle="total Sales Amount: ₦"
            name="Sales Amount"
          />
        ) : (
          <DoubleLineChart
            stroke="hsl(var(--chart-4))"
            _SalesData={salesDataState}
            xKey="group"
            y1Key="totalSalesKg"
            toolTipTitle={`total ${label} quantity: `}
            name={`Sales ${label} quantity`}
          />
        )}
      </div>
    </div>
  )
}

export default SalesPerformanceCard
