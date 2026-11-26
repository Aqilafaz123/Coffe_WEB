import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Bell, RotateCcw, ChevronRight, QrCode, Wallet } from 'lucide-react';
import api, { formatPrice } from '../../lib/api';
import { PAYMENT_LABELS } from '../../lib/paymentMethods';
import { getOrderCustomerLabel, isWalkInOrder } from '../../lib/orderHelpers';
import PaymentProof from '../../components/PaymentProof';
import DashboardLayout from '../../components/DashboardLayout';
import DownloadReceiptButton from '../../components/DownloadReceiptButton';
import DownloadCashierTicketButton from '../../components/DownloadCashierTicketButton';

const statuses = ['awaiting_payment', 'pending', 'preparing', 'completed', 'cancelled'];
const statusLabels = { awaiting_payment: 'Belum Bayar', pending: 'Pending', preparing: 'Disiapkan', completed: 'Selesai', cancelled: 'Batal' };
const getStatusLabel = (order) => {
  if (order.status === 'awaiting_payment' && order.payment_method === 'qris') return order.order_source === 'pos' ? 'QRIS POS - Periksa Dana' : order.has_payment_proof ? 'QRIS - Periksa Bukti' : 'QRIS - Menunggu Bukti';
  if (order.status === 'awaiting_payment' && order.payment_method === 'cash') return 'Tunai - Menunggu';
  return statusLabels[order.status];
};
const statusColors = {
  awaiting_payment: 'bg-orange-100 text-orange-800',
  pending: 'bg-yellow-100 text-yellow-800',
  preparing: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
};

