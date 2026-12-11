import app from './app.js';
import { prisma } from './config/prisma.js';

const port = Number(process.env.PORT) || 4000;
const server = app.listen(port, () => console.log(`Karasapria API berjalan di http://localhost:${port}`));

process.on('SIGINT', async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
});
