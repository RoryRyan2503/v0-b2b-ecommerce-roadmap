#!/usr/bin/env bash
# ──────────────────────────────────────────────────────────────────────────────
# Auth0 RBAC Setup Verification Script
# ──────────────────────────────────────────────────────────────────────────────
# 
# This script verifies that your Auth0 setup is complete and correctly 
# configured.
# 
# Usage: bash check-auth0-setup.sh
#

set -e

echo "╔════════════════════════════════════════════════════════════════════════╗"
echo "║          Auth0 RBAC Setup Verification                               ║"
echo "╚════════════════════════════════════════════════════════════════════════╝"
echo ""

# Check 1: Environment variables
echo "🔍 Checking environment variables..."
echo ""

check_env_var() {
  local var=$1
  if [ -z "${!var}" ]; then
    echo "❌ $var is not set"
    return 1
  else
    echo "✅ $var is set"
    return 0
  fi
}

required_vars=(
  "AUTH0_SECRET"
  "AUTH0_BASE_URL"
  "AUTH0_ISSUER_BASE_URL"
  "AUTH0_CLIENT_ID"
  "AUTH0_CLIENT_SECRET"
)

optional_vars=(
  "AUTH0_MANAGEMENT_API_CLIENT_ID"
  "AUTH0_MANAGEMENT_API_CLIENT_SECRET"
)

missing_required=0
for var in "${required_vars[@]}"; do
  if ! check_env_var "$var"; then
    missing_required=$((missing_required + 1))
  fi
done

echo ""
echo "Optional (for server-side role fetching):"
for var in "${optional_vars[@]}"; do
  check_env_var "$var" || true
done

if [ $missing_required -gt 0 ]; then
  echo ""
  echo "❌ Missing $missing_required required environment variables!"
  echo "   Update your .env.local file with:"
  echo ""
  echo "   AUTH0_SECRET=<generate with: openssl rand -hex 32>"
  echo "   AUTH0_BASE_URL=http://localhost:3000"
  echo "   AUTH0_ISSUER_BASE_URL=https://your-domain.auth0.com"
  echo "   AUTH0_CLIENT_ID=your-client-id"
  echo "   AUTH0_CLIENT_SECRET=your-client-secret"
  echo ""
  exit 1
fi

echo ""
echo "✅ All required environment variables are set!"
echo ""

# Check 2: Files exist
echo "🔍 Checking implementation files..."
echo ""

files=(
  "lib/auth/auth0-integration.ts"
  "lib/auth/auth0-rbac.ts"
  "lib/auth/auth.config.ts"
  "components/auth/auth-provider.tsx"
  ".env.example"
  "AUTH0_SETUP_GUIDE.md"
  "AUTH0_QUICK_REFERENCE.md"
)

missing_files=0
for file in "${files[@]}"; do
  if [ -f "$file" ]; then
    echo "✅ $file exists"
  else
    echo "❌ $file is missing"
    missing_files=$((missing_files + 1))
  fi
done

if [ $missing_files -gt 0 ]; then
  echo ""
  echo "❌ Missing $missing_files implementation files!"
  echo "   Please ensure all Auth0 integration files are created."
  exit 1
fi

echo ""
echo "✅ All implementation files are present!"
echo ""

# Check 3: Verify Auth0 configuration
echo "🔍 Checking Auth0 configuration..."
echo ""

# Try to verify Auth0 credentials work
if command -v curl &> /dev/null; then
  echo "Attempting to verify Auth0 credentials..."
  
  response=$(curl -s -X POST "${AUTH0_ISSUER_BASE_URL}/oauth/token" \
    -H 'Content-Type: application/json' \
    -d "{
      \"client_id\": \"${AUTH0_CLIENT_ID}\",
      \"client_secret\": \"${AUTH0_CLIENT_SECRET}\",
      \"audience\": \"${AUTH0_ISSUER_BASE_URL}/api/v2/\",
      \"grant_type\": \"client_credentials\"
    }" || true)
  
  if echo "$response" | grep -q "access_token"; then
    echo "✅ Auth0 credentials are valid"
  else
    echo "⚠️  Could not verify Auth0 credentials"
    echo "   Make sure you've created a M2M application in Auth0"
  fi
else
  echo "⚠️  curl not found, skipping Auth0 credential verification"
fi

echo ""
echo "╔════════════════════════════════════════════════════════════════════════╗"
echo "║                    Setup Verification Complete!                       ║"
echo "╚════════════════════════════════════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo ""
echo "1. Review AUTH0_SETUP_GUIDE.md for detailed configuration"
echo "2. Create roles in Auth0 Dashboard"
echo "3. Assign permissions to roles"
echo "4. Create test users"
echo "5. Run: npm run dev"
echo "6. Test login at: http://localhost:3000/auth/login"
echo ""
