const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '')

async function request(path, options = {}) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), 10000)
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(`Flask API timed out at ${API_BASE_URL}. Check that the backend is running.`, { cause: error })
    }
    throw new Error(`Cannot reach Flask API at ${API_BASE_URL}. Check that the backend is running.`, { cause: error })
  } finally {
    window.clearTimeout(timeoutId)
  }
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || payload.message || `Request failed (${response.status})`)
  return payload
}

export const fetchCategories = () => request('/api/vehicle-categories')
export const fetchRiders = () => request('/api/riders/')
export const fetchDrivers = () => request('/api/drivers/')
export const fetchFareEstimate = (estimate) => request('/api/rides/estimate', {
  method: 'POST',
  body: JSON.stringify(estimate),
})
export const fetchRides = () => request('/api/rides/')
export const startRide = (rideId) => request(`/api/rides/${rideId}/start`, { method: 'POST' })
export const completeRide = (rideId) => request(`/api/rides/${rideId}/complete`, { method: 'POST' })
export const fetchReceipt = (rideId) => request(`/api/rides/${rideId}/receipt`)
export async function downloadReceiptPdf(rideId) {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/api/rides/${rideId}/receipt/pdf`)
  } catch (error) {
    throw new Error(`Cannot reach Flask API at ${API_BASE_URL}. Check that the backend is running.`, { cause: error })
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.error || payload.message || `Receipt download failed (${response.status})`)
  }
  return response.blob()
}
export const bookRide = (booking) => request('/api/rides/book', {
  method: 'POST',
  body: JSON.stringify(booking),
})

export async function fetchRoadRoute(pickup, drop) {
  const coordinates = `${pickup[1]},${pickup[0]};${drop[1]},${drop[0]}`
  const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`)
  if (!response.ok) throw new Error('Routing service unavailable')
  const data = await response.json()
  if (data.code !== 'Ok' || !data.routes?.length) throw new Error('No road route found')
  const route = data.routes[0]
  const distanceKm = Math.round((Number(route.distance) / 1000 + Number.EPSILON) * 100) / 100
  const durationMinutes = Math.ceil(Number(route.duration) / 60)
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || !Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    throw new Error('Routing service returned invalid route measurements')
  }
  return {
    coordinates: route.geometry.coordinates.map(([longitude, latitude]) => [latitude, longitude]),
    distanceKm,
    durationMinutes: Math.max(1, durationMinutes),
  }
}

let nextGeocodeAt = 0
let geocodeQueue = Promise.resolve()

export function reverseGeocode(point) {
  const params = new URLSearchParams({ format: 'jsonv2', lat: String(point[0]), lon: String(point[1]) })
  const lookup = async () => {
    const delay = Math.max(0, nextGeocodeAt - Date.now())
    if (delay) await new Promise((resolve) => window.setTimeout(resolve, delay))
    nextGeocodeAt = Date.now() + 1100
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`)
    if (!response.ok) throw new Error('Address lookup unavailable')
    const data = await response.json()
    return data.display_name || ''
  }
  const pending = geocodeQueue.then(lookup)
  geocodeQueue = pending.catch(() => {})
  return pending
}
