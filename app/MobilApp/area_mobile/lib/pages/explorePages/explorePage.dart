import 'package:area_mobile/componenets/myAppletCard.dart';
import 'package:area_mobile/componenets/myCreateAppletCard.dart';
import 'package:area_mobile/themes/theme.dart';
import 'package:area_mobile/utils/serviceConstants.dart';
import 'package:flutter/material.dart';
import '../../componenets/myBottomNavBar.dart';

import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';

class Applet {
  final String id;
  final String name;
  final String description;
  final String author;
  final List<String> requiredServices;

  Applet({
    required this.id,
    required this.name,
    required this.description,
    required this.author,
    required this.requiredServices,
  });

  factory Applet.fromJson(Map<String, dynamic> json) {
    int stepPriority(dynamic type) {
      final normalizedType = (type ?? '').toString().toLowerCase();
      if (normalizedType == 'trigger') return 0;
      if (normalizedType == 'action') return 1;
      return 2;
    }

    final requiredServiceEntries = (json['requiredServices'] as List<dynamic>?)
            ?.map((service) {
              if (service is String) {
                return {
                  'id': service,
                  'name': service,
                };
              }
              if (service is Map<String, dynamic>) {
                return {
                  'id': (service['id'] ?? service['name'] ?? '').toString(),
                  'name': (service['name'] ??
                          service['displayName'] ??
                          service['id'] ??
                          '')
                      .toString(),
                };
              }
              return {
                'id': '',
                'name': '',
              };
            })
            .where((service) => (service['name'] ?? '').isNotEmpty)
            .toList() ??
        <Map<String, String>>[];

    final steps = (json['steps'] as List<dynamic>?)
            ?.whereType<Map>()
            .map((step) => Map<String, dynamic>.from(step))
            .toList() ??
        <Map<String, dynamic>>[];

    steps.sort((a, b) {
      final typeDiff =
          stepPriority(a['type']).compareTo(stepPriority(b['type']));
      if (typeDiff != 0) return typeDiff;

      final execA = a['execIndex'] is int ? a['execIndex'] as int : 0;
      final execB = b['execIndex'] is int ? b['execIndex'] as int : 0;
      return execA.compareTo(execB);
    });

    final orderedStepServiceIds = steps
        .map((step) => (step['serviceId'] ?? '').toString().toLowerCase())
        .where((serviceId) => serviceId.isNotEmpty)
        .toList();

    int getOrderIndex(Map<String, String> service) {
      final id = (service['id'] ?? '').toLowerCase();
      final name = (service['name'] ?? '').toLowerCase();
      final byId = orderedStepServiceIds.indexOf(id);
      if (byId != -1) return byId;
      final byName = orderedStepServiceIds.indexOf(name);
      if (byName != -1) return byName;
      return 1 << 30;
    }

    requiredServiceEntries
        .sort((a, b) => getOrderIndex(a).compareTo(getOrderIndex(b)));
    final servicesList = requiredServiceEntries
        .map((service) => service['name'] ?? '')
        .where((serviceName) => serviceName.isNotEmpty)
        .toList();

    return Applet(
      id: (json['id'] ?? '').toString(),
      name:
          (json['displayName'] ?? json['name'] ?? 'Applet sans nom').toString(),
      description: (json['description'] ?? 'Aucune description.').toString(),
      author: (json['author'] ?? 'Auteur inconnu').toString(),
      requiredServices: servicesList,
    );
  }
}

Map<String, String> buildAppletHeaders(String token) {
  return {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer $token',
  };
}

List<dynamic> extractAppletList(dynamic payload) {
  if (payload is List) {
    return payload;
  }

  if (payload is Map) {
    final dynamic response = payload['response'];
    if (response is Map &&
        response['success'] == true &&
        response['result'] is List) {
      return response['result'] as List<dynamic>;
    }

    if (payload['success'] == true && payload['result'] is List) {
      return payload['result'] as List<dynamic>;
    }

    if (payload['applets'] is List) {
      return payload['applets'] as List<dynamic>;
    }

    if (payload['applets'] is Map) {
      return extractAppletList(payload['applets']);
    }

    if (payload['result'] is List) {
      return payload['result'] as List<dynamic>;
    }
  }

  return const [];
}

List<Applet> decodeAppletBody(String body) {
  final dynamic payload = jsonDecode(body);
  final List<dynamic> rawApplets = extractAppletList(payload);
  final List<Applet> parsedApplets = [];

  for (final rawApplet in rawApplets) {
    if (rawApplet is Map) {
      try {
        parsedApplets
            .add(Applet.fromJson(Map<String, dynamic>.from(rawApplet)));
      } catch (_) {
        // Ignore malformed applets instead of failing the whole list.
      }
    }
  }

  return parsedApplets;
}

