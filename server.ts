import './server/registerAssets';

async function startServer(): Promise<void> {
  const { bootstrapServer } = await import('./server/bootstrap');
  await bootstrapServer();
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
