import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";

const defaultCenter = [20.5937, 78.9629];

const markerIcon = (color = "#0f766e", label = "") =>
  L.divIcon({
    className: "",
    html: `<div style="width:18px;height:18px;border-radius:999px;background:${color};border:3px solid white;box-shadow:0 4px 14px rgba(15,23,42,.35);display:grid;place-items:center;color:white;font-size:10px;font-weight:700">${label}</div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10]
  });

const colors = {
  live: "#0f766e",
  distributor: "#4f46e5",
  planned: "#0284c7",
  completed: "#16a34a",
  pending: "#d97706",
  cancelled: "#dc2626",
  in_progress: "#7c3aed"
};

const MapAutoCenter = ({ center }) => {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView(center, Math.max(map.getZoom(), 13), { animate: true });
    }
  }, [center, map]);

  return null;
};

export const LeafletMap = ({
  liveLocations = [],
  distributors = [],
  visits = [],
  routePoints = [],
  autoCenter = true,
  className = ""
}) => {
  const liveCenter = useMemo(() => {
    const active = liveLocations.find((location) => location.isActive) || liveLocations[0];
    return active ? [active.lat, active.lng] : null;
  }, [liveLocations]);

  const center =
    liveCenter ||
    (distributors[0]?.location?.lat ? [distributors[0].location.lat, distributors[0].location.lng] : null) ||
    defaultCenter;

  const route = routePoints
    .filter((point) => point.lat && point.lng)
    .map((point) => [point.lat, point.lng]);

  return (
    <div className={`overflow-hidden rounded-md border border-slate-200 bg-white ${className}`}>
      <MapContainer center={center} zoom={liveCenter ? 13 : 5} scrollWheelZoom className="h-full min-h-[360px] w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {autoCenter && liveCenter ? <MapAutoCenter center={liveCenter} /> : null}

        {route.length > 1 ? <Polyline positions={route} pathOptions={{ color: "#0f766e", weight: 4, opacity: 0.8 }} /> : null}

        {distributors
          .filter((distributor) => distributor.location?.lat && distributor.location?.lng)
          .map((distributor) => (
            <Marker
              key={distributor._id}
              position={[distributor.location.lat, distributor.location.lng]}
              icon={markerIcon(colors.distributor, "D")}
            >
              <Popup>
                <div className="space-y-1">
                  <strong>{distributor.name}</strong>
                  <p>{distributor.address}</p>
                  {distributor.contact?.phone ? <p>{distributor.contact.phone}</p> : null}
                </div>
              </Popup>
            </Marker>
          ))}

        {visits
          .filter((visit) => visit.startLocation?.lat && visit.startLocation?.lng)
          .map((visit) => (
            <Marker
              key={visit._id}
              position={[visit.startLocation.lat, visit.startLocation.lng]}
              icon={markerIcon(colors[visit.status] || colors.pending, "V")}
            >
              <Popup>
                <div className="space-y-1">
                  <strong>{visit.vendorName}</strong>
                  <p>{visit.purpose} · {visit.status}</p>
                  {visit.salesman?.name ? <p>{visit.salesman.name}</p> : null}
                </div>
              </Popup>
            </Marker>
          ))}

        {liveLocations
          .filter((location) => location.lat && location.lng)
          .map((location) => (
            <Marker
              key={location.user?._id || location.user || `${location.lat}-${location.lng}`}
              position={[location.lat, location.lng]}
              icon={markerIcon(colors.live, "L")}
            >
              <Popup>
                <div className="space-y-1">
                  <strong>{location.user?.name || "Salesman"}</strong>
                  <p>{location.user?.employeeId || ""}</p>
                  <p>{new Date(location.timestamp).toLocaleString()}</p>
                  {location.accuracy ? <p>Accuracy {Math.round(location.accuracy)}m</p> : null}
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
};
