-- Supabase RPC Functions for Eventic

-- 1. Process Ticket Purchase (Atomic with Overselling Prevention)
CREATE OR REPLACE FUNCTION process_ticket_purchase(
  p_user_id UUID,
  p_event_id UUID,
  p_amount DECIMAL,
  p_commission DECIMAL,
  p_seller_earning DECIMAL,
  p_reference TEXT,
  p_ticket_id TEXT
) RETURNS JSON AS $$
DECLARE
  v_event_capacity INT;
  v_tickets_sold INT;
  v_seller_id UUID;
BEGIN
  -- 1. Lock the event row for update to prevent race conditions
  SELECT capacity, tickets_sold, seller_id 
  INTO v_event_capacity, v_tickets_sold, v_seller_id
  FROM events 
  WHERE id = p_event_id 
  FOR UPDATE;

  -- 2. Check if tickets are still available
  IF v_tickets_sold >= v_event_capacity THEN
    RETURN json_build_object('success', false, 'error', 'Sold out');
  END IF;

  -- 3. Create the order record
  INSERT INTO orders (user_id, event_id, amount, status, paystack_ref)
  VALUES (p_user_id, p_event_id, p_amount, 'completed', p_reference);

  -- 4. Create the ticket record
  INSERT INTO tickets (id, user_id, event_id, status, qr_code)
  VALUES (p_ticket_id, p_user_id, p_event_id, 'valid', p_ticket_id);

  -- 5. Update event tickets_sold count
  UPDATE events 
  SET tickets_sold = tickets_sold + 1 
  WHERE id = p_event_id;

  -- 6. Update seller wallet balance
  -- Check if wallet exists, if not create it
  INSERT INTO wallets (user_id, balance)
  VALUES (v_seller_id, p_seller_earning)
  ON CONFLICT (user_id) 
  DO UPDATE SET balance = wallets.balance + p_seller_earning;

  RETURN json_build_object('success', true);
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$$ LANGUAGE plpgsql;


-- 2. Update Wallet Balance Helper
CREATE OR REPLACE FUNCTION update_wallet_balance(
  target_user_id UUID,
  amount_to_add DECIMAL
) RETURNS VOID AS $$
BEGIN
  INSERT INTO wallets (user_id, balance)
  VALUES (target_user_id, amount_to_add)
  ON CONFLICT (user_id) 
  DO UPDATE SET balance = wallets.balance + amount_to_add;
END;
$$ LANGUAGE plpgsql;
