import 'package:area_mobile/pages/appletPages/elements/myHeaderCreateApplet.dart';
import 'package:area_mobile/utils/serviceConstants.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';

class Service {
  final String id;
  final String name;
  final String providerId;

  Service({
    required this.id,
    required this.name,
    required this.providerId,
  });

  factory Service.fromJson(Map<String, dynamic> json) {
    return Service(
      id: json['id'],
      name: json['name'],
      providerId: json['providerId'],
    );
  }
}

class TriggerEvent {
  final String id;
  final String name;
  final String description;
  final Map<String, dynamic>? parametersSchema;

  TriggerEvent({
    required this.id,
    required this.name,
    required this.description,
    this.parametersSchema,
  });

  factory TriggerEvent.fromJson(Map<String, dynamic> json) {
    return TriggerEvent(
      id: json['id'],
      name: json['displayName'] ?? json['name'],
      description: json['description'] ?? '',
      parametersSchema: json['parametersSchema'] != null
          ? Map<String, dynamic>.from(json['parametersSchema'])
          : null,
    );
  }
}

class ActionEvent {
  final String id;
  final String name;
  final String description;
  final Map<String, dynamic>? parametersSchema;

  ActionEvent({
    required this.id,
    required this.name,
    required this.description,
    this.parametersSchema,
  });

  factory ActionEvent.fromJson(Map<String, dynamic> json) {
    return ActionEvent(
      id: json['id'],
      name: json['displayName'] ?? json['name'],
      description: json['description'] ?? '',
      parametersSchema: json['parametersSchema'] != null
          ? Map<String, dynamic>.from(json['parametersSchema'])
          : null,
    );
  }
}

class CreateAppletPage extends StatefulWidget {
  const CreateAppletPage({super.key});

  @override
  State<CreateAppletPage> createState() => _CreateAppletPageState();
}

class _CreateAppletPageState extends State<CreateAppletPage> {
  final _storage = const FlutterSecureStorage();
  final _appletNameController = TextEditingController();
  final _appletDescriptionController = TextEditingController();

  List<Service> _allServices = [];
  Service? _selectedTriggerService;
  Service? _selectedActionService;

  List<TriggerEvent> _triggerEvents = [];
  TriggerEvent? _selectedTriggerEvent;

  List<ActionEvent> _actionEvents = [];
  ActionEvent? _selectedActionEvent;

  List<String> _connectedProviderIds = [];

  Map<String, TextEditingController> _triggerConfigControllers = {};
  Map<String, TextEditingController> _actionConfigControllers = {};

  bool _isLoadingServices = true;
  bool _isLoadingTriggers = false;
  bool _isLoadingActions = false;
  bool _isCreatingApplet = false;

  String _getHost() {
    return 'https://tristen-unfalsified-aliyah.ngrok-free.dev';
  }

  @override
  void initState() {
    super.initState();
    _fetchServicesAndConnections();
  }

  Future<void> _fetchServicesAndConnections() async {
    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) {
      _showError('Utilisateur non authentifié');
      return;
    }

