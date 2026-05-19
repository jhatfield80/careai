module.exports = {
  apps: [
    {
      name: 'careai-api',
      script: 'api/server.js',
      cwd: '/home/devadmin/careai',
      env: {
        NODE_ENV: 'production',
        API_PORT: 4200,
        POSTGRES_HOST: 'localhost',
        POSTGRES_PORT: 5433,
        POSTGRES_USER: 'careai',
        POSTGRES_PASSWORD: 'CareAI-db-2026-x7k9m',
        POSTGRES_DB: 'careai',
        JWT_SECRET: 'careai-jwt-secret-2026-p8r4n7w2x5v9',
        DEMO_MODE: 'true'
      },
      autorestart: true,
      max_restarts: 10,
    },
    {
      name: 'careai-portal',
      script: 'npx',
      args: 'vite preview --port 4201 --host',
      cwd: '/home/devadmin/careai/admin',
      env: {
        NODE_ENV: 'production'
      },
      autorestart: true,
      max_restarts: 10,
    }
  ]
};
