// Stage 1, sources. kind: official | company | secondary.
// read: 'full page' = whole page opened; 'search excerpt' = only the passage returned by search was seen.
const s = (id, kind, publisher, published, title, url) => ({ id, kind, publisher, published, title, url, accessed: '2026-12-24', read: ['epaTime', 'epaSet', 'dojPlea'].includes(id) ? 'full page' : 'search excerpt' });
export const sources = [
  s('epaTime', 'official', 'US EPA', '2026-09-04', 'Learn About Volkswagen Violations (date shown is last update)', 'https://www.epa.gov/enforcement/learn-about-volkswagen-violations'),
  s('epaSet', 'official', 'US EPA', '2026-02-04', 'Volkswagen Clean Air Act Civil Settlement (date shown is last update)', 'https://www.epa.gov/enforcement/volkswagen-clean-air-act-civil-settlement'),
  s('dojPlea', 'official', 'US Department of Justice', '2017-01-11', 'Volkswagen AG Agrees to Plead Guilty; Six Executives and Employees Indicted', 'https://www.justice.gov/archives/opa/pr/volkswagen-ag-agrees-plead-guilty-and-pay-43-billion-criminal-and-civil-penalties-six'),
  s('dojLiang', 'official', 'US Department of Justice', null, 'Volkswagen diesel engine vehicle matters: case updates', 'https://www.justice.gov/criminal/criminal-vns/case/volkswagen-diesel-engine-vehicle-matters/update'),
  s('dojSchmidt', 'official', 'US Department of Justice', null, 'Volkswagen case updates (Schmidt sentencing)', 'https://www.justice.gov/criminal-vns/case/volkswagen-diesel-engine-vehicle-matters/update'),
  s('epaWk', 'official', 'US EPA', '2018-05-03', 'Former CEO of Volkswagen AG Charged with Conspiracy and Wire Fraud', 'https://www.epa.gov/archive/epa/newsreleases/former-ceo-volkswagen-ag-charged-conspiracy-and-wire-fraud-diesel-emissions-scandal-0.html'),
  s('vwFine', 'company', 'Volkswagen Group', '2018-06', 'Ad hoc: fine imposed on Volkswagen AG in the diesel crisis', 'https://www.volkswagen-group.com/en/news/2018/06/Ad-hoc_VW_Group_Fine_diesel_crisis.html'),
  s('apAudi', 'secondary', 'Associated Press via FOX 25', '2018-10-16', 'Audi fined in Germany over diesel emissions', 'https://okcfox.com/news/auto-matters/audi-fined-925-million-in-germany-over-diesel-emissions'),
  s('apStadler', 'secondary', 'Associated Press via News4Jax', '2023-06-27', 'Ex-Audi boss convicted of fraud', 'https://www.news4jax.com/business/2023/06/27/ex-audi-boss-convicted-of-fraud-after-pleading-guilty-in-german-automakers-diesel-emissions-scandal/'),
  s('apDe', 'secondary', 'Associated Press via KSAT', '2025-05-26', 'German court convicts 4 ex-Volkswagen managers', 'https://www.ksat.com/business/2025/05/26/german-court-convicts-4-ex-volkswagen-managers-of-fraud-in-emissions-scandal/'),
  s('irish', 'secondary', 'Irish Times', '2025-05-26', 'Four former VW executives found guilty in Dieselgate case', 'https://www.irishtimes.com/business/2025/05/26/four-former-vw-executives-found-guilty-in-dieselgate-case/'),
];
