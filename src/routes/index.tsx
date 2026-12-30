import { createFileRoute, Link, useRouter } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useState, useEffect } from 'react';
import { useSuspenseQuery, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, ArrowRight, Search, KeyRound, Plus, Leaf, Heart, Sofa, Shirt, Headphones, BookOpen, Bike, Shapes, SlidersHorizontal, X, Mail, Pencil, Trash2, LogOut, Check, PackageOpen, Instagram, Play } from 'lucide-react';
import { z } from 'zod';
import { catalogOptions } from '@/lib/catalog-query';
import { categories, money, type Listing } from '@/lib/listings';
import { getAccess, lockOwner } from '@/lib/access.functions';
import { deleteListing } from '@/lib/listings.functions';
import { OwnerLogin, ListingEditor } from '@/components/owner-panel';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import hero from '@/assets/grajtypl-tech.asset.json';
import logo from '@/assets/grajtypl-logo.asset.json';
const siteUrl = 'https://key-to-secondlife.lovable.app/';
const pageTitle = 'Grajtypl — używane rzeczy, elektronika i ubrania';
const pageDescription = 'Odkryj używane rzeczy w Grajtypl: elektronikę, ubrania i przedmioty do domu. Sprawdź zdjęcia, ceny i stan, a następnie skontaktuj się w sprawie zakupu.';
const searchSchema = z.object({q:z.string().default('').catch(''),category:z.string().default('Wszystkie').catch('Wszystkie'),sort:z.string().default('newest').catch('newest'),page:z.number().default(1).catch(1)});
export const Route = createFileRoute('/')({
  validateSearch:searchSchema,
  loaderDeps:({search}) => search,
  loader:({context,deps}) => context.queryClient.ensureQueryData(catalogOptions(deps)),
  head:({loaderData}) => ({
    meta:[
      {title:pageTitle},
      {name:'description',content:pageDescription},
      {name:'robots',content:loaderData ? 'index, follow, max-image-preview:large' : 'noindex, follow'},
      {property:'og:title',content:pageTitle},
      {property:'og:description',content:pageDescription},
      {property:'og:type',content:'website'},
      {property:'og:site_name',content:'Grajtypl'},
      {property:'og:locale',content:'pl_PL'},
      {property:'og:url',content:siteUrl},
      {name:'twitter:card',content:'summary_large_image'},
      {name:'twitter:title',content:pageTitle},
      {name:'twitter:description',content:pageDescription},
    ],
    links:[{rel:'canonical',href:siteUrl}],
    scripts:loaderData ? [{type:'application/ld+json',children:JSON.stringify({
      '@context':'https://schema.org',
      '@graph':[
        {'@type':'WebSite','@id':`${siteUrl}#website`,url:siteUrl,name:'Grajtypl',description:pageDescription,inLanguage:'pl-PL',publisher:{'@id':`${siteUrl}#organization`}},
        {'@type':'Organization','@id':`${siteUrl}#organization`,name:'Grajtypl',url:siteUrl,sameAs:['https://www.instagram.com/grajtypl/']},
        {'@type':'CollectionPage','@id':`${siteUrl}#catalog`,url:siteUrl,name:pageTitle,description:pageDescription,inLanguage:'pl-PL',isPartOf:{'@id':`${siteUrl}#website`}},
      ],
    })}] : [],
  }),
  errorComponent:({reset}) => {const router = useRouter(); return <div className="page-error"><h1 className="serif">Nie udało się wczytać rzeczy.</h1><p>Sprawdź połączenie i spróbuj ponownie.</p><button className="solid-button" onClick={() => {void router.invalidate();reset();}}>Spróbuj ponownie</button></div>;},
  notFoundComponent:() => <p>Nie znaleziono strony.</p>,
  component:Index,
});
const categoryIcons = [Shapes,Sofa,Shirt,Headphones,BookOpen,Bike,Shapes];
function Index() {
  const filters = Route.useSearch(); const navigate = Route.useNavigate();
  const {data:catalog} = useSuspenseQuery({...catalogOptions(filters),initialData:Route.useLoaderData()});
  const [showReel,setShowReel] = useState(false);
  const [hydrated,setHydrated] = useState(false); useEffect(() => setHydrated(true),[]);
  const accessFn = useServerFn(getAccess);
  const access = useQuery({queryKey:['access'],queryFn:() => accessFn(),enabled:hydrated,staleTime:0});
  const owner = access.data?.unlocked ?? false;
  const [login,setLogin] = useState(false); const [editor,setEditor] = useState<{item:Listing|null}|null>(null); const [detail,setDetail] = useState<Listing|null>(null); const [remove,setRemove] = useState<Listing|null>(null);
  const [searchText,setSearchText] = useState(filters.q); useEffect(() => setSearchText(filters.q),[filters.q]);
  const client = useQueryClient(); const lock = useServerFn(lockOwner); const del = useServerFn(deleteListing);
  const logout = useMutation({mutationFn:lock,onSuccess:() => client.invalidateQueries({queryKey:['access']})});
  const deletion = useMutation({mutationFn:del,onSuccess:async () => {await client.invalidateQueries({queryKey:['listings']});setRemove(null);setDetail(null);}});
  function add() {if(owner) setEditor({item:null}); else setLogin(true);}
  function setFilter(category:string) {void navigate({search:prev => ({...prev,category,page:1})});}
  return <div className="site-shell">
    <header className="site-header wrap"><Link to="/" className="wordmark grajtypl-brand" aria-label="Grajtypl — strona główna"><img src={logo.url} alt="Logo Grajtypl" width={64} height={64}/><span>Grajtypl</span></Link><nav aria-label="Nawigacja główna"><a className="active-link" href="#rzeczy">Przeglądaj rzeczy</a><a href="#jak-to-dziala">Jak to działa</a></nav><div className="header-actions">{owner ? <button className="access-button" onClick={() => logout.mutate({})}><LogOut size={16}/> Wyloguj</button> : <button className="access-button" onClick={() => setLogin(true)}><KeyRound size={16}/> Dostęp właściciela</button>}<button className="solid-button small" onClick={add}><Plus size={17}/> Dodaj rzecz</button></div></header>
    <main><section className="hero-section wrap"><div className="hero-copy"><div className="eyebrow"><span/> GRAJTYPL · NOWY SEZON, TEN SAM KLASYK</div><h1>Drugie życie?<br/><em>Raczej drugi sezon.</em></h1><p>Moje używane rzeczy szukają nowego domu.<br className="desktop-break"/> Znajdź coś dla siebie i daj im drugie życie.</p><a className="solid-button hero-cta" href="#rzeczy">Zobacz rzeczy <ArrowUpRight size={19}/></a><div className="hero-note"><span className="note-leaf"><Leaf size={16}/></span> Dobry wybór dla Ciebie. Lepszy dla planety.</div></div><div className="hero-image"><img src={hero.url} alt="Srebrne słuchawki AirPods Max i niebieski iPhone na szklanym podwyższeniu" width={1472} height={1104} fetchPriority="high"/><div className="image-tag"><Heart size={16}/><span>Gotowe na drugi sezon.</span></div><span className="hero-image-caption">DOBRY SPRZĘT. NOWY ROZDZIAŁ.</span></div></section>
    <div className="values-bar wrap"><span><Leaf size={18}/> Drugie życie zamiast wyrzucania</span><span><Heart size={18}/> Rzeczy od osoby, nie od sklepu</span><span><Mail size={18}/> Bezpośredni kontakt w sprawie zakupu</span></div>
    <section className="catalog-section wrap" id="rzeczy"><div className="section-top"><div><div className="eyebrow">ZNAJDŹ SWOJĄ PEREŁKĘ</div><h2 className="serif">Rzeczy do wzięcia<span className="count-pill">{catalog.count}</span></h2></div><p>Jeszcze mogą komuś posłużyć. Może Tobie?</p></div>
    <div className="filter-row"><form className="search-field" role="search" onSubmit={e => {e.preventDefault();void navigate({search:prev => ({...prev,q:searchText,page:1})});}}><Search size={20}/><input aria-label="Szukaj rzeczy" placeholder="Czego szukasz?" value={searchText} onChange={e => setSearchText(e.target.value)}/>{searchText && <button type="button" aria-label="Wyczyść wyszukiwanie" onClick={() => {setSearchText('');void navigate({search:prev => ({...prev,q:'',page:1})});}}><X size={16}/></button>}<button type="submit" className="search-submit">Szukaj</button></form><div className="sort-field"><SlidersHorizontal size={17}/><Select value={filters.sort === 'price' ? 'price':'newest'} onValueChange={sort => {void navigate({search:prev => ({...prev,sort,page:1})});}}><SelectTrigger aria-label="Sortuj rzeczy"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="newest">Od najnowszych</SelectItem><SelectItem value="price">Od najtańszych</SelectItem></SelectContent></Select></div></div>
    <div className="category-row" aria-label="Kategorie rzeczy">{categories.map((category,i) => {const Icon = categoryIcons[i] ?? Shapes; return <button key={category} className={`category-chip ${filters.category === category ? 'selected':''}`} onClick={() => setFilter(category)} aria-pressed={filters.category === category}><Icon size={16}/>{category}</button>;})}</div>
    <div className="results-caption"><span>{filters.q ? `Wyniki dla „${filters.q}”` : 'Wszystkie dobre rzeczy w jednym miejscu'}</span><span>{catalog.count} ogłoszeń</span></div>
    {catalog.items.length ? <div className="product-grid">{catalog.items.map(item => <article className="product-card" key={item.id}><button className="product-photo" onClick={() => setDetail(item)} aria-label={`Zobacz: ${item.title}`}><img src={item.photo_url} alt={item.title} width={600} height={640} loading="lazy"/><span className={`condition-tag ${item.sold ? 'sold':''}`}>{item.sold ? 'Sprzedane':item.condition}</span><span className="photo-arrow"><ArrowUpRight size={19}/></span></button><div className="product-meta">{item.category}</div><div className="product-title-row"><h3><button onClick={() => setDetail(item)}>{item.title}</button></h3><strong>{money(item.price)}</strong></div>{owner && <div className="owner-card-actions"><button onClick={() => setEditor({item})}><Pencil size={14}/> Edytuj</button><button onClick={() => {deletion.reset();setRemove(item);}}><Trash2 size={14}/> Usuń</button></div>}</article>)}</div> : <div className="empty-catalog"><div className="empty-icon"><PackageOpen size={35} strokeWidth={1.3}/></div><h3 className="serif">{filters.q || filters.category !== 'Wszystkie' ? 'Tutaj jeszcze nic nie ma.' : 'Pierwsza historia dopiero przed nami.'}</h3><p>{filters.q || filters.category !== 'Wszystkie' ? 'Spróbuj innej kategorii lub zmień wyszukiwanie.' : 'Nowe ogłoszenia pojawią się tutaj, gdy właściciel doda swoje rzeczy.'}</p>{filters.q || filters.category !== 'Wszystkie' ? <button className="text-button" onClick={() => {void navigate({search:{q:'',category:'Wszystkie',sort:'newest',page:1}});}}>Zobacz wszystkie rzeczy <ArrowRight size={16}/></button> : <button className="text-button" onClick={add}>Dodaj pierwszą rzecz <Plus size={17}/></button>}</div>}
    {catalog.count > 12 && <div className="pagination"><button disabled={filters.page <= 1} onClick={() => {void navigate({search:prev => ({...prev,page:Math.max(1,prev.page-1)})});}}>Poprzednia</button><span>Strona {filters.page}</span><button disabled={filters.page*12 >= catalog.count} onClick={() => {void navigate({search:prev => ({...prev,page:prev.page+1})});}}>Następna</button></div>}</section>
    <section className="how-section wrap" id="jak-to-dziala"><div className="how-heading"><div className="eyebrow">PROSTO I PO LUDZKU</div><h2 className="serif">Nowy dom w trzech krokach.</h2><p>Bez koszyka i zbędnych formalności.<br/>Po prostu porozmawiajmy.</p></div><div className="how-step"><span>01</span><Search size={23}/><h3>Znajdź coś dla siebie</h3><p>Przejrzyj rzeczy i sprawdź zdjęcia, opis oraz ich stan.</p></div><div className="how-step"><span>02</span><Mail size={23}/><h3>Napisz do mnie</h3><p>Zapytaj o wybraną rzecz. Kontakt znajdziesz w ogłoszeniu.</p></div><div className="how-step"><span>03</span><Heart size={23}/><h3>Daj jej drugie życie</h3><p>Ustalmy szczegóły zakupu i odbioru. Reszta to nowa historia.</p></div></section>
    <section className="closing-strip wrap"><span className="closing-leaf"><Leaf size={30}/></span><div><h3 className="serif">Dobre rzeczy nie muszą być nowe.</h3><p>Dziękuję, że wybierasz drugą szansę.</p></div><span className="closing-label">Z MIŁOŚCI DO RZECZY I PLANETY <Heart size={15}/></span></section>
    <section className="social-section wrap" aria-labelledby="social-heading"><div className="social-copy"><div className="eyebrow"><Instagram size={16}/> GRAJTYPL PO GODZINACH</div><h2 id="social-heading">Drugi sezon.<br/><span>Także na Instagramie.</span></h2><p>Zajrzyj za kulisy Grajtypl. Zobacz naszą rolkę i dołącz do nas na Instagramie — dobre rzeczy zasługują na więcej niż jeden sezon.</p><a className="solid-button" href="https://www.instagram.com/grajtypl/" target="_blank" rel="noopener noreferrer"><Instagram size={19}/> Obserwuj @grajtypl <ArrowUpRight size={18}/></a><a className="social-reel-link" href="https://www.instagram.com/reel/DfFk1KFOkLK/" target="_blank" rel="noopener noreferrer">Otwórz rolkę na Instagramie <ArrowUpRight size={15}/></a></div><div className="reel-card">{showReel ? <iframe title="Rolka Instagram Grajtypl" src="https://www.instagram.com/reel/DfFk1KFOkLK/embed/" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/> : <div className="reel-preview"><img src={logo.url} alt="Grajtypl na Instagramie" width={120} height={120} loading="lazy"/><span className="social-handle">@grajtypl</span><h3>Włącz naszą rolkę</h3><button className="solid-button" onClick={() => setShowReel(true)}><Play size={18}/> Wyświetl rolkę</button><p>Rolka zostanie wczytana z Instagrama po kliknięciu.</p></div>}<p className="reel-fallback">Nie widzisz filmu? <a href="https://www.instagram.com/reel/DfFk1KFOkLK/" target="_blank" rel="noopener noreferrer">Obejrzyj na Instagramie ↗</a></p></div></section></main>
    <footer className="site-footer wrap"><Link to="/" className="wordmark grajtypl-brand" aria-label="Grajtypl — strona główna"><img src={logo.url} alt="Logo Grajtypl" width={48} height={48} loading="lazy"/><span>Grajtypl</span></Link><p>Mały katalog. Dużo dobrych historii.</p><button onClick={() => setLogin(true)}><KeyRound size={14}/> Strefa właściciela</button><span>© {new Date().getFullYear()} Grajtypl</span></footer>
    {hydrated && <span className="sr-only" data-testid="ready">Strona gotowa</span>}<OwnerLogin open={login} onClose={() => setLogin(false)}/>{editor && <ListingEditor item={editor.item} onClose={() => setEditor(null)}/>}
    <Dialog open={!!detail} onOpenChange={open => {if(!open) setDetail(null);}}><DialogContent className="app-dialog detail-dialog">{detail && <><img className="detail-photo" src={detail.photo_url} alt={detail.title} width={600} height={450}/><div className="product-meta">{detail.category} · {detail.condition}</div><DialogTitle className="serif dialog-heading">{detail.title}</DialogTitle><strong className="detail-price">{money(detail.price)}</strong><DialogDescription className="detail-description">{detail.description}</DialogDescription>{detail.sold ? <p className="sold-notice"><Check size={18}/> Ta rzecz znalazła już nowy dom.</p> : <a className="solid-button" href={`mailto:${detail.contact_email}?subject=${encodeURIComponent(`Pytanie o: ${detail.title}`)}`}><Mail size={18}/> Zapytaj o tę rzecz <ArrowUpRight size={18}/></a>}<p className="small-note">Kontakt: {detail.contact_email}</p></>}</DialogContent></Dialog>
    <Dialog open={!!remove} onOpenChange={open => {if(!open) setRemove(null);}}><DialogContent className="app-dialog"><DialogTitle>Usunąć ogłoszenie?</DialogTitle><DialogDescription>Rzecz „{remove?.title}” zniknie z katalogu. Tej czynności nie można cofnąć.</DialogDescription>{deletion.error && <p role="alert" className="form-error">{deletion.error.message}</p>}<button className="solid-button" disabled={deletion.isPending} onClick={() => {if(remove) deletion.mutate({data:{id:remove.id}});}}>{deletion.isPending ? 'Usuwanie…':'Usuń ogłoszenie'}</button><button className="text-button" onClick={() => setRemove(null)}>Anuluj</button></DialogContent></Dialog>
  </div>;
}
