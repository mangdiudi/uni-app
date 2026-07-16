const { createModel } = require('../utils/fileDb');

module.exports = createModel('UserProfile', {
  defaults: {
    height: null,
    weight: null,
    age: null,
    gender: 0,
    allergies: [],
    dietaryRestrictions: [],
    healthConditions: [],
    cookingLevel: 1,
    targetGoal: '无'
  }
});
