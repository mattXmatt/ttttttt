import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'dart:convert';

class AuthService {
  final String _backendUrl = 'https://tristen-unfalsified-aliyah.ngrok-free.dev';
  final String _redirectUrl = 'area://auth/callback';

  final FlutterSecureStorage _secureStorage = const FlutterSecureStorage();

  /// Récupère l'URL d'authentification OAuth depuis le backend
  /// Retourne l'authUrl que l'appelant doit ouvrir dans le navigateur
  Future<String?> getOAuthUrl(String providerName) async {
    try {
      final loginUri = Uri.parse('$_backendUrl/auth/oauth/login');
      final loginResponse = await http.post(
        loginUri,
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'provider': providerName,
          'redirectUrl': _redirectUrl,
        }),
      );

      if (loginResponse.statusCode != 200) {
        throw Exception('Impossible d\'obtenir l\'authUrl: ${loginResponse.body}');
      }

      final responseData = json.decode(loginResponse.body);
      final String authUrl = responseData['authUrl'];
      print('AuthUrl obtenu: $authUrl');

      return authUrl;
    } catch (e) {
      print('Erreur lors de la récupération de l\'authUrl ($providerName): $e');
      return null;
    }
  }

  /// Stocke le token JWT reçu via le deep link callback
  Future<void> saveToken(String token) async {
    await _secureStorage.write(key: 'jwt_token', value: token);
    print('Token sauvegardé dans le secure storage');
  }

  /// Récupère le token stocké
  Future<String?> getToken() async {
    return await _secureStorage.read(key: 'jwt_token');
  }

  /// Supprime le token (déconnexion)
  Future<void> clearToken() async {
    await _secureStorage.delete(key: 'jwt_token');
  }
}