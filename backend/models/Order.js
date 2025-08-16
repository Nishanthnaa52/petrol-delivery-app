const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const User = require('./User');

const Order = sequelize.define('Order', {
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    latitude: {
        type: DataTypes.DOUBLE,
        allowNull: false
    },
    longitude: {
        type: DataTypes.DOUBLE,
        allowNull: false
    },
    note: {
        type: DataTypes.STRING,
        allowNull: true
    },
    status: {
        type: DataTypes.ENUM('pending', 'accepted', 'delivered', 'confirmed', 'cancelled'),
        defaultValue: 'pending'
    }
});

// Associations
Order.belongsTo(User, { as: 'customer', foreignKey: 'customerId' });
Order.belongsTo(User, { as: 'serviceProvider', foreignKey: 'serviceProviderId', allowNull: true });

User.hasMany(Order, { as: 'customerOrders', foreignKey: 'customerId' });
User.hasMany(Order, { as: 'providerOrders', foreignKey: 'serviceProviderId' });


module.exports = Order;