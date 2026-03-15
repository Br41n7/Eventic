-- Supabase Row Level Security (RLS) Policies for Eventic

-- 1. PROFILES Table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own profile
CREATE POLICY "Users can view own profile" 
ON profiles FOR SELECT 
USING (auth.uid() = id);

-- Allow admins to view all profiles
CREATE POLICY "Admins can view all profiles" 
ON profiles FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'super_admin'
  )
);

-- Allow users to update their own profile (limited fields via frontend, but RLS allows full update for owner)
CREATE POLICY "Users can update own profile" 
ON profiles FOR UPDATE 
USING (auth.uid() = id);


-- 2. EVENTS Table
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- Anyone can view approved events
CREATE POLICY "Anyone can view approved events" 
ON events FOR SELECT 
USING (status = 'approved');

-- Sellers can view all their own events
CREATE POLICY "Sellers can view own events" 
ON events FOR SELECT 
USING (auth.uid() = seller_id);

-- Admins can view all events
CREATE POLICY "Admins can view all events" 
ON events FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'super_admin'
  )
);

-- Sellers can insert their own events
CREATE POLICY "Sellers can insert own events" 
ON events FOR INSERT 
WITH CHECK (auth.uid() = seller_id);

-- Sellers can update their own events
CREATE POLICY "Sellers can update own events" 
ON events FOR UPDATE 
USING (auth.uid() = seller_id);

-- Admins can update any event status
CREATE POLICY "Admins can update any event" 
ON events FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'super_admin'
  )
);


-- 3. TICKETS Table
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;

-- Users can view their own tickets
CREATE POLICY "Users can view own tickets" 
ON tickets FOR SELECT 
USING (auth.uid() = user_id);

-- Sellers can view tickets for their events
CREATE POLICY "Sellers can view tickets for their events" 
ON tickets FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM events 
    WHERE events.id = tickets.event_id AND events.seller_id = auth.uid()
  )
);

-- Admins can view all tickets
CREATE POLICY "Admins can view all tickets" 
ON tickets FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'super_admin'
  )
);


-- 4. WALLETS Table
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;

-- Users can view their own wallet
CREATE POLICY "Users can view own wallet" 
ON wallets FOR SELECT 
USING (auth.uid() = user_id);

-- Admins can view all wallets
CREATE POLICY "Admins can view all wallets" 
ON wallets FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'super_admin'
  )
);


-- 5. WITHDRAWALS Table
ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;

-- Users can view their own withdrawals
CREATE POLICY "Users can view own withdrawals" 
ON withdrawals FOR SELECT 
USING (auth.uid() = seller_id);

-- Admins can view all withdrawals
CREATE POLICY "Admins can view all withdrawals" 
ON withdrawals FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'super_admin'
  )
);

-- Sellers can insert their own withdrawals
CREATE POLICY "Sellers can insert own withdrawals" 
ON withdrawals FOR INSERT 
WITH CHECK (auth.uid() = seller_id);


-- 6. PLATFORM_SETTINGS Table
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can view settings
CREATE POLICY "Anyone can view settings" 
ON platform_settings FOR SELECT 
USING (true);

-- Only admins can update settings
CREATE POLICY "Admins can update settings" 
ON platform_settings FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role = 'super_admin'
  )
);
