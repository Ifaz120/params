// Country, currency and timezone choices for the welcome step and Settings.
//
// Currencies and timezones come from the browser's built-in `Intl`, so no
// list has to be maintained by hand. `Intl` has no list of countries and no
// "country -> currency" mapping, so that small table lives here as plain data
// (ISO 3166-1 country code : ISO 4217 currency code). Country NAMES still
// come from `Intl.DisplayNames`, so they follow the user's language.
//
// A currency here is only a suggestion and a display label: the user can
// pick any currency, and amounts are never converted.

const COUNTRY_CURRENCY =
  "AD:EUR AE:AED AF:AFN AG:XCD AI:XCD AL:ALL AM:AMD AO:AOA AR:ARS AS:USD AT:EUR AU:AUD AW:AWG AX:EUR AZ:AZN " +
  "BA:BAM BB:BBD BD:BDT BE:EUR BF:XOF BG:EUR BH:BHD BI:BIF BJ:XOF BL:EUR BM:BMD BN:BND BO:BOB BQ:USD BR:BRL BS:BSD BT:BTN BW:BWP BY:BYN BZ:BZD " +
  "CA:CAD CD:CDF CF:XAF CG:XAF CH:CHF CI:XOF CK:NZD CL:CLP CM:XAF CN:CNY CO:COP CR:CRC CU:CUP CV:CVE CW:XCG CY:EUR CZ:CZK " +
  "DE:EUR DJ:DJF DK:DKK DM:XCD DO:DOP DZ:DZD EC:USD EE:EUR EG:EGP EH:MAD ER:ERN ES:EUR ET:ETB " +
  "FI:EUR FJ:FJD FK:FKP FM:USD FO:DKK FR:EUR GA:XAF GB:GBP GD:XCD GE:GEL GF:EUR GG:GBP GH:GHS GI:GIP GL:DKK GM:GMD GN:GNF GP:EUR GQ:XAF GR:EUR GT:GTQ GU:USD GW:XOF GY:GYD " +
  "HK:HKD HN:HNL HR:EUR HT:HTG HU:HUF ID:IDR IE:EUR IL:ILS IM:GBP IN:INR IQ:IQD IR:IRR IS:ISK IT:EUR " +
  "JE:GBP JM:JMD JO:JOD JP:JPY KE:KES KG:KGS KH:KHR KI:AUD KM:KMF KN:XCD KP:KPW KR:KRW KW:KWD KY:KYD KZ:KZT " +
  "LA:LAK LB:LBP LC:XCD LI:CHF LK:LKR LR:LRD LS:LSL LT:EUR LU:EUR LV:EUR LY:LYD " +
  "MA:MAD MC:EUR MD:MDL ME:EUR MF:EUR MG:MGA MH:USD MK:MKD ML:XOF MM:MMK MN:MNT MO:MOP MP:USD MQ:EUR MR:MRU MS:XCD MT:EUR MU:MUR MV:MVR MW:MWK MX:MXN MY:MYR MZ:MZN " +
  "NA:NAD NC:XPF NE:XOF NF:AUD NG:NGN NI:NIO NL:EUR NO:NOK NP:NPR NR:AUD NU:NZD NZ:NZD OM:OMR " +
  "PA:PAB PE:PEN PF:XPF PG:PGK PH:PHP PK:PKR PL:PLN PM:EUR PN:NZD PR:USD PS:ILS PT:EUR PW:USD PY:PYG QA:QAR " +
  "RE:EUR RO:RON RS:RSD RU:RUB RW:RWF SA:SAR SB:SBD SC:SCR SD:SDG SE:SEK SG:SGD SH:SHP SI:EUR SJ:NOK SK:EUR SL:SLE SM:EUR SN:XOF SO:SOS SR:SRD SS:SSP ST:STN SV:USD SX:XCG SY:SYP SZ:SZL " +
  "TC:USD TD:XAF TG:XOF TH:THB TJ:TJS TK:NZD TL:USD TM:TMT TN:TND TO:TOP TR:TRY TT:TTD TV:AUD TW:TWD TZ:TZS " +
  "UA:UAH UG:UGX US:USD UY:UYU UZ:UZS VA:EUR VC:XCD VE:VES VG:USD VI:USD VN:VND VU:VUV WF:XPF WS:WST YE:YER YT:EUR ZA:ZAR ZM:ZMW ZW:ZWG";

const currencyByCountry = new Map<string, string>(
  COUNTRY_CURRENCY.split(" ").map((pair) => {
    const [country, currency] = pair.split(":");
    return [country, currency] as [string, string];
  })
);

export type Option = { value: string; label: string };

const collator = new Intl.Collator("en");

function supportedCurrencyCodes(): Set<string> {
  try {
    return new Set(Intl.supportedValuesOf("currency"));
  } catch {
    return new Set();
  }
}

function displayNames(type: "region" | "currency") {
  try {
    return new Intl.DisplayNames(["en"], { type });
  } catch {
    return null;
  }
}

/** Every country, sorted by name. */
export function getCountryOptions(): Option[] {
  const names = displayNames("region");

  return [...currencyByCountry.keys()]
    .map((code) => ({ value: code, label: names?.of(code) ?? code }))
    .sort((a, b) => collator.compare(a.label, b.label));
}

/** Every currency the browser knows, as "BDT - Bangladeshi Taka". */
export function getCurrencyOptions(): Option[] {
  const names = displayNames("currency");

  return [...supportedCurrencyCodes()]
    .map((code) => ({
      value: code,
      label: names?.of(code) ? `${code} - ${names.of(code)}` : code,
    }))
    .sort((a, b) => collator.compare(a.value, b.value));
}

/** Every timezone the browser knows, plus UTC. */
export function getTimezoneOptions(): Option[] {
  let zones: string[] = [];

  try {
    zones = Intl.supportedValuesOf("timeZone");
  } catch {
    // Very old browsers: fall through with only UTC and the detected zone.
  }

  const all = new Set(["UTC", ...zones]);
  const detected = detectTimezone();
  if (detected) all.add(detected);

  return [...all]
    .sort((a, b) => collator.compare(a, b))
    .map((zone) => ({ value: zone, label: zone.replace(/_/g, " ") }));
}

/** The currency usually used in a country, if the browser supports it. */
export function suggestCurrency(country: string): string {
  const suggestion = currencyByCountry.get(country) ?? "";
  return supportedCurrencyCodes().has(suggestion) ? suggestion : "";
}

export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
  } catch {
    return "";
  }
}

/** Best guess of the visitor's country from the browser language, e.g. "en-GB" -> "GB". */
export function detectCountry(): string {
  try {
    const locale = new Intl.Locale(navigator.language).maximize();
    const region = locale.region ?? "";
    return currencyByCountry.has(region) ? region : "";
  } catch {
    return "";
  }
}

/** Starting values for the welcome form. All are only suggestions. */
export function detectDefaults() {
  const country = detectCountry();

  return {
    country,
    currency: suggestCurrency(country),
    timezone: detectTimezone(),
  };
}

/** The current time in a timezone, to help someone confirm they picked the right one. */
export function formatTimeIn(timezone: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone: timezone,
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date());
  } catch {
    return "";
  }
}
