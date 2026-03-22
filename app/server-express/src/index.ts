import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { StartupService } from './startup';
import { PrismaClient } from '@prisma/client';
import ServiceRouter from './service/service.routes';
import AppletRouter from "./applet/applet.routes";
import AreaRouter from './area/area.routes';
import AuthRouter from './auth/routes/auth.routes';
import OauthRouter from './auth/routes/oauth.routes';
import VerificationRouter from './auth/routes/verification.routes';
import ProviderRouter from "./provider/provider.route";
import cookieParser from "cookie-parser";
import UserRouter from "./user/user.routes";
import EventRouter from "./event/event.routes";
import AboutRouter from "./about";
import { env } from './env';

const app = express();
const prisma = new PrismaClient();

const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;

app.use(helmet());
app.use(cors({
  origin: env.FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'ngrok-skip-browser-warning']
}));
app.use(express.json());
app.use(cookieParser());

StartupService.initialize();
app.use((req, res, next) => {
  console.log(`Incoming request: ${req.method} ${req.url}`);
  next();
});

app.get('/ping', (_req, res) => {
  console.log('PING received');
  res.send('pong');
});


app.use(ServiceRouter);
app.use(AppletRouter);
app.use(AreaRouter);
app.use("/auth", AuthRouter);
app.use("/auth/verify-email", VerificationRouter);
app.use(OauthRouter);
app.use(ProviderRouter);
app.use(UserRouter);
app.use(EventRouter);
app.use(AboutRouter);

app.get('/', (_req, res) => {
  res.json({ name: 'server-express', message: 'OK' });
});

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Graceful shutdown
const server = app.listen(PORT, () => {
  console.log(`[server] listening on http://0.0.0.0:${PORT}`);
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received');
  await prisma.$disconnect();
  server.close(() => process.exit(0));
});

process.on('SIGINT', async () => {
  console.log('SIGINT received');
  await prisma.$disconnect();
  server.close(() => process.exit(0));
});
