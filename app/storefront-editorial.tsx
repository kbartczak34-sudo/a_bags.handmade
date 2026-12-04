"use client";

import { useState, type FormEvent } from "react";
import type { CatalogProduct } from "../lib/catalog";
import type { SiteContent } from "../lib/site-content-shared";
import { Icon } from "./storefront-icons";

export function openShopping(kind: "quiz" | "wishlist") {
  window.dispatchEvent(new CustomEvent("abags:open-shopping", {detail: kind}));
}

export function EditorialAtelier({products, content}: {products:CatalogProduct[]; content:SiteContent}) {
  const [model,setModel]=useState("");
  const [color,setColor]=useState("");
  const [detail,setDetail]=useState("");
  const [gift,setGift]=useState(false);
  const [message,setMessage]=useState("");
  const image=products.find(product=>/nude|natural|burgundy|cream/i.test(product.name))??products[0];
  function prepare(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const selected=products.find(product=>product.id===model);
    setMessage(["Dzień dobry, chciałabym zapytać o torebkę na indywidualne zamówienie.","",`Model inspiracji: ${selected?.name??"Proszę o pomoc w wyborze"}`,`Kolor: ${color||"Do ustalenia"}`,`Pomysł i dodatki: ${detail||"Do ustalenia"}`,`Na prezent: ${gift?"Tak":"Nie"}`,"","Proszę o potwierdzenie możliwości wykonania, wycenę i termin realizacji."].join("\n"));
  }
  const mailto=`mailto:${content.contact.email}?subject=${encodeURIComponent("Moja torebka — indywidualne zapytanie")}&body=${encodeURIComponent(message)}`;
  return <section className="ab-atelier" id="atelier" aria-labelledby="ab-atelier-title">
    <div className="ab-atelier-visual">{image?.imageUrl&&<img src={image.imageUrl} alt={image.name} loading="lazy"/>}<span className="ab-atelier-seal">Twój kolor.<br/>Twój detal.<br/><em>Twoja torebka.</em></span></div>
    <div className="ab-atelier-copy"><p className="ab-eyebrow">A-Bags Atelier</p><h2 id="ab-atelier-title">{content.shopping.atelierTitle === "A-Bags Atelier — torebka po Twojemu" ? <>Zacznij od pomysłu.<br/><em>Resztę stworzymy razem.</em></> : content.shopping.atelierTitle}</h2><p>{content.shopping.atelierDescription}</p><p>Opowiedz nam o tym. Potwierdzimy możliwości wykonania, cenę i termin, zanim podejmiesz decyzję.</p>
      <button type="button" className="ab-text-button ab-creator-link" onClick={()=>window.dispatchEvent(new Event("abags:open-studio"))}><Icon name="sparkles"/>Otwórz kreator 3D A-Bags</button>
      <form className="ab-quote-form" onSubmit={prepare} onChange={()=>setMessage("")}><div className="ab-form-row"><label>Model inspiracji<select value={model} onChange={event=>setModel(event.target.value)}><option value="">Pomóżcie mi wybrać</option>{products.map(product=><option key={product.id} value={product.id}>{product.name}</option>)}</select></label><label>Twój kolor<input value={color} maxLength={80} onChange={event=>setColor(event.target.value)} placeholder="np. oliwka, beż, różowy gradient"/></label></div><label>Twój pomysł<textarea value={detail} rows={3} maxLength={800} onChange={event=>setDetail(event.target.value)} placeholder="Napisz o dodatkach, okazji lub detalach, które lubisz."/></label><label className="ab-checkbox"><input type="checkbox" checked={gift} onChange={event=>setGift(event.target.checked)}/><span>Szukam torebki na prezent</span></label><button className="ab-button" type="submit">Przygotuj moje zapytanie<Icon name="mail" size={18}/></button></form>
      {message&&<div className="ab-quote-preview" role="status"><h3>Twoje zapytanie jest gotowe</h3><p>Sprawdź treść i wyślij wiadomość ze swojej poczty. To zapytanie o wycenę.</p><textarea aria-label="Treść zapytania do pracowni" readOnly value={message} rows={7}/><a className="ab-button" href={mailto}>Otwórz wiadomość e-mail</a><small>Możesz też skopiować tekst i wysłać go na {content.contact.email}.</small></div>}
    </div>
  </section>;
}

export function EditorialDetails({products}: {products:CatalogProduct[]}) {
  const models=products.filter(product=>product.imageUrl).slice(0,3);
  function openProduct(id:string) {
    window.dispatchEvent(new Event("abags:reveal-product"));
    window.setTimeout(()=>document.querySelector<HTMLElement>(`.product-card[data-abags-product-id="${CSS.escape(id)}"] .product-preview-trigger`)?.click(),150);
  }
  if(!models.length)return null;
  return <section className="ab-section ab-details" id="detale"><div className="ab-section-top"><div><p className="ab-eyebrow">Galeria detali</p><h2>Poznaj nasze sploty.</h2></div><p className="ab-section-intro">Zobacz, jak różne rodzaje splotów nadają torebkom własny rytm, fakturę i charakter. Otwórz zdjęcie i przyjrzyj się detalom w powiększeniu.</p></div><div className="ab-detail-grid">{models.map((product,index)=><button type="button" className="ab-detail-tile" key={product.id} onClick={()=>openProduct(product.id)}><div><img src={product.imageUrl!} alt={product.name} loading="lazy"/><span><Icon name="zoom"/></span></div><h3>{["Rytm oczek","Kolor i faktura","Miękkie linie"][index]}</h3><p>{product.name}</p></button>)}</div></section>;
}

export function EditorialHelp({content}: {content:SiteContent}) {
  return <section className="ab-help" id="poradnik" aria-labelledby="abags-guide-heading"><div className="ab-help-copy"><p className="ab-eyebrow">Wybieraj z przyjemnością</p><h2>Ta jedna, która<br/><em>pasuje do Ciebie.</em></h2><p>Kolor, fason, budżet — wystarczą trzy wskazówki. Znajdziemy modele z naszej kolekcji, którym warto przyjrzeć się bliżej.</p><button type="button" className="ab-button" onClick={()=>openShopping("quiz")}><Icon name="sparkles" size={18}/>Znajdź swoją torebkę</button><a className="ab-text-button" href={`mailto:${content.contact.email}`}>Wolę porozmawiać z pracownią</a></div><div className="ab-faq"><h3 id="abags-guide-heading">Dobrze wiedzieć</h3>{[["Dostawa",content.shopping.delivery],["Pielęgnacja",content.shopping.care],[content.shopping.faqQuestion,content.shopping.faqAnswer]].map(([question,answer])=><details key={question}><summary>{question}<Icon name="plus" size={18}/></summary><p>{answer}</p></details>)}</div></section>;
}
