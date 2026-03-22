import 'dart:async';
import 'package:area_mobile/pages/appletPages/communAppletPage.dart';
import 'package:area_mobile/pages/appletPages/creatAppletPage.dart';
import 'package:area_mobile/pages/servicePages/communServicePage.dart';
import 'package:area_mobile/provider/themeModeProvider.dart';
import 'package:provider/provider.dart';
import 'themes/theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:app_links/app_links.dart';
import 'pages/homePage.dart';
import 'pages/loginPage.dart';
import 'pages/registerPage.dart';
import 'pages/explorePages/explorePage.dart';
import 'pages/explorePages/exploreServicesPage.dart';
import 'pages/explorePages/exploreCategoriesPage.dart';
import 'pages/profilPages/profilPage.dart';
import 'pages/profilPages/all_connections_page.dart';
import 'provider/gradientModeProvider.dart';
import 'provider/fontDysModeProvider.dart';

void main() {
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (context) => ThemeModeProvider()),
        ChangeNotifierProvider(create: (context) => GradientModeProvider()),
        ChangeNotifierProvider(create: (context) => FontDysModeProvider()),
      ],
      child: const MyApp(),
    ),
  );
}

class MyApp extends StatefulWidget {
  const MyApp({super.key});

  @override
  State<MyApp> createState() => _MyAppState();
}

class _MyAppState extends State<MyApp> {
  final _navigatorKey = GlobalKey<NavigatorState>();
  final _storage = const FlutterSecureStorage();
  late AppLinks _appLinks;
  StreamSubscription<Uri>? _linkSubscription;

  @override
  void initState() {
    super.initState();
    _appLinks = AppLinks();
    _initDeepLinkListener();
  }

  @override
  void dispose() {
    _linkSubscription?.cancel();
    super.dispose();
  }

  Future<void> _initDeepLinkListener() async {
    // Handle initial deep link (app started from deep link)
    final initialLink = await _appLinks.getInitialAppLink();
    if (initialLink != null) {
      _handleDeepLink(initialLink);
    }

    // Handle deep links while app is running
    _linkSubscription = _appLinks.uriLinkStream.listen((Uri uri) {
      _handleDeepLink(uri);
    });
  }

  void _handleDeepLink(Uri uri) async {
    if (uri.scheme == 'area' && uri.host == 'auth' && uri.path.startsWith('/callback')) {
      final token = uri.queryParameters['token'];
      final error = uri.queryParameters['error'];

      // Wait for navigator to be ready
      await Future.delayed(const Duration(milliseconds: 300));

      if (token != null) {
        // OAuth login/register success → save token and go home
        await _storage.write(key: 'jwt_token', value: token);
        _navigatorKey.currentState?.pushNamedAndRemoveUntil('/home', (route) => false);
      } else if (error != null) {
        // OAuth error (e.g. email verification required) → go to all-connections
        _navigatorKey.currentState?.pushNamedAndRemoveUntil('/all-connections', (route) => false);
      } else {
        // Service linked successfully → go to all-connections
        _navigatorKey.currentState?.pushNamedAndRemoveUntil('/all-connections', (route) => false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final themeProvider = context.watch<ThemeModeProvider>();
    final fontProvider = context.watch<FontDysModeProvider>();

    return MaterialApp(
      navigatorKey: _navigatorKey,
      debugShowCheckedModeBanner: false,
      theme: lightMode.copyWith(
        textTheme: lightMode.textTheme.apply(
          fontFamily: fontProvider.currentFontFamily
        ),
        primaryTextTheme: lightMode.primaryTextTheme.apply(
          fontFamily: fontProvider.currentFontFamily
        ),
      ),

      darkTheme: darkMode.copyWith(
        textTheme: darkMode.textTheme.apply(
          fontFamily: fontProvider.currentFontFamily
        ),
        primaryTextTheme: darkMode.primaryTextTheme.apply(
          fontFamily: fontProvider.currentFontFamily
        ),
      ),
      themeMode: themeProvider.themeMode,
      routes: {
        '/': (_) => const RegisterPage(),
        '/home': (_) => const HomePage(),
        '/login': (_) => const LoginPage(),
        '/register': (_) => const RegisterPage(),
        '/explore': (_) => const ExplorePage(),
        '/explore/services': (_) => const ExploreServicesPage(),
        '/explore/categories': (_) => const ExploreCategoriesPage(),
        '/profil': (_) => const ProfilPage(),
        '/all-connections': (_) => const AllConnectionsPage(),
        '/createAppletPage': (_) => const CreateAppletPage(),
      },
      onGenerateRoute: (settings) {
        switch (settings.name) {
          case '/servicePages/communPage':
            final args = settings.arguments as Map<String, dynamic>;
            return MaterialPageRoute(
              builder: (_) => CommunServicepage(
                pathImageFile: args['pathImageFile'],
                name: args['name'],
                description: args['description'] ?? '',
                colorValue: args['colorValue'],
              ),
            );

          case '/appletPages/communPage':
            final args = settings.arguments as Map<String, dynamic>;
            return MaterialPageRoute(
              builder: (_) => CommunAppletpage(
                pathImageFileOne: args['pathImageFileOne'],
                pathImageFileTwo: args['pathImageFileTwo'],
                name: args['name'],
                description: args['description'],
                colorValue: args['colorValue'],
                colorValue2: args['colorValue2'],
              )
            );

          default:
            // Deep link paths or unknown routes → all-connections page
            return MaterialPageRoute(
              builder: (_) => const AllConnectionsPage(),
            );
        }
      },
    );
  }
}
