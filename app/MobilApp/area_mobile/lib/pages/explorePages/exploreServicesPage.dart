import 'package:area_mobile/themes/theme.dart';
import 'package:area_mobile/utils/serviceConstants.dart';
import 'package:flutter/material.dart';
import 'package:area_mobile/componenets/myServiceCard.dart';
import '../../componenets/myBottomNavBar.dart';

import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';

class Service {
  final String id;
  final String name;
  final String displayName;
  final String description;
  final String? iconUrl;
  final String? colour;
  final bool requiresOAuth;

  Service({
    required this.id,
    required this.name,
    required this.displayName,
    required this.description,
    this.iconUrl,
    this.colour,
    required this.requiresOAuth,
  });

  factory Service.fromJson(Map<String, dynamic> json) {
    return Service(
      id: json['id'],
      name: json['name'],
      displayName: json['displayName'],
      description: json['description'],
      iconUrl: json['iconUrl'],
      colour: json['colour'],
      requiresOAuth: json['requiresOAuth'] ?? false,
    );
  }
}

class ExploreServicesPage extends StatefulWidget {
  const ExploreServicesPage({super.key});

  @override
  State<ExploreServicesPage> createState() => ExploreServicesPageState();
}

class ExploreServicesPageState extends State<ExploreServicesPage> {
  int _selectedIndex = 1;

  late Future<List<Service>> _servicesFuture;
  final _storage = const FlutterSecureStorage();

  @override
  void initState() {
    super.initState();
    _servicesFuture = _fetchServices();
  }

  Future<List<Service>> _fetchServices() async {
    String apiUrl = 'https://tristen-unfalsified-aliyah.ngrok-free.dev/service/all';

    final String? token = await _storage.read(key: 'jwt_token');

    if (token == null) {
      _forceLogout();
      throw Exception('Utilisateur non authentifié (token manquant).');
    }

    try {
      final response = await http.get(
        Uri.parse(apiUrl),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      );

      if (response.statusCode == 200) {
        final jsonResponse = jsonDecode(response.body);
        if (jsonResponse['success'] == true && jsonResponse['result'] != null) {
          List<dynamic> serviceListJson = jsonResponse['result'];
          return serviceListJson
              .map((json) => Service.fromJson(json))
              .toList();
        } else {
          throw Exception('Erreur de l\'API: ${jsonResponse['message'] ?? 'Réponse invalide'}');
        }
      } else if (response.statusCode == 401) {
        _forceLogout();
        throw Exception('Session expirée. Veuillez vous reconnecter.');
      } else {
        throw Exception('Échec du chargement des services. Code: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Erreur réseau ou serveur: $e');
    }
  }

  void _forceLogout() async {
    await _storage.delete(key: 'jwt_token');
    if (mounted) {
      Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
    }
  }
  void _onItemTapped(int index) {
    setState(() => _selectedIndex = index);

    switch (index) {
      case 0:
        Navigator.pushReplacementNamed(context, '/home');
        break;
      case 1:
        // Déjà sur la page explore
        break;
      case 2:
        Navigator.pushReplacementNamed(context, '/profil');
        break;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).colorScheme.surface,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(75),
        child: SafeArea(
          child: Container(
            height: 60,
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.surface,
              border: Border(
                bottom: BorderSide(
                  color: Theme.of(context).extension<MyCustomColors>()!.secondary!,
                  width: 1,
                )
              ),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                InkWell(
                  onTap: () => Navigator.pushReplacementNamed(context, '/explore'),
                  borderRadius: BorderRadius.circular(8),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    child: Text(
                      'APPLETS',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                        color: Theme.of(context).extension<MyCustomColors>()!.itemUnselected,
                      )
                    ),
                  ),
                ),

                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  child: Text(
                    'SERVICES',
                    style: TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: Theme.of(context).extension<MyCustomColors>()!.itemSelected
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      body: FutureBuilder<List<Service>>(
        future: _servicesFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center( /* ... */ );
          }
          if (snapshot.hasData) {
            final services = snapshot.data!;
            if (services.isEmpty) {
              return const Center(child: Text('Aucun service disponible.'));
            }

            return ListView.separated(
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.all(15),
              itemCount: services.length,
              separatorBuilder: (context, index) => const SizedBox(height: 20),
              itemBuilder: (context, index) {
                final service = services[index];
                
                final ServiceDisplayInfo info = getServiceDisplayInfo(service.name);

                return MyserviceCard(
                  pathImageFile: info.iconPath,
                  name: info.displayName.toUpperCase(),
                  colorValue: info.color,
                  description: service.description,
                );
              },
            );
          }

          return const Center(child: Text('État inconnu.'));
        },
      ),
      bottomNavigationBar: BottomNavBar(
        currentIndex: _selectedIndex,
        onTap: _onItemTapped,
      ),
    );
  }
}