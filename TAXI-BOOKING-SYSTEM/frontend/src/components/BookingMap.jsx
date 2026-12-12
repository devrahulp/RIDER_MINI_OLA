import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet'

const markerIcon = (color) => L.divIcon({
  className: 'taxi-marker-wrap',
  html: `<span class="taxi-marker taxi-marker--${color}"></span>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12],
})

function MapClickHandler({ onPick }) {
  useMapEvents({ click: (event) => onPick([event.latlng.lat, event.latlng.lng]) })
  return null
}

function FitRoute({ points }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 2) map.fitBounds(points, { padding: [48, 48], maxZoom: 15 })
  }, [map, points])
  return null
}

export default function BookingMap({ pickup, drop, route, onPick }) {
  const points = [pickup, drop].filter(Boolean)
  return (
    <MapContainer center={[13.3409, 77.101]} zoom={14} scrollWheelZoom className="booking-map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <MapClickHandler onPick={onPick} />
      {pickup && <Marker position={pickup} icon={markerIcon('pickup')} />}
      {drop && <Marker position={drop} icon={markerIcon('drop')} />}
      {points.length === 2 && <Polyline positions={route?.coordinates || points} pathOptions={{ color: route ? '#273c35' : '#84918a', weight: 5, dashArray: route ? undefined : '8 9' }} />}
      {points.length === 2 && <FitRoute points={route?.coordinates || points} />}
    </MapContainer>
  )
}
