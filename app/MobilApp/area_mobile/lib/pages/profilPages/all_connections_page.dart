import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:app_links/app_links.dart';
import 'dart:async';
import 'dart:convert';
import '../../utils/serviceConstants.dart';

class Service {
  final String id;
  final String name;
  final String? displayName;
  final String? oauthProvider;
  final bool requiresOAuth;
  final String providerId;
  bool isConnected;

  Service({
    required this.id,
    required this.name,
    this.displayName,
    this.oauthProvider,
    required this.requiresOAuth,
    required this.providerId,
    this.isConnected = false,
  });

  factory Service.fromJson(Map<String, dynamic> json) {
    return Service(
      id: json['id'],
      name: json['name'],
      displayName: json['displayName'],
      oauthProvider: json['oauthProvider'],
      requiresOAuth: json['requiresOAuth'] ?? false,
      providerId: json['providerId'],
    );
  }
}

class OAuthConnection {
  final String id;
  final String provider;
  final String providerId;
  final String userId;

  OAuthConnection({
    required this.id,
    required this.provider,
    required this.providerId,
    required this.userId,
  });

  factory OAuthConnection.fromJson(Map<String, dynamic> json) {
    return OAuthConnection(
      id: json['id'],
      provider: json['provider'] ?? '',
      providerId: json['providerId'] ?? '',
      userId: json['userId'] ?? '',
    );
  }
}

class AllConnectionsPage extends StatefulWidget {
  const AllConnectionsPage({super.key});

  @override
  State<AllConnectionsPage> createState() => _AllConnectionsPageState();
}

class _AllConnectionsPageState extends State<AllConnectionsPage> with WidgetsBindingObserver {
  final _storage = const FlutterSecureStorage();
  List<Service> _services = [];
  bool _isLoading = true;
  late AppLinks _appLinks;
  StreamSubscription<Uri>? _linkSubscription;

