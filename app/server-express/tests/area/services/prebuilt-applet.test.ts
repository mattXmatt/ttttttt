/**
 * Prebuilt Applet Tests
 *
 * Tests for prebuilt applet template instantiation
 */

describe('Prebuilt Applet Instantiation', () => {
    describe('Template Resolution', () => {
        test('should resolve configuration template variables', () => {
            const template = {
                repository: '{{config.repository}}',
                branch: '{{config.branch}}'
            };

            const userConfig = {
                repository: 'owner/repo',
                branch: 'main'
            };

            const resolved = resolveConfigTemplate(template, userConfig);

            expect(resolved).toEqual({
                repository: 'owner/repo',
                branch: 'main'
            });
        });

        test('should handle missing optional variables', () => {
            const template = {
                repository: '{{config.repository}}',
                branch: '{{config.branch}}'
            };

            const userConfig = {
                repository: 'owner/repo'
                // branch is missing
            };

            const resolved = resolveConfigTemplate(template, userConfig);

            expect(resolved).toEqual({
                repository: 'owner/repo',
                branch: '' // empty string for missing optional
            });
        });

        test('should validate required configuration fields', () => {
            const configTemplate = {
                repository: {
                    type: 'string',
                    required: true
                },
                branch: {
                    type: 'string',
                    required: false
                }
            };

            const userConfig = {
                // repository is missing
                branch: 'main'
            };

            const validation = validateConfig(userConfig, configTemplate);

            expect(validation.valid).toBe(false);
            expect(validation.missingFields).toContain('repository');
        });

        test('should accept valid configuration', () => {
            const configTemplate = {
                repository: {
                    type: 'string',
                    required: true
                },
                channelId: {
                    type: 'string',
                    required: true
                }
            };

            const userConfig = {
                repository: 'owner/repo',
                channelId: '123456789'
            };

            const validation = validateConfig(userConfig, configTemplate);

            expect(validation.valid).toBe(true);
            expect(validation.missingFields).toEqual([]);
        });
    });

    describe('Connection Mapping', () => {
        test('should map user connections to required services', () => {
            const requiredServices = ['github', 'discord'];
            const userConnections = {
                github: 'connection-1',
                discord: 'connection-2'
            };

            const mapping = mapConnections(requiredServices, userConnections);

            expect(mapping).toEqual({
                github: 'connection-1',
                discord: 'connection-2'
            });
        });

        test('should detect missing connections', () => {
            const requiredServices = ['github', 'discord', 'slack'];
            const userConnections = {
                github: 'connection-1'
                // discord and slack are missing
            };

            const validation = validateConnections(requiredServices, userConnections);

            expect(validation.valid).toBe(false);
            expect(validation.missingConnections).toContain('discord');
            expect(validation.missingConnections).toContain('slack');
        });
    });

    describe('Step Generation', () => {
        test('should generate applet steps from template', () => {
            const template = {
                steps: [
                    {
                        type: 'trigger',
                        eventId: 'github_new_push',
                        serviceId: 'github',
                        configuration: {
                            repository: '{{config.repository}}'
                        },
                        timing: { type: 'immediate' }
                    },
                    {
                        type: 'action',
                        eventId: 'discord_send_message',
                        serviceId: 'discord',
                        configuration: {
                            channelId: '{{config.channelId}}',
                            message: 'New push to {{trigger.repository}}'
                        },
                        timing: { type: 'immediate' }
                    }
                ]
            };

            const userConfig = {
                repository: 'owner/repo',
                channelId: '123456789'
            };

            const connections = {
                github: 'github-conn-1',
                discord: 'discord-conn-1'
            };

            const steps = generateSteps(template.steps, userConfig, connections);

            expect(steps).toHaveLength(2);
            expect(steps[0]).toMatchObject({
                type: 'trigger',
                eventId: 'github_new_push',
                connectionId: 'github-conn-1',
                configuration: {
                    repository: 'owner/repo'
                }
            });
            expect(steps[1]).toMatchObject({
                type: 'action',
                eventId: 'discord_send_message',
                connectionId: 'discord-conn-1',
                configuration: {
                    channelId: '123456789',
                    message: 'New push to {{trigger.repository}}'
                }
            });
        });
    });
});

// Helper functions (these would be in the actual service)
function resolveConfigTemplate(template: any, userConfig: any): any {
    const resolved: any = {};
    for (const key in template) {
        const value = template[key];
        if (typeof value === 'string' && value.startsWith('{{config.')) {
            const configKey = value.replace('{{config.', '').replace('}}', '');
            resolved[key] = userConfig[configKey] || '';
        } else {
            resolved[key] = value;
        }
    }
    return resolved;
}

function validateConfig(userConfig: any, configTemplate: any): { valid: boolean; missingFields: string[] } {
    const missingFields: string[] = [];

    for (const key in configTemplate) {
        const field = configTemplate[key];
        if (field.required && !userConfig[key]) {
            missingFields.push(key);
        }
    }

    return {
        valid: missingFields.length === 0,
        missingFields
    };
}

function mapConnections(requiredServices: string[], userConnections: any): any {
    const mapping: any = {};
    for (const service of requiredServices) {
        if (userConnections[service]) {
            mapping[service] = userConnections[service];
        }
    }
    return mapping;
}

function validateConnections(requiredServices: string[], userConnections: any): { valid: boolean; missingConnections: string[] } {
    const missingConnections: string[] = [];

    for (const service of requiredServices) {
        if (!userConnections[service]) {
            missingConnections.push(service);
        }
    }

    return {
        valid: missingConnections.length === 0,
        missingConnections
    };
}

function generateSteps(templateSteps: any[], userConfig: any, connections: any): any[] {
    return templateSteps.map((step, index) => {
        const resolvedConfig: any = {};

        for (const key in step.configuration) {
            const value = step.configuration[key];
            if (typeof value === 'string' && value.includes('{{config.')) {
                const matches = value.match(/\{\{config\.(\w+)\}\}/g);
                let resolved = value;
                if (matches) {
                    matches.forEach((match: string) => {
                        const configKey = match.replace('{{config.', '').replace('}}', '');
                        resolved = resolved.replace(match, userConfig[configKey] || '');
                    });
                }
                resolvedConfig[key] = resolved;
            } else {
                resolvedConfig[key] = value;
            }
        }

        return {
            type: step.type,
            eventId: step.eventId,
            serviceId: step.serviceId,
            connectionId: connections[step.serviceId],
            execIndex: index,
            configuration: resolvedConfig,
            timing: step.timing
        };
    });
}
