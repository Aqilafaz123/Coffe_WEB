import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Volume2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

export default function OrderNotifications() {
  const { user, loading } = useAuth();
  const eligible = !loading && ['cashier', 'superadmin'].includes(user?.role);
  const audio = useRef(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState(null);
  const [soundError, setSoundError] = useState('');

  useEffect(() => {
    if (!eligible) return;
    let stopped = false;
    let timer;
    let latestId = null;
    const controller = new AbortController();

    const player = new Audio(`${import.meta.env.BASE_URL}audio/order-baru.wav`);
    player.preload = 'auto';
    audio.current = player;

    const play = async () => {
      if (!player.paused) return;
      player.currentTime = 0;
      try {
        await player.play();
        if (!stopped) {
          setReady(true);
          setSoundError('');
        }
      } catch {
        if (!stopped) {
          setReady(false);
          setSoundError('Suara belum bisa diputar. Ketuk tombol suara untuk mencoba kembali.');
        }
      }
    };

    const unlock = () => { play(); };

    const poll = async () => {
      try {
        const { data } = await api.get('/orders', { signal: controller.signal });
        if (stopped || !Array.isArray(data)) return;
        const highest = data.reduce((max, order) => Math.max(max, Number(order.id)), latestId ?? 0);
        if (latestId !== null) {
          const incoming = data.filter((order) => Number(order.id) > latestId);
          if (incoming.length) {
            setNotice({ count: incoming.length, number: incoming[0].order_number });
            play();
            window.dispatchEvent(new Event('orders:received'));
          }
        }
        latestId = highest;
      } catch { /* Retry on the next poll after a temporary connection failure. */ }
      finally {
        if (!stopped) timer = window.setTimeout(poll, 10000);
      }
    };

    window.addEventListener('orders:enable-sound', unlock);
    poll();
    return () => {
      stopped = true;
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener('orders:enable-sound', unlock);
      player.pause();
      player.removeAttribute('src');
      player.load();
      audio.current = null;
    };
  }, [eligible, user?.id]);

  if (!eligible) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[60] max-w-[calc(100vw-2rem)] space-y-2 print:hidden">
        <button type="button" onClick={() => window.dispatchEvent(new Event('orders:enable-sound'))}
          title={'Klik untuk tes suara: "Orderan Baru Diterima"'}
          className="flex items-center gap-2 rounded-xl bg-coffee-900 px-4 py-3 text-sm text-white shadow-lg">
          <Volume2 size={18} /> {ready ? 'Suara aktif · Tes suara' : 'Aktifkan suara pesanan'}
        </button>
      {soundError && <p role="alert" className="max-w-xs rounded-xl bg-white p-3 text-sm text-red-700 shadow-lg">{soundError}</p>}
      {notice && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-coffee-200 bg-white p-4 text-coffee-900 shadow-lg">
          <Bell size={20} className="shrink-0" />
          <div>
            <p className="font-semibold">{notice.count} pesanan baru masuk</p>
            <p className="text-sm">{notice.number}</p>
            <Link to={user.role === 'superadmin' ? '/admin/orders' : '/kasir/orders'}
              onClick={() => setNotice(null)} className="mt-2 inline-block text-sm font-semibold underline">Lihat pesanan</Link>
          </div>
          <button type="button" aria-label="Tutup notifikasi" onClick={() => setNotice(null)}><X size={18} /></button>
        </div>
      )}
    </div>
  );
}
