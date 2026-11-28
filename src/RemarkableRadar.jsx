import React,{useMemo,useState} from 'react';
import {Activity,ArrowUpRight,RefreshCw,Search,TrendingUp,Flame} from 'lucide-react';
import './radar.css';

const metric=value=>{const raw=String(value??'').replace(/[$,]/g,'').trim();const match=raw.match(/^(-?\\d+(?:\\.\\d+)?)([KMB])?$/i);if(!match)return 0;return Number(match[1])*({K:1e3,M:1e6,B:1e9}[String(match[2]||'').toUpperCase()]||1)};
const changeValue=value=>{const n=Number.parseFloat(String(value??'').replace('%',''));return Number.isFinite(n)?n:null};
const imageFor=value=>{if(typeof value!=='string')return '';const v=value.trim();if(/^ipfs:\/\//i.test(v))return 'https://ipfs.io/ipfs/'+v.replace(/^ipfs:\/\/(?:ipfs\/)?/i,'');return /^https?:\/\//i.test(v)?v:''};
const short=value=>{const n=metric(value);if(!n)return value||'—';if(n>=1e9)return '$'+(n/1e9).toFixed(2)+'B';if(n>=1e6)return '$'+(n/1e6).toFixed(2)+'M';if(n>=1e3)return '$'+(n/1e3).toFixed(1)+'K';return value||'—'};

export default function RemarkableRadar({tokens=[],onOpenToken,live=false}){
 const [mode,setMode]=useState('volume'),[query,setQuery]=useState('');
 const ranked=useMemo(()=>{
  const usable=tokens.filter(t=>t&&t.address&&!/address not supplied|demo address/i.test(String(t.address)));
  const maxVolume=Math.max(1,...usable.map(t=>metric(t.vol)));
  const maxCap=Math.max(1,...usable.map(t=>metric(t.cap)));
  return usable.map(t=>{const change=changeValue(t.change);const volume=metric(t.vol);const cap=metric(t.cap);const score=Math.round((Math.min(1,Math.log10(volume+1)/Math.log10(maxVolume+1))*.55+Math.max(0,Math.min(1,(change??0)/50))*.3+Math.min(1,Math.log10(cap+1)/Math.log10(maxCap+1))*.15)*100);return {...t,radarScore:score,changeNumber:change,volumeNumber:volume}}).filter(t=>(t.name+' '+t.symbol+' '+t.chain).toLowerCase().includes(query.toLowerCase())).sort((a,b)=>mode==='momentum'?(b.changeNumber??-Infinity)-(a.changeNumber??-Infinity):mode==='cap'?metric(b.cap)-metric(a.cap):b.volumeNumber-a.volumeNumber).slice(0,8);
 },[tokens,mode,query]);
 return <section className="radar-section" id="radar">
  <div className="radar-heading"><div><div className="eyebrow"><span className="live-dot"/>{live?'LIVE MARKET SIGNALS':'MARKET SIGNALS'}</div><h2>Remarkable <em>Radar</em></h2><p>Spot tokens with market momentum using available live volume, price change, and market cap data.</p></div><div className="radar-heading-mark"><Activity size={22}/><span>RADAR<br/>01 / 08</span></div></div>
  <div className="radar-toolbar"><label className="radar-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tokens or chain" aria-label="Search radar tokens"/></label><div className="radar-modes" role="group" aria-label="Sort radar signals"><button className={mode==='volume'?'active':''} onClick={()=>setMode('volume')}><Flame size={14}/> Volume</button><button className={mode==='momentum'?'active':''} onClick={()=>setMode('momentum')}><TrendingUp size={14}/> Momentum</button><button className={mode==='cap'?'active':''} onClick={()=>setMode('cap')}>Market cap</button></div></div>
  <div className="radar-list">{ranked.map((t,index)=>{const image=imageFor(t.icon);return <article className="radar-row" key={t.id||t.address}><span className="radar-rank">{String(index+1).padStart(2,'0')}</span><span className="radar-token-icon" style={{'--token':t.color||'#b5ff6d'}}>{image?<img src={image} alt="" loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/>:<b>{String(t.symbol||'R').slice(0,1)}</b>}</span><div className="radar-token-info"><strong>{t.name}</strong><span>${t.symbol} · {t.chain}</span></div><div className="radar-signal"><small>RADAR SCORE</small><div className="radar-score-track"><i style={{width:t.radarScore+'%'}}/></div><b>{t.radarScore}</b></div><div className="radar-volume"><small>24H VOLUME</small><strong>{short(t.vol)}</strong></div><div className={'radar-change '+(t.changeNumber===null?'neutral':t.changeNumber>=0?'positive':'negative')}>{t.changeNumber===null?'—':(t.changeNumber>0?'+':'')+t.changeNumber.toFixed(2)+'%'}</div><button className="radar-open" onClick={()=>onOpenToken?.(t)} aria-label={'Open '+t.name+' details'}><ArrowUpRight size={17}/></button></article>})}</div>
  {!ranked.length&&<div className="radar-empty">{tokens.length?'No tokens match this search.':'Waiting for market feed data.'}</div>}
  <p className="radar-disclaimer">Radar score is a relative sorting aid based on the feed data available on this page. It is not a safety rating or investment advice.</p>
 </section>;
}
