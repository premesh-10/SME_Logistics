import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useSocket } from '../contexts/SocketContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix for default Leaflet icon issue in React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const OrderTracker: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { socket } = useSocket();
  const [status, setStatus] = useState<string>('Loading...');
  const [location, setLocation] = useState<[number, number] | null>(null);

  useEffect(() => {
    if (!socket || !id) return;

    // Join room for this specific order
    socket.emit('joinOrderRoom', id);

    // Listen for status updates
    socket.on('orderStatusUpdated', (data) => {
      if (data.orderId === parseInt(id)) {
        setStatus(data.status);
      }
    });

    // Listen for live location updates
    socket.on('locationUpdate', (data) => {
      if (data.orderId === parseInt(id)) {
        setLocation([data.lat, data.lng]);
        setStatus('OUT_FOR_DELIVERY');
      }
    });

    return () => {
      socket.off('orderStatusUpdated');
      socket.off('locationUpdate');
    };
  }, [socket, id]);

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <Link to="/orders" className="text-blue-600 hover:underline mb-4 inline-block">&larr; Back to Orders</Link>
        
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 mb-6 text-center">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Live Order Tracking</h1>
          <p className="text-gray-500 mb-4">Order #{id}</p>
          <div className="inline-block px-4 py-2 bg-purple-100 text-purple-800 rounded-full font-bold text-xl">
            {status}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 h-[500px]">
          {location ? (
            <MapContainer center={location} zoom={15} style={{ height: '100%', width: '100%', borderRadius: '0.5rem' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              <Marker position={location}>
                <Popup>Delivery Partner is here!</Popup>
              </Marker>
            </MapContainer>
          ) : (
            <div className="h-full flex items-center justify-center bg-gray-100 rounded-lg">
              <p className="text-gray-500 text-lg">Waiting for delivery partner's location...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderTracker;
