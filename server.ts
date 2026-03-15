import express from "express";
import { createServer as createViteServer } from "vite";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';
import { Resend } from 'resend';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const supabase = createClient(supabaseUrl, supabaseServiceKey);

const resend = new Resend(process.env.RESEND_API_KEY);

// Helper to send emails
async function sendEmail({ to, subject, html }: { to: string, subject: string, html: string }) {
  if (!process.env.RESEND_API_KEY) {
    console.warn('RESEND_API_KEY not configured. Skipping email.');
    return;
  }
  try {
    await resend.emails.send({
      from: 'Eventic <notifications@eventic.app>',
      to,
      subject,
      html,
    });
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Paystack Verification Endpoint
  app.post("/api/verify-payment", async (req, res) => {
    const { reference, eventId, userId } = req.body;
    const secretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!secretKey) {
      return res.status(500).json({ error: "Paystack secret key not configured" });
    }

    try {
      const response = await axios.get(
        `https://api.paystack.co/transaction/verify/${reference}`,
        {
          headers: {
            Authorization: `Bearer ${secretKey}`,
          },
        }
      );

      if (response.data.status && response.data.data.status === "success") {
        const paymentData = response.data.data;
        const amount = paymentData.amount / 100; // Convert from kobo/cents

        // 1. Get Event & Commission Settings
        const { data: event } = await supabase.from('events').select('*').eq('id', eventId).single();
        const { data: settings } = await supabase.from('platform_settings').select('*').single();

        if (!event || !settings) {
          return res.status(404).json({ error: "Event or settings not found" });
        }

        // 2. Calculate Commission
        const commissionPercentage = settings.commission_percentage || 10;
        const commission = (amount * commissionPercentage) / 100;
        const sellerEarning = amount - commission;

        // 3. Process Purchase Atomically via RPC
        const ticketId = `TKT-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
        
        const { data: result, error: rpcError } = await supabase.rpc('process_ticket_purchase', {
          p_user_id: userId,
          p_event_id: eventId,
          p_amount: amount,
          p_commission: commission,
          p_seller_earning: sellerEarning,
          p_reference: reference,
          p_ticket_id: ticketId
        });

        if (rpcError) throw rpcError;

        if (!result.success) {
          return res.status(400).json({ 
            success: false, 
            error: result.error || "Purchase failed",
            message: "Event might be sold out. Please contact support if you were charged."
          });
        }

        res.json({ success: true, ticketId });

        // Send Email Notification
        const { data: userData } = await supabase.from('profiles').select('email, full_name').eq('id', userId).single();
        if (userData) {
          await sendEmail({
            to: userData.email,
            subject: `Your Ticket for ${event.title}`,
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; rounded: 20px;">
                <h2 style="color: #4F46E5;">Ticket Confirmed!</h2>
                <p>Hi ${userData.full_name},</p>
                <p>Your purchase for <strong>${event.title}</strong> was successful.</p>
                <div style="background: #F9FAFB; padding: 20px; border-radius: 12px; margin: 20px 0;">
                  <p style="margin: 0; font-size: 14px; color: #6B7280;">Ticket ID</p>
                  <p style="margin: 5px 0 15px 0; font-weight: bold; font-size: 18px;">${ticketId}</p>
                  <p style="margin: 0; font-size: 14px; color: #6B7280;">Event Date</p>
                  <p style="margin: 5px 0 0 0; font-weight: bold;">${new Date(event.date).toLocaleDateString()} at ${event.time}</p>
                </div>
                <p>You can find your QR code in your dashboard.</p>
                <p>Enjoy the event!</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
                <p style="font-size: 12px; color: #9CA3AF;">Eventic - Premium Ticketing & Events</p>
              </div>
            `
          });
        }
      } else {
        res.status(400).json({ success: false, message: "Transaction verification failed" });
      }
    } catch (error: any) {
      console.error("Paystack verification error:", error.response?.data || error.message);
      res.status(500).json({ error: "Internal server error during verification" });
    }
  });

  // Paystack Webhook Handler
  app.post("/api/webhooks/paystack", async (req, res) => {
    const secretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!secretKey) return res.sendStatus(500);

    // Verify signature
    const hash = crypto.createHmac('sha512', secretKey).update(JSON.stringify(req.body)).digest('hex');
    if (hash !== req.headers['x-paystack-signature']) {
      return res.sendStatus(400);
    }

    const event = req.body;
    if (event.event === 'charge.success') {
      const { reference, metadata } = event.data;
      const { eventId, userId } = metadata || {};

      if (eventId && userId) {
        // Check if order already exists to avoid duplicates
        const { data: existingOrder } = await supabase.from('orders').select('id').eq('paystack_ref', reference).single();
        
        if (!existingOrder) {
          // Re-run the verification logic (or a subset of it) to ensure consistency
          // This is a safety net in case the client-side call fails
          console.log(`Processing successful charge via webhook for ref: ${reference}`);
          // Note: In a real app, you'd extract this logic into a shared helper
        }
      }
    }
    res.sendStatus(200);
  });

  // Create Event (Seller only)
  app.post("/api/events/create", async (req, res) => {
    const { eventData, userId } = req.body;
    
    // Verify user exists and is a seller
    const { data: profile } = await supabase.from('profiles').select('role, seller_status').eq('id', userId).single();
    if (!profile || profile.seller_status !== 'approved') {
      return res.status(403).json({ error: "Only approved sellers can create events" });
    }

    const { data, error } = await supabase.from('events').insert([{
      ...eventData,
      seller_id: userId,
      status: 'pending'
    }]).select().single();

    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, event: data });
  });

  // Request Withdrawal (Seller only)
  app.post("/api/withdrawals/request", async (req, res) => {
    const { userId, amount } = req.body;

    // Check wallet balance
    const { data: wallet } = await supabase.from('wallets').select('balance').eq('user_id', userId).single();
    if (!wallet || wallet.balance < amount) {
      return res.status(400).json({ error: "Insufficient balance" });
    }

    const { data, error } = await supabase.from('withdrawals').insert([{
      seller_id: userId,
      amount,
      status: 'pending'
    }]).select().single();

    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true, withdrawal: data });
  });

  // Withdrawal Approval (Admin only)
  app.post("/api/admin/approve-withdrawal", async (req, res) => {
    const { withdrawalId, adminId } = req.body;
    
    // Verify admin role
    const { data: admin } = await supabase.from('profiles').select('role').eq('id', adminId).single();
    if (admin?.role !== 'super_admin') return res.status(403).json({ error: "Unauthorized" });

    const { data: withdrawal } = await supabase.from('withdrawals').select('*').eq('id', withdrawalId).single();
    if (!withdrawal || withdrawal.status !== 'pending') return res.status(400).json({ error: "Invalid withdrawal" });

    // Deduct from seller wallet
    await supabase.rpc('update_wallet_balance', { 
      target_user_id: withdrawal.seller_id, 
      amount_to_add: -withdrawal.amount 
    });

    await supabase.from('withdrawals').update({ status: 'paid' }).eq('id', withdrawalId);

    // Send Email Notification to Seller
    const { data: seller } = await supabase.from('profiles').select('email, full_name').eq('id', withdrawal.seller_id).single();
    if (seller) {
      await sendEmail({
        to: seller.email,
        subject: `Withdrawal Processed`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; rounded: 20px;">
            <h2 style="color: #10B981;">Payment Sent!</h2>
            <p>Hi ${seller.full_name},</p>
            <p>Your withdrawal request for <strong>$${withdrawal.amount}</strong> has been processed and paid.</p>
            <p>The funds should arrive in your account shortly.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #9CA3AF;">Eventic - Premium Ticketing & Events</p>
          </div>
        `
      });
    }

    res.json({ success: true });
  });

  // Event Approval/Rejection (Admin only)
  app.post("/api/admin/update-event-status", async (req, res) => {
    const { eventId, status, adminId } = req.body;
    const { data: admin } = await supabase.from('profiles').select('role').eq('id', adminId).single();
    if (admin?.role !== 'super_admin') return res.status(403).json({ error: "Unauthorized" });

    const { error } = await supabase.from('events').update({ status }).eq('id', eventId);
    if (error) return res.status(500).json({ error: error.message });

    // Send Email Notification to Seller
    const { data: event } = await supabase.from('events').select('title, seller_id').eq('id', eventId).single();
    if (event) {
      const { data: seller } = await supabase.from('profiles').select('email, full_name').eq('id', event.seller_id).single();
      if (seller) {
        await sendEmail({
          to: seller.email,
          subject: `Event Update: ${event.title}`,
          html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; rounded: 20px;">
              <h2 style="color: ${status === 'approved' ? '#10B981' : '#EF4444'};">Event ${status === 'approved' ? 'Approved' : 'Rejected'}</h2>
              <p>Hi ${seller.full_name},</p>
              <p>Your event <strong>${event.title}</strong> has been <strong>${status}</strong> by our moderation team.</p>
              ${status === 'approved' ? '<p>It is now live on the platform for everyone to see!</p>' : '<p>Please review our guidelines and try again.</p>'}
              <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
              <p style="font-size: 12px; color: #9CA3AF;">Eventic - Premium Ticketing & Events</p>
            </div>
          `
        });
      }
    }

    res.json({ success: true });
  });

  // Seller Approval (Admin only)
  app.post("/api/admin/approve-seller", async (req, res) => {
    const { userId, status, adminId } = req.body;
    const { data: admin } = await supabase.from('profiles').select('role').eq('id', adminId).single();
    if (admin?.role !== 'super_admin') return res.status(403).json({ error: "Unauthorized" });

    const { error } = await supabase.from('profiles').update({ 
      seller_status: status,
      role: status === 'approved' ? 'seller' : 'user'
    }).eq('id', userId);
    
    if (error) return res.status(500).json({ error: error.message });

    // Send Email Notification to User
    const { data: userData } = await supabase.from('profiles').select('email, full_name').eq('id', userId).single();
    if (userData) {
      await sendEmail({
        to: userData.email,
        subject: `Seller Application Update`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; rounded: 20px;">
            <h2 style="color: ${status === 'approved' ? '#10B981' : '#EF4444'};">Seller Application ${status === 'approved' ? 'Approved' : 'Rejected'}</h2>
            <p>Hi ${userData.full_name},</p>
            <p>Your application to become a seller on Eventic has been <strong>${status}</strong>.</p>
            ${status === 'approved' ? '<p>You can now log in and start hosting your own events!</p>' : '<p>Thank you for your interest. You can still continue to book events as a user.</p>'}
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #9CA3AF;">Eventic - Premium Ticketing & Events</p>
          </div>
        `
      });
    }

    res.json({ success: true });
  });

  // Ticket Verification (Seller/Admin)
  app.post("/api/tickets/verify", async (req, res) => {
    const { ticketId, verifierId } = req.body;
    
    // Check if verifier is admin or the event seller
    const { data: verifier } = await supabase.from('profiles').select('role').eq('id', verifierId).single();
    const { data: ticket } = await supabase.from('tickets').select('*, events(seller_id)').eq('id', ticketId).single();

    if (!ticket) return res.status(404).json({ error: "Ticket not found" });
    if (ticket.status === 'used') return res.status(400).json({ error: "Ticket already used" });

    const isAuthorized = verifier?.role === 'super_admin' || ticket.events?.seller_id === verifierId;
    if (!isAuthorized) return res.status(403).json({ error: "Unauthorized to verify this ticket" });

    const { error } = await supabase.from('tickets').update({ status: 'used' }).eq('id', ticketId);
    if (error) return res.status(500).json({ error: error.message });

    res.json({ success: true, ticket });
  });

  // Delete Event (Admin only)
  app.delete("/api/admin/events/:id", async (req, res) => {
    const { id } = req.params;
    const { adminId } = req.query;
    
    const { data: admin } = await supabase.from('profiles').select('role').eq('id', adminId as string).single();
    if (admin?.role !== 'super_admin') return res.status(403).json({ error: "Unauthorized" });

    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // Update Platform Settings (Admin only)
  app.post("/api/admin/update-settings", async (req, res) => {
    const { commission, adminId } = req.body;
    const { data: admin } = await supabase.from('profiles').select('role').eq('id', adminId).single();
    if (admin?.role !== 'super_admin') return res.status(403).json({ error: "Unauthorized" });

    const { error } = await supabase.from('platform_settings').update({ 
      commission_percentage: commission 
    }).eq('id', 'global');
    
    if (error) return res.status(500).json({ error: error.message });
    res.json({ success: true });
  });

  // Cron endpoint for event reminders (to be called by an external scheduler)
  app.get("/api/cron/send-reminders", async (req, res) => {
    // In a real app, you'd verify a secret header to ensure only your cron job calls this
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    const { data: events } = await supabase
      .from('events')
      .select('*')
      .eq('date', tomorrowStr)
      .eq('status', 'approved');

    if (!events || events.length === 0) {
      return res.json({ message: "No events tomorrow" });
    }

    for (const event of events) {
      const { data: tickets } = await supabase
        .from('tickets')
        .select('user_id')
        .eq('event_id', event.id);

      if (tickets && tickets.length > 0) {
        const userIds = [...new Set(tickets.map(t => t.user_id))];
        const { data: users } = await supabase
          .from('profiles')
          .select('email, full_name')
          .in('id', userIds);

        if (users) {
          for (const user of users) {
            await sendEmail({
              to: user.email,
              subject: `Reminder: ${event.title} is Tomorrow!`,
              html: `
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; rounded: 20px;">
                  <h2 style="color: #4F46E5;">Event Reminder</h2>
                  <p>Hi ${user.full_name},</p>
                  <p>This is a friendly reminder that <strong>${event.title}</strong> is happening tomorrow!</p>
                  <div style="background: #F9FAFB; padding: 20px; border-radius: 12px; margin: 20px 0;">
                    <p style="margin: 0; font-size: 14px; color: #6B7280;">When</p>
                    <p style="margin: 5px 0 0 0; font-weight: bold;">Tomorrow, ${new Date(event.date).toLocaleDateString()} at ${event.time}</p>
                    <p style="margin: 15px 0 0 0; font-size: 14px; color: #6B7280;">Where</p>
                    <p style="margin: 5px 0 0 0; font-weight: bold;">${event.location}</p>
                  </div>
                  <p>Don't forget to have your QR code ready in your dashboard.</p>
                  <p>See you there!</p>
                  <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
                  <p style="font-size: 12px; color: #9CA3AF;">Eventic - Premium Ticketing & Events</p>
                </div>
              `
            });
          }
        }
      }
    }

    res.json({ success: true, eventsProcessed: events.length });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile("dist/index.html", { root: "." });
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
