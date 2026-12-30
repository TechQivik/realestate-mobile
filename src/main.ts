import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { environment } from './environments/environment';
import { provideIonicAngular, IonApp, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar,
  IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonButtons } from '@ionic/angular/standalone';

interface PropertyListing {
  _id: string;
  title: string;
  area: string;
  bhk: number;
  type: string;
  listing: string;
  price: number;
}
interface Session { token: string; role: string; email: string; subscriptionActive?: boolean; }
interface ChatMessage { role: 'user' | 'assistant'; text: string; }
interface FinanceRate { name: string; rate: number; range?: string; url?: string; }
interface FinanceResult extends FinanceRate { monthly: number; totalInterest: number; }
const API_URL = environment.apiUrl.replace(/\/+$/, '');

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar, IonCard, IonCardHeader, IonCardTitle, IonCardContent, IonButton, IonButtons],
  template: `<ion-app>
    <ion-header><ion-toolbar><ion-title><a class="brand" href="/"><span class="mark">⌂</span><span class="brand-copy"><span>TechQivik</span><small>Realestate</small></span></a></ion-title>
      <ion-buttons slot="end"><a class="portal" href="/admin">Admin</a><a class="portal" href="/superadmin">Superadmin</a>@if (user()) { <ion-button fill="clear" class="logout" (click)="logout()">Sign out</ion-button> }</ion-buttons></ion-toolbar></ion-header>
    <ion-content [fullscreen]="true">
      <div class="hero"><p class="eyebrow">Tamil Nadu property search</p><h1>A place that feels like yours.</h1><p class="intro">Explore approved homes, neighbourhood by neighbourhood.</p>
        <ion-searchbar placeholder="Try: 2 BHK under 70 lakh" [debounce]="400" (ionInput)="search($event.detail.value || '')"></ion-searchbar></div>
      <main>
      <div class="section-head"><div><p class="eyebrow">Curated for you</p><h2>Homes to explore <span>{{ list().length }}</span></h2></div><div class="section-actions"><ion-button fill="clear" (click)="startAssistant()">Ask TechQivik AI</ion-button><ion-button fill="clear" (click)="openFinance('emi')">EMI / ROI</ion-button><ion-button fill="clear" (click)="openRera()">RERA</ion-button><ion-button fill="clear" (click)="startHomeFit()">Home Fit</ion-button><ion-button fill="outline" (click)="startPost()">Post property</ion-button></div></div>
      @if (msg()) { <p class="notice" role="status">{{ msg() }}</p> }
      @if (!list().length && !msg()) { <p class="empty">No homes found. Try a different area or search.</p> }
      @for (p of list(); track p._id) {
        <ion-card>
          <div class="banner"><span class="sun"></span><span class="building">⌂</span><span class="tag">Approved</span>
            <button class="heart" [attr.aria-label]="saved().includes(p._id) ? 'Remove saved home' : 'Save home'" (click)="toggleSaved(p._id)">{{ saved().includes(p._id) ? '♥' : '♡' }}</button></div>
          <ion-card-header><div class="price-row"><ion-card-title>{{ price(p) }}</ion-card-title><span>{{ p.listing === 'Rent' ? 'For rent' : 'For sale' }}</span></div></ion-card-header>
          <ion-card-content><h3>{{ p.title }}</h3><p>{{ p.bhk ? p.bhk + ' BHK · ' : '' }}{{ p.type }} · {{ p.area }}, Tamil Nadu</p>
            <div class="actions"><a target="_blank" rel="noreferrer" [href]="mapUrl(p.area)">View area ↗</a><ion-button (click)="startEnquiry(p)">Enquire</ion-button></div></ion-card-content>
        </ion-card>
      }
      </main>
      <footer><span class="brand small"><span class="mark">⌂</span><span class="brand-copy"><span>TechQivik</span><small>Realestate</small></span></span><span>Find a home in Tamil Nadu</span></footer>
      @if (modal()) { <div class="scrim" (click)="$event.target === $event.currentTarget && close()">
        @if (modal() === 'login') { <form class="dialog" (submit)="authenticate($event)"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Your TechQivik account</p><h2>{{ authMode() === 'login' ? 'Welcome back' : 'Create your account' }}</h2>@if (msg()) { <p class="form-error" role="alert">{{ msg() }}</p> }
          <label>Email<input name="email" type="email" required autocomplete="email"></label><label>Password<input name="password" type="password" required minlength="8" autocomplete="current-password"></label>
          <button class="primary">{{ authMode() === 'login' ? 'Sign in' : 'Create account' }}</button><button type="button" class="text-button" (click)="authMode.set(authMode() === 'login' ? 'register' : 'login')">{{ authMode() === 'login' ? 'New to TechQivik? Create account' : 'Already registered? Sign in' }}</button></form> }
        @if (modal() === 'assistant') { <section class="dialog assistant-dialog"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Property help</p><h2>Ask TechQivik AI</h2><div class="chat-log" aria-live="polite">@if (!chatMessages().length) { <p class="chat-empty">Ask about home loans, property documents, or buying in Tamil Nadu.</p> }@for (message of chatMessages(); track $index) { <p [class.from-user]="message.role === 'user'" class="chat-message">{{ message.text }}</p> }@if (assistantBusy()) { <p class="chat-empty">Thinking…</p> }</div><form class="chat-form" (submit)="askAssistant($event)"><textarea name="text" rows="2" maxlength="4000" required placeholder="Ask a property question"></textarea><button class="primary" [disabled]="assistantBusy()">{{ assistantBusy() ? 'Sending…' : 'Ask' }}</button></form><p class="chat-disclaimer">Have legal documents verified by a qualified professional.</p></section> }
        @if (modal() === 'assistant') { <section class="dialog assistant-dialog"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Property help</p><h2>Ask TechQivik AI</h2>@if (msg()) { <p class="form-error" role="alert">{{ msg() }}</p> }<div class="chat-log" aria-live="polite">@if (!chatMessages().length) { <p class="chat-empty">Ask about home loans, property documents, or buying in Tamil Nadu.</p> }@for (message of chatMessages(); track $index) { <p [class.from-user]="message.role === 'user'" class="chat-message">{{ message.text }}</p> }@if (assistantBusy()) { <p class="chat-empty">Thinking…</p> }</div><form class="chat-form" (submit)="askAssistant($event)"><textarea name="text" rows="2" maxlength="4000" required placeholder="Ask a property question"></textarea><button class="primary" [disabled]="assistantBusy()">{{ assistantBusy() ? 'Sending…' : 'Ask' }}</button></form><p class="chat-disclaimer">Have legal documents verified by a qualified professional.</p></section> }
        @if (modal() === 'finance' && financeMode() === 'emi') { <section class="dialog finance-dialog"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Loan planning</p><h2>Compare lender EMIs</h2><div class="finance-switch"><button type="button" [class.active]="financeMode() === 'emi'" (click)="financeMode.set('emi')">EMI</button><button type="button" (click)="financeMode.set('yield')">Rental ROI</button></div><div class="two"><label>Loan amount (₹ lakh)<input type="number" min="1" [value]="financeAmount()" (input)="financeAmount.set(+$any($event.target).value)"></label><label>Tenure (years)<input type="number" min="1" max="30" [value]="financeYears()" (input)="financeYears.set(+$any($event.target).value)"></label></div>@if (financeError()) { <p class="form-error" role="alert">{{ financeError() }}</p> }<div class="finance-rates"><h3>Annual ROI (%)</h3>@for (bank of financeRates(); track bank.name) { <div class="finance-rate"><label>{{ bank.name }}<input type="number" min="1" max="30" step="0.01" [value]="bank.rate" (input)="updateFinanceRate(bank.name, $any($event.target).value)"></label>@if (bank.url) { <a [href]="bank.url" target="_blank" rel="noreferrer">Published {{ bank.range }} · Dec 2026 ↗</a> }@else { <button type="button" class="small-remove" (click)="removeFinanceRate(bank.name)">Remove</button> }</div> }</div><div class="finance-add"><input #bankName placeholder="Other bank / lender"><input #bankRate type="number" min="1" max="30" step="0.01" placeholder="Quoted ROI %"><button type="button" (click)="addFinanceRate(bankName.value, bankRate.value); bankName.value=''; bankRate.value=''">Add</button></div><button class="primary" type="button" (click)="calculateFinance()">Compare EMI</button>@if (financeResults().length) { <div class="finance-results"><h3>Estimated comparison</h3>@for (row of financeResults(); track row.name) { <p><b>{{ row.name }} · {{ row.rate }}%</b><br>₹{{ formatAmount(row.monthly) }} / month · Total interest ₹{{ formatAmount(row.totalInterest) }}</p> }</div> }<p class="chat-disclaimer">Indicative only; rates vary by borrower/profile. Confirm current offers, fees, and eligibility with each lender.</p></section> }
        @if (modal() === 'finance' && financeMode() === 'yield') { <form class="dialog" (submit)="calculateRentalYield($event)"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Property return</p><h2>Rental ROI</h2><div class="finance-switch"><button type="button" (click)="financeMode.set('emi')">EMI</button><button type="button" class="active" (click)="financeMode.set('yield')">Rental ROI</button></div>@if (rentalYield()) { <p class="form-error" role="status">{{ rentalYield() }}</p> }<label>Purchase price (₹ lakh)<input name="purchasePrice" type="number" min="1" required></label><label>Expected monthly rent (₹)<input name="monthlyRent" type="number" min="1" required></label><div class="two"><label>Monthly maintenance (₹)<input name="maintenance" type="number" min="0" value="0"></label><label>Vacant months per year<input name="vacancyMonths" type="number" min="0" max="11" value="1"></label></div><p class="chat-disclaimer">Indicative gross/net yield excludes tax, repairs, finance, and purchase costs.</p><button class="primary">Calculate yield</button></form> }
        @if (modal() === 'rera') { <section class="dialog"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Official registry</p><h2>TNRERA project lookup</h2><label>Registration number<input #reraEntry placeholder="TN/29/Building/0000/2026"></label><button type="button" class="primary" (click)="checkRera(reraEntry.value)">Check format</button>@if (reraResult()) { <p class="form-error" role="status">{{ reraResult() }}</p> }<a href="https://rera.tn.gov.in/registered-building/tn" target="_blank" rel="noreferrer">Official building-project register ↗</a><a href="https://rera.tn.gov.in/registered-layout/tn" target="_blank" rel="noreferrer">Official layout register ↗</a><p class="chat-disclaimer">TechQivik checks number format only. Confirm project, promoter, status, and validity in the official register.</p></section> }
        @if (modal() === 'homefit') { <form class="dialog" (submit)="calculateHomeFit($event)"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Purchase planner</p><h2>TechQivik Home Fit</h2><p class="chat-empty">Enter take-home income and down payment to find approved homes within an indicative EMI budget.</p>@if (msg()) { <p class="form-error" role="alert">{{ msg() }}</p> }<label>Monthly household take-home income (₹)<input name="income" type="number" min="1" required></label><label>Available down payment (₹ lakh)<input name="downPayment" type="number" min="0" step="any" required></label><label class="area-picker">Preferred area (optional)<input name="area" type="text" [value]="areaQuery()" (input)="searchAreas($any($event.target).value)">@if (areaSuggestions().length) { <span class="area-options">@for (place of areaSuggestions(); track place.id) { <button type="button" (click)="chooseArea(place.address)">{{ place.address }}</button> }</span> }</label><p class="chat-disclaimer">Assumes 30% of monthly take-home pay for EMI, 8.5% interest, and a 20-year loan. Excludes taxes, fees, and lender eligibility.</p><button class="primary">Show matching homes</button></form> }
        @if (modal() === 'enquiry') { <form class="dialog" (submit)="sendEnquiry($event)"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Property enquiry</p><h2>{{ selected()?.title }}</h2><label>10-digit mobile number<input name="phone" type="tel" inputmode="numeric" pattern="[0-9]{10}" maxlength="10" required></label><button class="primary">Send enquiry</button></form> }
        @if (modal() === 'post') { <form class="dialog" (submit)="sendPost($event)"><button type="button" class="dismiss" aria-label="Close" (click)="close()">×</button><p class="eyebrow">Share a listing</p><h2>Post your property</h2>
          <label>Property title<input name="title" required></label><label class="area-picker">Area<input name="area" required [value]="areaQuery()" (input)="searchAreas($any($event.target).value)">@if (areaSuggestions().length) { <span class="area-options">@for (place of areaSuggestions(); track place.id) { <button type="button" (click)="chooseArea(place.address)">{{ place.address }}</button> }</span> }</label><div class="two"><label>Bedrooms<input name="bhk" type="number" min="1" required></label><label>Price (lakhs)<input name="price" type="number" min="1" required></label></div><button class="primary">Submit for approval</button></form> }
      </div> }
    </ion-content></ion-app>`,
  styles: [`
    :host{--forest:#174a3b;--deep:#10392e;--accent:#df875c;--paper:#f4f3ed;--ink:#1d3029;--muted:#66766f;--line:#dce2dc;font-family:'Aptos','Trebuchet MS',sans-serif;color:var(--ink)}
    ion-toolbar{--background:#fff;--color:var(--forest);--min-height:62px;border-bottom:1px solid var(--line)}ion-title{padding-inline:16px}.brand{display:inline-flex;align-items:center;gap:8px;color:var(--forest);font:600 1.35rem Georgia,serif;text-decoration:none}.brand-copy{display:grid;gap:3px;line-height:1;text-align:left}.brand-copy small{color:var(--accent);font:700 .46em/1 'Aptos','Trebuchet MS',sans-serif;letter-spacing:.08em;text-transform:uppercase}.mark{width:30px;height:30px;display:inline-grid;place-items:center;border-radius:7px;background:var(--forest);color:#f4f3ed;font:1.2rem Georgia,serif}.dot{color:var(--accent)}
    .portal{margin-inline:8px;color:var(--forest);font-size:.77rem;font-weight:700;text-decoration:none}.logout{font-size:.72rem;--color:var(--forest)}ion-content{--background:var(--paper);--color:var(--ink)}.hero{background:var(--forest);color:#fff;padding:30px 20px 24px}.eyebrow{margin:0 0 8px;color:#91b5a1;font-size:.7rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase}.hero h1{max-width:520px;margin:0;font:500 2rem/1.12 Georgia,serif}.intro{margin:10px 0 0;color:#d9e7df;font-size:.9rem}.hero ion-searchbar{--background:#fff;--color:var(--ink);--border-radius:7px;--box-shadow:none;padding:0;margin-top:20px}
    main{max-width:760px;margin:auto;padding:22px 14px 40px}.section-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.section-head .eyebrow{color:var(--muted)}.section-head h2{margin:0;font:500 1.35rem Georgia,serif}.section-head h2 span{margin-left:5px;color:var(--muted);font:600 .76rem 'Aptos','Trebuchet MS',sans-serif}.section-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:2px}.section-head ion-button{--border-color:var(--forest);--color:var(--forest);--border-radius:6px;font-size:.76rem}.section-actions ion-button:first-child{--color:var(--forest)}
    ion-card{margin:0 0 14px;--background:#fff;--color:var(--ink);border:1px solid var(--line);border-radius:8px;box-shadow:none;overflow:hidden}ion-card-header{padding:14px 16px 4px}ion-card-title{color:var(--forest);font:600 1.3rem Georgia,serif}.price-row{display:flex;justify-content:space-between;align-items:center;gap:8px}.price-row>span{color:var(--muted);font-size:.72rem}ion-card-content{padding:6px 16px 14px}ion-card-content h3{margin:5px 0;font:600 1.05rem Georgia,serif}ion-card-content p{margin:0;color:var(--muted);font-size:.84rem}
    .banner{height:154px;display:grid;place-items:center;color:#fff;background:linear-gradient(125deg,#d9e7dc,#a6c5af 55%,#7ba38c);position:relative;overflow:hidden}.sun{position:absolute;right:13%;top:18%;width:35px;height:35px;border-radius:50%;background:#e8b178}.building{z-index:1;font-size:76px;color:#174a3b;text-shadow:0 8px 0 #e9f0e9}.tag{position:absolute;left:12px;top:12px;background:#fff;color:var(--forest);padding:5px 9px;border-radius:4px;font-size:.72rem;font-weight:700}.heart{position:absolute;right:12px;top:10px;width:40px;height:40px;border:0;border-radius:6px;background:#fff;color:#c04c5b;font-size:1.25rem}.actions{display:flex;align-items:center;justify-content:space-between;margin-top:12px}.actions>a{color:var(--forest);font-size:.84rem;font-weight:700;text-decoration:none}.actions ion-button,.primary{--background:var(--forest);--border-radius:6px;--box-shadow:none;font-weight:700}
    .notice{padding:12px;background:#fff1e9;border-left:3px solid var(--accent);border-radius:5px;color:#743f2b;font-size:.86rem}.empty{padding:28px 14px;text-align:center;color:var(--muted)}footer{display:flex;justify-content:space-between;align-items:center;padding:18px 20px;background:var(--deep);color:#d9e7df;font-size:.76rem}.brand.small{color:#fff;font-size:1.1rem}.brand.small .mark{width:25px;height:25px;background:#f4f3ed;color:var(--forest)}
    .scrim{position:fixed;inset:0;z-index:10;display:grid;place-items:center;padding:18px;background:#071711a8}.dialog{position:relative;display:grid;gap:13px;width:min(440px,100%);max-height:90dvh;overflow:auto;padding:24px 20px;background:#fff;border-radius:8px;box-shadow:0 20px 60px #0619104d}.dialog h2{margin:0 30px 4px 0;font:500 1.45rem Georgia,serif}.form-error{margin:0;padding:10px;background:#fff1e9;border-radius:5px;color:#743f2b;font-size:.82rem}.dialog label{display:grid;gap:5px;color:var(--muted);font-size:.78rem;font-weight:700}.dialog input{width:100%;padding:12px;border:1px solid var(--line);border-radius:6px;background:#fff;color:var(--ink);font:inherit}.dialog input:focus{outline:2px solid #74a88f;outline-offset:1px}.dismiss{position:absolute;right:10px;top:10px;width:36px;height:36px;border:0;background:#f4f3ed;border-radius:6px;color:var(--ink);font-size:1.4rem}.primary{border:0;padding:13px;color:#fff;font:700 .95rem 'Aptos','Trebuchet MS',sans-serif}.text-button{border:0;background:transparent;color:var(--forest);font:600 .85rem 'Aptos','Trebuchet MS',sans-serif}.two{display:grid;grid-template-columns:1fr 1fr;gap:10px}.assistant-dialog{grid-template-rows:auto auto minmax(150px,1fr) auto auto;max-height:min(680px,90dvh);min-height:400px}.chat-log{display:flex;flex-direction:column;gap:8px;overflow:auto;padding:8px;background:var(--paper);border:1px solid var(--line);border-radius:6px}.chat-message,.chat-empty{max-width:90%;margin:0;padding:9px 11px;background:#fff;border:1px solid var(--line);border-radius:6px;font-size:.86rem;white-space:pre-wrap}.chat-message.from-user{align-self:flex-end;background:#e5eee8;border-color:#c8dacd}.chat-empty{color:var(--muted)}.chat-form{display:grid;grid-template-columns:1fr auto;align-items:end;gap:8px}.chat-form textarea{resize:vertical;min-height:48px;padding:10px;border:1px solid var(--line);border-radius:6px;font:inherit}.chat-disclaimer{margin:0;color:var(--muted);font-size:.7rem}
    @media(min-width:700px){.hero{padding:44px max(calc((100vw - 760px)/2),24px) 28px}.hero h1{font-size:2.5rem}.hero ion-searchbar{max-width:700px}.section-head{margin-top:5px}}
    .finance-switch{display:flex;gap:6px}.finance-switch button{flex:1;padding:9px;border:1px solid var(--line);border-radius:5px;background:#fff;color:var(--forest);font:600 .85rem 'Aptos','Trebuchet MS',sans-serif}.finance-switch button.active{background:var(--forest);border-color:var(--forest);color:#fff}.finance-rates{display:grid;gap:8px}.finance-rates h3,.finance-results h3{margin:0;font:500 1rem Georgia,serif}.finance-rate{display:grid;grid-template-columns:110px 1fr;align-items:end;gap:10px;padding-bottom:8px;border-bottom:1px solid var(--line)}.finance-rate label{display:grid;gap:4px;font-size:.76rem;font-weight:700}.finance-rate a{color:var(--forest);font-size:.72rem}.finance-add{display:grid;grid-template-columns:1fr 1fr auto;gap:6px}.finance-add input{min-width:0;padding:9px;font-size:.8rem}.finance-add button,.small-remove{padding:8px 10px;border:1px solid var(--line);border-radius:5px;background:#fff;color:var(--forest);font:600 .78rem 'Aptos','Trebuchet MS',sans-serif}.finance-results{display:grid;gap:6px}.finance-results p{margin:0;padding:9px;background:var(--paper);border-radius:5px;font-size:.82rem}.finance-dialog{gap:11px}
    @media(max-width:390px){.portal{margin-inline:4px;font-size:.68rem}.section-head{align-items:flex-start;flex-direction:column}.section-head h2{font-size:1.18rem}.section-head ion-button{font-size:.68rem}.hero h1{font-size:1.8rem}.finance-add{grid-template-columns:1fr 1fr}.finance-add button{grid-column:1/-1}.finance-rate{grid-template-columns:1fr}.section-actions{justify-content:flex-start}}
  `],
})
class App {
  list = signal<PropertyListing[]>([]);
  msg = signal('');
  saved = signal<string[]>(this.readSaved());
  user = signal<Session | null>(this.readUser());
  modal = signal<'login' | 'enquiry' | 'post' | 'assistant' | 'homefit' | 'finance' | 'rera' | null>(null);
  selected = signal<PropertyListing | null>(null);
  authMode = signal<'login' | 'register'>('login');
  chatMessages = signal<ChatMessage[]>([]);
  assistantBusy = signal(false);
  financeMode = signal<'emi' | 'yield'>('emi');
  financeAmount = signal(50);
  financeYears = signal(20);
  financeRates = signal<FinanceRate[]>([
    { name: 'Axis Bank', rate: 8.4, range: '8.40%-9.80%', url: 'https://www.axis.bank.in/loans/home-loan/interest-rates-charges' },
    { name: 'ICICI Bank', rate: 9.25, range: '9.25%-10.55%', url: 'https://www.icici.bank.in/personal-banking/loans/home-loan/interest-rates' },
  ]);
  financeResults = signal<FinanceResult[]>([]);
  financeError = signal('');
  rentalYield = signal('');
  reraResult = signal('');
  areaQuery = signal('');
  areaSuggestions = signal<Array<{ id: string; address: string }>>([]);
  private areaTimer: ReturnType<typeof setTimeout> | null = null;
  private nextAction: 'enquiry' | 'post' | 'assistant' | null = null;
  constructor() { void this.search(''); }
  private readSaved(): string[] { try { return JSON.parse(localStorage.getItem('saved') || '[]'); } catch { return []; } }
  private readUser(): Session | null { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } }
  private persistUser(user: Session | null) { this.user.set(user); try { user ? localStorage.setItem('user', JSON.stringify(user)) : localStorage.removeItem('user'); } catch {} }
  private formValues(form: HTMLFormElement): Record<string, string> {
    const values: Record<string, string> = {};
    new FormData(form).forEach((value, key) => { if (typeof value === 'string') values[key] = value; });
    return values;
  }
  private async api(path: string, method = 'GET', body?: object): Promise<any | null> {
    try {
      const current = this.user();
      const response = await fetch(API_URL + path, { method, body: body && JSON.stringify(body), headers: { 'Content-Type': 'application/json', ...(current && { Authorization: `Bearer ${current.token}` }) } });
      const data = await response.json();
      if (!response.ok) {
        this.msg.set(data.error || 'Unable to complete that action.');
        if (response.status === 403 && /subscription expired/i.test(data.error || '') && current) this.persistUser({ ...current, subscriptionActive: false });
        return null;
      }
      return data;
    } catch { this.msg.set('Can’t reach the server right now. Please try again.'); return null; }
  }
  async search(area: string) {
    try {
      const r = await fetch(API_URL + '/ai/search?q=' + encodeURIComponent(area));
      const results = await r.json();
      this.list.set(Array.isArray(results) ? results : []);
      this.msg.set(this.list().length ? '' : 'No homes found');
    } catch { this.list.set([]); this.msg.set('Can’t reach the server right now. Please try again.'); }
  }
  price(p: PropertyListing) { return p.listing === 'Rent' ? `₹${p.price.toLocaleString('en-IN')} / month` : p.price >= 100 ? `₹${(p.price / 100).toFixed(2)} Cr` : `₹${p.price} Lakh`; }
  mapUrl(area: string) { return `https://www.google.com/maps?q=${encodeURIComponent(area + ' Tamil Nadu')}`; }
  close() { this.modal.set(null); this.nextAction = null; }
  logout() { this.persistUser(null); this.msg.set('Signed out.'); }
  async allowed() {
    if (!this.user()) return true;
    const status = await this.api('/session');
    if (!status) return false;
    this.persistUser({ ...this.user()!, ...status });
    if (!status.subscriptionActive) { this.msg.set('Subscription expired. Please ask the business admin to renew.'); return false; }
    return true;
  }
  async toggleSaved(id: string) {
    if (!await this.allowed()) return;
    const next = this.saved().includes(id) ? this.saved().filter(item => item !== id) : [...this.saved(), id];
    this.saved.set(next); try { localStorage.setItem('saved', JSON.stringify(next)); } catch {}
  }
  async startEnquiry(p: PropertyListing) {
    this.selected.set(p);
    if (!this.user()) { this.nextAction = 'enquiry'; this.authMode.set('login'); this.modal.set('login'); return; }
    if (await this.allowed()) this.modal.set('enquiry');
  }
  async startPost() {
    this.areaQuery.set(''); this.areaSuggestions.set([]);
    if (!this.user()) { this.nextAction = 'post'; this.authMode.set('login'); this.modal.set('login'); return; }
    if (await this.allowed()) this.modal.set('post');
  }
  async startAssistant() {
    this.msg.set('');
    if (!this.user()) { this.nextAction = 'assistant'; this.authMode.set('login'); this.modal.set('login'); return; }
    if (await this.allowed()) this.modal.set('assistant');
  }
  startHomeFit() { this.msg.set(''); this.areaQuery.set(''); this.areaSuggestions.set([]); this.modal.set('homefit'); }
  searchAreas(value: string) {
    this.areaQuery.set(value);
    this.areaSuggestions.set([]);
    if (this.areaTimer) clearTimeout(this.areaTimer);
    if (value.trim().length < 3) return;
    this.areaTimer = setTimeout(async () => {
      try {
        const response = await fetch(`https://photon.komoot.io/api/?limit=25&bbox=76.2,8.0,80.4,13.6&q=${encodeURIComponent(value.trim())}`);
        if (!response.ok) return;
        const data = await response.json();
        const suggestions = (data.features || []).filter((feature: any) => feature.properties.state === 'Tamil Nadu').slice(0, 10).map((feature: any, index: number) => {
          const properties = feature.properties;
          const address = [...new Set([properties.name, properties.street, properties.city, properties.county, properties.state, properties.postcode, properties.country].filter(Boolean).map((part: string) => String(part).trim()))].join(', ');
          return { id: String(properties.osm_id || `${address}-${index}`), address };
        }).filter((place: { address: string }) => place.address);
        this.areaSuggestions.set(suggestions);
      } catch { this.areaSuggestions.set([]); }
    }, 350);
  }
  chooseArea(address: string) { this.areaQuery.set(address); this.areaSuggestions.set([]); if (this.areaTimer) clearTimeout(this.areaTimer); }
  openFinance(mode: 'emi' | 'yield') { this.financeMode.set(mode); this.financeResults.set([]); this.financeError.set(''); this.rentalYield.set(''); this.modal.set('finance'); }
  openRera() { this.reraResult.set(''); this.modal.set('rera'); }
  updateFinanceRate(name: string, rate: string) { this.financeRates.update(rows => rows.map(row => row.name === name ? { ...row, rate: Number(rate) } : row)); }
  addFinanceRate(name: string, rate: string) {
    if (!name.trim() || !(Number(rate) > 0) || this.financeRates().some(row => row.name.toLowerCase() === name.trim().toLowerCase())) return;
    this.financeRates.update(rows => [...rows, { name: name.trim(), rate: Number(rate) }]);
  }
  removeFinanceRate(name: string) { this.financeRates.update(rows => rows.filter(row => row.name !== name)); }
  calculateFinance() {
    const amount = this.financeAmount(), months = this.financeYears() * 12;
    this.financeError.set('');
    if (!(amount > 0) || !(months >= 12 && months <= 360)) { this.financeError.set('Enter a loan amount and tenure between 1 and 30 years.'); return; }
    this.financeResults.set(this.financeRates().filter(row => row.rate > 0).map(row => {
      const rate = row.rate / 1200, factor = (1 + rate) ** months, principal = amount * 100000;
      const monthly = principal * rate * factor / (factor - 1);
      return { ...row, monthly, totalInterest: monthly * months - principal };
    }).sort((a, b) => a.monthly - b.monthly));
  }
  formatAmount(amount: number) { return Math.round(amount).toLocaleString('en-IN'); }
  calculateRentalYield(event: Event) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement, values = this.formValues(form);
    const cost = Number(values.purchasePrice) * 100000, rent = Number(values.monthlyRent), maintenance = Number(values.maintenance || 0), vacancy = Math.min(11, Math.max(0, Number(values.vacancyMonths || 0)));
    if (!(cost > 0) || !(rent > 0) || maintenance < 0) { this.rentalYield.set('Enter a valid purchase price and rent.'); return; }
    const gross = rent * 12 / cost * 100, net = Math.max(0, rent * (12 - vacancy) - maintenance * 12) / cost * 100;
    this.rentalYield.set(`Gross yield ${gross.toFixed(2)}% · Indicative net yield ${net.toFixed(2)}%, assuming ${vacancy} vacant month(s).`);
  }
  checkRera(value: string) {
    const number = value.trim().toUpperCase();
    this.reraResult.set(/^TN\/\d{1,2}\/(BUILDING|LAYOUT)\/\d{4}\/\d{4}$/.test(number)
      ? `${number} matches the sample format. Verify the project's registration and current status in the official register.`
      : 'Number format does not match the sample TNRERA format. Verify it on the official register.');
  }
  async authenticate(event: Event) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const path = this.authMode() === 'register' ? '/register' : '/login';
    const data = await this.api(path, 'POST', this.formValues(form));
    if (!data) return;
    this.persistUser(data); this.msg.set('Signed in.');
    const next = this.nextAction; this.nextAction = null;
    if (next === 'enquiry' && await this.allowed()) this.modal.set('enquiry');
    else if (next === 'post' && await this.allowed()) this.modal.set('post');
    else if (next === 'assistant' && await this.allowed()) this.modal.set('assistant');
    else this.modal.set(null);
  }
  async askAssistant(event: Event) {
    event.preventDefault();
    if (!await this.allowed()) return;
    const form = event.currentTarget as HTMLFormElement;
    const text = String(new FormData(form).get('text') || '').trim();
    if (!text || this.assistantBusy()) return;
    this.chatMessages.update(messages => [...messages, { role: 'user', text }]);
    form.reset(); this.assistantBusy.set(true);
    const answer = await this.api('/ai/chat', 'POST', { text });
    if (answer?.answer) this.chatMessages.update(messages => [...messages, { role: 'assistant', text: answer.answer }]);
    this.assistantBusy.set(false);
  }
  async calculateHomeFit(event: Event) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const values = this.formValues(form), income = Number(values.income), downPayment = Number(values.downPayment);
    const rate = 0.085 / 12, months = 20 * 12;
    const monthlyEmiPerLakh = 100000 * rate / (1 - (1 + rate) ** -months);
    const budget = downPayment + income * 0.3 / monthlyEmiPerLakh;
    if (!(income > 0) || downPayment < 0 || !Number.isFinite(budget)) { this.msg.set('Enter valid income and down-payment values.'); return; }
    const params = new URLSearchParams(values.area ? { area: values.area } : {});
    const properties = await this.api('/properties?' + params);
    if (!properties) return;
    const matches = (properties as PropertyListing[]).filter(p => p.listing !== 'Rent' && p.price <= budget).sort((a, b) => a.price - b.price);
    this.list.set(matches);
    this.msg.set(`${matches.length} approved homes fit an indicative budget up to ₹${Math.floor(budget)} lakh. Estimate uses 30% of take-home income for EMI at 8.5% over 20 years.`);
    this.modal.set(null);
  }
  async sendEnquiry(event: Event) {
    event.preventDefault();
    if (!await this.allowed() || !this.selected()) return;
    const form = event.currentTarget as HTMLFormElement;
    const phone = new FormData(form).get('phone');
    if (await this.api('/enquiries', 'POST', { property: this.selected()!._id, phone })) { this.msg.set('Enquiry sent. The owner will contact you.'); this.modal.set(null); }
  }
  async sendPost(event: Event) {
    event.preventDefault();
    if (!await this.allowed()) return;
    const form = event.currentTarget as HTMLFormElement;
    if (await this.api('/properties', 'POST', this.formValues(form))) { this.msg.set('Property submitted for approval.'); form.reset(); this.modal.set(null); }
  }
}
bootstrapApplication(App, { providers: [provideIonicAngular()] });