    try {
      final results = await Future.wait([
        http.get(
          Uri.parse('${_getHost()}/service/all'),
          headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer $token'},
        ),
        http.get(
          Uri.parse('${_getHost()}/auth/me/connection'),
          headers: {'Content-Type': 'application/json', 'Authorization': 'Bearer $token'},
        ),
      ]);

      final servicesResponse = results[0];
      final connectionsResponse = results[1];

      List<Service> services = [];
      List<String> connectedProviderIds = [];

      if (servicesResponse.statusCode == 200) {
        final json = jsonDecode(servicesResponse.body);
        final List<dynamic> list = json['result'] ?? [];
        services = list.map((s) => Service.fromJson(s)).toList();
      }

      if (connectionsResponse.statusCode == 200) {
        final json = jsonDecode(connectionsResponse.body);
        final List<dynamic> list = json['result'] ?? [];
        connectedProviderIds = list.map((c) => c['providerId'] as String).toList();
      }

      setState(() {
        _allServices = services;
        _connectedProviderIds = connectedProviderIds;
        _isLoadingServices = false;
      });
    } catch (e) {
      setState(() => _isLoadingServices = false);
      _showError('Erreur lors du chargement: $e');
    }
  }

  Future<void> _fetchTriggers(String serviceId) async {
    setState(() {
      _isLoadingTriggers = true;
      _triggerEvents = [];
      _selectedTriggerEvent = null;
    });

    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) return;

    try {
      final response = await http.get(
        Uri.parse('${_getHost()}/event/service/$serviceId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final jsonResponse = jsonDecode(response.body);
        final List<dynamic> allEvents = jsonResponse['result'] ?? [];
        setState(() {
          _triggerEvents = allEvents
              .where((e) => e['type'] == 'TRIGGER')
              .map((json) => TriggerEvent.fromJson(json))
              .toList();
          _isLoadingTriggers = false;
        });
      } else {
        throw Exception('Failed to load triggers');
      }
    } catch (e) {
      setState(() => _isLoadingTriggers = false);
      _showError('Erreur lors du chargement des triggers: $e');
    }
  }

  Future<void> _fetchActions(String serviceId) async {
    setState(() {
      _isLoadingActions = true;
      _actionEvents = [];
      _selectedActionEvent = null;
    });

    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) return;

    try {
      final response = await http.get(
        Uri.parse('${_getHost()}/event/service/$serviceId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final jsonResponse = jsonDecode(response.body);
        final List<dynamic> allEvents = jsonResponse['result'] ?? [];
        setState(() {
          _actionEvents = allEvents
              .where((e) => e['type'] == 'ACTION')
              .map((json) => ActionEvent.fromJson(json))
              .toList();
          _isLoadingActions = false;
        });
      } else {
        throw Exception('Failed to load actions');
      }
    } catch (e) {
      setState(() => _isLoadingActions = false);
      _showError('Erreur lors du chargement des actions: $e');
    }
  }

  Future<void> _createApplet() async {
    if (_appletNameController.text.trim().isEmpty) {
      _showError('Veuillez entrer un nom pour l\'applet');
      return;
    }

    if (_selectedTriggerService == null || _selectedTriggerEvent == null) {
      _showError('Veuillez sélectionner un service et un événement déclencheur');
      return;
    }

    if (_selectedActionService == null || _selectedActionEvent == null) {
      _showError('Veuillez sélectionner un service et une action');
      return;
    }

    // Vérifier que l'utilisateur est connecté aux services sélectionnés
    final triggerConnected = _connectedProviderIds.contains(_selectedTriggerService!.providerId);
    final actionConnected = _connectedProviderIds.contains(_selectedActionService!.providerId);

    if (!triggerConnected || !actionConnected) {
      final missing = [
        if (!triggerConnected) getServiceDisplayInfo(_selectedTriggerService!.name).displayName,
        if (!actionConnected) getServiceDisplayInfo(_selectedActionService!.name).displayName,
      ].join(' et ');
      _showError('Vous n\'êtes pas connecté à : $missing');
      return;
    }

    setState(() => _isCreatingApplet = true);

    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) return;

    try {
      final response = await http.post(
        Uri.parse('${_getHost()}/applet/create'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: json.encode({
          'name': _appletNameController.text.trim(),
          'description': _appletDescriptionController.text.trim(),
          'isPublic': false,
          'isActive': true,
          'requiredServices': [_selectedTriggerService!.id, _selectedActionService!.id],
          'steps': [
            {
              'type': 'trigger',
              'eventId': _selectedTriggerEvent!.id,
              'serviceId': _selectedTriggerService!.id,
              'execIndex': 0,
              'configuration': {
                for (var e in _triggerConfigControllers.entries) e.key: e.value.text,
              },
            },
            {
              'type': 'action',
              'eventId': _selectedActionEvent!.id,
              'serviceId': _selectedActionService!.id,
              'execIndex': 1,
              'configuration': {
                for (var e in _actionConfigControllers.entries) e.key: e.value.text,
              },
            },
          ],
        }),
      );

      setState(() => _isCreatingApplet = false);

      if (response.statusCode == 200 || response.statusCode == 201) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Applet créé avec succès!')),
          );
          Navigator.pushReplacementNamed(context, '/home');
        }
      } else {
        throw Exception('Failed to create applet: ${response.body}');
      }
    } catch (e) {
      setState(() => _isCreatingApplet = false);
      _showError('Erreur lors de la création de l\'applet: $e');
    }
  }

  void _showError(String message) {
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(message),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  @override
  void dispose() {
    _appletNameController.dispose();
    _appletDescriptionController.dispose();
    _triggerConfigControllers.forEach((_, c) => c.dispose());
    _actionConfigControllers.forEach((_, c) => c.dispose());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).colorScheme.surface,
      body: _isLoadingServices
          ? const Center(child: CircularProgressIndicator())
          : SingleChildScrollView(
              child: Column(
                children: [
                  const MyHeaderCreateApplet(),

                  Padding(
                    padding: const EdgeInsets.all(20.0),
                    child: Column(
                      children: [
                        const SizedBox(height: 20),

                        // If This Section
                        _buildServiceCard(
                          title: 'If This',
                          subtitle: _selectedTriggerService != null
                              ? getServiceDisplayInfo(_selectedTriggerService!.name).displayName
                              : 'Select a trigger service',
                          color: const Color(0xFF007BFF),
                          service: _selectedTriggerService,
                          onTap: () => _showServiceSelectionDialog(true),
                        ),

                        const SizedBox(height: 20),

                        // Then That Section
                        _buildServiceCard(
                          title: 'Then That',
                          subtitle: _selectedActionService != null
                              ? getServiceDisplayInfo(_selectedActionService!.name).displayName
                              : 'Select an action service',
                          color: const Color(0xFF28A745),
                          service: _selectedActionService,
                          onTap: () => _showServiceSelectionDialog(false),
                        ),

                        const SizedBox(height: 30),

                        // Trigger Events Section
                        if (_selectedTriggerService != null) ...[
                          _buildEventsSection(
                            title: 'Trigger Events for ${getServiceDisplayInfo(_selectedTriggerService!.name).displayName}:',
                            isLoading: _isLoadingTriggers,
                            events: _triggerEvents,
                            selectedEvent: _selectedTriggerEvent,
                            onEventSelected: (event) {
                              _triggerConfigControllers.forEach((_, c) => c.dispose());
                              final schema = (event as TriggerEvent).parametersSchema;
                              setState(() {
                                _selectedTriggerEvent = event;
                                _triggerConfigControllers = schema != null
                                    ? {for (var k in schema.keys) k: TextEditingController()}
                                    : {};
                              });
                            },
                          ),
                          const SizedBox(height: 20),
                        ],

                        // Trigger Configuration Form
                        if (_selectedTriggerEvent?.parametersSchema != null && _selectedTriggerEvent!.parametersSchema!.isNotEmpty) ...[
                          _buildConfigurationForm(
                            _selectedTriggerEvent!.parametersSchema!,
                            _triggerConfigControllers,
                          ),
                          const SizedBox(height: 20),
                        ],

                        // Action Events Section
                        if (_selectedActionService != null) ...[
                          _buildEventsSection(
                            title: 'Action Events for ${getServiceDisplayInfo(_selectedActionService!.name).displayName}:',
                            isLoading: _isLoadingActions,
                            events: _actionEvents,
                            selectedEvent: _selectedActionEvent,
                            onEventSelected: (event) {
                              _actionConfigControllers.forEach((_, c) => c.dispose());
                              final schema = (event as ActionEvent).parametersSchema;
                              setState(() {
                                _selectedActionEvent = event;
                                _actionConfigControllers = schema != null
                                    ? {for (var k in schema.keys) k: TextEditingController()}
                                    : {};
                              });
                            },
                          ),
                          const SizedBox(height: 20),
                        ],

                        // Action Configuration Form
                        if (_selectedActionEvent?.parametersSchema != null && _selectedActionEvent!.parametersSchema!.isNotEmpty) ...[
                          _buildConfigurationForm(
                            _selectedActionEvent!.parametersSchema!,
                            _actionConfigControllers,
                          ),
                          const SizedBox(height: 30),
                        ],

                        // Applet Name and Description
                        Container(
                          padding: const EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: Theme.of(context).colorScheme.surfaceContainerHighest,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Column(
                            children: [
                              TextField(
                                controller: _appletNameController,
                                decoration: const InputDecoration(
                                  labelText: 'Applet Name',
                                  border: OutlineInputBorder(),
                                ),
                              ),
                              const SizedBox(height: 15),
                              TextField(
                                controller: _appletDescriptionController,
                                decoration: const InputDecoration(
                                  labelText: 'Applet Description',
                                  border: OutlineInputBorder(),
                                ),
                                maxLines: 3,
                              ),
                              const SizedBox(height: 20),
                              SizedBox(
                                width: double.infinity,
                                child: ElevatedButton(
                                  onPressed: _isCreatingApplet ? null : _createApplet,
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: const Color(0xFF28A745),
                                    foregroundColor: Colors.white,
                                    padding: const EdgeInsets.symmetric(vertical: 15),
                                  ),
                                  child: _isCreatingApplet
                                      ? const SizedBox(
                                          height: 20,
                                          width: 20,
                                          child: CircularProgressIndicator(
                                            strokeWidth: 2,
                                            color: Colors.white,
                                          ),
                                        )
                                      : const Text(
                                          'Create Applet',
                                          style: TextStyle(fontSize: 16),
                                        ),
                                ),
                              ),
                            ],
                          ),
                        ),

                        const SizedBox(height: 30),
                      ],
                    ),
                  ),
                ],
              ),
            ),
    );
  }

  Widget _buildServiceCard({
    required String title,
    required String subtitle,
    required Color color,
    required Service? service,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(25),
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(10),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.2),
              spreadRadius: 1,
              blurRadius: 5,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          children: [
            Text(
              title,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 24,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 10),
            Text(
              subtitle,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 16,
              ),
              textAlign: TextAlign.center,
            ),
            if (service != null) ...[
              const SizedBox(height: 10),
              const Icon(
                Icons.arrow_drop_down,
                color: Colors.white,
                size: 30,
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _buildEventsSection({
    required String title,
    required bool isLoading,
    required List<dynamic> events,
    required dynamic selectedEvent,
    required Function(dynamic) onEventSelected,
  }) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: const Color(0xFF2C2C2C),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 18,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 15),
          if (isLoading)
            const Center(
              child: CircularProgressIndicator(color: Colors.white),
            )
          else if (events.isEmpty)
            const Text(
              'No events available',
              style: TextStyle(color: Colors.white70),
            )
          else
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: events.map((event) {
                final isSelected = selectedEvent?.id == event.id;
                return InkWell(
                  onTap: () => onEventSelected(event),
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 10),
                    decoration: BoxDecoration(
                      color: isSelected ? Colors.blue : const Color(0xFF404040),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(
                        color: isSelected ? Colors.blueAccent : Colors.transparent,
                        width: 2,
                      ),
                    ),
                    child: Text(
                      event.name,
                      style: const TextStyle(color: Colors.white),
                    ),
                  ),
                );
              }).toList(),
            ),
        ],
      ),
    );
  }

  Widget _buildConfigurationForm(
    Map<String, dynamic> schema,
    Map<String, TextEditingController> controllers,
  ) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: const Color(0xFF2C2C2C),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Configure',
            style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 15),
          ...schema.entries.map((entry) {
            final key = entry.key;
            final param = entry.value as Map<String, dynamic>;
            final isRequired = param['required'] == true;
            return Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: TextField(
                controller: controllers[key],
                style: const TextStyle(color: Colors.white),
                decoration: InputDecoration(
                  labelText: '${param['label'] ?? key}${isRequired ? ' *' : ''}',
                  labelStyle: const TextStyle(color: Colors.white70),
                  hintText: param['placeholder'] ?? '',
                  hintStyle: const TextStyle(color: Colors.white38),
                  helperText: param['description'],
                  helperStyle: const TextStyle(color: Colors.white54),
                  enabledBorder: const OutlineInputBorder(
                    borderSide: BorderSide(color: Colors.white38),
                  ),
                  focusedBorder: const OutlineInputBorder(
                    borderSide: BorderSide(color: Colors.blue),
                  ),
                ),
              ),
            );
          }),
        ],
      ),
    );
  }

  void _showServiceSelectionDialog(bool isTrigger) {
    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: Text(isTrigger ? 'Select a Service' : 'Select an Action Service'),
          backgroundColor: const Color(0xFF2C2C2C),
          content: SizedBox(
            width: double.maxFinite,
            child: ListView.builder(
              shrinkWrap: true,
              itemCount: _allServices.length,
              itemBuilder: (context, index) {
                final service = _allServices[index];
                final serviceInfo = getServiceDisplayInfo(service.name);

                return ListTile(
                  title: Text(
                    serviceInfo.displayName,
                    style: const TextStyle(color: Colors.white),
                  ),
                  onTap: () {
                    setState(() {
                      if (isTrigger) {
                        _selectedTriggerService = service;
                        _fetchTriggers(service.id);
                      } else {
                        _selectedActionService = service;
                        _fetchActions(service.id);
                      }
                    });
                    Navigator.of(context).pop();
                  },
                );
              },
            ),
          ),
        );
      },
    );
  }
}
