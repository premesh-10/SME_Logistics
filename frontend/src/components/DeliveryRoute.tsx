import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix for default Leaflet icon issue in React (Vite caching workaround)
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const DeliveryRoute: React.FC = () => {
  const { token } = useAuth();
  const [routeData, setRouteData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [polylinePositions, setPolylinePositions] = useState<[number, number][]>([]);

  useEffect(() => {
    fetchMyRoute();
  }, [token]);

  const fetchMyRoute = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/deliveries/my-route', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.data) {
        setRouteData(res.data.data.route);
        fetchOSRMRoute(res.data.data.route);
      }
    } catch (err) {
      console.error('Failed to fetch route:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchOSRMRoute = async (routeMetrics: any) => {
    if (!routeMetrics || routeMetrics.optimizedSequence.length === 0) return;
    
    // Construct coordinates string for OSRM: lon,lat;lon,lat
    const points = [routeMetrics.startLocation, ...routeMetrics.optimizedSequence];
    const coordsStr = points.map(p => `${p.lng},${p.lat}`).join(';');

    try {
      // Free public OSRM driving routing API
      const response = await axios.get(`https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`);
      
      if (response.data && response.data.routes && response.data.routes.length > 0) {
        const coordinates = response.data.routes[0].geometry.coordinates;
        // OSRM returns [lon, lat], Leaflet wants [lat, lon]
        const latLngs: [number, number][] = coordinates.map((coord: number[]) => [coord[1], coord[0]]);
        setPolylinePositions(latLngs);
      }
    } catch (error) {
      console.error('OSRM fetch failed, falling back to straight lines', error);
      // Fallback to straight lines
      setPolylinePositions(points.map(p => [p.lat, p.lng]));
    }
  };

  if (loading) return <div className="p-8">Loading your optimal route...</div>;
  if (!routeData) return <div className="p-8">No active deliveries to route.</div>;

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-8">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Carbon-Efficient Route Optimizer</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-green-50 p-4 rounded-lg border border-green-100">
          <p className="text-sm text-green-800 font-bold mb-1">TSP Optimized Distance</p>
          <p className="text-3xl font-black text-green-600">{routeData.optimizedDistance} km</p>
        </div>
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
          <p className="text-sm text-blue-800 font-bold mb-1">Distance Saved vs Standard</p>
          <p className="text-3xl font-black text-blue-600">{routeData.distanceSaved} km</p>
        </div>
        <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-100">
          <p className="text-sm text-emerald-800 font-bold mb-1">Estimated CO2 Avoided</p>
          <p className="text-3xl font-black text-emerald-600">{routeData.carbonSavedKg} kg</p>
        </div>
      </div>

      <div className="h-[400px] w-full rounded-xl overflow-hidden shadow-inner border border-gray-200 relative z-0">
        <MapContainer center={[routeData.startLocation.lat, routeData.startLocation.lng]} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          {/* Start Point */}
          <Marker position={[routeData.startLocation.lat, routeData.startLocation.lng]}>
            <Popup>{routeData.startLocation.name || 'Start Point'}</Popup>
          </Marker>

          {/* Delivery Points */}
          {routeData.optimizedSequence.map((point: any, index: number) => (
            <Marker key={point.id} position={[point.lat, point.lng]}>
              <Popup>Stop {index + 1}: {point.name}</Popup>
            </Marker>
          ))}

          {/* OSRM Polyline */}
          {polylinePositions.length > 0 && (
            <Polyline positions={polylinePositions} color="#10b981" weight={5} opacity={0.8} />
          )}
        </MapContainer>
      </div>
    </div>
  );
};

export default DeliveryRoute;