  static const String _baseUrl = 'https://tristen-unfalsified-aliyah.ngrok-free.dev';
  static const String _redirectUrl = 'area://auth/callback';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _appLinks = AppLinks();
    _initDeepLinkListener();
    _fetchData();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _linkSubscription?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    // Recharger les connexions quand l'app revient au premier plan (après OAuth)
    if (state == AppLifecycleState.resumed) {
      _fetchData();
    }
  }

  void _initDeepLinkListener() {
    _linkSubscription = _appLinks.uriLinkStream.listen((Uri uri) {
      print('Deep link reçu dans AllConnectionsPage: $uri');
      // Capturer area://auth/callback ET area://auth/callback/settings (service linking)
      if (uri.scheme == 'area' && uri.host == 'auth' && uri.path.startsWith('/callback')) {
        final token = uri.queryParameters['token'];
        if (token != null) {
          _storage.write(key: 'jwt_token', value: token);
        }
        _fetchData();
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Service connecté avec succès ✅')),
          );
        }
      }
    });
  }

  Future<void> _fetchData() async {
    setState(() => _isLoading = true);

    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) {
      _forceLogout();
      return;
    }

    try {
      // Appeler /service/all et /auth/me/connection en parallèle
      final results = await Future.wait([
        http.get(
          Uri.parse('$_baseUrl/service/all'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer $token',
          },
        ),
        http.get(
          Uri.parse('$_baseUrl/auth/me/connection'),
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer $token',
          },
        ),
      ]);

      final servicesResponse = results[0];
      final connectionsResponse = results[1];

      if (servicesResponse.statusCode == 401 || connectionsResponse.statusCode == 401) {
        _forceLogout();
        return;
      }

      List<Service> services = [];
      List<OAuthConnection> connections = [];

      // Parser les services
      if (servicesResponse.statusCode == 200) {
        final json = jsonDecode(servicesResponse.body);
        final List<dynamic> list = json['result'] ?? [];
        services = list.map((s) => Service.fromJson(s)).toList();
        print('Services chargés: ${services.length}');
      }

      // Parser les connexions
      if (connectionsResponse.statusCode == 200) {
        final json = jsonDecode(connectionsResponse.body);
        final List<dynamic> list = json['result'] ?? [];
        connections = list.map((c) => OAuthConnection.fromJson(c)).toList();
        print('Connexions chargées: ${connections.length}');
      }

      // Marquer les services connectés en comparant par providerId
      for (final service in services) {
        service.isConnected = connections.any(
          (conn) => conn.providerId == service.providerId,
        );
      }

      if (mounted) {
        setState(() {
          _services = services;
          _isLoading = false;
        });
      }
    } catch (e) {
      print('Erreur lors du chargement: $e');
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _forceLogout() async {
    await _storage.delete(key: 'jwt_token');
    if (mounted) {
      Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
    }
  }

  Future<void> _handleServiceTap(Service service) async {
    if (!service.isConnected) {
      await _connectService(service);
    }
  }

  Future<void> _connectService(Service service) async {
    final String provider = (service.oauthProvider ?? service.name).toLowerCase();

    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) return;

    try {
      final response = await http.post(
        Uri.parse('$_baseUrl/auth/oauth/login'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: jsonEncode({
          'provider': provider,
          'redirectUrl': _redirectUrl,
        }),
      );

      if (response.statusCode != 200) {
        throw Exception('Erreur API (${response.statusCode})');
      }

      final data = jsonDecode(response.body);
      final authUrl = data['authUrl'];

      if (authUrl == null) {
        throw Exception('URL OAuth non trouvée');
      }

      print('Ouverture OAuth pour ${service.oauthProvider}: $authUrl');
      final url = Uri.parse(authUrl);
      if (!await launchUrl(url, mode: LaunchMode.externalApplication)) {
        throw Exception("Impossible d'ouvrir l'URL OAuth");
      }
    } catch (e) {
      print('Erreur OAuth: $e');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erreur de connexion: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).colorScheme.surface,
      appBar: AppBar(
        title: const Text('Mes Connexions'),
        backgroundColor: Theme.of(context).colorScheme.surface,
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _fetchData,
              child: SingleChildScrollView(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Padding(
                      padding: EdgeInsets.only(bottom: 16),
                      child: Text(
                        'Your connections',
                        style: TextStyle(
                          fontSize: 24,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                    _services.isEmpty
                        ? const Center(child: Text('Aucun service disponible.'))
                        : GridView.builder(
                            shrinkWrap: true,
                            physics: const NeverScrollableScrollPhysics(),
                            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                              crossAxisCount: 2,
                              crossAxisSpacing: 16,
                              mainAxisSpacing: 16,
                              childAspectRatio: 0.95,
                            ),
                            itemCount: _services.length,
                            itemBuilder: (context, index) {
                              final service = _services[index];
                              final serviceInfo = getServiceDisplayInfo(service.name);
                              final isConnected = service.isConnected;

                              return GestureDetector(
                                onTap: () => _handleServiceTap(service),
                                child: Container(
                                  decoration: BoxDecoration(
                                    color: isConnected
                                        ? Color(serviceInfo.color)
                                        : Colors.grey[700],
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: Column(
                                    mainAxisAlignment: MainAxisAlignment.center,
                                    children: [
                                      Image.asset(
                                        serviceInfo.iconPath,
                                        width: 60,
                                        height: 60,
                                        color: Colors.white,
                                        errorBuilder: (context, error, stackTrace) {
                                          return const Icon(
                                            Icons.error,
                                            size: 60,
                                            color: Colors.white,
                                          );
                                        },
                                      ),
                                      const SizedBox(height: 12),
                                      Text(
                                        serviceInfo.displayName,
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 16,
                                          fontWeight: FontWeight.bold,
                                        ),
                                        textAlign: TextAlign.center,
                                      ),
                                      const SizedBox(height: 8),
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 16,
                                          vertical: 6,
                                        ),
                                        decoration: BoxDecoration(
                                          color: Colors.white,
                                          borderRadius: BorderRadius.circular(20),
                                        ),
                                        child: Text(
                                          isConnected ? 'Connected' : 'Connect',
                                          style: TextStyle(
                                            color: isConnected
                                                ? Color(serviceInfo.color)
                                                : Colors.grey[700],
                                            fontSize: 14,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              );
                            },
                          ),
                  ],
                ),
              ),
            ),
    );
  }
}
