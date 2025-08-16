const sequelize = require('../config/database');
const User = require('./User');
const Order = require('./Order');

const models = {
  User,
  Order
};

Object.values(models)
  .filter(model => typeof model.associate === 'function')
  .forEach(model => model.associate(models));

const db = {
  ...models,
  sequelize
};

module.exports = db;
