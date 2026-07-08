module.exports = {
  apps: [{
    name: 'boka-server',
    script: './src/app.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '200M',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    },
    error_file: '/opt/boka/logs/error.log',
    out_file: '/opt/boka/logs/output.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z'
  }]
};
