module.exports = {
  apps: [
    {
      name: 'card-battle',
      script: 'dist/server.js',
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        DB_PATH: './data/game.db',
      },
    },
  ],
};
