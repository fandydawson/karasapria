import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PackageCheck, Clock3, Truck, CheckCircle2, XCircle, ChevronDown,
  ChevronUp, MapPin, CreditCard, CalendarDays, RefreshCw, ShoppingBag,
} from 'lucide-react';
import api from '../lib/api';
import { rupiah } from '../lib/format';
import { paymentLabel } from './Checkout';

const statusText = {
  PENDING_PAYMENT: 'Menunggu pembayaran',
  PAID: 'Pembayaran berhasil',
  PROCESSING: 'Sedang diproses',
  SHIPPED: 'Sedang dikirim',
  COMPLETED: 'Pesanan selesai',
  CANCELLED: 'Dibatalkan',
};
const tabs = [
  { id: 'ALL', label: 'Semua' },
  { id: 'PENDING_PAYMENT', label: 'Belum bayar' },
  { id: 'PROCESSING', label: 'Diproses' },
  { id: 'SHIPPED', label: 'Dikirim' },
  { id: 'COMPLETED', label: 'Selesai' },
  { id: 'CANCELLED', label: 'Dibatalkan' },
];
const dateText = value => value
  ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' }).format(new Date(value))
  : 'Tanggal tidak tersedia';

function StatusIcon({ status }) {
  if (status === 'COMPLETED') return <CheckCircle2 size={15} />;
  if (status === 'CANCELLED') return <XCircle size={15} />;
  if (status === 'SHIPPED') return <Truck size={15} />;
  if (status === 'PENDING_PAYMENT') return <Clock3 size={15} />;
  return <PackageCheck size={15} />;
}

function OrderTimeline({ status }) {
  const stages = [
    { label: 'Pesanan dibuat', done: true },
    { label: 'Pembayaran dikonfirmasi', done: ['PAID', 'PROCESSING', 'SHIPPED', 'COMPLETED'].includes(status) },
    { label: 'Pesanan diproses', done: ['PROCESSING', 'SHIPPED', 'COMPLETED'].includes(status) },
    { label: 'Pesanan dikirim', done: ['SHIPPED', 'COMPLETED'].includes(status) },
    { label: 'Pesanan selesai', done: status === 'COMPLETED' },
  ];
  if (status === 'CANCELLED') return <div className="order-cancel-note"><XCircle size={16} /> Pesanan dibatalkan. Jika pembayaran sudah terpotong, hubungi layanan pelanggan untuk bantuan.</div>;
  return <div className="order-timeline">{stages.map((stage, index) => <div className={`timeline-step ${stage.done ? 'done' : ''}`} key={stage.label}><span className="timeline-dot">{stage.done ? <CheckCircle2 size={13} /> : index + 1}</span><span>{stage.label}</span></div>)}</div>;
}

