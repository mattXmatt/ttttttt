import 'package:area_mobile/componenets/myCreateAppletCard.dart';
import 'package:area_mobile/pages/explorePages/explorePage.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../componenets/myBottomNavBar.dart';

class HomePage extends StatefulWidget {
  const HomePage({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  int _selectedIndex = 0;
  final _storage = const FlutterSecureStorage();
  late Future<List<Applet>> _appletsFuture;

  static const String _baseUrl =
      'https://tristen-unfalsified-aliyah.ngrok-free.dev';

  @override
  void initState() {
    super.initState();
    _appletsFuture = _fetchApplets();
  }

  Future<List<Applet>> _fetchApplets() async {
    final String? token = await _storage.read(key: 'jwt_token');
    if (token == null) return [];

    final publicApplets = await _fetchAppletsFromPath('/applet/all', token);
    final userApplets = await _fetchAppletsFromPath('/applet/user', token);

    final mergedApplets = mergeAppletsById(publicApplets, userApplets);
    if (mergedApplets.isNotEmpty) {
      return mergedApplets;
    }

    return _fetchAppletsFromPath('/prebuilt', token);
  }

  Future<List<Applet>> _fetchAppletsFromPath(String path, String token) async {
    try {
      final response = await http.get(
        Uri.parse('$_baseUrl$path'),
        headers: buildAppletHeaders(token),
      );

      if (response.statusCode != 200) {
        return [];
      }

      return decodeAppletBody(response.body);
    } catch (_) {
      return [];
    }
  }

  void _onItemTapped(int index) {
    setState(() => _selectedIndex = index);
    switch (index) {
      case 0:
        break;
      case 1:
        Navigator.pushReplacementNamed(context, '/explore');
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
      body: SafeArea(
        child: FutureBuilder<List<Applet>>(
          future: _appletsFuture,
          builder: (context, snapshot) {
            final applets = snapshot.data ?? [];

            return ListView.separated(
              physics: const BouncingScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(15, 15, 15, 15),
              itemCount: applets.length + 2,
              separatorBuilder: (_, __) => const SizedBox(height: 20),
              itemBuilder: (context, index) {
                if (index == 0) {
                  return const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        "Let's get started",
                        style: TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 25,
                        ),
                      ),
                      SizedBox(height: 5),
                      Text(
                        "Save time and money by making the internet work for you! We think you might like…",
                      ),
                      SizedBox(height: 15),
                    ],
                  );
                }
                if (index == 1) {
                  return const MyCreateAppletCard();
                }
                final applet = applets[index - 2];
                return AppletCardDisplay(applet: applet);
              },
            );
          },
        ),
      ),
      bottomNavigationBar: BottomNavBar(
        currentIndex: _selectedIndex,
        onTap: _onItemTapped,
      ),
    );
  }
}
