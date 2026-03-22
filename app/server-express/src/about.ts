import { Router } from "express";
import { prisma } from "./config/prisma";

const router = Router();

router.get("/about.json", async (req, res) => {
  const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress || null;

  const services = await prisma.service.findMany({
    include: {
      events: true,
    },
  });

  const formattedServices = services.map(service => ({
    name: service.name,
    actions: service.events
      .filter(event => event.type === "TRIGGER")
      .map(event => ({
        name: event.name,
        description: event.description,
      })),
    reactions: service.events
      .filter(event => event.type === "ACTION")
      .map(event => ({
        name: event.name,
        description: event.description,
      })),
  }));

  const response = {
    client: {
      host: clientIp,
    },
    server: {
      current_time: Math.floor(Date.now() / 1000),
      services: formattedServices,
    },
  };

  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(response, null, 2)); // Indentation 2 espaces
});

export default router;