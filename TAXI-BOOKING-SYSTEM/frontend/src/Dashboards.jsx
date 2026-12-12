import { useCallback, useEffect, useMemo, useState } from 'react'
import { completeRide, downloadReceiptPdf, fetchCategories, fetchReceipt, fetchRiders, fetchDrivers, fetchRides, startRide } from './api.js'
import './Dashboards.css'

const money = (value) => `₹${Number(value || 0).toFixed(2)}`
const when = (value) => value ? new Date(value).toLocaleString() : '—'
const statusClass = (value) => `status-pill status-pill--${String(value || '').toLowerCase()}`

function RideTable({ rows, receiptAction, onDownloadReceipt, downloadingReceiptRide, busyRide, onStart, onComplete, mode }) {
  if (!rows.length) return <p className="dashboard-empty">No rides to show.</p>
  return (
    <div className="dashboard-table-wrap"><table className="dashboard-table">
      <thead><tr><th>Ride</th>{mode !== 'rider' && <th>Rider</th>}{mode === 'rider' && <th>Driver</th>}<th>Route</th><th>Status</th><th>Fare</th><th>Booked</th><th>Actions</th></tr></thead>
      <tbody>{rows.map((ride) => <tr key={ride.ride_id}>
        <td>#{ride.ride_id}</td>
        {mode !== 'rider' && <td>{ride.rider_name || '—'}</td>}
        {mode === 'rider' && <td>{ride.driver_name ? <>{ride.driver_name}{ride.driver_rating != null && <> · ★ {Number(ride.driver_rating).toFixed(2)}</>}{ride.driver_phone && <> · {ride.driver_phone}</>}</> : 'Searching for driver'}</td>}
        <td>{ride.pickup_location} <span className="route-arrow">→</span> {ride.drop_location}</td>
        <td><span className={statusClass(ride.ride_status)}>{mode === 'rider' ? ({ REQUESTED: 'Searching for driver', ASSIGNED: 'Driver assigned', IN_PROGRESS: 'Ride in progress', COMPLETED: 'Completed' }[ride.ride_status] || ride.ride_status.replace('_', ' ')) : ride.ride_status.replace('_', ' ')}</span></td>
        <td>{money(ride.fare)}</td>
        <td>{when(ride.booking_time)}</td>
        <td className="dashboard-actions">
          {mode === 'rider' && ride.ride_status === 'COMPLETED' && <><button className="small-action" onClick={() => receiptAction(ride.ride_id)}>Receipt</button>{' '}<button className="small-action" disabled={downloadingReceiptRide === ride.ride_id} onClick={() => onDownloadReceipt(ride.ride_id)}>{downloadingReceiptRide === ride.ride_id ? 'Preparing…' : 'Download PDF'}</button></>}
          {mode === 'driver' && ride.ride_status === 'ASSIGNED' && <button className="small-action" disabled={busyRide === ride.ride_id} onClick={() => onStart(ride.ride_id)}>Start ride</button>}
          {mode === 'driver' && ride.ride_status === 'IN_PROGRESS' && <button className="small-action" disabled={busyRide === ride.ride_id} onClick={() => onComplete(ride.ride_id)}>Complete ride</button>}
        </td>
      </tr>)}</tbody>
    </table></div>
  )
}