export default function OrderHistory() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');
  const [expanded, setExpanded] = useState(null);

  const loadOrders = async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/orders');
      setOrders(data.orders || []);
    } catch (e) {
      setError(e.response?.data?.message || 'Riwayat pesanan belum dapat dimuat. Pastikan kamu sudah login.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { loadOrders(); }, []);

  const counts = useMemo(() => ({
    ALL: orders.length,
    PENDING_PAYMENT: orders.filter(o => o.status === 'PENDING_PAYMENT').length,
    PROCESSING: orders.filter(o => ['PAID', 'PROCESSING'].includes(o.status)).length,
    SHIPPED: orders.filter(o => o.status === 'SHIPPED').length,
    COMPLETED: orders.filter(o => o.status === 'COMPLETED').length,
    CANCELLED: orders.filter(o => o.status === 'CANCELLED').length,
  }), [orders]);

  const filteredOrders = useMemo(() => orders.filter(order => {
    if (activeTab === 'ALL') return true;
    if (activeTab === 'PROCESSING') return ['PAID', 'PROCESSING'].includes(order.status);
    return order.status === activeTab;
  }), [orders, activeTab]);

  return <div className="wrap page-space order-history">
    <div className="page-heading order-history-heading">
      <div><span className="eyebrow">AKUN ANDA</span><h1>Pesanan Saya</h1><p className="muted">Pantau pembayaran, proses pengemasan, hingga pesanan tiba.</p></div>
      <button className="btn btn-light order-refresh" onClick={() => loadOrders(true)} disabled={refreshing || loading}><RefreshCw size={14} className={refreshing ? 'spin' : ''} /> {refreshing ? 'Memuat...' : 'Perbarui'}</button>
    </div>

    <nav className="order-filter-tabs" aria-label="Filter status pesanan">
      {tabs.map(tab => <button key={tab.id} className={activeTab === tab.id ? 'active' : ''} onClick={() => setActiveTab(tab.id)}>{tab.label}<span>{counts[tab.id]}</span></button>)}
    </nav>

    {loading ? <div className="empty-state"><p>Memuat riwayat pesanan...</p></div>
      : error ? <div className="empty-state"><h2>Riwayat belum tersedia</h2><p>{error}</p><button className="btn btn-dark" onClick={() => loadOrders()}>Coba lagi</button><p className="muted"><Link to="/login">Masuk ke akun</Link></p></div>
      : orders.length === 0 ? <div className="empty-state"><PackageCheck size={35}/><h2>Belum ada pesanan</h2><p>Pesanan yang kamu buat akan muncul di halaman ini.</p><Link className="btn btn-dark" to="/produk">Jelajahi Parfum</Link></div>
      : filteredOrders.length === 0 ? <div className="empty-state order-empty-filter"><PackageCheck size={32}/><h2>Belum ada pesanan di kategori ini</h2><p>Coba periksa kategori status lainnya.</p><button className="btn btn-light" onClick={() => setActiveTab('ALL')}>Lihat semua pesanan</button></div>
      : <div className="order-history-list">{filteredOrders.map(order => {
        const isOpen = expanded === order.id;
        return <article className="history-card" key={order.id}>
          <div className="history-card-top">
            <div className="history-order-meta"><span className="history-label">KARASAPRIA <i>•</i> {dateText(order.createdAt)}</span><b>{order.orderNumber}</b><small><CalendarDays size={13}/>{dateText(order.createdAt)}</small></div>
            <span className={`status-pill status-${order.status?.toLowerCase()}`}><StatusIcon status={order.status}/>{statusText[order.status] || order.status}</span>
          </div>
          <div className="history-items">{(order.items || []).map(item => <div className="history-product-row" key={item.id}><span className="history-product-icon"><ShoppingBag size={19}/></span><span className="history-product-name"><b>{item.productName}</b><small>{item.volume} · {item.quantity} produk</small></span><b>{rupiah(item.price * item.quantity)}</b></div>)}</div>
          <div className="history-card-bottom"><div><span className="history-payment-label">Total pesanan</span><strong>{rupiah(order.total)}</strong></div><div className="history-actions"><button className="btn btn-light history-detail-btn" onClick={() => setExpanded(isOpen ? null : order.id)}>{isOpen ? 'Tutup detail' : 'Lihat detail'} {isOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}</button><Link to="/produk" className="btn btn-dark history-buy-btn">Beli lagi</Link></div></div>
          {isOpen && <section className="history-detail-panel">
            <h3>Detail pesanan</h3>
            <OrderTimeline status={order.status}/>
            <div className="history-detail-grid">
              <div><span><MapPin size={14}/> Alamat pengiriman</span><b>{order.shippingName || '—'}</b><p>{order.shippingPhone || '—'}<br/>{order.shippingAddress || '—'}<br/>{order.shippingCity || '—'} {order.postalCode || ''}</p></div>
              <div><span><CreditCard size={14}/> Informasi pembayaran</span><b>{paymentLabel(order.paymentMethod)}</b><p>Status: {statusText[order.status] || order.status}<br/>Kurir: {order.courier || '—'}<br/>Ongkir: {rupiah(order.shippingCost || 0)}</p></div>
            </div>
            <div className="history-detail-total"><span>Subtotal produk</span><b>{rupiah(order.subtotal || 0)}</b><span>Ongkos kirim</span><b>{rupiah(order.shippingCost || 0)}</b><strong>Total pembayaran</strong><strong>{rupiah(order.total)}</strong></div>
          </section>}
        </article>;
      })}</div>}
  </div>;
}
