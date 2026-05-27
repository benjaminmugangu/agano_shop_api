module.exports = {
  apps: [
    {
      name: 'agano-backend',
      cwd: './build',
      script: 'bin/server.js',
      autorestart: true,
      env: {
        NODE_ENV: 'production',
        HOST: '127.0.0.1',
        PORT: 3333,
      },
    },
  ],
}