List<Applet> mergeAppletsById(List<Applet> first, List<Applet> second) {
  final merged = <String, Applet>{};

  for (final applet in [...first, ...second]) {
    final id = applet.id.trim();
    final key = id.isNotEmpty ? id : applet.name;
    merged.putIfAbsent(key, () => applet);
  }

  return merged.values.toList();
}

class ExplorePage extends StatefulWidget {
  const ExplorePage({super.key});

  @override
  State<ExplorePage> createState() => _ExplorePageState();
}

class _ExplorePageState extends State<ExplorePage> {
  int _selectedIndex = 1;
  final _storage = const FlutterSecureStorage();
  late Future<List<Applet>> _appletsFuture;
  static const String _baseUrl =
      'https://tristen-unfalsified-aliyah.ngrok-free.dev';

  @override
  void initState() {
    super.initState();
    _appletsFuture = _fetchApplets();
  }

  Future<List<Applet>> _fetchAppletsFromPath(
    String path,
    String token, {
    bool forceLogoutOnUnauthorized = false,
  }) async {
    try {
      final response = await http.get(
        Uri.parse('$_baseUrl$path'),
        headers: buildAppletHeaders(token),
      );

      if (response.statusCode == 401 && forceLogoutOnUnauthorized) {
        _forceLogout();
        throw Exception('Session expirée.');
      }

      if (response.statusCode != 200) {
        return [];
      }

      return decodeAppletBody(response.body);
    } catch (_) {
      return [];
    }
  }

  Future<List<Applet>> _fetchApplets() async {
    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) {
      _forceLogout();
      throw Exception('Utilisateur non authentifié.');
    }

    final publicApplets = await _fetchAppletsFromPath('/applet/all', token);
    final userApplets = await _fetchAppletsFromPath(
      '/applet/user',
      token,
      forceLogoutOnUnauthorized: true,
    );
    final mergedApplets = mergeAppletsById(publicApplets, userApplets);

    if (mergedApplets.isNotEmpty) {
      return mergedApplets;
    }

    return _fetchAppletsFromPath('/prebuilt', token);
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
                color:
                    Theme.of(context).extension<MyCustomColors>()!.secondary!,
                width: 1,
              )),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  child: Text(
                    'APPLETS',
                    style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                        color: Theme.of(context)
                            .extension<MyCustomColors>()!
                            .itemSelected),
                  ),
                ),
                InkWell(
                  onTap: () => Navigator.pushReplacementNamed(
                      context, '/explore/services'),
                  borderRadius: BorderRadius.circular(8),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    child: Text('SERVICES',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                          color: Theme.of(context)
                              .extension<MyCustomColors>()!
                              .itemUnselected,
                        )),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      body: FutureBuilder<List<Applet>>(
        future: _appletsFuture,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          // Prioriser hasData même si la liste est vide
          if (snapshot.hasData) {
            final applets = snapshot.data!;

            return ListView.separated(
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.all(15),
              itemCount: applets.length + 1,
              separatorBuilder: (context, index) => const SizedBox(height: 20),
              itemBuilder: (context, index) {
                if (index == 0) {
                  return const MyCreateAppletCard();
                }
                final applet = applets[index - 1];

                return AppletCardDisplay(applet: applet);
              },
            );
          }

          // N'afficher l'erreur que si on n'a vraiment pas de données
          if (snapshot.hasError) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(20.0),
                child: Column(
                  children: [
                    const MyCreateAppletCard(),
                    const SizedBox(height: 20),
                    Text(
                      'Erreur lors du chargement des applets:\n${snapshot.error}',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.red, fontSize: 16),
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

class AppletCardDisplay extends StatelessWidget {
  final Applet applet;

  const AppletCardDisplay({super.key, required this.applet});

  @override
  Widget build(BuildContext context) {
    String path1;
    String? path2;
    int color1;
    int? color2;

    if (applet.requiredServices.isEmpty) {
      final defaultInfo = getServiceDisplayInfo('');
      path1 = defaultInfo.iconPath;
      path2 = null;
      color1 = defaultInfo.color;
      color2 = null;
    } else if (applet.requiredServices.length == 1) {
      final info = getServiceDisplayInfo(applet.requiredServices[0]);
      path1 = info.iconPath;
      path2 = null;
      color1 = info.color;
      color2 = null;
    } else {
      final info1 = getServiceDisplayInfo(applet.requiredServices[0]);
      final info2 = getServiceDisplayInfo(applet.requiredServices[1]);
      path1 = info1.iconPath;
      path2 = info2.iconPath;
      color1 = info1.color;
      color2 = info2.color;
    }

    return MyAppletCard(
      pathImageFileOne: path1,
      pathImageFileTwo: path2,
      description: applet.name,
      subtitle: applet.description,
      colorValue: color1,
      colorValue2: color2,
    );
  }
}
