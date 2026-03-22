import 'package:area_mobile/provider/fontDysModeProvider.dart';
import 'package:area_mobile/provider/themeModeProvider.dart';
import 'package:area_mobile/themes/theme.dart';
import 'package:flutter/material.dart';
import '../../componenets/myBottomNavBar.dart';
import 'package:provider/provider.dart';
import '../../provider/gradientModeProvider.dart';

import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';

class UserProfile {
  final int id;
  final String name;
  final String surname;
  final String email;

  UserProfile({
    required this.id,
    required this.name,
    required this.surname,
    required this.email,
  });

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      id: json['id'],
      name: json['name'],
      surname: json['surname'],
      email: json['email'],
    );
  }
}

class ProfilPage extends StatefulWidget {
  const ProfilPage({super.key});

  @override
  State<ProfilPage> createState() => _ProfilPageState();
}

class _ProfilPageState extends State<ProfilPage> {
  int _selectedIndex = 2;

  late Future<UserProfile> _userProfileFuture;

  final _storage = const FlutterSecureStorage();

  @override
  void initState() {
    super.initState();
    _userProfileFuture = _fetchUserProfile();
  }

  Future<UserProfile> _fetchUserProfile() async {

    String apiUrl = 'https://tristen-unfalsified-aliyah.ngrok-free.dev/auth/me';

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
          return UserProfile.fromJson(jsonResponse['result']);
        } else {
          throw Exception('Erreur de l\'API: ${jsonResponse['message'] ?? 'Réponse invalide'}');
        }
      } else if (response.statusCode == 401) {
        _forceLogout();
        throw Exception('Session expirée. Veuillez vous reconnecter.');
      } else {
        throw Exception('Échec du chargement du profil. Code: ${response.statusCode}');
      }
    } catch (e) {
      throw Exception('Erreur réseau ou serveur: $e');
    }
  }

  void _onItemTapped(int index) {
    setState(() => _selectedIndex = index);

    switch (index) {
      case 0:
        Navigator.pushReplacementNamed(context, '/home');
        break;
      case 1:
        Navigator.pushReplacementNamed(context, '/explore');
        break;
      case 2:
        break;
    }
  }

  void _logout() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Déconnexion'),
        content: const Text('Voulez-vous vraiment vous déconnecter ?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text(
              'Annuler',
              style: TextStyle(
                color: Theme.of(context).colorScheme.secondary,
              ),
            ),
          ),
          TextButton(
            onPressed: () async {
              try {
                final String? token = await _storage.read(key: 'jwt_token');
                if (token != null) {
                  String logoutUrl = 'https://tristen-unfalsified-aliyah.ngrok-free.dev/auth/logout';

                  await http.post(
                    Uri.parse(logoutUrl),
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': 'Bearer $token',
                    },
                  );
                }
              } catch (e) {
                print('Erreur lors de l\'appel API de déconnexion: $e');
              }

              await _storage.delete(key: 'jwt_token');
              
              if (mounted) {
                Navigator.pop(context);
                Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
              }
            },
            child: Text(
              'Déconnexion',
              style: TextStyle(
                color: Theme.of(context).colorScheme.secondary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _forceLogout() async {
    await _storage.delete(key: 'jwt_token');
    if (mounted) {
      Navigator.pushNamedAndRemoveUntil(context, '/login', (route) => false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final themeProvider = context.watch<ThemeModeProvider>();
    final gradientProvider = context.watch<GradientModeProvider>();
    final fontProvider = context.watch<FontDysModeProvider>();
    
    return Scaffold(
      backgroundColor: Theme.of(context).colorScheme.surface,

      body: FutureBuilder<UserProfile>(
        future: _userProfileFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return Center(
              child: SingleChildScrollView(
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.all(20.0),
                      child: Text(
                        'Erreur lors du chargement du profil:\n${snapshot.error}',
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: Colors.red, fontSize: 16),
                      ),
                    ),
                    const SizedBox(height: 40),

                    ElevatedButton.icon(
                      onPressed: () {
                        Navigator.pushNamed(context, '/all-connections');
                      },
                      icon: const Icon(Icons.link),
                      label: const Text('All Connections'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Theme.of(context).extension<MyCustomColors>()!.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 30, vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),

                    const SizedBox(height: 20),

                    ElevatedButton.icon(
                      onPressed: _logout,
                      icon: const Icon(Icons.logout),
                      label: const Text('Se déconnecter'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.redAccent,
                        foregroundColor: const Color.fromARGB(255, 255, 255, 255),
                        padding: const EdgeInsets.symmetric(horizontal: 30, vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),

                    const SizedBox(height: 40),
              
                    SwitchListTile(
                      title: const Text('Mode Dégradé'),
                      subtitle: const Text('Activer les dégradés sur les cartes'),
                      value: gradientProvider.isGradientActive,
                      onChanged: (value) {
                        context.read<GradientModeProvider>().toggleMode();
                      },
                    ),
              
                    const SizedBox(height: 10),
              
                    SwitchListTile(
                      title: const Text('Mode Sombre'),
                      subtitle: Text(themeProvider.themeMode == ThemeMode.system ? 'Automatique' : (themeProvider.isDarkMode ? 'Activé' : 'Désactivé')),
                      value: themeProvider.isDarkMode,
                      onChanged: (value) {
                        context.read<ThemeModeProvider>().toggleTheme(value);
                      },
                    ),
              
                    const SizedBox(height: 10),
              
                    SwitchListTile(
                      title: const Text('Police pour dyslexiques'),
                      subtitle: Text(fontProvider.isDyslexicFontActive ? 'OpenDyslexic' : 'Roboto (Défaut)'),
                      value: fontProvider.isDyslexicFontActive,
                      onChanged: (value) {
                        context.read<FontDysModeProvider>().toggleFont();
                      },
                    ),
                  ],
                ),
              ),
            );
          }

          if (snapshot.hasData) {
            final user = snapshot.data!;
            return Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.symmetric(vertical: 20),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    CircleAvatar(
                      radius: 100,
                      backgroundColor: Theme.of(context).extension<MyCustomColors>()!.primary,
                      child: const Icon(Icons.person, size: 150, color: Colors.white),
                    ),
              
                    const SizedBox(height: 20),
              
                    Text(
                      '${user.name} ${user.surname}',
                      style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                    ),
              
                    const SizedBox(height: 10),
              
                    Text(
                      user.email,
                      style: TextStyle(
                        fontSize: 16, 
                        color: Theme.of(context).colorScheme.onSurfaceVariant
                      ),
                    ),

                    const SizedBox(height: 40),

                    ElevatedButton.icon(
                      onPressed: () {
                        Navigator.pushNamed(context, '/all-connections');
                      },
                      icon: const Icon(Icons.link),
                      label: const Text('All Connections'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Theme.of(context).extension<MyCustomColors>()!.primary,
                        foregroundColor: Colors.white,
                        padding: const EdgeInsets.symmetric(horizontal: 30, vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),

                    const SizedBox(height: 20),

                    ElevatedButton.icon(
                      onPressed: _logout,
                      icon: const Icon(Icons.logout),
                      label: const Text('Se déconnecter'),
                      style: ElevatedButton.styleFrom(
                        backgroundColor: Colors.redAccent,
                        foregroundColor: const Color.fromARGB(255, 255, 255, 255),
                        padding: const EdgeInsets.symmetric(horizontal: 30, vertical: 12),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),

                    const SizedBox(height: 40),
              
                    SwitchListTile(
                      title: const Text('Mode Dégradé'),
                      subtitle: const Text('Activer les dégradés sur les cartes'),
                      value: gradientProvider.isGradientActive,
                      onChanged: (value) {
                        context.read<GradientModeProvider>().toggleMode();
                      },
                    ),
              
                    const SizedBox(height: 10),
              
                    SwitchListTile(
                      title: const Text('Mode Sombre'),
                      subtitle: Text(themeProvider.themeMode == ThemeMode.system ? 'Automatique' : (themeProvider.isDarkMode ? 'Activé' : 'Désactivé')),
                      value: themeProvider.isDarkMode,
                      onChanged: (value) {
                        context.read<ThemeModeProvider>().toggleTheme(value);
                      },
                    ),
              
                    const SizedBox(height: 10),
              
                    SwitchListTile(
                      title: const Text('Police pour dyslexiques'),
                      subtitle: Text(fontProvider.isDyslexicFontActive ? 'OpenDyslexic' : 'Roboto (Défaut)'),
                      value: fontProvider.isDyslexicFontActive,
                      onChanged: (value) {
                        context.read<FontDysModeProvider>().toggleFont();
                      },
                    ),
                  ],
                ),
              ),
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