const { Op } = require('sequelize');
const { Order, User } = require('../models');

exports.createOrder = async (req, res) => {
    const { quantity, location, note } = req.body;
    try {
        const newOrder = await Order.create({
            customerId: req.user.id,
            quantity,
            latitude: location.coordinates[1],
            longitude: location.coordinates[0],
            note
        });
        const io = req.app.get('socketio');
        const orderWithCustomer = await Order.findByPk(newOrder.id, {
            include: [{ model: User, as: 'customer', attributes: ['username', 'id'] }]
        });
        io.emit('newOrder', orderWithCustomer);
        res.status(201).json(orderWithCustomer);
    } catch (error) {
        res.status(500).json({ message: 'Error creating order', error: error.message });
    }
};

exports.getOrders = async (req, res) => {
    try {
        let orders;
        if (req.user.role === 'service_provider') {
            // Providers get pending orders, and orders they have accepted/delivered
            orders = await Order.findAll({
                where: {
                    [Op.or]: [
                        { status: 'pending' },
                        { serviceProviderId: req.user.id, status: { [Op.in]: ['accepted', 'delivered', 'confirmed'] } }
                    ]
                },
                include: [{ model: User, as: 'customer', attributes: ['username', 'id'] }],
                order: [['createdAt', 'DESC']]
            });
        } else {
            // Customers get all their own orders
            orders = await Order.findAll({
                where: { customerId: req.user.id },
                include: [{ model: User, as: 'serviceProvider', attributes: ['username', 'id'] }],
                order: [['createdAt', 'DESC']]
            });
        }
        res.json(orders);
    } catch (error) {
        res.status(500).json({ message: 'Error getting orders', error: error.message });
    }
};

exports.updateOrder = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        const order = await Order.findByPk(id);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        const io = req.app.get('socketio');
        let notificationSocketId = null;
        let eventName = '';
        let eventData = {};

        // Authorization logic
        if (req.user.role === 'service_provider') {
            if (status === 'accepted' && order.status === 'pending') {
                order.serviceProviderId = req.user.id;
                order.status = 'accepted';
                notificationSocketId = order.customerId.toString();
                eventName = 'orderStatusUpdate';
                eventData = { orderId: order.id, status: 'accepted', deliveryTime: '30 minutes' };
            } else if (status === 'delivered' && order.status === 'accepted' && order.serviceProviderId === req.user.id) {
                order.status = 'delivered';
                notificationSocketId = order.customerId.toString();
                eventName = 'orderStatusUpdate';
                eventData = { orderId: order.id, status: 'delivered' };
            } else {
                return res.status(403).json({ message: 'Forbidden: Service provider not authorized for this action.' });
            }
        } else if (req.user.role === 'customer') {
            if (status === 'confirmed' && order.status === 'delivered' && order.customerId === req.user.id) {
                order.status = 'confirmed';
                notificationSocketId = order.serviceProviderId ? order.serviceProviderId.toString() : null;
                eventName = 'orderStatusUpdate';
                eventData = { orderId: order.id, status: 'confirmed' };
            } else if (status === 'cancelled' && order.status === 'pending' && order.customerId === req.user.id) {
                order.status = 'cancelled';
                // No notification needed for cancellation, or maybe to all providers? For now, none.
            } else {
                return res.status(403).json({ message: 'Forbidden: Customer not authorized for this action.' });
            }
        } else {
            return res.status(403).json({ message: 'Forbidden: Invalid role.' });
        }

        await order.save();
        
        if (notificationSocketId && eventName) {
            io.to(notificationSocketId).emit(eventName, eventData);
        }
        
        // Also emit a general update to providers to remove pending order from their list
        if(status === 'accepted' || status === 'cancelled') {
            io.emit('orderTaken', { orderId: order.id });
        }

        res.json(order);
    } catch (error) {
        res.status(500).json({ message: 'Error updating order', error: error.message });
    }
};
