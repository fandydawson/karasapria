import {useEffect,useState} from 'react';
import {useParams,Link} from 'react-router-dom';
import {ShoppingCart,Check} from 'lucide-react';
import api from '../lib/api';
import Bottle from '../components/Bottle';
import {rupiah} from '../lib/format';
import {useCart} from '../context/CartContext';
import {getProductImage} from '../lib/productImages';
export default function ProductDetail(){
  const {slug}=useParams();const [product,setProduct]=useState(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');const [volume,setVolume]=useState('100ml');const {add}=useCart();
  useEffect(()=>{let active=true;setLoading(true);api.get(`/products/${slug}`).then(r=>{if(active)setProduct(r.data.product)}).catch(e=>{if(active){setProduct(null);setError(e.response?.data?.message||'Produk tidak dapat dimuat.')}}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[slug]);
  if(loading)return <div className="wrap page-space"><p>Memuat detail produk...</p></div>;
  if(!product)return <div className="wrap page-space empty-state"><h2>Produk tidak ditemukan</h2><p>{error}</p><Link to="/produk" className="btn btn-dark">Kembali ke katalog</Link></div>;
  const image=getProductImage(product);
  return <div className="wrap page-space"><div className="breadcrumbs"><Link to="/">Beranda</Link> / <Link to="/produk">Produk</Link> / {product.name}</div><div className="detail-layout"><div className="detail-visual"><span className="eyebrow">KARASAPRIA SIGNATURE</span>{image?<img className="detail-photo" src={image} alt={`Parfum ${product.name}`}/>:<Bottle tone={product.tone||'amber'} large/>}<div className="detail-caption">EAU DE PARFUM · MADE FOR EVERY DAY</div></div><div className="detail-copy"><span className="eyebrow">{product.category?.name||'FRAGRANCE'}</span><h1>{product.name}</h1><div className="detail-rating">★★★★★ <span>4.9 · {product.reviewCount||24} ulasan</span></div><div className="detail-price">{rupiah(product.price)}</div><p>{product.description}</p><label className="field-label">PILIH VOLUME</label><div className="volume-options">{['30ml','50ml','100ml'].map(v=><button key={v} onClick={()=>setVolume(v)} className={volume===v?'selected':''}>{v}</button>)}</div><p className="stock-line">{product.stock>0?`Stok tersedia: ${product.stock}`:'Stok sedang habis'}</p><button className="btn btn-dark full-btn" disabled={product.stock<=0} onClick={()=>add(product,volume)}><ShoppingCart size={17}/> {product.stock>0?'Tambah ke Keranjang':'Stok Habis'}</button><div className="detail-assurance"><Check/> Pengemasan aman <span>·</span><Check/> Pilihan aroma berkualitas</div><div className="detail-description"><h3>Deskripsi</h3><p>{product.description}</p><h3>Karakter Aroma</h3><p>{product.notes||'Aroma hangat, elegan, dan berkarakter untuk menemani aktivitas sehari-hari maupun acara formal.'}</p><h3>Cara Pakai</h3><p>Semprotkan pada titik nadi seperti leher dan pergelangan tangan. Hindari menggosok area yang telah disemprot.</p></div></div></div></div>;
}
