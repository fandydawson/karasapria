import {Link} from 'react-router-dom';
import {ArrowUpRight,ShieldCheck,Clock3,PackageCheck} from 'lucide-react';
import {useEffect,useState} from 'react';
import api from '../lib/api';
import ProductCard from '../components/ProductCard';
import SectionTitle from '../components/SectionTitle';
import {categoryImages} from '../lib/productImages';

const categories=[['Woody','Aroma kayu yang hangat','woody'],['Fresh','Segar dan energik','fresh'],['Oriental','Kaya rempah dan misterius','oriental'],['Sporty','Ringan untuk aktivitas','sporty']];
export default function Home(){
  const [products,setProducts]=useState([]); const [loading,setLoading]=useState(true); const [error,setError]=useState('');
  useEffect(()=>{let active=true;api.get('/products?limit=4&featured=true').then(r=>{if(active)setProducts(r.data.products||[])}).catch(()=>{if(active)setError('Katalog belum dapat dimuat. Pastikan backend aktif dan data produk tersedia.')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[]);
  return <>
    <section className="hero wrap">
      <div className="hero-copy"><span className="eyebrow">KARASAPRIA — SIGNATURE COLLECTION</span><h1>Wangi Seharian<br/>dan Siap <em>Taklukkan Hari.</em></h1><p>Temukan parfum favorit dengan karakter aroma yang kuat, elegan, dan menemani setiap langkah.</p><Link to="/produk" className="btn btn-dark">Lihat Koleksi <ArrowUpRight size={17}/></Link><div className="hero-note">DISCOVER YOUR SIGNATURE SCENT <span>01 / 04</span></div></div>
      <div className="hero-art hero-banner"><img src="/images/beranda.png" alt="Koleksi parfum Karasapria" fetchPriority="high"/><span className="hero-stamp">K<small>PARFUM<br/>PRIA</small></span></div>
    </section>
    <section className="benefits wrap"><div><ShieldCheck/><b>Konsentrat pilihan</b><span>Formula aroma berkualitas</span></div><div><Clock3/><b>Longevity hingga 14 jam</b><span>Dirancang untuk aktivitas harian</span></div><div><PackageCheck/><b>Garansi pengiriman</b><span>Pengemasan aman dan rapi</span></div></section>
    <section className="wrap section-block"><SectionTitle eyebrow="TEMUKAN KARAKTER" title="Kategori Populer" description="Pilih karakter aroma yang paling menggambarkan diri Anda."/><div className="category-grid">{categories.map(([name,desc,key],i)=><Link key={key} to={`/produk?kategori=${key}`} className={`category-tile category-photo ${key}`} style={{backgroundImage:`linear-gradient(180deg,rgba(0,0,0,.04),rgba(0,0,0,.7)),url(${categoryImages[key]})`}}><span>0{i+1}</span><div><h3>{name}</h3><p>{desc}</p></div><ArrowUpRight/></Link>)}</div></section>
    <section className="wrap section-block"><div className="section-heading-row"><SectionTitle eyebrow="PILIHAN KURATOR" title="Best Seller" description="Koleksi favorit untuk menemani setiap momen."/><Link to="/produk" className="under-link">Lihat semua produk <ArrowUpRight size={16}/></Link></div>
      {loading?<p className="muted">Memuat koleksi parfum...</p>:error?<div className="empty-state"><h3>Katalog belum tersedia</h3><p>{error}</p><Link to="/produk" className="btn btn-dark">Buka katalog</Link></div>:products.length?<div className="product-grid">{products.map(p=><ProductCard key={p.id} product={p}/>)}</div>:<div className="empty-state"><h3>Belum ada produk unggulan</h3><p>Produk akan ditampilkan di sini setelah admin menandainya sebagai unggulan.</p><Link to="/produk" className="btn btn-dark">Lihat semua produk</Link></div>}
    </section>
    <section className="story-band"><div className="wrap story-inner"><div><span className="eyebrow">THE KARASAPRIA STANDARD</span><h2>Karakter kuat.<br/><em>Jejak yang berkesan.</em></h2><p>Wewangian bukan sekadar pelengkap. Ia adalah bagian dari cerita dan karakter yang Anda bawa.</p><Link to="/tentang" className="btn btn-outline">Kenali Karasapria <ArrowUpRight size={16}/></Link></div><div className="story-image"><img src="/images/beranda.png" alt="Koleksi signature Karasapria" loading="lazy"/></div></div></section>
  </>;
}