export default function Dashboards({ view }) {
  const [riders, setRiders] = useState([])
  const [drivers, setDrivers] = useState([])
  const [rides, setRides] = useState([])
  const [categories, setCategories] = useState([])
  const [riderId, setRiderId] = useState('')
  const [driverId, setDriverId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [receipt, setReceipt] = useState(null)
  const [busyRide, setBusyRide] = useState(null)
  const [downloadingReceiptRide, setDownloadingReceiptRide] = useState(null)
  const [actionMessage, setActionMessage] = useState('')

  const refreshData = useCallback(async () => {
    const results = await Promise.allSettled([fetchRiders(), fetchDrivers(), fetchRides(), fetchCategories()])
    const [riderResult, driverResult, rideResult, categoryResult] = results
    const failed = results.filter((result) => result.status === 'rejected')
    if (riderResult.status === 'fulfilled') {
      setRiders(riderResult.value)
      setRiderId((current) => current || String(riderResult.value[0]?.rider_id || ''))
    }
    if (driverResult.status === 'fulfilled') {
      setDrivers(driverResult.value)
      setDriverId((current) => current || String(driverResult.value[0]?.driver_id || ''))
    }
    if (rideResult.status === 'fulfilled') setRides(rideResult.value)
    if (categoryResult.status === 'fulfilled') setCategories(categoryResult.value)
    setError(failed.map((result) => result.reason.message).join(' · '))
    setLoading(false)
  }, [])

  useEffect(() => { Promise.resolve().then(refreshData) }, [refreshData])

  useEffect(() => {
    if (view === 'admin') return undefined
    const interval = window.setInterval(refreshData, 8000)
    return () => window.clearInterval(interval)
  }, [refreshData, view])

  const selectedRider = riders.find((rider) => String(rider.rider_id) === riderId)
  const selectedDriver = drivers.find((driver) => String(driver.driver_id) === driverId)
  const riderRides = useMemo(() => rides.filter((ride) => String(ride.rider_id) === riderId), [rides, riderId])
  const driverRides = useMemo(() => rides.filter((ride) => String(ride.driver_id) === driverId), [rides, driverId])
  const activeDriverRides = driverRides.filter((ride) => ['ASSIGNED', 'IN_PROGRESS'].includes(ride.ride_status))
  const completedDriverRides = driverRides.filter((ride) => ride.ride_status === 'COMPLETED')
  const completedEarnings = completedDriverRides.reduce((total, ride) => total + Number(ride.fare || 0), 0)
  const completedRides = rides.filter((ride) => ride.ride_status === 'COMPLETED')
  const requestedRides = rides.filter((ride) => ride.ride_status === 'REQUESTED')
  const activeRides = rides.filter((ride) => ['ASSIGNED', 'IN_PROGRESS'].includes(ride.ride_status))
  const revenue = completedRides.reduce((total, ride) => total + Number(ride.fare || 0), 0)
  const lockActive = selectedDriver?.locked_until && new Date(String(selectedDriver.locked_until).replace(' ', 'T')) > new Date()

  const showReceipt = async (rideId) => {
    setActionMessage('')
    try {
      const result = await fetchReceipt(rideId)
      setReceipt(result.receipt)
    } catch (requestError) {
      setActionMessage(requestError.message)
    }
  }

  const downloadReceipt = async (rideId) => {
    setDownloadingReceiptRide(rideId)
    setActionMessage('')
    try {
      const file = await downloadReceiptPdf(rideId)
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = `ride-${rideId}-receipt.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (requestError) {
      setActionMessage(requestError.message)
    } finally {
      setDownloadingReceiptRide(null)
    }
  }

  const runRideAction = async (rideId, action) => {
    setBusyRide(rideId)
    setActionMessage('')
    try {
      const result = action === 'start' ? await startRide(rideId) : await completeRide(rideId)
      setActionMessage(result.message || `Ride ${action}ed.`)
      await refreshData()
    } catch (requestError) {
      setActionMessage(requestError.message)
    } finally {
      setBusyRide(null)
    }
  }

  if (loading) return <section className="dashboard-page"><p className="dashboard-info">Loading dashboard data…</p></section>

  return (
    <section className="dashboard-page">
      <div className="dashboard-heading"><div><span className="dashboard-kicker">DEMONSTRATION DASHBOARD · NO AUTHENTICATION</span><h1>{view === 'rider' ? 'Rider dashboard' : view === 'driver' ? 'Driver dashboard' : 'Admin dashboard'}</h1><p>Demo data from the existing Flask APIs. This is not secure role-based access.</p></div><button className="dashboard-refresh" onClick={() => { setLoading(true); refreshData() }}>Refresh data</button></div>
      {error && <div className="dashboard-alert">Some dashboard data could not be loaded: {error}</div>}
      {actionMessage && <div className="dashboard-alert dashboard-alert--neutral">{actionMessage}</div>}

      {view === 'rider' && <>
        <div className="dashboard-panel dashboard-profile">
          <label>Demo rider<select value={riderId} onChange={(event) => { setRiderId(event.target.value); setReceipt(null) }}><option value="">Select rider</option>{riders.map((rider) => <option key={rider.rider_id} value={rider.rider_id}>{rider.rider_name} · #{rider.rider_id}</option>)}</select></label>
          {selectedRider ? <div className="profile-details"><div><small>NAME</small><strong>{selectedRider.rider_name}</strong></div><div><small>PHONE</small><strong>{selectedRider.phone}</strong></div><div><small>EMAIL</small><strong>{selectedRider.email || '—'}</strong></div></div> : <p className="dashboard-empty">No rider selected.</p>}
        </div>
        <div className="dashboard-panel"><div className="panel-title"><h2>Ride history</h2><span>{riderRides.length} rides</span></div><RideTable rows={riderRides} mode="rider" receiptAction={showReceipt} onDownloadReceipt={downloadReceipt} downloadingReceiptRide={downloadingReceiptRide} /></div>
        {receipt && <div className="dashboard-panel receipt-panel"><div className="panel-title"><h2>Receipt · Ride #{receipt.ride_id}</h2><button className="small-action" onClick={() => setReceipt(null)}>Close</button></div><div className="receipt-grid"><span>Route</span><strong>{receipt.pickup_location} → {receipt.drop_location}</strong><span>Driver</span><strong>{receipt.driver_name}</strong><span>Vehicle</span><strong>{receipt.category_name}</strong><span>Distance</span><strong>{Number(receipt.distance_km).toFixed(2)} km</strong><span>Payment</span><strong>{receipt.payment_mode}</strong><span>Total paid</span><strong>{money(receipt.fare)}</strong><span>Completed</span><strong>{when(receipt.completion_time)}</strong></div></div>}
      </>}

      {view === 'driver' && <>
        <div className="dashboard-panel dashboard-profile">
          <label>Demo driver<select value={driverId} onChange={(event) => setDriverId(event.target.value)}><option value="">Select driver</option>{drivers.map((driver) => <option key={driver.driver_id} value={driver.driver_id}>{driver.driver_name} · #{driver.driver_id}</option>)}</select></label>
          {selectedDriver ? <div className="profile-details"><div><small>DRIVER</small><strong>{selectedDriver.driver_name}</strong></div><div><small>RATING</small><strong>★ {Number(selectedDriver.rating).toFixed(2)}</strong></div><div><small>AVAILABILITY</small><strong>{selectedDriver.is_available ? 'Available' : 'On a ride'}</strong></div><div><small>LOCK STATUS</small><strong>{lockActive ? `Locked until ${when(selectedDriver.locked_until)}` : 'Not locked'}</strong></div></div> : <p className="dashboard-empty">No driver selected.</p>}
        </div>
        <div className="dashboard-metrics dashboard-metrics--two"><article><small>ACTIVE ASSIGNMENTS</small><strong>{activeDriverRides.length}</strong></article><article><small>COMPLETED EARNINGS</small><strong>{money(completedEarnings)}</strong></article></div>
        <div className="dashboard-panel"><div className="panel-title"><h2>Assigned rides</h2><span>Start and complete rides here</span></div><RideTable rows={activeDriverRides} mode="driver" busyRide={busyRide} onStart={(id) => runRideAction(id, 'start')} onComplete={(id) => runRideAction(id, 'complete')} /></div>
        <div className="dashboard-panel"><div className="panel-title"><h2>Completed rides</h2><span>{completedDriverRides.length} rides</span></div><RideTable rows={completedDriverRides} mode="driver" /></div>
      </>}

      {view === 'admin' && <>
        <div className="dashboard-metrics"><article><small>TOTAL RIDERS</small><strong>{riders.length}</strong></article><article><small>TOTAL DRIVERS</small><strong>{drivers.length}</strong></article><article><small>TOTAL RIDES</small><strong>{rides.length}</strong></article><article><small>COMPLETED</small><strong>{completedRides.length}</strong></article><article><small>REQUESTED</small><strong>{requestedRides.length}</strong></article><article><small>ACTIVE</small><strong>{activeRides.length}</strong></article><article><small>COMPLETED REVENUE</small><strong>{money(revenue)}</strong></article></div>
        <div className="dashboard-panel"><div className="panel-title"><h2>Drivers</h2><span>{drivers.length} drivers</span></div><div className="dashboard-table-wrap"><table className="dashboard-table"><thead><tr><th>Driver</th><th>Phone</th><th>Rating</th><th>Availability</th><th>Lock until</th><th>Completed rides</th><th>Earnings</th></tr></thead><tbody>{drivers.map((driver) => { const completed = rides.filter((ride) => String(ride.driver_id) === String(driver.driver_id) && ride.ride_status === 'COMPLETED'); return <tr key={driver.driver_id}><td>{driver.driver_name}</td><td>{driver.phone}</td><td>★ {Number(driver.rating).toFixed(2)}</td><td>{driver.is_available ? 'Available' : 'Busy'}</td><td>{when(driver.locked_until)}</td><td>{completed.length}</td><td>{money(completed.reduce((sum, ride) => sum + Number(ride.fare || 0), 0))}</td></tr> })}</tbody></table></div></div>
        <div className="dashboard-panel"><div className="panel-title"><h2>Vehicle categories</h2><span>Fare schedule</span></div><div className="category-list">{categories.map((category) => <div key={category.category_id}><strong>{category.category_name}</strong><span>Base {money(category.base_fare)} + {money(category.fare_per_km)}/km</span><span>Up to {category.capacity} riders</span></div>)}</div></div>
        <div className="dashboard-panel"><div className="panel-title"><h2>Awaiting driver assignment</h2><span>{requestedRides.length} requested</span></div><RideTable rows={requestedRides} mode="admin" /></div>
        <div className="dashboard-panel"><div className="panel-title"><h2>Recent rides</h2><span>{rides.length} rides · latest first</span></div><RideTable rows={rides} mode="admin" /></div>
      </>}
    </section>
  )
}
