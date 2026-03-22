import 'package:area_mobile/componenets/myAuthTwoBar.dart';
import 'package:flutter/material.dart';
import '../componenets/myTextFieldComponent.dart';
import 'package:area_mobile/componenets/myButton.dart';

import 'package:http/http.dart' as http;
import 'dart:convert';
import 'dart:async';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:app_links/app_links.dart';

class RegisterPage extends StatefulWidget {
  const RegisterPage({super.key});

  @override
  State<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends State<RegisterPage> {

  final emailController = TextEditingController();
  final nameController = TextEditingController();
  final surnameController = TextEditingController();
  final passwordController = TextEditingController();

  final _storage = const FlutterSecureStorage();
  late AppLinks _appLinks;
  StreamSubscription<Uri>? _linkSubscription;

  void registerUser() async {

    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) => const Center(child: CircularProgressIndicator()),
    );

    final email = emailController.text.trim();
    final password = passwordController.text.trim();
    final name = nameController.text.trim();
    final surname = surnameController.text.trim();

    if (email.isEmpty || password.isEmpty || name.isEmpty || surname.isEmpty) {
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Veuillez remplir tous les champs.'),
          backgroundColor: Colors.red,
        ),
      );
      return;
    }

    try {
      final url = Uri.parse('https://tristen-unfalsified-aliyah.ngrok-free.dev/auth/register');

      final response = await http.post(
        url,
        headers: {'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'},
        body: json.encode({
          'email': email,
          'password': password,
          'firstName': name,
          'lastName': surname,
        }),
      );

      Navigator.pop(context);

      if (response.statusCode == 201) {
        final data = json.decode(response.body);

        if (data['success'] == true && data['sessionToken'] != null) {
          final String token = data['sessionToken'];
          
          await _storage.write(key: 'jwt_token', value: token);

          if (mounted) {
            showDialog(
              context: context,
              barrierDismissible: false,
              builder: (context) => AlertDialog(
                title: const Text('Inscription réussie'),
                content: Text('Bienvenue ${data['user']['email'] ?? ''}!'),
                actions: [
                  TextButton(
                    onPressed: () {
                      Navigator.pushNamedAndRemoveUntil(context, "/home", (route) => false);
                    },
                    child: Text(
                      'OK',
                      style: TextStyle(
                        color: Theme.of(context).colorScheme.secondary
                      ),
                    ),
                  ),
                ],
              ),
            );
          }
        } else {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Erreur: Token manquant dans la réponse.')),
          );
        }

      } else {
        final error = json.decode(response.body);
        print("-----------\n$error\n----------------\n");
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Échec de l\'inscription: ${error['message'] ?? 'Erreur inconnue'}')),
        );
      }
    } catch (e) {
      Navigator.pop(context);
      print("-----------\n$e\n----------------\n");
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Une erreur est survenue: $e')),
      );
    }
  }

  @override
  void initState() {
    super.initState();
    _appLinks = AppLinks();
    _initDeepLinkListener();
  }

  // ----------------------------
  // Écoute des deep links
  // ----------------------------
  void _initDeepLinkListener() {
    _linkSubscription = _appLinks.uriLinkStream.listen((Uri uri) {
      print("✅ Deep link reçu: $uri");
      _handleDeepLink(uri);
    }, onError: (err) {
      print("❌ Erreur deep link: $err");
    });
  }

  Future<void> _handleDeepLink(Uri uri) async {
    print("📦 URI parsé - scheme: ${uri.scheme}, host: ${uri.host}, path: ${uri.path}");
    print("📦 Query parameters: ${uri.queryParameters}");

    if (uri.scheme == 'area' && uri.host == 'auth' && uri.path == '/callback') {
      final token = uri.queryParameters['token'];
      print("🎫 Token extrait: $token");

      if (token == null) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text("Token OAuth manquant dans la redirection")),
          );
        }
        return;
      }

      // Sauvegarde du token JWT
      await _storage.write(key: 'jwt_token', value: token);
      print("💾 Token sauvegardé dans le secure storage");

      // Navigation vers la page principale
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Inscription/Connexion OAuth réussie ✅')),
        );
        Navigator.pushNamedAndRemoveUntil(context, "/home", (route) => false);
      }
    }
  }

  // ----------------------------
  // Connexion OAuth2 (Google, GitHub, etc.)
  // ----------------------------
  Future<void> handleOAuthLogin(String provider) async {
    try {
      // Redirection mobile vers le deep link
      final redirectUrl = "area://auth/callback";

      print("🚀 Démarrage OAuth pour provider: $provider");
      print("🔗 RedirectUrl configuré: $redirectUrl");

      // 1️⃣ On demande au backend l'URL d'auth
      final response = await http.post(
        Uri.parse(
            "https://tristen-unfalsified-aliyah.ngrok-free.dev/auth/oauth/login"),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          "provider": provider,
          "redirectUrl": redirectUrl,
        }),
      );

      if (response.statusCode != 200) {
        throw Exception("Erreur API (${response.statusCode})");
      }

      final data = json.decode(response.body);
      if (data["success"] != true || data["authUrl"] == null) {
        throw Exception("Réponse invalide du backend");
      }

      final authUrl = data["authUrl"];
      print("🔗 AuthUrl à ouvrir: $authUrl");

      // 2️⃣ Ouvre le navigateur pour authentification OAuth
      print("📱 Ouverture du navigateur OAuth...");
      final url = Uri.parse(authUrl);
      if (!await launchUrl(url, mode: LaunchMode.externalApplication)) {
        throw Exception("Impossible d'ouvrir l'URL OAuth");
      }

      print("✅ Navigateur ouvert, en attente du callback via deep link...");

      // Le deep link sera capturé par _initDeepLinkListener
    } catch (e) {
      print("❌ Erreur OAuth: $e");
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Erreur OAuth : $e")),
      );
    }
  }

  @override
  void dispose() {
    _linkSubscription?.cancel();
    emailController.dispose();
    nameController.dispose();
    surnameController.dispose();
    passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Theme.of(context).colorScheme.surface,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const SizedBox(height: 20),

                const Icon(
                  Icons.lock,
                  size: 100,
                ),

                const SizedBox(height: 15),

                const Text(
                  'Register page',
                  style: TextStyle(
                    fontSize: 20,
                    color: Color.fromARGB(255, 100, 100, 100)
                  ),
                ),

                const SizedBox(height: 25),

                myTextFieldComponent(
                  controller: emailController,
                  hintText: 'Email',
                  obscureText: false,
                ),

                const SizedBox(height: 15,),
                myTextFieldComponent(
                  controller: nameController,
                  hintText: 'Name',
                  obscureText: false,
                ),

                const SizedBox(height: 15,),
                myTextFieldComponent(
                  controller: surnameController,
                  hintText: 'Surname',
                  obscureText: false,
                ),

                const SizedBox(height: 15,),

                myTextFieldComponent(
                  controller: passwordController,
                  hintText: 'Password',
                  obscureText: true,
                ),

                const SizedBox(height: 25),

                MyButton(
                  onTap: registerUser,
                  text: "Register"
                ),

                const SizedBox(height: 25),

                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 25.0),
                  child: Row(
                    children: [
                      Expanded(
                        child: Divider(
                          thickness: 0.5,
                          color: Color.fromARGB(255, 100, 100, 100),
                        ),
                      ),

                      Padding(
                        padding: EdgeInsets.symmetric(horizontal: 10.0),
                        child: Text(
                          'Or register with',
                          style: TextStyle(color: Color.fromARGB(255, 100, 100, 100)),
                        ),
                      ),

                      Expanded(
                        child: Divider(
                          thickness: 0.5,
                          color: Color.fromARGB(255, 100, 100, 100),
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 25),

                MyAuthTwoBar(onProviderTap: handleOAuthLogin),

                const SizedBox(height: 25),

                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Text(
                      'already member?',
                      style: TextStyle(
                        color: Color.fromARGB(255, 100, 100, 100)
                      ),
                    ),

                    const SizedBox(width: 5),

                    GestureDetector(
                      onTap: () {
                        Navigator.pushReplacementNamed(context, '/login');
                      },
                      child: const Text(
                        'Login',
                        style: TextStyle(
                          color: Color.fromARGB(255, 0, 155, 255),
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    )
                  ],
                )
              ],
            ),
          ),
        ),
      ),
    );
  }
}