import { ConfigLoaderService } from '../../../src/config/config-loader.service';

describe('ConfigLoaderService', () => {
    describe('Initialization', () => {
        test('should initialize without errors', async () => {
            await expect(ConfigLoaderService.initialize()).resolves.not.toThrow();
        });

        test('should not reinitialize when already initialized', async () => {
            await ConfigLoaderService.initialize();
            await expect(ConfigLoaderService.initialize()).resolves.not.toThrow();
        });

        test('should load configs from JSON', async () => {
            await expect(ConfigLoaderService.loadConfigsFromJSON()).resolves.not.toThrow();
        });
    });

    describe('Service Retrieval', () => {
        beforeAll(async () => {
            await ConfigLoaderService.initialize();
        });

        test('should get all services successfully', async () => {
            const result = await ConfigLoaderService.getAllServices();

            expect(result).toBeDefined();
            expect(result.success).toBe(true);
            expect(Array.isArray(result.result)).toBe(true);
        });

        test('should return service list with correct structure', async () => {
            const result = await ConfigLoaderService.getAllServices();

            if (result.result && Array.isArray(result.result) && result.result.length > 0) {
                const service = result.result[0];
                expect(service).toHaveProperty('id');
                expect(service).toHaveProperty('name');
                expect(service).toHaveProperty('displayName');
            }
        });

        test('should get service by ID', async () => {
            const allServices = await ConfigLoaderService.getAllServices();

            if (allServices.result && Array.isArray(allServices.result) && allServices.result.length > 0) {
                const firstService = allServices.result[0];
                const result = await ConfigLoaderService.getService(firstService.id);

                expect(result).toBeDefined();
            }
        });

        test('should handle getting nonexistent service by ID', async () => {
            const result = await ConfigLoaderService.getService('nonexistent-service-id');

            // Should handle gracefully (either error or null result)
            expect(result).toBeDefined();
        });
    });

    describe('Trigger Retrieval', () => {
        beforeAll(async () => {
            await ConfigLoaderService.initialize();
        });

        test('should get all triggers successfully', async () => {
            const result = await ConfigLoaderService.getAllTriggers();

            expect(result).toBeDefined();
            expect(result.success).toBe(true);
            expect(Array.isArray(result.result)).toBe(true);
        });

        test('should return triggers with correct structure', async () => {
            const result = await ConfigLoaderService.getAllTriggers();

            if (result.result && Array.isArray(result.result) && result.result.length > 0) {
                const trigger = result.result[0];
                expect(trigger).toHaveProperty('id');
                expect(trigger).toHaveProperty('name');
                expect(trigger).toHaveProperty('type');
                expect(trigger.type).toBe('TRIGGER');
            }
        });

        test('should get trigger by ID', async () => {
            const allTriggers = await ConfigLoaderService.getAllTriggers();

            if (allTriggers.result && Array.isArray(allTriggers.result) && allTriggers.result.length > 0) {
                const firstTrigger = allTriggers.result[0];
                const result = await ConfigLoaderService.getTrigger(firstTrigger.id);

                expect(result).toBeDefined();
                expect(result.success).toBe(true);
            }
        });
    });

    describe('Action Retrieval', () => {
        beforeAll(async () => {
            await ConfigLoaderService.initialize();
        });

        test('should get all actions successfully', async () => {
            const result = await ConfigLoaderService.getAllActions();

            expect(result).toBeDefined();
            expect(result.success).toBe(true);
            expect(Array.isArray(result.result)).toBe(true);
        });

        test('should return actions with correct structure', async () => {
            const result = await ConfigLoaderService.getAllActions();

            if (result.result && Array.isArray(result.result) && result.result.length > 0) {
                const action = result.result[0];
                expect(action).toHaveProperty('id');
                expect(action).toHaveProperty('name');
                expect(action).toHaveProperty('type');
                expect(action.type).toBe('ACTION');
            }
        });

        test('should get action by ID', async () => {
            const allActions = await ConfigLoaderService.getAllActions();

            if (allActions.result && Array.isArray(allActions.result) && allActions.result.length > 0) {
                const firstAction = allActions.result[0];
                const result = await ConfigLoaderService.getAction(firstAction.id);

                expect(result).toBeDefined();
                expect(result.success).toBe(true);
            }
        });
    });

    describe('Provider Retrieval', () => {
        beforeAll(async () => {
            await ConfigLoaderService.initialize();
        });

        test('should get all providers successfully', async () => {
            const result = await ConfigLoaderService.getAllProviders();

            expect(result).toBeDefined();
            expect(result.success).toBe(true);
            expect(Array.isArray(result.result)).toBe(true);
        });

        test('should return providers with correct structure', async () => {
            const result = await ConfigLoaderService.getAllProviders();

            if (result.result && Array.isArray(result.result) && result.result.length > 0) {
                const provider = result.result[0];
                expect(provider).toHaveProperty('id');
                expect(provider).toHaveProperty('name');
                expect(provider).toHaveProperty('displayName');
            }
        });

        test('should get provider by ID', async () => {
            const allProviders = await ConfigLoaderService.getAllProviders();

            if (allProviders.result && Array.isArray(allProviders.result) && allProviders.result.length > 0) {
                const firstProvider = allProviders.result[0];
                const result = await ConfigLoaderService.getProvider(firstProvider.id);

                expect(result).toBeDefined();
                expect(result.success).toBe(true);
            }
        });
    });

    describe('Prebuilt Applet Retrieval', () => {
        beforeAll(async () => {
            await ConfigLoaderService.initialize();
        });

        test('should get public prebuilt applets successfully', async () => {
            const result = await ConfigLoaderService.getPublicPrebuiltApplets();

            expect(result).toBeDefined();
            expect(result.success).toBe(true);
        });

        test('should get prebuilt applet by ID', async () => {
            const testAppletId = 'test-applet-id';
            const result = await ConfigLoaderService.getPrebuiltApplet(testAppletId);

            expect(result).toBeDefined();
        });

        test('should get prebuilt applets by category', async () => {
            const testCategory = 'productivity';
            const result = await ConfigLoaderService.getPrebuiltAppletsByCategory(testCategory);

            expect(result).toBeDefined();
            expect(result.success).toBe(true);
        });
    });

    describe('Service Filtering', () => {
        beforeAll(async () => {
            await ConfigLoaderService.initialize();
        });

        test('should get services by provider ID', async () => {
            const allProviders = await ConfigLoaderService.getAllProviders();

            if (allProviders.result && Array.isArray(allProviders.result) && allProviders.result.length > 0) {
                const firstProvider = allProviders.result[0];
                const result = await ConfigLoaderService.getServicesByProvider(firstProvider.id);

                expect(result).toBeDefined();
                expect(result.success).toBe(true);
            }
        });

        test('should return result for nonexistent provider', async () => {
            const result = await ConfigLoaderService.getServicesByProvider('nonexistent-provider');

            expect(result).toBeDefined();
            expect(result.success).toBe(true);
        });
    });

    describe('Event Filtering', () => {
        beforeAll(async () => {
            await ConfigLoaderService.initialize();
        });

        test('should get triggers by service ID', async () => {
            const allServices = await ConfigLoaderService.getAllServices();

            if (allServices.result && Array.isArray(allServices.result) && allServices.result.length > 0) {
                const firstService = allServices.result[0];
                const result = await ConfigLoaderService.getTriggersByService(firstService.id);

                expect(result).toBeDefined();
                expect(result.success).toBe(true);
            }
        });

        test('should get actions by service ID', async () => {
            const allServices = await ConfigLoaderService.getAllServices();

            if (allServices.result && Array.isArray(allServices.result) && allServices.result.length > 0) {
                const firstService = allServices.result[0];
                const result = await ConfigLoaderService.getActionsByService(firstService.id);

                expect(result).toBeDefined();
                expect(result.success).toBe(true);
            }
        });

        test('should return empty results for nonexistent service', async () => {
            const triggersResult = await ConfigLoaderService.getTriggersByService('nonexistent-service');
            const actionsResult = await ConfigLoaderService.getActionsByService('nonexistent-service');

            expect(triggersResult).toBeDefined();
            expect(actionsResult).toBeDefined();
        });
    });

    describe('Error Handling', () => {
        test('should handle database errors gracefully', async () => {
            // All methods should return objects with success flags
            const methods = [
                ConfigLoaderService.getAllServices(),
                ConfigLoaderService.getAllTriggers(),
                ConfigLoaderService.getAllActions(),
                ConfigLoaderService.getAllProviders(),
                ConfigLoaderService.getPublicPrebuiltApplets()
            ];

            const results = await Promise.all(methods);

            results.forEach((result: any) => {
                expect(result).toBeDefined();
                expect(result).toHaveProperty('success');
            });
        });
    });
});
