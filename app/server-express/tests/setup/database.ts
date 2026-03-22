import { PrismaClient } from '@prisma/client';

// Use DATABASE_URL from environment (set in tests/setup.ts)
const prisma = new PrismaClient();

export async function cleanDatabase() {
  // Delete in order to respect foreign key constraints
  await prisma.appletExecution.deleteMany();
  await prisma.appletStep.deleteMany();
  await prisma.applet.deleteMany();
  await prisma.oAuthConnection.deleteMany();
  await prisma.session.deleteMany();
  await prisma.user.deleteMany();
  await prisma.event.deleteMany();
  await prisma.service.deleteMany();
  await prisma.provider.deleteMany();
}

export async function setupTestUser() {
  return prisma.user.create({
    data: {
      name: 'Test',
      surname: 'User',
      email: 'test@example.com',
      password: 'hashed_password',
    },
  });
}

export async function setupTestProvider() {
  return prisma.provider.create({
    data: {
      name: 'github',
      displayName: 'GitHub',
      description: 'GitHub integration',
      requiresOAuth: true,
      oauthProvider: 'github',
      isActive: true,
    },
  });
}

export async function setupTestService(providerName: string = 'github') {
  return prisma.service.create({
    data: {
      name: providerName,
      displayName: 'GitHub',
      description: 'GitHub service',
      iconUrl: '',
      requiresOAuth: true,
      isActive: true,
    },
  });
}

export async function setupTestEvent(serviceId: string, eventType: 'TRIGGER' | 'ACTION', eventName: string = 'github_new_push') {
  return prisma.event.create({
    data: {
      id: eventName,
      serviceId: serviceId,
      type: eventType,
      name: eventName,
      displayName: 'New Push',
      description: 'Triggered on new push',
      isActive: true,
    },
  });
}

export async function setupTestConnection(userId: number, serviceId: string, type: 'AUTH' | 'SERVICE' = 'SERVICE', providerName?: string) {
  // Get the service to find its name
  const service = await prisma.service.findUnique({ where: { id: serviceId } });
  const provider = providerName || service?.name || `provider_${Date.now()}`;

  return prisma.oAuthConnection.create({
    data: {
      userId,
      provider,
      type,
      serviceId,
      providerAccountId: `test_account_${Date.now()}`,
      accessToken: 'test_token',
      isActive: true,
    },
  });
}

export { prisma };

export async function disconnectDatabase() {
  await prisma.$disconnect();
}
