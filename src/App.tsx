import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { createListing, fetchListings, type Listing, type NewListing } from './services/listings'
import './App.css'

type Screen = 'home' | 'explore' | 'product' | 'service' | 'task' | 'checkout' | 'orders' | 'tracking' | 'sell' | 'referral'
type ListingFormType = 'Sell a Product' | 'Offer a Campus Service' | 'Post a Paid Task'
const DEFAULT_PRODUCT: Listing = { id: 'demo-product', type: 'product', title: 'TI-84 Plus CE Graphing Calculator', category: 'Tech & Gadgets', hall: 'Pentagon Hostel', price: 650, image: 'photo-1587145820266-a5951ee6f620', color: '#e9e8e1', note: 'Tested · Slide case included' }
const TRACKING_IMAGE = 'photo-1509228468518-180dd4864904'
const halls = ['Mensah Sarbah', 'Commonwealth', 'Volta Hall', 'Pentagon', 'TF Hostel']
const categories = ['All Items', 'Textbooks', 'Tech & Gadgets', 'Hair & Beauty', 'Laundry & Errands', 'Campus Tutoring']
const listingCategories: Record<ListingFormType, string[]> = {
  'Sell a Product': ['Textbooks', 'Electronics', 'Tech & Gadgets', 'Hostel Essentials', 'Fashion', 'Other'],
  'Offer a Campus Service': ['Academic Services', 'Tech Support', 'Campus Services', 'Tutoring', 'Hair & Beauty', 'Laundry & Errands'],
  'Post a Paid Task': ['Academic Help', 'Design & Tech', 'Campus Errands', 'Campus Events', 'Other'],
}
const money = (n: number) => `GH₵ ${n.toLocaleString('en-GH')}.00`
const photo = (id: string) => id.startsWith('photo-') ? `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=82` : ''

