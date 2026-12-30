-- Zplay Online Betting & Casino Platform
-- Migration 001: Complete Relational PostgreSQL Schema (26 Core Entities)
-- Run with: psql "$DATABASE_URL" -f db/migrations/001_initial_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Roles & Permissions
CREATE TABLE IF NOT EXISTS admin_roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Users (Core Authentication)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id VARCHAR(20) UNIQUE NOT NULL,
  username VARCHAR(60) UNIQUE NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(30) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'support', 'finance', 'admin', 'superadmin')),
  status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'closed')),
  verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'pending', 'verified', 'rejected')),
  two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  two_factor_secret_enc TEXT,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. User Profiles
CREATE TABLE IF NOT EXISTS user_profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name VARCHAR(120) NOT NULL,
  country VARCHAR(60) NOT NULL DEFAULT 'Ethiopia',
  currency VARCHAR(10) NOT NULL DEFAULT 'ETB',
  date_of_birth DATE,
  age_verified_21_plus BOOLEAN NOT NULL DEFAULT FALSE,
  terms_accepted_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. User Sessions (Hashed tokens only — raw bearer tokens never persisted)
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash CHAR(64) UNIQUE NOT NULL,
  user_agent TEXT,
  ip_address INET,
  remember_me BOOLEAN NOT NULL DEFAULT FALSE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id);

-- 5. Admin Users Mapping
CREATE TABLE IF NOT EXISTS admin_users (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES admin_roles(id),
  mfa_enforced BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Wallets (Separate atomic balances)
CREATE TABLE IF NOT EXISTS wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  currency VARCHAR(10) NOT NULL DEFAULT 'ETB',
  available_balance NUMERIC(16, 2) NOT NULL DEFAULT 0.00 CHECK (available_balance >= 0),
  bonus_balance NUMERIC(16, 2) NOT NULL DEFAULT 0.00 CHECK (bonus_balance >= 0),
  pending_withdrawals NUMERIC(16, 2) NOT NULL DEFAULT 0.00 CHECK (pending_withdrawals >= 0),
  locked_bet_funds NUMERIC(16, 2) NOT NULL DEFAULT 0.00 CHECK (locked_bet_funds >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Wallet Transactions Ledger (Immutable double-entry style)
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id VARCHAR(48) UNIQUE NOT NULL,
  idempotency_key VARCHAR(100) UNIQUE,
  wallet_id UUID NOT NULL REFERENCES wallets(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  tx_type VARCHAR(40) NOT NULL CHECK (tx_type IN ('deposit', 'withdrawal', 'withdrawal_reserve', 'withdrawal_refund', 'bet_stake', 'bet_payout', 'bonus_credit', 'cashback', 'demo_credit')),
  bucket VARCHAR(30) NOT NULL CHECK (bucket IN ('available', 'bonus', 'pending_withdrawals', 'locked_bet_funds')),
  amount NUMERIC(16, 2) NOT NULL,
  balance_after NUMERIC(16, 2) NOT NULL CHECK (balance_after >= 0),
  status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'completed', 'failed', 'cancelled', 'rejected')),
  description TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_user_date ON wallet_transactions(user_id, created_at DESC);

-- 8. Payment Methods
CREATE TABLE IF NOT EXISTS payment_methods (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  provider_type VARCHAR(30) NOT NULL,
  min_deposit NUMERIC(12, 2) NOT NULL,
  max_deposit NUMERIC(12, 2) NOT NULL,
  min_withdrawal NUMERIC(12, 2) NOT NULL,
  max_withdrawal NUMERIC(12, 2) NOT NULL,
  fee_label VARCHAR(40) NOT NULL,
  speed_label VARCHAR(40) NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 9. Deposits
CREATE TABLE IF NOT EXISTS deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id VARCHAR(48) UNIQUE NOT NULL,
  idempotency_key VARCHAR(100) UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  payment_method_id VARCHAR(40) NOT NULL REFERENCES payment_methods(id),
  account_phone VARCHAR(40) NOT NULL,
  amount NUMERIC(16, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'ETB',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'successful', 'failed', 'cancelled')),
  provider_tx_id VARCHAR(120) UNIQUE,
  provider_payload JSONB,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_deposits_user_status ON deposits(user_id, status);

-- 10. Withdrawals
CREATE TABLE IF NOT EXISTS withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id VARCHAR(48) UNIQUE NOT NULL,
  idempotency_key VARCHAR(100) UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  payment_method_id VARCHAR(40) NOT NULL REFERENCES payment_methods(id),
  account_details VARCHAR(160) NOT NULL,
  amount NUMERIC(16, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'ETB',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  reviewed_by UUID REFERENCES users(id),
  review_note TEXT,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON withdrawals(status, created_at DESC);

-- 11. Games Catalog
CREATE TABLE IF NOT EXISTS games (
  id VARCHAR(60) PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  provider VARCHAR(60) NOT NULL,
  categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  image_url TEXT NOT NULL,
  min_stake NUMERIC(12, 2) NOT NULL DEFAULT 4,
  max_stake NUMERIC(12, 2) NOT NULL DEFAULT 4000,
  is_crash BOOLEAN NOT NULL DEFAULT FALSE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  provider_connected BOOLEAN NOT NULL DEFAULT FALSE,
  demo_mode BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 12. Game Sessions
CREATE TABLE IF NOT EXISTS game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  game_id VARCHAR(60) NOT NULL REFERENCES games(id),
  mode VARCHAR(12) NOT NULL DEFAULT 'demo' CHECK (mode IN ('demo', 'live')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ
);

-- 13. Provably Fair Game Rounds
CREATE TABLE IF NOT EXISTS game_rounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  round_number BIGSERIAL UNIQUE NOT NULL,
  game_id VARCHAR(60) NOT NULL REFERENCES games(id),
  status VARCHAR(20) NOT NULL CHECK (status IN ('waiting', 'flying', 'crashed', 'completed')),
  server_seed_hash CHAR(64) NOT NULL,
  server_seed_revealed TEXT,
  client_seed VARCHAR(80) NOT NULL,
  nonce BIGINT NOT NULL,
  crash_multiplier NUMERIC(10, 2),
  started_at TIMESTAMPTZ,
  crashed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_rounds_game_created ON game_rounds(game_id, created_at DESC);

-- 14. Sports & Matches
CREATE TABLE IF NOT EXISTS sports (
  id VARCHAR(40) PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  enabled BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS matches (
  id VARCHAR(80) PRIMARY KEY,
  sport_id VARCHAR(40) NOT NULL REFERENCES sports(id),
  league VARCHAR(120) NOT NULL,
  home_team VARCHAR(100) NOT NULL,
  away_team VARCHAR(100) NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  status VARCHAR(20) NOT NULL CHECK (status IN ('upcoming', 'live', 'finished', 'cancelled')),
  score_summary VARCHAR(40),
  is_demo_feed BOOLEAN NOT NULL DEFAULT TRUE
);

-- 15. Betting Markets & Selections
CREATE TABLE IF NOT EXISTS betting_markets (
  id VARCHAR(100) PRIMARY KEY,
  match_id VARCHAR(80) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  name VARCHAR(60) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'suspended', 'settled'))
);

CREATE TABLE IF NOT EXISTS betting_selections (
  id VARCHAR(120) PRIMARY KEY,
  market_id VARCHAR(100) NOT NULL REFERENCES betting_markets(id) ON DELETE CASCADE,
  label VARCHAR(40) NOT NULL,
  odds NUMERIC(8, 2) NOT NULL CHECK (odds >= 1.01),
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'won', 'lost', 'void'))
);

