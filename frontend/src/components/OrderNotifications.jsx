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

  useEffect(() => {
    if (!eligible) return;
    let stopped = false;
    let timer;
    let latestId = null;
    const controller = new AbortController();

    const play = () => {
      const context = audio.current;
      if (!context || context.state !== 'running') return;
      [784, 988, 1175].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const start = context.currentTime + index * 0.2;
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(0.25, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start);
        oscillator.stop(start + 0.5);
      });
    };

    const unlock = (event) => {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      try {
        if (!audio.current) {
          audio.current = new AudioContext();
          audio.current.onstatechange = () => {
            if (!stopped) setReady(audio.current?.state === 'running');
          };
        }
        audio.current.resume().then(() => {
          if (!stopped) {
            setReady(audio.current?.state === 'running');
            if (event.type === 'orders:enable-sound') play();
          }
        }).catch(() => {});
      } catch { /* The activation button remains available for retry. */ }
    };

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

    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    window.addEventListener('orders:enable-sound', unlock);
    poll();
    return () => {
      stopped = true;
      controller.abort();
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('orders:enable-sound', unlock);
      audio.current?.close().catch(() => {});
      audio.current = null;
    };
  }, [eligible, user?.id]);

  if (!eligible) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[60] max-w-[calc(100vw-2rem)] space-y-2 print:hidden">
        <button type="button" onClick={() => window.dispatchEvent(new Event('orders:enable-sound'))}
          title="Klik untuk mengaktifkan dan tes bunyi notifikasi pesanan"
          className="flex items-center gap-2 rounded-xl bg-coffee-900 px-4 py-3 text-sm text-white shadow-lg">
          <Volume2 size={18} /> {ready ? 'Suara aktif · Tes suara' : 'Aktifkan suara pesanan'}
        </button>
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