function App() {
  const [screen, setScreen] = useState<Screen>('home')
  const [filter, setFilter] = useState('All Items')
  const [products, setProducts] = useState<Listing[]>([])
  const [services, setServices] = useState<Listing[]>([])
  const [listingsLoading, setListingsLoading] = useState(true)
  const [listingsError, setListingsError] = useState('')
  const [retryListings, setRetryListings] = useState(0)
  const [favorites, setFavorites] = useState<string[]>([])
  const [cart, setCart] = useState<Listing[]>([])
  const [query, setQuery] = useState('')
  const [toast, setToast] = useState('')
  const [orderPlaced, setOrderPlaced] = useState(false)
  const [formType, setFormType] = useState<ListingFormType>('Sell a Product')
  const [isPublishing, setIsPublishing] = useState(false)
  const [publishError, setPublishError] = useState('')
  const [orderTab, setOrderTab] = useState('All Orders')
  const [saved, setSaved] = useState(false)
  const [liked, setLiked] = useState(false)
  const [item, setItem] = useState<Listing>(DEFAULT_PRODUCT)
  const [promo, setPromo] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([
      fetchListings({ type: 'product' }, controller.signal),
      fetchListings({ type: 'service' }, controller.signal),
    ]).then(([loadedProducts, loadedServices]) => {
      setProducts(loadedProducts)
      setServices(loadedServices)
    }).catch(error => {
      if (!controller.signal.aborted) {
        setListingsError(error instanceof Error ? error.message : 'Could not load marketplace listings.')
      }
    }).finally(() => {
      if (!controller.signal.aborted) setListingsLoading(false)
    })

    return () => controller.abort()
  }, [retryListings])

  const showToast = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2400) }
  const retryMarketplace = () => {
    setListingsLoading(true)
    setListingsError('')
    setRetryListings(value => value + 1)
  }
  const go = (next: Screen) => { setScreen(next); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const openProduct = (listing: Listing, target: Screen = 'product') => { setItem(listing); go(target) }
  const toggleFavorite = (id: string) => setFavorites(current => current.includes(id) ? current.filter(v => v !== id) : [...current, id])
  const publishListing = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const type: NewListing['type'] = formType === 'Sell a Product' ? 'product' : formType === 'Offer a Campus Service' ? 'service' : 'task'
    const input: NewListing = {
      type,
      title: String(values.get('title') ?? '').trim(),
      category: String(values.get('category') ?? '').trim(),
      hall: String(values.get('hall') ?? '').trim(),
      price: Number(values.get('price')),
      description: String(values.get('description') ?? '').trim(),
    }

    setIsPublishing(true)
    setPublishError('')
    try {
      const created = await createListing(input)
      if (created.type === 'product') setProducts(current => [created, ...current])
      if (created.type === 'service') setServices(current => [created, ...current])
      form.reset()
      showToast('Listing published successfully')
      if (created.type === 'product' || created.type === 'service') go('explore')
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : 'Could not publish your listing. Please try again.')
    } finally {
      setIsPublishing(false)
    }
  }
  const visibleProducts = useMemo(() => products.filter(p => (filter === 'All Items' || filter === 'Hair & Beauty' || filter === 'Laundry & Errands' || filter === 'Campus Tutoring' || p.category === filter) && `${p.title} ${p.hall} ${p.category}`.toLowerCase().includes(query.toLowerCase())), [products, filter, query])
  const listingState = listingsLoading
    ? <div className="data-state" role="status">Loading marketplace listings…</div>
    : listingsError
      ? <div className="data-state error-state" role="alert"><span>{listingsError}</span><button onClick={retryMarketplace}>Try again</button></div>
      : null
  const subtotal = cart.reduce((sum, p) => sum + p.price, 0)

  const nav = <nav className="bottom-nav">{([['home','⌂','Home'],['explore','⌕','Explore'],['sell','＋','Sell / Offer'],['orders','▤','My Orders'],['referral','♙','Profile']] as [Screen,string,string][]).map(([id, icon, label]) => <button key={id} className={screen === id || (id === 'explore' && ['product','service','task'].includes(screen)) ? 'nav-item active' : 'nav-item'} onClick={() => go(id)}><span className="nav-icon">{icon}</span><span>{label}</span></button>)}</nav>
  const header = (title: string, back = false) => <header className="topbar">{back && <button className="icon-btn" onClick={() => go('explore')}>←</button>}<div className="brand">{title === 'Agora' ? <><span className="brand-mark">a</span><span>Agora</span></> : <span className="page-title">{title}</span>}</div><div className="top-actions"><button className="icon-btn" aria-label="Search" onClick={() => go('explore')}>⌕</button><button className="icon-btn notification" aria-label="Notifications" onClick={() => showToast('You’re all caught up')}>♧<i /></button></div></header>
  const listingCard = (p: Listing, index: number) => <article className="listing-card" key={p.id} onClick={() => openProduct(p, p.type === 'service' ? 'service' : 'product')}><div className="listing-image" style={{ backgroundColor: p.color, backgroundImage: photo(p.image) ? `url(${photo(p.image)})` : undefined }}><span className="verified-tag">✓ Verified</span><button className={`heart ${favorites.includes(p.id) ? 'hearted' : ''}`} onClick={e => { e.stopPropagation(); toggleFavorite(p.id) }}>{favorites.includes(p.id) ? '♥' : '♡'}</button></div><div className="listing-copy"><div className="listing-title">{p.title}</div><div className="listing-meta">{p.category} · {p.hall}</div><div className="listing-note">{p.note}</div><div className="listing-bottom"><strong>{money(p.price)}</strong><span>★ 4.{9 - (index % 3)}</span></div></div></article>
  const sectionHead = (title: string, action: string, onClick: () => void) => <div className="section-head"><div><h2>{title}</h2></div><button className="text-action" onClick={onClick}>{action} <span>›</span></button></div>
  const serviceCard = (p: Listing, index: number) => <article className="service-card" key={p.title} onClick={() => openProduct(p, 'service')}><div className="service-image" style={{ backgroundColor: p.color, backgroundImage: photo(p.image) ? `url(${photo(p.image)})` : undefined }} /><div className="service-copy"><span className="eyebrow">{p.category}</span><h3>{p.title}</h3><p>{p.hall} · 4.{9-index} · {index === 0 ? '24hr turnaround' : 'Available today'}</p><strong>{money(p.price)}{index === 1 ? '/hr' : ''}</strong></div><span className="service-arrow">↗</span></article>

  return <div className="app-frame">{header(screen === 'home' ? 'Agora' : ({ explore:'Explore', product:'Product Details', service:'Service Details', task:'Task Details', checkout:'Delivery Checkout', orders:'My Orders', tracking:'Order Tracking', sell:'Sell / Offer', referral:'Referral Program' } as Record<Screen,string>)[screen], ['product','service','task','checkout','tracking'].includes(screen))}<main className="page">
    {screen === 'home' && <>
      <div className="welcome"><span className="campus-tag"><span className="green-dot"/> UNIVERSITY OF GHANA · LEGON</span><h1>Find your next<br/><em>campus essential.</em></h1><p>A better way to buy, sell and get things done on campus.</p></div>
      <button className="searchbox" onClick={() => go('explore')}><span>⌕</span><span>Search products, services, halls...</span><kbd>⌘ K</kbd></button>
      <div className="campus-banner"><div><span className="eyebrow light">MADE FOR LEGON</span><h2>Your campus.<br/>Your marketplace.</h2><p>Trusted student vendors, right around the corner.</p><button onClick={() => go('explore')}>Explore marketplace <span>→</span></button></div><div className="banner-orb">K</div></div>
      <div className="category-grid">{[['▤','Popular Textbooks','140 items'],['⌘','Tech & Gadgets','85 items'],['⌂','Hostel Living','62 items']].map(([icon,name,count],i)=><button className="category-tile" key={name} onClick={() => {setFilter(i===0?'Textbooks':i===1?'Tech & Gadgets':'All Items');go('explore')}}><span className="category-icon">{icon}</span><b>{name}</b><small>{count}</small><span className="tile-arrow">↗</span></button>)}</div>
      <div className="quick-tabs">{['All Products','Services','Tasks','Referrals'].map((v,i)=><button key={v} onClick={() => i===1?go('service'):i===2?go('task'):i===3?go('referral'):go('explore')}>{v}</button>)}</div>
      {sectionHead('Trending Products','See all →',()=>go('explore'))}{listingState}{!listingState&&<div className="product-grid">{products.slice(0,4).map(listingCard)}</div>}
      {sectionHead('Student Services & Tasks','View all →',()=>go('explore'))}{!listingsLoading&&!listingsError&&<div className="service-list">{services.map(serviceCard)}</div>}
      <button className="refer-strip" onClick={() => go('referral')}><span className="refer-icon">↗</span><span><b>Invite vendors. Earn on every order.</b><small>See how Agora referrals work</small></span><span>→</span></button>
    </>}
    {screen === 'explore' && <>
      <div className="explore-intro"><span className="eyebrow">THE CAMPUS MARKETPLACE</span><h1>Explore Legon</h1><p>Discover trusted finds from students near you.</p></div>
      <label className="searchbox search-input"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="What are you looking for?"/><button onClick={()=>showToast('Filters are up to date')}>☷</button></label>
      <div className="hall-heading"><h2>Browse by Hall & Hostel</h2><button className="text-action" onClick={()=>showToast('Showing all campus halls')}>See all →</button></div><div className="hall-row">{halls.map((hall,i)=><button key={hall} className="hall-chip" onClick={()=>{setQuery(hall);}}><span className={`hall-avatar hall-${i}`}>{hall.slice(0,1)}</span><b>{hall}</b><small>{[34,28,19,51,22][i]} vendors</small></button>)}</div>
      <div className="category-pills">{categories.map(c=><button key={c} className={filter===c?'selected':''} onClick={()=>setFilter(c)}>{c}</button>)}</div>
      <div className="results-head"><b>{visibleProducts.length ? `${visibleProducts.length} results` : 'No matching listings'}</b><button onClick={()=>showToast('Sorted by most relevant')}>Most Relevant⌄</button></div>
      {listingState}{!listingState&&<div className="product-grid">{visibleProducts.map(listingCard)}</div>}
      {sectionHead('Campus Services','See all →',()=>go('service'))}{!listingsLoading&&!listingsError&&<div className="service-list">{services.map(serviceCard)}</div>}
    </>}
    {['product','service','task'].includes(screen) && <>
      <div className="detail-hero" style={{backgroundColor:item.color,backgroundImage:photo(item.image)?`url(${photo(item.image)})`:undefined}}><span className="eyebrow detail-label">{screen==='product'?item.category:screen==='service'?'VERIFIED UG STUDENT SERVICE PROVIDER':'DESIGN & TECH · OPEN TASK'}</span><div className="detail-controls"><button className="round-control" onClick={()=>setLiked(!liked)}>{liked?'♥':'♡'}</button><button className="round-control" onClick={()=>showToast('Link copied to clipboard')}>↗</button></div></div>
      <div className="detail-heading"><div><h1>{screen==='task'?'Legon Campus Map Vectorization':screen==='service'?'Professional Graphic Design & Brand Kits':item.title}</h1><p>⌖ {screen==='task'?'Balme Library Study Hub':item.hall+', Legon'} <span>·</span> <b>★ 4.9</b> <span>·</span> 18 reviews</p></div><div className="price-large">{money(screen==='task'?250:screen==='service'?150:item.price)}{screen==='service'&&<small> starting</small>}</div></div>
      <div className="trust-row"><span>✓ Verified student vendor</span><span>◈ Escrow protected</span></div>
      <div className="detail-box"><div className="box-title">{screen==='task'?'Task Specifications':screen==='service'?'Service Specifications':'Product Specifications'}</div>{(screen==='task'?[['Campus Location','Balme Library Study Hub'],['Task Poster','Abena Ofori · Business Dept'],['Required Skills','Adobe Illustrator, Figma'],['Submission Format','Vector SVG & PDF bundle'],['Deadline','3 days']]:screen==='service'?[['Delivery Time','2 business days'],['Revisions','3 rounds included'],['File Formats','AI, EPS, PDF, PNG, SVG'],['Location','Balme Library, Legon']]:[['Condition','Slightly used'],['Brand','Texas Instruments'],['Model','TI-84 Plus CE'],['Location',item.hall+', Legon'],['Accessories','Slide case & USB cable'],['Warranty','48-hour campus escrow']]).map(([k,v])=><div className="spec-row" key={k}><span>{k}</span><b>{v}</b></div>)}</div>
      <div className="detail-box description"><div className="box-title">{screen==='task'?'Project Brief & Deliverables':screen==='service'?'What You Get':'Item Description'}</div><p>{screen==='task'?'Create a clean, vector-based SVG map highlighting lecture halls, residential halls and food courts around the University of Ghana campus.':screen==='service'?'Get professional, eye-catching flyers, social media banners and complete brand identity kits tailored for student entrepreneurs, campus societies and local businesses in Legon.':'Fully tested and ready for your next semester. Includes everything you need, with convenient meetup points around campus.'}</p>{['Campus-verified student','Meet at a public campus location','Protected by Agora escrow'].map(t=><div className="check-line" key={t}>✓ <span>{t}</span></div>)}</div>
      {sectionHead('Similar Campus Deals','See all →',()=>go('explore'))}<div className="product-grid">{products.slice(1,3).map(listingCard)}</div>
      <div className="sticky-action"><button className="button-primary" onClick={()=>screen==='task'?showToast('Task application started'):screen==='service'?showToast('Booking request sent'):go('checkout')}>{screen==='task'?'Submit an Offer':screen==='service'?'Book Service · '+money(150):'Arrange Delivery or Pickup'}</button><button className="cart-button" onClick={()=>{setCart(c=>[...c,item]);showToast('Added to your cart')}}>＋</button></div>
    </>}
    {screen === 'checkout' && <>
      <div className="stepper"><span className="done">✓ Cart</span><i/><span className="current">2 Delivery</span><i/><span>3 Payment</span></div><h1 className="screen-heading">Delivery & Pickup Details</h1>
      <div className="form-card"><label className="field-label">Campus Hall / Residence<select defaultValue="Evandy Hostel, Room B204"><option>Evandy Hostel, Room B204</option><option>Mensah Sarbah Hall, Main</option><option>Volta Hall, Annex</option><option>Pentagon Hostel, Block B</option></select><small>Provide an accurate hall name for smooth dispatch.</small></label><label className="field-label">Contact Phone Number<div className="phone-input"><span>🇬🇭 +233</span><input type="tel" placeholder="24 000 0000"/></div><small>Vendor or courier will call upon arrival.</small></label><div className="field-label">Delivery Time Preference{['As soon as possible','Today, 4:00 PM – 6:00 PM','Tomorrow morning, 9:00 AM'].map((t,i)=><label className="radio-row" key={t}><input type="radio" name="delivery" defaultChecked={!i}/><span>{t}</span>{!i&&<small>30 mins</small>}</label>)}</div><label className="field-label">Delivery Instructions <span className="muted">Optional</span><textarea placeholder="Notes for your student courier..." rows={3}/></label><label className="save-row"><input type="checkbox" defaultChecked/> Save delivery info for next time</label></div>
      <div className="detail-box order-summary"><div className="box-title">Order Summary <span>{cart.length} items</span></div>{cart.map((p,i)=><div className="cart-line" key={`${p.title}-${i}`}><div className="mini-photo" style={{backgroundColor:p.color,backgroundImage:photo(p.image)?`url(${photo(p.image)})`:undefined}}/><div><b>{p.title}</b><small>Qty: 1 · {p.note.split('·')[0]}</small></div><strong>{money(p.price)}</strong></div>)}<div className="totals"><div><span>Subtotal</span><b>{money(subtotal)}</b></div><div><span>Delivery Fee</span><b>GH₵ 15.00</b></div><div><span>Service Fee</span><b>GH₵ 5.00</b></div>{promo&&<div className="discount-line"><span>Promo applied</span><b>− GH₵ 10.00</b></div>}<div className="total-line"><b>Total</b><strong>{money(subtotal+20-(promo?10:0))}</strong></div></div><div className="promo-row"><input value={promo} onChange={e=>setPromo(e.target.value)} placeholder="Apply promo code"/><button onClick={()=>{if(promo)showToast('Promo code applied');else showToast('Enter a promo code first')}}>Apply</button></div></div>
      <div className="escrow-note"><span>◈</span><div><b>Escrow Protected</b><small>Your payment is held safely until you confirm your order.</small></div><b>{money(subtotal+20-(promo?10:0))}</b></div><div className="sticky-action"><button className="button-primary" onClick={()=>{setOrderPlaced(true);go('tracking')}}>Confirm Order <span>→</span></button></div>
    </>}
    {screen === 'tracking' && <>
      <div className="tracking-ref">ORDER REFERENCE <b>#GH-2026-8942</b></div><div className="tracking-card"><div className="tracking-top"><span className="status-badge">● Out for delivery</span><button onClick={()=>showToast('Order details copied')}>↗</button></div><div className="track-item"><div className="mini-photo large" style={{backgroundImage:photo(TRACKING_IMAGE)?`url(${photo(TRACKING_IMAGE)})`:undefined}}/><div><b>{orderPlaced?'Your order is confirmed':'Wireless Noise-Cancelling Earbuds'}</b><small>Qty: 1 · Legon Campus Store</small><strong>GH₵ 340.00</strong></div></div><div className="vendor-row"><div className="avatar">KM</div><span><b>Kofi Mensah</b><small>Verified Student Vendor</small></span><button onClick={()=>showToast('Calling vendor…')}>☎</button><button onClick={()=>showToast('Opening chat…')}>☏</button></div></div>
      <div className="timeline-card"><div className="box-title">Order Timeline</div>{['Order placed · 10:14 AM','Payment confirmed · 10:16 AM (Mobile Money)','Vendor accepted · 10:20 AM','Processing · 10:45 AM','Ready for dispatch · 11:00 AM','Out for delivery · 11:15 AM'].map((t,i)=><div className={`timeline-row ${i===5?'live':''}`} key={t}><div className="timeline-mark">{i<5?'✓':<span/>}</div><div><b>{t.split(' · ')[0]}</b><small>Dec 5, 2026 · {t.split(' · ')[1]}</small>{i===5&&<small>Assigned to Delivery Rider · Yaw</small>}</div></div>)}</div><div className="arrival-card"><div><small>ESTIMATED ARRIVAL</small><b>~11:45 AM</b><span>Mensah Sarbah Hall</span></div><div className="map-illustration">⌖<span>●</span><i>⌂</i></div></div><div className="tracking-buttons"><button className="button-primary" onClick={()=>showToast('You can confirm once the order arrives')}>Confirm Product Received</button><button className="button-secondary" onClick={()=>showToast('Issue report form opened')}>Report an Issue</button></div>
    </>}
    {screen === 'orders' && <>
      <div className="orders-title"><div><span className="eyebrow">YOUR CAMPUS ACTIVITY</span><h1>My Orders</h1></div><button className="icon-btn">⌕</button></div><div className="stats-row"><div><small>Active Orders</small><b>GH₵ 340.00</b><span>↗ 18% this week</span></div><div><small>Completed Projects</small><b>12</b><span>↗ 3 this month</span></div></div>
      <div className="category-pills order-tabs">{['All Orders','Products','Services','Tasks'].map(t=><button key={t} className={orderTab===t?'selected':''} onClick={()=>setOrderTab(t)}>{t}</button>)}</div>
      <div className="priority-card"><div className="priority-top"><span className="status-badge">● Priority delivery</span><button onClick={()=>go('tracking')}>Track rider →</button></div><h2>HP Pavilion 15 Core i5 Laptop</h2><p>Rider assigned · En route from Central Cafeteria</p><div className="priority-bottom"><span>Total price <b>GH₵ 2,850.00</b></span><span>Est. arrival <b>15 mins</b></span></div><button className="meet-note" onClick={()=>go('tracking')}>Meet rider at Mensah Hall main entrance with student ID <b>→</b></button></div>
      <div className="section-head"><h2>Active & Upcoming</h2><span className="count-pill">8</span></div><div className="order-list">{[['TI-84 Plus CE Graphing Calculator','Yaw Boateng · GH₵ 450.00 · Volta Hall','In Transit','product'],['Engineering Mathematics Tutoring','Abena Serwaa · GH₵ 80.00/hr · CCB Room 204','Scheduled','service'],['Organic Chemistry Lab Coat','Ama Frimpong · GH₵ 95.00 · Akuafo Hall Annex','Ready','product'],['Hostel Room Deep Cleaning','Kwesi Appiah · GH₵ 120.00 · Legon Hall Block C','Pending','service']].map(([title,meta,status],i)=><button className="order-row" key={title} onClick={()=>go('tracking')}><div className={`order-thumb tone-${i}`}>{['▦','✎','＋','⌂'][i]}</div><span><b>{title}</b><small>{meta}</small></span><span className={`order-status status-${i}`}>{status}</span></button>)}</div>
      <div className="section-head past-heading"><h2>Completed & Past Orders</h2><button className="text-action" onClick={()=>showToast('Showing all completed orders')}>See all →</button></div><p className="muted body-note">Completed orders include vendor earnings and buyer reviews.</p><div className="order-list">{[['Anker 20000mAh Power Bank','Kofi Boateng · GH₵ 220.00 · Dec 2, 2026'],['Graphic Design for UG SRC Flyer','Akwasi Mensah · GH₵ 150.00 · Nov 28, 2026'],['Barbering Home Service','Nii Armah · GH₵ 50.00 · Evandy Hostel'],['MacBook Air M1 Charger','Esi Forson · GH₵ 380.00 · Balme Library']].map(([title,meta],i)=><div className="order-row past-row" key={title}><div className={`order-thumb tone-${i}`}>{['▣','✎','✂','⌘'][i]}</div><span><b>{title}</b><small>{meta}</small></span><span className="order-status completed">Completed</span></div>)}</div>
    </>}
    {screen === 'sell' && <>
      <div className="sell-intro"><span className="eyebrow">SELL ON AGORA</span><h1>Give it a new<br/><em>campus life.</em></h1><p>List an item, share a skill or post a paid task for the Legon community.</p></div>
      <div className="sell-topline"><h2>Listing Details</h2><button onClick={()=>showToast(saved?'Draft saved':'No drafts yet')}>Drafts <span>{saved?'1':'0'}</span></button></div>
      <form className="form-card listing-form" onSubmit={publishListing}>
        <label className="field-label">Listing Type<div className="type-options">{(['Sell a Product','Offer a Campus Service','Post a Paid Task'] as ListingFormType[]).map((t,i)=><button type="button" className={formType===t?'chosen':''} onClick={()=>setFormType(t)} key={t}><span>{['▦','✳','✎'][i]}</span>{t}</button>)}</div><small>Choose what you want to offer to the campus community.</small></label>
        <label className="field-label">Item or Task Title<input name="title" required minLength={3} maxLength={100} placeholder="Be clear and specific"/></label>
        <label className="field-label">Category<select key={formType} name="category" defaultValue={listingCategories[formType][0]} required>{listingCategories[formType].map(category=><option key={category}>{category}</option>)}</select></label>
        <div className="two-fields"><label className="field-label">{formType==='Sell a Product'?'Price':'Budget'}<div className="money-input"><span>GH₵</span><input name="price" type="number" min="0.01" max="1000000" step="0.01" placeholder="0.00" required/></div></label><label className="field-label">Campus Location<select name="hall" defaultValue="" required><option value="" disabled>Select a hall</option>{halls.map(h=><option key={h}>{h}</option>)}</select></label></div>
        <label className="field-label">Description<textarea name="description" rows={4} minLength={10} maxLength={1500} required placeholder="Share the details students should know..."/></label>
        <div className="field-label">Photos<button type="button" className="upload-box" onClick={()=>showToast('Photo uploads will be connected in a later step')}><span>＋</span><b>Photo upload is coming next</b><small>Publishing works now; images will be added separately.</small></button></div>
        <label className="save-row"><input type="checkbox" required/> I confirm this listing follows Agora campus safety guidelines</label>
        <div className="publish-estimate"><span>Estimated listing fee</span><b>GH₵ 0.00</b></div>
        {publishError&&<div className="data-state error-state" role="alert">{publishError}</div>}
        <div className="form-actions"><button type="button" className="button-secondary" onClick={()=>{setSaved(true);showToast('Draft saved')}}>♧ Save as Draft</button><button className="button-primary" type="submit" disabled={isPublishing}>{isPublishing?'Publishing…':'Publish Listing →'}</button></div>
      </form>
    </>}
    {screen === 'referral' && <>
      <div className="referral-top"><span className="eyebrow light">AGORA CAMPUS PARTNER</span><span className="hall-bonus">✦ Legon Hall Bonus</span><h1>Share the good.<br/><em>Earn together.</em></h1><p>Refer student vendors and earn a commission when they make a sale.</p><div className="bonus-callout">✨ <span>Mensah Sarbah & Volta Hall vendors earn an extra <b>2% this weekend.</b></span></div></div>
      <div className="referral-card"><span className="referral-glyph">↗</span><span className="eyebrow">YOUR CAMPUS LINK</span><h2>Refer Vendors,<br/>Earn GH₵ Daily</h2><p>Share your unique Agora link with student vendors around Legon. Earn <b>5% commission</b> on every completed order.</p><div className="ref-link">agora.app/r/kofi-legon-24 <button onClick={()=>{navigator.clipboard?.writeText('https://agora.app/r/kofi-legon-24');showToast('Referral link copied')}}>▢ Copy</button></div></div>
      <div className="referral-stats"><div><small>Total Earned</small><b>GH₵ 1,420</b><span>↗ 18%</span></div><div><small>Active Vendors</small><b>14 Peers</b><span>↗ +3 this week</span></div><div><small>Conversion</small><b>64.2%</b><span>↗ +5.4%</span></div><div><small>Pending Payouts</small><b>GH₵ 340</b><span>Ready to withdraw</span></div></div><div className="rank-strip"><span>🏆</span><div><b>Referral Rank #3</b><small>You're in the top 5% of Legon referrers</small></div><span>↗</span></div>
      {sectionHead('How Campus Referrals Work','',()=>{})}<p className="muted">Three simple steps to build your campus side income.</p><div className="steps-grid">{[['01','Share your link','Send your personalized link to vendors across Legon halls.'],['02','Vendor registers','Your peer sets up a student store and lists their offers.'],['03','Earn commissions','Collect rewards when customers complete an order.']].map(([n,t,d])=><div className="step-card" key={n}><b>{n}</b><h3>{t}</h3><p>{d}</p></div>)}</div>
    </>}
  </main>{nav}{cart.length>0&&screen!=='checkout'&&<button className="cart-fab" onClick={()=>go('checkout')}>▢ <span>{cart.length}</span></button>}{toast&&<div className="toast">✓ {toast}</div>}</div>
}

export default App
