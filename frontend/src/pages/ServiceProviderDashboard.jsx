import React, { useState, useEffect, useCallback } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const OrderCard = ({ order, onAccept, onDeliver }) => {
    return (
        <li className="p-4 bg-white rounded-lg shadow mb-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center">
                <div className="flex-1 mb-3 sm:mb-0">
                    <p className="text-sm font-medium text-primary truncate">Order ID: {order.id}</p>
                    <div className="mt-2 text-sm text-gray-600">
                        <p><strong>Customer:</strong> {order.customer?.username || 'N/A'}</p>
                        <p><strong>Quantity:</strong> {order.quantity} L</p>
                        <p><strong>Location:</strong> {order.latitude}, {order.longitude}</p>
                        {order.note && <p><strong>Note:</strong> {order.note}</p>}
                    </div>
                </div>
                <div className="w-full sm:w-auto flex-shrink-0">
                    {order.status === 'pending' && onAccept && (
                        <button onClick={() => onAccept(order.id)} className="w-full px-4 py-2 font-medium text-white bg-green-600 rounded-md hover:bg-green-700">
                            Accept Order
                        </button>
                    )}
                    {order.status === 'accepted' && onDeliver && (
                         <button onClick={() => onDeliver(order.id)} className="w-full px-4 py-2 font-medium text-white bg-primary hover:bg-primary-700">
                            Mark as Delivered
                        </button>
                    )}
                </div>
            </div>
        </li>
    );
};

const ServiceProviderDashboard = () => {
    const [pendingOrders, setPendingOrders] = useState([]);
    const [acceptedOrders, setAcceptedOrders] = useState([]);
    const [completedOrders, setCompletedOrders] = useState([]);
    const [notification, setNotification] = useState('');
    const navigate = useNavigate();

    const fetchOrders = useCallback(async () => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setNotification('No token found. Please login again.');
                navigate('/login');
                return;
            }
            const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/orders`, {
                headers: { 'x-auth-token': token }
            });
            const myUserId = JSON.parse(atob(token.split('.')[1])).id;
            setPendingOrders(res.data.filter(o => o.status === 'pending'));
            setAcceptedOrders(res.data.filter(o => o.status === 'accepted' && o.serviceProviderId === myUserId));
            setCompletedOrders(res.data.filter(o => ['delivered', 'confirmed'].includes(o.status) && o.serviceProviderId === myUserId));
        } catch (error) {
            if (error.response && error.response.status === 403) {
                setNotification('Forbidden: You do not have permission for this action.');
            } else {
                setNotification('Failed to fetch orders.');
            }
            console.error('Failed to fetch orders', error);
        }
    }, []);

    useEffect(() => {
        fetchOrders();
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/login');
            return;
        }
        const myUserId = JSON.parse(atob(token.split('.')[1])).id;

        const socket = io(import.meta.env.VITE_API_URL);
        socket.emit('join', myUserId);

        socket.on('newOrder', (order) => {
            setPendingOrders(prev => [order, ...prev]);
            setNotification(`New order received!`);
        });
        
        socket.on('orderTaken', ({ orderId }) => {
            setPendingOrders(prev => prev.filter(o => o.id !== orderId));
        });

        socket.on('orderStatusUpdate', ({ orderId, status }) => {
            // A customer confirmed a delivery
            if (status === 'confirmed') {
                setAcceptedOrders(prev => prev.filter(o => o.id !== orderId));
                fetchOrders(); // Re-fetch to move it to completed
                setNotification(`Order ${orderId} confirmed by customer.`);
            }
        });

        return () => socket.disconnect();
    }, [fetchOrders, navigate]);

    const updateOrderStatus = async (orderId, status) => {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                setNotification('No token found. Please login again.');
                navigate('/login');
                return;
            }
            // Only allow service_provider to accept/deliver
            const { role } = JSON.parse(atob(token.split('.')[1]));
            if (role !== 'service_provider') {
                setNotification('You are not authorized to perform this action.');
                return;
            }
            await axios.put(`${import.meta.env.VITE_API_URL}/api/orders/${orderId}`, 
                { status }, 
                { headers: { 'x-auth-token': token } }
            );
            setNotification(`Order ${orderId} updated to ${status}.`);
            fetchOrders(); // Re-fetch all orders to update columns
        } catch (error) {
            if (error.response && error.response.status === 403) {
                setNotification('Forbidden: You do not have permission for this action.');
            } else {
                setNotification(`Failed to update order.`);
            }
            console.error(`Failed to update order to ${status}`, error);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        navigate('/login');
    };

    return (
        <div className="min-h-screen bg-gray-100 w-screen">
            <header className="bg-white shadow-md">
                <div className="container mx-auto py-4 px-4 sm:px-6 lg:px-8 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-gray-900">Provider Dashboard</h1>
                    <button onClick={handleLogout} className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700">
                        Logout
                    </button>
                </div>
            </header>
            
            {notification && 
                <div className="fixed top-20 right-5 p-3 text-sm text-white bg-secondary rounded-lg shadow-lg z-50 animate-pulse">
                    {notification}
                </div>
            }

            <main className="container mx-auto py-6 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Pending Orders */}
                    <div id="pending-orders">
                        <h2 className="text-xl font-semibold text-gray-800 mb-4">Incoming Orders</h2>
                        <ul className="space-y-4">
                            {pendingOrders.length > 0 ? (
                                pendingOrders.map(order => <OrderCard key={order.id} order={order} onAccept={updateOrderStatus.bind(null, order.id, 'accepted')} />)
                            ) : (
                                <p className="text-gray-500">No pending orders.</p>
                            )}
                        </ul>
                    </div>

                    {/* Accepted Orders */}
                    <div id="accepted-orders">
                        <h2 className="text-xl font-semibold text-gray-800 mb-4">In-Delivery Orders</h2>
                        <ul className="space-y-4">
                            {acceptedOrders.length > 0 ? (
                                acceptedOrders.map(order => <OrderCard key={order.id} order={order} onDeliver={updateOrderStatus.bind(null, order.id, 'delivered')} />)
                            ) : (
                                <p className="text-gray-500">No orders in delivery.</p>
                            )}
                        </ul>
                    </div>

                    {/* Completed Orders */}
                    <div id="completed-orders">
                        <h2 className="text-xl font-semibold text-gray-800 mb-4">Completed Orders</h2>
                        <ul className="space-y-4">
                            {completedOrders.length > 0 ? (
                                completedOrders.map(order => <OrderCard key={order.id} order={order} />)
                            ) : (
                                <p className="text-gray-500">No completed orders.</p>
                            )}
                        </ul>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ServiceProviderDashboard;