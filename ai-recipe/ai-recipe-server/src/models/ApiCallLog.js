const { createModel } = require('../utils/fileDb');

module.exports = createModel('ApiCallLog', {
  defaults: {
    cacheHit: false
  }
});