-- 16. Bets & Bet Results
CREATE TABLE IF NOT EXISTS bets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_id VARCHAR(48) UNIQUE NOT NULL,
  idempotency_key VARCHAR(100) UNIQUE,
  user_id UUID NOT NULL REFERENCES users(id),
  category VARCHAR(20) NOT NULL CHECK (category IN ('aviator', 'slot', 'sports')),
  round_id UUID REFERENCES game_rounds(id),
  game_id VARCHAR(60) REFERENCES games(id),
  panel_index SMALLINT,
  stake NUMERIC(16, 2) NOT NULL CHECK (stake > 0),
  odds NUMERIC(10, 2) NOT NULL DEFAULT 1.00,
  auto_cashout_target NUMERIC(10, 2),
  cashed_out_multiplier NUMERIC(10, 2),
  payout NUMERIC(16, 2) NOT NULL DEFAULT 0.00 CHECK (payout >= 0),
  status VARCHAR(20) NOT NULL CHECK (status IN ('open', 'won', 'lost', 'cancelled', 'void')),
  selections JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settled_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_bets_user_date ON bets(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS bet_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bet_id UUID UNIQUE NOT NULL REFERENCES bets(id) ON DELETE CASCADE,
  outcome VARCHAR(20) NOT NULL,
  settled_amount NUMERIC(16, 2) NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 17. Promotions & Bonuses
CREATE TABLE IF NOT EXISTS promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(140) NOT NULL,
  promo_type VARCHAR(30) NOT NULL CHECK (promo_type IN ('welcome', 'cashback', 'deposit_match', 'tournament', 'free_spin')),
  bonus_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  conditions TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bonuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  promotion_id UUID REFERENCES promotions(id),
  title VARCHAR(140) NOT NULL,
  amount NUMERIC(16, 2) NOT NULL CHECK (amount >= 0),
  wager_requirement NUMERIC(16, 2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL CHECK (status IN ('active', 'completed', 'expired', 'forfeited')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 18. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category VARCHAR(30) NOT NULL,
  title VARCHAR(140) NOT NULL,
  body TEXT NOT NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);

-- 19. Support Conversations & Messages
CREATE TABLE IF NOT EXISTS support_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  subject VARCHAR(160) NOT NULL DEFAULT 'Support Request',
  status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending_admin', 'resolved')),
  unread_by_user INTEGER NOT NULL DEFAULT 0,
  unread_by_admin INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES support_conversations(id) ON DELETE CASCADE,
  sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('user', 'admin', 'system')),
  sender_name VARCHAR(80) NOT NULL,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_support_msgs_conv ON support_messages(conversation_id, created_at ASC);

-- 20. Responsible Gambling Limits
CREATE TABLE IF NOT EXISTS responsible_gambling_limits (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  daily_deposit_limit NUMERIC(14, 2),
  weekly_deposit_limit NUMERIC(14, 2),
  monthly_deposit_limit NUMERIC(14, 2),
  daily_bet_limit NUMERIC(14, 2),
  session_time_limit_minutes INTEGER,
  cooling_off_until TIMESTAMPTZ,
  self_excluded_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 21. Immutable Hash-Chained Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_user_id UUID REFERENCES users(id),
  actor_role VARCHAR(30) NOT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id VARCHAR(100) NOT NULL,
  summary TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  prev_hash CHAR(64) NOT NULL,
  entry_hash CHAR(64) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
