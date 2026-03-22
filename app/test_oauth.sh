
curl -X POST http://localhost:8080/auth/oauth/login \
  -H "Content-Type: application/json" \
  -d '{"provider": "google", "redirectUrl": "area://test/callback"}'
