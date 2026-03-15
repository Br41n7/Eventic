import React, { useState } from 'react';
import { QrCode, ShieldCheck, ShieldAlert, Loader2, Search } from 'lucide-react';
import { verifyTicket } from '../services/supabase';
import { toast } from 'react-hot-toast';

const TicketScanner: React.FC = () => {
  const [ticketId, setTicketId] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string; ticket?: any } | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketId.trim()) return;

    setIsVerifying(true);
    setResult(null);
    try {
      const res = await verifyTicket(ticketId.trim());
      setResult(res);
      if (res.success) {
        toast.success('Ticket verified successfully!');
      } else {
        toast.error(res.message);
      }
    } catch (error: any) {
      toast.error(error.message || 'Verification failed');
      setResult({ success: false, message: error.message || 'Ticket not found or invalid' });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-xl">
      <div className="flex items-center gap-3 mb-8">
        <div className="bg-indigo-600 p-3 rounded-2xl text-white">
          <QrCode size={24} />
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">Ticket Verification</h3>
          <p className="text-sm text-gray-500">Scan or enter ticket ID to verify entry</p>
        </div>
      </div>

      <form onSubmit={handleVerify} className="space-y-6">
        <div className="relative">
          <input
            type="text"
            value={ticketId}
            onChange={(e) => setTicketId(e.target.value)}
            placeholder="Enter Ticket ID (e.g. TKT-123456)"
            className="w-full px-6 py-4 rounded-2xl border border-gray-200 focus:ring-4 focus:ring-indigo-50 outline-none transition-all pr-16"
          />
          <button
            type="submit"
            disabled={isVerifying || !ticketId.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
          >
            {isVerifying ? <Loader2 size={20} className="animate-spin" /> : <Search size={20} />}
          </button>
        </div>

        {result && (
          <div className={`p-6 rounded-2xl border ${result.success ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'} animate-in fade-in slide-in-from-top-4 duration-300`}>
            <div className="flex items-center gap-4 mb-4">
              {result.success ? (
                <ShieldCheck className="text-emerald-600" size={32} />
              ) : (
                <ShieldAlert className="text-rose-600" size={32} />
              )}
              <div>
                <p className={`font-bold text-lg ${result.success ? 'text-emerald-900' : 'text-rose-900'}`}>
                  {result.success ? 'Access Granted' : 'Access Denied'}
                </p>
                <p className={`text-sm ${result.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {result.message}
                </p>
              </div>
            </div>

            {result.ticket && (
              <div className="bg-white/50 p-4 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Event:</span>
                  <span className="font-bold text-gray-900">{result.ticket.events.title}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Date:</span>
                  <span className="font-bold text-gray-900">{result.ticket.events.date}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status:</span>
                  <span className={`font-bold ${result.ticket.status === 'used' ? 'text-rose-600' : 'text-emerald-600'}`}>
                    {result.ticket.status.toUpperCase()}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </form>

      <div className="mt-8 pt-8 border-t border-gray-50">
        <p className="text-xs text-center text-gray-400">
          Verification updates ticket status to 'USED' automatically upon successful scan.
        </p>
      </div>
    </div>
  );
};

export default TicketScanner;