// ── Queue Panel ───────────────────────────────────────────────
function QueuePanel({ onOrdersRefresh }) {
  const [queueData, setQueueData] = useState(null);
  const [calling, setCalling] = useState(false);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await api.get('/queue/current');
      setQueueData(res.data);
    } catch (_) {
      // silently fail — queue data is supplementary
    }
  }, []);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  const callNext = async () => {
    if (calling) return;
    setCalling(true);
    try {
      await api.patch('/queue/call');
      await fetchQueue();
      onOrdersRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Tidak ada antrian berikutnya.');
    } finally {
      setCalling(false);
    }
  };

  if (!queueData) return null;

  return (
    <div className="rounded-2xl p-4 sm:p-5 mb-6 flex flex-col sm:flex-row sm:items-center gap-4"
      style={{ background: 'linear-gradient(135deg, #081b56 0%, #193a8d 100%)', boxShadow: '0 8px 24px rgba(8,27,86,0.2)' }}>

      {/* Currently called */}
      <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex flex-col items-center justify-center shrink-0"
          style={{ background: 'rgba(201,162,39,0.2)', border: '1px solid rgba(201,162,39,0.4)' }}>
          <span className="text-xs font-semibold" style={{ color: 'rgba(201,162,39,0.7)' }}>#</span>
          <span className="font-display text-xl sm:text-2xl font-bold leading-none" style={{ color: '#c9a227' }}>
            {queueData.current_called > 0 ? queueData.current_called : '-'}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'rgba(201,162,39,0.7)' }}>
              Antrian Dipanggil
            </p>
            <span className="sm:hidden px-2 py-0.5 rounded-full text-[11px] font-medium"
              style={{ background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.75)' }}>
              {queueData.orders?.filter(o => !o.is_called).length ?? 0} menunggu
            </span>
          </div>
          <p className="text-white font-semibold truncate">
            {queueData.current_called > 0 ? `Nomor #${queueData.current_called}` : 'Belum ada yang dipanggil'}
          </p>
          {queueData.next_queue && (
            <p className="text-xs mt-0.5" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Berikutnya: <span style={{ color: 'rgba(255,255,255,0.7)' }}>#{queueData.next_queue}</span>
            </p>
          )}
        </div>
      </div>

      {/* Waiting count badge */}
      <div className="px-3 py-1.5 rounded-full text-xs font-medium hidden sm:block shrink-0"
        style={{ background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.6)' }}>
        {queueData.orders?.filter(o => !o.is_called).length ?? 0} menunggu
      </div>

      <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
        {/* Manual refresh button */}
        <button
          onClick={fetchQueue}
          title="Segarkan Antrian"
          className="p-3 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-all active:scale-95 shrink-0"
        >
          <RotateCcw size={16} />
        </button>

        {/* Call next button */}
        <button
          onClick={callNext}
          disabled={calling || !queueData.next_queue}
          className="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-xl font-semibold text-sm transition-all active:scale-95 disabled:opacity-40 whitespace-nowrap"
          style={{ background: '#c9a227', color: '#1a0f0a', boxShadow: '0 4px 14px rgba(201,162,39,0.4)' }}
        >
          <Bell size={16} />
          {calling ? 'Memanggil...' : queueData.next_queue ? `Panggil #${queueData.next_queue}` : 'Tidak Ada Antrian'}
          {!calling && queueData.next_queue && <ChevronRight size={15} />}
        </button>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────
export default function CashierOrders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [confirming, setConfirming] = useState(null);
  const [paymentError, setPaymentError] = useState('');

  const fetchOrders = useCallback(() => {
    setLoading(true);
    api.get(`/orders?status=${filter}`)
      .then((r) => setOrders(r.data))
      .finally(() => setLoading(false));
  }, [filter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);
  useEffect(() => {
    window.addEventListener('orders:received', fetchOrders);
    return () => window.removeEventListener('orders:received', fetchOrders);
  }, [fetchOrders]);

  const updateStatus = async (orderId, status) => {
    await api.patch(`/orders/${orderId}/status`, { status });
    fetchOrders();
  };

  const confirmQris = async (order) => {
    if (!confirm(`Konfirmasi dana QRIS ${formatPrice(order.qris_amount)} untuk ${order.order_number} sudah diterima? Cocokkan bukti dan mutasi pembayaran terlebih dahulu.`)) return;
    setConfirming(order.id);
    setPaymentError('');
    try {
      await api.post(`/orders/${order.id}/pay`, { payment_method: 'qris' });
      fetchOrders();
    } catch (err) {
      setPaymentError(err.response?.data?.message || 'Gagal mengonfirmasi pembayaran QRIS.');
    } finally {
      setConfirming(null);
    }
  };

  const paymentTabs = [
    { id: 'all', label: 'Semua Metode' },
    { id: 'qris', label: 'QRIS' },
    { id: 'cash', label: 'Tunai' },
    { id: 'unselected', label: 'Belum Pilih Metode' },
  ];
  const matchesPayment = (order, method) => method === 'all' || (method === 'unselected' ? !order.payment_method : order.payment_method === method);
  const visibleOrders = orders.filter((order) => matchesPayment(order, paymentFilter));

  return (
    <DashboardLayout title="Kelola Pesanan" role="cashier">

      {/* Queue Panel */}
      <QueuePanel onOrdersRefresh={fetchOrders} />

      {/* Status Filter */}
      <div className="flex gap-2 mb-4 sm:mb-6 flex-wrap">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-colors ${
              filter === s ? 'bg-coffee-900 text-white' : 'bg-white text-coffee-700 hover:bg-coffee-100'
            }`}
          >
            {statusLabels[s]}
          </button>
        ))}
        <button onClick={fetchOrders} className="px-3 py-1.5 sm:py-2 rounded-full text-sm bg-white text-coffee-500 hover:bg-coffee-100 transition-colors" title="Refresh">
          <RotateCcw size={15} />
        </button>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap" aria-label="Filter metode pembayaran">
        {paymentTabs.map((tab) => (
          <button key={tab.id} onClick={() => setPaymentFilter(tab.id)} aria-pressed={paymentFilter === tab.id}
            className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${paymentFilter === tab.id ? 'bg-coffee-900 border-coffee-900 text-white' : 'bg-white border-coffee-200 text-coffee-700 hover:bg-coffee-100'}`}>
            {tab.id === 'qris' && <QrCode size={15} />}
            {tab.id === 'cash' && <Wallet size={15} />}
            {tab.label} <span className="text-xs opacity-70">({orders.filter((order) => matchesPayment(order, tab.id)).length})</span>
          </button>
        ))}
      </div>
      {paymentError && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{paymentError}</p>}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="w-10 h-10 border-4 border-coffee-300 border-t-coffee-900 rounded-full animate-spin" />
        </div>
      ) : visibleOrders.length === 0 ? (
        <p className="text-center text-coffee-500 py-20">Tidak ada pesanan.</p>
      ) : (
        <div className="space-y-4">
          {visibleOrders.map((order) => (
            <div key={order.id} className={`bg-white rounded-2xl p-4 sm:p-6 shadow-sm border-l-4 ${order.payment_method === 'qris' ? 'border-blue-500' : order.payment_method === 'cash' ? 'border-amber-500' : 'border-coffee-200'}`}>
              <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  {/* Queue number badge */}
                  {order.queue_number && (
                    <div className="w-10 h-10 rounded-xl flex flex-col items-center justify-center shrink-0"
                      style={{ background: '#eef3fb', border: '1.5px solid #cfe0fb' }}>
                      <span className="text-xs leading-none" style={{ color: '#6893e4' }}>#</span>
                      <span className="font-bold text-sm leading-tight" style={{ color: '#081b56' }}>{order.queue_number}</span>
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-coffee-900 break-words">{order.order_number}</p>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-xs font-semibold ${order.payment_method === 'qris' ? 'bg-blue-50 text-blue-800' : order.payment_method === 'cash' ? 'bg-amber-50 text-amber-800' : 'bg-coffee-50 text-coffee-600'}`}>
                        {order.payment_method === 'qris' ? <QrCode size={14} /> : order.payment_method === 'cash' ? <Wallet size={14} /> : null}
                        {PAYMENT_LABELS[order.payment_method] || 'Belum Pilih Metode'}{order.order_source === 'pos' ? ' · POS' : ''}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-coffee-500 break-words mt-0.5">
                      {getOrderCustomerLabel(order)}
                      {isWalkInOrder(order) && (
                        <span className="ml-1.5 px-2 py-0.5 bg-amber-100 text-amber-800 text-xs rounded-full">Walk-in</span>
                      )}
                      {order.guest_phone && <span className="text-coffee-400"> · {order.guest_phone}</span>}
                      {' · '}{new Date(order.created_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium shrink-0 ${
                  order.payment_method === 'cash' && order.status === 'awaiting_payment'
                    ? 'bg-amber-100 text-amber-800'
                    : statusColors[order.status]
                }`}>
                  {getStatusLabel(order)}
                </span>
              </div>
              {order.table_location && (
                <div className="flex items-center gap-2 mb-4 px-3.5 sm:px-4 py-2.5 bg-coffee-900 text-white rounded-xl">
                  <MapPin size={16} className="shrink-0" />
                  <span className="text-sm font-semibold break-words">Antar ke: {order.table_location}</span>
                </div>
              )}
              <div className="space-y-2 mb-4">
                {order.items?.map((item) => (
                  <div key={item.id} className="flex justify-between gap-3 text-sm text-coffee-600">
                    <div className="min-w-0">
                      <span className="break-words font-medium text-coffee-900">{item.product?.name} x{item.quantity}</span>
                      {(item.options_summary || item.notes) && (
                        <p className="text-xs text-amber-900 bg-amber-50 px-2 py-0.5 rounded mt-0.5 inline-block break-words">
                          ☕ {item.options_summary || item.notes}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0">{formatPrice(item.subtotal)}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3 sm:gap-4 items-center justify-between border-t border-coffee-100 pt-4">
                <div className="min-w-0">
                  <span className="font-semibold">{formatPrice(order.total)}</span>
                  {order.payment_method === 'qris' && order.qris_amount && <p className="text-sm text-coffee-700 mt-1 break-words">QRIS: <strong>{formatPrice(order.qris_amount)}</strong> · Kode {String(order.qris_code).padStart(2, '0')}{order.order_source === 'pos' ? ' · POS — verifikasi dana' : order.has_payment_proof ? ' · Bukti terkirim' : ' · Belum ada bukti'}</p>}
                  {order.payment_method && <p className="text-xs text-coffee-500 mt-1">{PAYMENT_LABELS[order.payment_method]}</p>}
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  {order.payment_status === 'paid' && (
                    <>
                      <DownloadReceiptButton orderId={order.id} orderNumber={order.order_number} className="!py-1.5 !px-3 !text-xs" />
                      <DownloadCashierTicketButton orderId={order.id} orderNumber={order.order_number} className="!py-1.5 !px-3 !text-xs" />
                    </>
                  )}
                  {order.status === 'awaiting_payment' && order.payment_method !== 'qris' && (
                    <Link to={order.order_source === 'pos' ? `/kasir/pos?order=${order.id}` : `/pembayaran/${order.id}`} className="px-4 py-2 bg-orange-600 text-white text-xs sm:text-sm rounded-full hover:bg-orange-700">
                      {order.payment_method === 'cash' ? 'Terima Bayar Tunai' : 'Pilih Pembayaran'}
                    </Link>
                  )}
                  {order.status === 'awaiting_payment' && order.payment_method === 'qris' && (
                    <button onClick={() => confirmQris(order)} disabled={(!order.has_payment_proof && order.order_source !== 'pos') || !order.qris_amount || confirming !== null}
                      className="px-4 py-2 bg-blue-700 text-white text-xs sm:text-sm rounded-full hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed">
                      {confirming === order.id ? 'Mengonfirmasi...' : 'Konfirmasi QRIS Diterima'}
                    </button>
                  )}
                  {order.status === 'pending' && (
                    <button onClick={() => updateStatus(order.id, 'preparing')} className="px-4 py-2 bg-blue-600 text-white text-xs sm:text-sm rounded-full hover:bg-blue-700">
                      Mulai Siapkan
                    </button>
                  )}
                  {order.status === 'preparing' && (
                    <button onClick={() => updateStatus(order.id, 'completed')} className="px-4 py-2 bg-green-600 text-white text-xs sm:text-sm rounded-full hover:bg-green-700">
                      Selesai
                    </button>
                  )}
                  {['pending', 'preparing'].includes(order.status) && (
                    <button onClick={() => updateStatus(order.id, 'cancelled')} className="px-4 py-2 bg-red-100 text-red-700 text-xs sm:text-sm rounded-full hover:bg-red-200">
                      Batalkan
                    </button>
                  )}
                </div>
              </div>
              {order.payment_method === 'qris' && (order.order_source !== 'pos' || order.has_payment_proof) && <PaymentProof order={order} readOnly />}
              {order.order_source === 'pos' && order.status === 'awaiting_payment' && <Link to={`/kasir/pos?order=${order.id}`} className="inline-block mt-3 text-sm font-semibold text-blue-700 hover:underline">Buka Transaksi POS</Link>}
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
