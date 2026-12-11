import {useEffect,useState} from 'react';
import {useLocation,useSearchParams,Link} from 'react-router-dom';
import {CheckCircle2,RefreshCw} from 'lucide-react';
import {rupiah} from '../lib/format';
import {paymentLabel} from './Checkout';
import api from '../lib/api';

const statusText={PENDING_PAYMENT:'Menunggu pembayaran',PAID:'Dibayar',PROCESSING:'Sedang diproses',SHIPPED:'Sedang dikirim',COMPLETED:'Selesai',CANCELLED:'Dibatalkan'};

export default function OrderSuccess(){
 const {state}=useLocation();const [params]=useSearchParams();
 const orderId=state?.order?.id||params.get('order')||localStorage.getItem('kp_last_order');
 const [order,setOrder]=useState(state?.order||null);
 const [checking,setChecking]=useState(false);
 const [error,setError]=useState('');

 const syncOrder=async()=>{
  if(!orderId)return;
  setChecking(true);
  try{const {data}=await api.post(`/orders/${orderId}/sync-payment`);if(data.order)setOrder(data.order);setError('')}
  catch(e){setError(e.response?.data?.message||'Status pembayaran belum dapat diperiksa.')}
  finally{setChecking(false)}
 };

 useEffect(()=>{
  if(orderId&&!order)api.get(`/orders/${orderId}`).then(({data})=>data.order&&setOrder(data.order)).catch(()=>{});
 },[orderId]);

 useEffect(()=>{
  if(!orderId||order?.status!=='PENDING_PAYMENT')return;
  let attempts=0;
  const timer=setInterval(()=>{attempts+=1;syncOrder();if(attempts>=24)clearInterval(timer)},5000);
  return()=>clearInterval(timer);
 },[orderId,order?.status]);

 const status=order?.status;
 const notice=status==='PAID'?'Pembayaran berhasil dikonfirmasi oleh Midtrans.':status==='CANCELLED'?'Pembayaran dibatalkan atau kedaluwarsa. Stok pesanan sudah dikembalikan.':state?.paymentNotice||'Menunggu konfirmasi otomatis dari Midtrans. Halaman ini akan diperbarui sendiri.';

 return <div className="wrap page-space success-page"><div className="success-mark"><CheckCircle2 size={42}/></div><span className="eyebrow">KARASAPRIA ORDER CONFIRMATION</span><h1>Pesanan berhasil dibuat!</h1><p>Terima kasih telah memilih Karasapria. Detail pesanan Anda telah tersimpan.</p><div className="notice success-notice">{notice}</div>{order?<div className="success-card"><div><span>Nomor pesanan</span><b>{order.orderNumber}</b></div><div><span>Total pembayaran</span><b>{rupiah(order.total)}</b></div><div><span>Status</span><b className={`status-pill status-${String(status||'').toLowerCase()}`}>{statusText[status]||'Menunggu pembayaran'}</b></div><div><span>Metode pembayaran</span><b>{paymentLabel(order.paymentMethod)}</b></div></div>:<p className="muted">Silakan masuk untuk melihat riwayat pesanan.</p>}{error&&<p className="error-text">{error}</p>}<div className="success-actions">{order&&status==='PENDING_PAYMENT'&&<button className="btn btn-light" onClick={syncOrder} disabled={checking}><RefreshCw size={14} className={checking?'spin':''}/> {checking?'Memeriksa status...':'Perbarui status'}</button>}<Link to="/riwayat-pesanan" className="btn btn-dark">Lihat Riwayat Pesanan</Link><Link to="/produk" className="btn btn-light">Kembali Berbelanja</Link></div></div>;
}
