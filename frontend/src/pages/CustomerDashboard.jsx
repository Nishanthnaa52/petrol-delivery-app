import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import io from 'socket.io-client';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

// Fix for default icon issue with Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

const MapUpdater = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.setView(center, 14);
        }
    }, [center, map]);
    return null;
};

const CustomerDashboard = () => {
    const [location, setLocation] = useState(null);
    const [quantity, setQuantity] = useState(2);
    const [note, setNote] = useState('');
    const [notification, setNotification] = useState('');
    const [orders, setOrders] = useState([]);
    const navigate = useNavigate();
    const [mapCenter, setMapCenter] = useState([20.5937, 78.9629]);

    const fetchOrders = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/orders`, {
                headers: { 'x-auth-token': token }
            });
            setOrders(res.data);
        } catch (error) {
            console.error('Failed to fetch orders', error);
        }
    }, []);

    useEffect(() => {
        navigator.geolocation.getCurrentPosition((position) => {
            const { latitude, longitude } = position.coords;
            const newLocation = { lat: latitude, lng: longitude };
            setLocation(newLocation);
            setMapCenter([latitude, longitude]);
        }, () => {
            setNotification('Unable to retrieve your location');
        });
        fetchOrders();
    }, [fetchOrders]);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }
        const decodedToken = JSON.parse(atob(token.split('.')[1]));
        const socket = io(import.meta.env.VITE_API_URL);
        socket.emit('join', decodedToken.id);

        socket.on('orderStatusUpdate', (data) => {
            setNotification(`Order ${data.orderId} is now ${data.status}!`);
            fetchOrders();
        });

        return () => socket.disconnect();
    }, [fetchOrders, navigate]);

    const handleUpdateOrderStatus = async (orderId, status) => {
        try {
            const token = localStorage.getItem('token');
            await axios.put(`${import.meta.env.VITE_API_URL}/api/orders/${orderId}`, 
                { status }, 
                { headers: { 'x-auth-token': token } }
            );
            setNotification(`Order successfully ${status}!`);
            fetchOrders();
        } catch (error) {
            setNotification(`Failed to update order.`);
            console.error(error);
        }
    };

    const handleOrder = async (e) => {
        e.preventDefault();
        if (!location) {
            setNotification('Cannot place order without location.');
            return;
        }
        const token = localStorage.getItem('token');
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/orders`, {
                quantity,
                location: {
                    type: 'Point',
                    coordinates: [location.lng, location.lat]
                },
                note
            }, {
                headers: { 'x-auth-token': token }
            });
            setNotification('Order placed successfully!');
            fetchOrders();
        } catch (error) {
            setNotification('Failed to place order.');
            console.error(error);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    return (
        <div className="w-screen h-screen flex flex-col md:flex-row">
            <div className="w-full md:w-1/3 h-screen md:h-full p-6 bg-white shadow-lg overflow-y-auto flex-shrink-0">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold text-gray-800">Petrol Delivery</h1>
                    <button onClick={handleLogout} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">
                        Logout
                    </button>
                </div>

                {notification && <div className="p-3 mb-4 text-sm text-white bg-secondary rounded-md">{notification}</div>}

                <div id="order-form">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">Place a New Order</h2>
                    <form onSubmit={handleOrder} className="space-y-4">
                        {/* Form inputs */}
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Quantity (Litres)</label>
                            <input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm" min="1" required />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700">Delivery Note (Optional)</label>
                            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows="3" className="w-full px-3 py-2 mt-1 border border-gray-300 rounded-md shadow-sm"></textarea>
                        </div>
                        <button type="submit" className="w-full py-2 px-4 font-medium text-white bg-primary hover:bg-primary-700" disabled={!location}>
                            Place Order
                        </button>
                    </form>
                </div>
                
                <hr className="my-8" />

                <div id="my-orders">
                    <h2 className="text-xl font-semibold text-gray-800 mb-4">My Orders</h2>
                    <ul className="space-y-4">
                        {orders.length > 0 ? orders.map(order => (
                            <li key={order.id} className="p-4 bg-gray-50 rounded-lg shadow-sm">
                                <p className="text-sm font-medium">Order ID: {order.id}</p>
                                <p className="text-sm">Status: <span className="font-semibold capitalize">{order.status}</span></p>
                                <p className="text-sm">Quantity: {order.quantity}L</p>
                                {order.status === 'pending' && (
                                    <button onClick={() => handleUpdateOrderStatus(order.id, 'cancelled')} className="mt-2 w-full px-3 py-1 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600">
                                        Cancel Order
                                    </button>
                                )}
                                {order.status === 'delivered' && (
                                    <button onClick={() => handleUpdateOrderStatus(order.id, 'confirmed')} className="mt-2 w-full px-3 py-1 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600">
                                        Confirm Delivery
                                    </button>
                                )}
                            </li>
                        )) : <p className="text-gray-500">You have no orders.</p>}
                    </ul>
                </div>
            </div>

            <div className="flex-1 w-full h-screen md:h-full">
                <MapContainer center={mapCenter} zoom={4} style={{ height: '100%', width: '100%' }}>
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
                    {location && (
                        <Marker position={[location.lat, location.lng]}>
                            <Popup>Your Location</Popup>
                        </Marker>
                    )}
                    <MapUpdater center={location ? [location.lat, location.lng] : null} />
                </MapContainer>
            </div>
        </div>
    );
};

export default CustomerDashboard;
