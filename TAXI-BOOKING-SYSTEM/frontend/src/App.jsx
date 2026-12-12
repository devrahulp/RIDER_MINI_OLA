import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import BookingMap from './components/BookingMap.jsx'
import Dashboards from './Dashboards.jsx'
import { bookRide, fetchCategories, fetchFareEstimate, fetchRiders, fetchRoadRoute, reverseGeocode } from './api.js'
import './App.css'

const fallbackDistance = (a, b) => {
  const rad = (value) => value * Math.PI / 180
  const dLat = rad(b[0] - a[0])
  const dLon = rad(b[1] - a[1])
  const v = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2
  return 6371.0088 * 2 * Math.asin(Math.sqrt(v))
}

const coordinateText = (point) => point ? `${point[0].toFixed(5)}, ${point[1].toFixed(5)}` : 'Tap the map to choose'
const isValidPoint = (point) => point
  && point.length === 2
  && point.every(Number.isFinite)
  && Math.abs(point[0]) <= 90
  && Math.abs(point[1]) <= 180

function App() {
  const [activeView, setActiveView] = useState('booking')
  const [pickupLocation, setPickupLocation] = useState(null)
  const [dropLocation, setDropLocation] = useState(null)
  const [selectionMode, setSelectionMode] = useState('pickup')
  const [categoryId, setCategoryId] = useState('')
  const [paymentMode, setPaymentMode] = useState('CASH')
  const [riderId, setRiderId] = useState('')
  const [categories, setCategories] = useState([])
  const [riders, setRiders] = useState([])
  const [categoriesLoadError, setCategoriesLoadError] = useState('')
  const [ridersLoadError, setRidersLoadError] = useState('')
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [addresses, setAddresses] = useState({ pickup: '', drop: '' })
  const [route, setRoute] = useState(null)
  const [estimateState, setEstimateState] = useState(null)
  const [routeMessage, setRouteMessage] = useState('Select pickup and drop on the map to plan your ride.')
  const [loading, setLoading] = useState(false)
  const [booking, setBooking] = useState(false)
  const [notice, setNotice] = useState(null)
  const addressRequestIds = useRef({ pickup: 0, drop: 0 })
  const bookingInFlight = useRef(false)

  useEffect(() => {
    let active = true
    Promise.allSettled([fetchCategories(), fetchRiders()]).then(([categoryResult, riderResult]) => {
      if (!active) return
      if (categoryResult.status === 'fulfilled') {
        setCategories(categoryResult.value)
        setCategoryId((current) => current || String(categoryResult.value[0]?.category_id || ''))
        setCategoriesLoadError(categoryResult.value.length ? '' : 'No vehicle categories are available.')
      } else {
        setCategoriesLoadError(`Vehicle categories could not be loaded: ${categoryResult.reason.message}`)
      }
      if (riderResult.status === 'fulfilled') {
        setRiders(riderResult.value)
        setRiderId((current) => current || String(riderResult.value[0]?.rider_id || ''))
        setRidersLoadError(riderResult.value.length ? '' : 'No riders are available.')
      } else {
        setRidersLoadError(`Riders could not be loaded: ${riderResult.reason.message}`)
      }
      setOptionsLoading(false)
    })
    return () => { active = false }
  }, [])

  const setLocation = useCallback((key, point) => {
    if (key === 'pickup') setPickupLocation(point)
    else setDropLocation(point)
    setAddresses((current) => ({ ...current, [key]: '' }))
    setRoute(null)
    setNotice(null)
    const requestId = ++addressRequestIds.current[key]
    reverseGeocode(point).then((address) => {
      if (addressRequestIds.current[key] === requestId) {
        setAddresses((current) => ({ ...current, [key]: address }))
      }
    }).catch(() => {})
  }, [])

  const handleMapPick = useCallback((point) => {
    if (selectionMode === 'pickup') {
      setLocation('pickup', point)
      if (!dropLocation) setSelectionMode('drop')
      return
    }
    if (selectionMode === 'drop') setLocation('drop', point)
  }, [dropLocation, selectionMode, setLocation])

  useEffect(() => {
    if (!pickupLocation || !dropLocation) return
    let active = true
    Promise.resolve().then(() => {
      if (!active) return null
      setLoading(true)
      setRouteMessage('Finding a road route…')
      return fetchRoadRoute(pickupLocation, dropLocation)
    }).then((result) => {
      if (!result) return
      if (!active) return
      setRoute(result)
      setRouteMessage('Road distance from OpenStreetMap routing.')
    }).catch(() => {
      if (!active) return
      setRoute(null)
      setRouteMessage('Road routing unavailable; showing a straight-line estimate. The server will validate the final booking distance.')
    }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [pickupLocation, dropLocation])

  const estimateRequest = useMemo(() => {
    if (!isValidPoint(pickupLocation) || !isValidPoint(dropLocation) || !categoryId) return null
    return {
      category_id: Number(categoryId),
      pickup_latitude: pickupLocation[0],
      pickup_longitude: pickupLocation[1],
      drop_latitude: dropLocation[0],
      drop_longitude: dropLocation[1],
    }
  }, [categoryId, dropLocation, pickupLocation])
  const estimateKey = estimateRequest ? JSON.stringify(estimateRequest) : ''

  useEffect(() => {
    if (!estimateRequest) return
    let active = true
    Promise.resolve().then(() => fetchFareEstimate(estimateRequest)).then((data) => {
      if (active) setEstimateState({ key: estimateKey, status: 'ready', data })
    }).catch((error) => {
      if (active) setEstimateState({ key: estimateKey, status: 'error', error: error.message })
    })
    return () => { active = false }
  }, [estimateKey, estimateRequest])

  const straightDistance = useMemo(() => pickupLocation && dropLocation
    ? fallbackDistance(pickupLocation, dropLocation)
    : null, [pickupLocation, dropLocation])
  const currentEstimate = estimateState?.key === estimateKey && estimateState.status === 'ready'
    ? estimateState.data
    : null
  const estimateLoading = Boolean(estimateRequest && estimateState?.key !== estimateKey)
  const estimateError = estimateState?.key === estimateKey && estimateState.status === 'error'
    ? estimateState.error
    : ''
  const rawDistance = currentEstimate?.distance_km ?? route?.distanceKm ?? straightDistance
  const distance = rawDistance === null || rawDistance === undefined
    ? null
    : Math.round((Number(rawDistance) + Number.EPSILON) * 100) / 100
  const duration = currentEstimate?.estimated_duration_min ?? route?.durationMinutes ?? (distance ? Math.max(1, Math.ceil(distance / 30 * 60)) : null)
  const selectedCategory = categories.find((item) => String(item.category_id) === categoryId)
  const estimatedFare = currentEstimate?.estimated_fare ?? (distance && selectedCategory
    ? Math.round((Number(selectedCategory.base_fare) + distance * Number(selectedCategory.fare_per_km) + Number.EPSILON) * 100) / 100
    : null)

  const hasValidCoordinates = isValidPoint(pickupLocation) && isValidPoint(dropLocation)
  const locationsAreDifferent = hasValidCoordinates && (pickupLocation[0] !== dropLocation[0] || pickupLocation[1] !== dropLocation[1])
  const hasValidDistance = Number.isFinite(distance) && distance > 0
  const selectedRider = riders.some((rider) => String(rider.rider_id) === riderId)
  const hasValidCategory = categories.some((category) => String(category.category_id) === categoryId)
  const hasValidPayment = ['CASH', 'UPI', 'CARD'].includes(paymentMode)
  const missingBookingRequirements = []
  if (optionsLoading) missingBookingRequirements.push('booking options are still loading')
  if (categoriesLoadError) missingBookingRequirements.push(categoriesLoadError)
  else if (!optionsLoading && !hasValidCategory) missingBookingRequirements.push('select an available vehicle category')
  if (ridersLoadError) missingBookingRequirements.push(ridersLoadError)
  else if (!optionsLoading && !selectedRider) missingBookingRequirements.push('select an available rider')
  if (!pickupLocation) missingBookingRequirements.push('select a pickup location')
  else if (!isValidPoint(pickupLocation)) missingBookingRequirements.push('pickup coordinates are invalid')
  if (!dropLocation) missingBookingRequirements.push('select a destination')
  else if (!isValidPoint(dropLocation)) missingBookingRequirements.push('destination coordinates are invalid')
  if (hasValidCoordinates && !locationsAreDifferent) missingBookingRequirements.push('pickup and destination must be different')
  if (hasValidCoordinates && locationsAreDifferent && !hasValidDistance) missingBookingRequirements.push('a valid distance is not available')
  if (!hasValidPayment) missingBookingRequirements.push('select a payment method')
  const isBookingReady = missingBookingRequirements.length === 0

  const resetLocations = () => {
    setPickupLocation(null)
    setDropLocation(null)
    addressRequestIds.current.pickup += 1
    addressRequestIds.current.drop += 1
    setRoute(null)
    setAddresses({ pickup: '', drop: '' })
    setSelectionMode('pickup')
    setNotice(null)
  }

  const submitBooking = async (event) => {
    event.preventDefault()
    setNotice(null)
    if (bookingInFlight.current) return
    if (!isBookingReady) return setNotice({ type: 'error', text: `Cannot book yet: ${missingBookingRequirements.join('; ')}.` })
    bookingInFlight.current = true
    setBooking(true)
    try {
      const result = await bookRide({
        rider_id: Number(riderId),
        category_id: Number(categoryId),
        pickup_location: addresses.pickup || `Map location (${coordinateText(pickupLocation)})`,
        drop_location: addresses.drop || `Map location (${coordinateText(dropLocation)})`,
        pickup_latitude: pickupLocation[0],
        pickup_longitude: pickupLocation[1],
        drop_latitude: dropLocation[0],
        drop_longitude: dropLocation[1],
        payment_mode: paymentMode,
      })
      const geofenceMessage = result.geofence_validation?.message ? ` ${result.geofence_validation.message}` : ''
      const confirmedDistance = Number(result.distance_km).toFixed(2)
      const distanceSource = result.distance_source === 'osrm'
        ? 'road route'
        : result.distance_source === 'haversine' ? 'straight-line fallback' : 'distance'
      setNotice({ type: 'success', text: `Ride #${result.ride_id} booked. Backend confirmed ${confirmedDistance} km (${distanceSource}) and ₹${Number(result.fare).toFixed(2)}.${geofenceMessage}` })
    } catch (error) {
      setNotice({ type: 'error', text: error.message })
    } finally {
      bookingInFlight.current = false
      setBooking(false)
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Ridewise home"><span className="brand-mark">R</span><span>ridewise<span className="brand-period">.</span></span></a>
        <nav className="dashboard-nav" aria-label="Demo dashboards">
          {[['booking', 'Book a ride'], ['rider', 'Rider demo'], ['driver', 'Driver demo'], ['admin', 'Admin demo']].map(([view, label]) => <button key={view} className={activeView === view ? 'dashboard-nav-active' : ''} onClick={() => setActiveView(view)}>{label}</button>)}
        </nav>
        <div className="topbar-right"><span className="service-dot" /> Tumakuru, Karnataka <span className="topbar-divider" /> <span className="help-label">Need help?</span></div>
      </header>

      {activeView === 'booking' ? <section className="booking-layout" id="top">
        <aside className="booking-panel">
          <div className="eyebrow"><span /> SIMPLE. SAFE. ON YOUR WAY.</div>
          <h1>Your next ride,<br /><span>just a few taps away.</span></h1>
          <p className="intro-copy">Choose your route on the map and we’ll take it from there.</p>

          <form onSubmit={submitBooking}>
            <div className="location-stack">
              <div className={`location-card ${selectionMode === 'pickup' ? 'location-card--active' : ''}`}>
                <span className="location-icon location-icon--pickup"><i /></span>
                <div className="location-info"><span className="field-label">PICKUP LOCATION</span><strong>{addresses.pickup || coordinateText(pickupLocation)}</strong>{pickupLocation && addresses.pickup && <small className="location-coordinates">{coordinateText(pickupLocation)}</small>}</div>
                <button type="button" className="change-button" onClick={() => setSelectionMode('pickup')}>Change pickup</button>
              </div>
              <div className="location-connector"><span /></div>
              <div className={`location-card ${selectionMode === 'drop' ? 'location-card--active' : ''}`}>
                <span className="location-icon location-icon--drop"><i /></span>
                <div className="location-info"><span className="field-label">DROP LOCATION</span><strong>{addresses.drop || coordinateText(dropLocation)}</strong>{dropLocation && addresses.drop && <small className="location-coordinates">{coordinateText(dropLocation)}</small>}</div>
                <button type="button" className="change-button" onClick={() => setSelectionMode('drop')}>Change destination</button>
              </div>
            </div>
            <div className="map-tip"><span className="tip-icon">↖</span> {selectionMode === 'pickup' ? 'Click on the map to set your pickup' : 'Click on the map to set your drop'}</div>

            <div className="trip-summary">
              <div><span className="summary-icon">↗</span><span><small>EST. DISTANCE</small><strong>{distance ? `${distance.toFixed(1)} km` : '—'}</strong></span></div>
              <div><span className="summary-icon summary-icon--time">◷</span><span><small>TRAVEL TIME</small><strong>{duration ? `~${duration} min` : '—'}</strong></span></div>
            </div>
            <p className={`route-note ${currentEstimate ? 'route-note--ok' : ''}`}>
              {currentEstimate
                ? currentEstimate.distance_source === 'osrm'
                  ? 'Distance and fare estimate use backend OSRM routing.'
                  : 'Backend OSRM unavailable; distance and fare estimate use the Haversine fallback.'
                : estimateLoading
                  ? 'Getting matching distance and fare from the backend…'
                  : estimateError
                    ? `Backend estimate unavailable; showing a provisional estimate. ${estimateError}`
                    : loading ? 'Calculating map route…' : routeMessage}
            </p>

            <div className="form-row">
              <label className="form-field"><span className="field-label">RIDER</span><select value={riderId} onChange={(event) => setRiderId(event.target.value)} required><option value="" disabled>Select rider</option>{riders.map((rider) => <option key={rider.rider_id} value={rider.rider_id}>{rider.rider_name}</option>)}</select></label>
              <label className="form-field"><span className="field-label">VEHICLE</span><select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} required><option value="" disabled>Select vehicle</option>{categories.map((category) => <option key={category.category_id} value={category.category_id}>{category.category_name}</option>)}</select></label>
            </div>

            {selectedCategory && <div className="fare-card"><div><span className="fare-label">ESTIMATED FARE</span><span className="fare-caption">{currentEstimate ? 'Calculated by Flask · final fare returned at booking' : 'Provisional until Flask estimate loads'}</span></div><strong>{estimatedFare === null ? '—' : `₹${estimatedFare.toFixed(2)}`}</strong></div>}

            <div className="payment-section"><span className="field-label">PAYMENT METHOD</span><div className="payment-options">{['CASH', 'UPI', 'CARD'].map((mode) => <button key={mode} type="button" className={`payment-option ${paymentMode === mode ? 'payment-option--selected' : ''}`} onClick={() => setPaymentMode(mode)}>{mode === 'CASH' ? 'Cash' : mode}</button>)}</div></div>

            {!isBookingReady && <p className="booking-readiness" role="status">Before booking: {missingBookingRequirements.join('; ')}.</p>}
            {notice && <div className={`notice notice--${notice.type}`} role="status">{notice.text}</div>}
            <button className={`book-button${booking ? ' book-button--loading' : ''}`} type="submit" disabled={booking || !isBookingReady}>{booking ? 'Booking your ride…' : 'Confirm & book ride'}<span aria-hidden="true">↗</span></button>
          </form>
          <p className="fine-print">By booking, you agree to our <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.</p>
        </aside>

        <section className="map-panel" aria-label="Ride location map">
          <div className="map-heading"><div><span className="map-kicker">YOUR CITY, YOUR RIDE</span><h2>Where to today?</h2></div><button className="reset-button" type="button" onClick={resetLocations}>↻ <span>Reset locations</span></button></div>
          <div className="map-frame"><BookingMap pickup={pickupLocation} drop={dropLocation} route={route} onPick={handleMapPick} /><div className="map-legend"><span><i className="legend-pickup" /> Pickup</span><span><i className="legend-drop" /> Drop-off</span><span className="map-zoom-hint">Click map to select locations</span></div><div className="map-place"><span>⌖</span> Tumakuru, Karnataka</div></div>
          <div className="map-footer"><span className="map-status"><i /> {route ? 'ROUTE READY' : 'MAP CENTERED ON TUMAKURU'}</span><span>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · Routing by <a href="https://project-osrm.org/" target="_blank" rel="noreferrer">OSRM</a> · Addresses by <a href="https://nominatim.org/" target="_blank" rel="noreferrer">Nominatim</a></span></div>
        </section>
      </section> : <Dashboards view={activeView} />}
      <footer className="page-footer"><span>© 2026 Ridewise Mobility</span><span>Made for the road ahead <b>✳</b></span></footer>
    </main>
  )
}

export default App
